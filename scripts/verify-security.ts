import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NextRequest} from 'next/server';
import {contentSecurityPolicy,securityHeaders} from '../src/lib/server/security-headers';
import {proxy} from '../src/proxy';
import nextConfig from '../next.config';

async function main(){
const policy=contentSecurityPolicy({nonce:'verifiedRandomNonce'});
for(const rule of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "frame-src 'none'"])assert.ok(policy.includes(rule),rule);
assert.ok(policy.includes("'nonce-verifiedRandomNonce' 'strict-dynamic'"));
const script=policy.split(';').find(rule=>rule.trim().startsWith('script-src'))!;
assert.ok(!/unsafe-inline|unsafe-eval|data:|blob:|https:|\*/.test(script));
assert.ok(!policy.includes('upgrade-insecure-requests'),'Local HTTP must keep working');
assert.ok(contentSecurityPolicy({secure:true}).includes('upgrade-insecure-requests'));
assert.ok(contentSecurityPolicy({development:true}).includes("'unsafe-eval'"),'Eval exception is dev-only');
assert.ok(!contentSecurityPolicy({speechRegion:'bad.example; script-src *'}).includes('bad.example'));
assert.ok(contentSecurityPolicy({speechRegion:'eastasia'}).includes('wss://eastasia.stt.speech.microsoft.com'));
const videoPolicy=contentSecurityPolicy({nonce:'verifiedRandomNonce',youtube:true});
assert.equal(videoPolicy.split('; ').find(rule=>rule.startsWith('frame-src')),'frame-src https://www.youtube-nocookie.com');
assert.equal(videoPolicy.split('; ').find(rule=>rule.startsWith('img-src')),"img-src 'self' data: blob: https://i.ytimg.com");
assert.equal(videoPolicy.split('; ').find(rule=>rule.startsWith('script-src')),script.trim(),'Video embeds must keep strict scripts, without adding host wildcards or inline execution');
for(const pathname of ['/dictionary','/shadowing','/shadowing/click-my-home']){
 const response=proxy(new NextRequest('http://localhost'+pathname));
 assert.ok(response.headers.get('Content-Security-Policy')?.includes('frame-src https://www.youtube-nocookie.com'),'Client navigation into Shadowing must retain a compatible document policy');
}
const nonces=new Set<string>();
for(let i=0;i<3;i++){
 const response=proxy(new NextRequest('http://localhost/',{headers:{'x-nonce':'attacker-value','Content-Security-Policy':"script-src *"}}));
 assert.equal(response.headers.get('Content-Security-Policy-Report-Only'),null);
 const header=response.headers.get('Content-Security-Policy')||'';
 const nonce=/'nonce-([^']+)'/.exec(header)?.[1];assert.ok(nonce&&nonce!=='attacker-value');nonces.add(nonce);
 assert.ok(!header.includes('script-src *'));assert.equal(response.headers.get('x-middleware-request-x-nonce'),nonce);
}
assert.equal(nonces.size,3);
assert.equal(nextConfig.poweredByHeader,false);assert.equal(nextConfig.productionBrowserSourceMaps,false);
const rules=await nextConfig.headers!();
assert.ok(rules.some(rule=>rule.source==='/:path*'&&securityHeaders.every(header=>rule.headers.some(item=>item.key===header.key&&item.value===header.value))));
const html=fs.readFileSync('public/offline.html','utf8'),offline=fs.readFileSync('public/offline.js','utf8'),worker=fs.readFileSync('public/study-sw.js','utf8');
assert.ok(html.includes('<script src="/offline.js" defer></script>'));assert.ok(!/<script(?:\s[^>]*)?>[\s\S]+?<\/script>/.test(html),'No inline offline executable script');
assert.ok(offline.includes("'/offline.js'"));assert.ok(worker.includes("'/offline.js'"));assert.ok(offline.includes("responses[1].clone().json()"),'Offline metadata still uses its original asset index');
const manifest=JSON.parse(fs.readFileSync('package.json','utf8')),lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
for(const section of ['dependencies','devDependencies'])for(const [name,version] of Object.entries(manifest[section])){
 assert.equal(version,lock.packages['node_modules/'+name].version,`Exact lock-resolved version required for ${name}`);
 assert.equal(version,lock.packages[''][section][name]);
}
assert.ok(!manifest.dependencies.shadcn&&!fs.readFileSync('src/app/globals.css','utf8').includes('shadcn/tailwind.css'));
console.log('PASS: production CSP restrictions, secure/local policies, nonce replacement/uniqueness, global headers, source-map policy and complete offline script caching.');

}
void main().catch(error=>{console.error(error);process.exitCode=1;});
