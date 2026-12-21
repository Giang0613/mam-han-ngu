import assert from 'node:assert/strict';
const origin=process.env.STUDY_TEST_ORIGIN;
assert.ok(origin&&process.env.SECURITY_QA_CONFIRM_ISOLATED==='1','Set STUDY_TEST_ORIGIN and SECURITY_QA_CONFIRM_ISOLATED=1 for an isolated test database.');
const jsonHeaders={'Content-Type':'application/json',Origin:origin};
const first=await fetch(origin+'/'),html=await first.text(),csp=first.headers.get('content-security-policy')||'';
for(const header of ['content-security-policy','x-frame-options','x-content-type-options','referrer-policy'])assert.ok(first.headers.has(header),header);
assert.equal(first.headers.get('x-powered-by'),null);
assert.ok(!/unsafe-inline|unsafe-eval|\*/.test(csp.split(';').find(rule=>rule.trim().startsWith('script-src'))||''));
const nonce=/'nonce-([^']+)'/.exec(csp)?.[1];assert.ok(nonce);
assert.notEqual(/'nonce-([^']+)'/.exec((await fetch(origin+'/')).headers.get('content-security-policy')||'')?.[1],nonce);
const inline=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(match=>match[2].trim());
assert.ok(inline.length);assert.ok(inline.every(match=>match[1].includes('nonce="'+nonce+'"')),'Framework inline scripts must use the response nonce');
for(const path of ['/offline.html','/offline.js','/hanzi/学.json']){
 const response=await fetch(origin+path);assert.equal(response.status,200,path);assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('x-frame-options'),'DENY');
}
for(const path of ['/.env','/.git/config','/local.db','/.cache/security-qa/study.db'])assert.ok([403,404].includes((await fetch(origin+path)).status),path);
for(const path of ['/api/study','/api/hsk/draft','/api/tutor','/api/speech/token']){
 const response=await fetch(origin+path,{method:'POST',headers:jsonHeaders,body:'{}'});assert.equal(response.status,401,path);
 assert.equal(response.headers.get('cache-control'),'private, no-store');
}
for(const path of ['/api/study','/api/audio?text='+encodeURIComponent('你')]){
 const response=await fetch(origin+path,{headers:{'sec-fetch-site':'cross-site'}});assert.equal(response.status,403,path);
}
const bootstrap=await fetch(origin+'/api/study'),cookie=bootstrap.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
const flags=bootstrap.headers.get('set-cookie')||'';assert.match(flags,/HttpOnly/i);assert.match(flags,/SameSite=lax/i);
for(const path of ['/api/study','/api/hsk/draft','/api/tutor','/api/speech/token','/api/profile/recovery']){
 const response=await fetch(origin+path,{method:'POST',headers:{...jsonHeaders,Cookie:cookie,Origin:'https://evil.example'},body:'{}'});assert.equal(response.status,403,path);
}
const publicData=await fetch(origin+'/api/writing',{headers:{Origin:'https://evil.example'}});assert.equal(publicData.headers.get('access-control-allow-origin'),null);
console.log('PASS: production nonce/CSP/global headers, private paths, cookie flags, private-route authentication, cross-site bootstrap/audio rejection and CSRF/CORS. Only the explicitly isolated test database was used.');
