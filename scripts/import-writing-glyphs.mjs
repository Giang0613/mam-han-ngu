// Import pure glyph data; run explicitly when updating the supplemental source snapshot.
import fs from 'node:fs';
import readline from 'node:readline';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const cache='.cache/writing-sources',archive=cache+'/glyphwiki-dump.tar.gz';
const latest=new Map();
for await(const line of readline.createInterface({input:fs.createReadStream(cache+'/dump_newest_only.txt'),crlfDelay:Infinity})){
 const parts=line.split('|');if(parts.length===3)latest.set(parts[0].trim(),parts[2].trim());
}
const previous=fs.existsSync('data/writing-glyphs.json')?JSON.parse(fs.readFileSync('data/writing-glyphs.json','utf8')):null;
const targets=previous?.targets||JSON.parse(fs.readFileSync('data/writing-characters.json','utf8')).filter(row=>row.mode==='sequence').map(row=>row.character);
const glyphs={},pending=new Set(),missing=new Set();
function visit(name){
 if(Object.hasOwn(glyphs,name)||missing.has(name))return;
 const data=latest.get(name);if(!data){if(name.includes('@'))pending.add(name);else missing.add(name);return;}
 accept(name,data);
}
function accept(name,data){glyphs[name]=data;pending.delete(name);for(const stroke of data.split('$')){const columns=stroke.split(':');if(+columns[0]===99)visit(columns[7]);}}
for(const char of targets){const root='u'+char.codePointAt(0).toString(16).padStart(4,'0');for(const suffix of ['-g','-t','','-j','-h'])if(latest.has(root+suffix))visit(root+suffix);}
for(let pass=0;pending.size&&pass<8;pass++){
 const before=pending.size,child=spawn('tar',['-xOzf',archive,'dump_all_versions.txt']);
 const completed=new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error('tar failed: '+code)));});
 for await(const line of readline.createInterface({input:child.stdout,crlfDelay:Infinity})){
  const separator=line.indexOf('|');if(separator<0)continue;const name=line.slice(0,separator).trim().replaceAll('\\@','@');
  if(pending.has(name)){const parts=line.split('|');accept(name,parts[2].trim());}
 }
 await completed;console.log(JSON.stringify({pass,requested:before,remaining:pending.size,glyphs:Object.keys(glyphs).length}));
 if(pending.size===before)break;
}
if(pending.size)throw Error('Unresolved historical glyphs: '+[...pending].join(', '));
const hash=createHash('sha256');for await(const chunk of fs.createReadStream(archive))hash.update(chunk);
const provenance={url:'https://glyphwiki.org/dump.tar.gz',snapshot:'2026-10-25',archiveSha256:hash.digest('hex'),license:'GlyphWiki data reuse grant; see GLYPHWIKI-LICENSE.txt',historicalReferences:'Versioned component references resolved from dump_all_versions.txt, not substituted with their latest versions.'};
fs.writeFileSync('data/writing-glyphs.json',JSON.stringify({provenance,targets,glyphs:Object.fromEntries(Object.entries(glyphs).sort(([a],[b])=>a.localeCompare(b)))})+'\n');
fs.writeFileSync('public/hanzi/GLYPHWIKI-LICENSE.txt',execFileSync('tar',['-xOzf',archive,'LICENSE.txt']));
console.log(JSON.stringify({targets:targets.length,glyphs:Object.keys(glyphs).length,missing:[...missing],bytes:fs.statSync('data/writing-glyphs.json').size}));
