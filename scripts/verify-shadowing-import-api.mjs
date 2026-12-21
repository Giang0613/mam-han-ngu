import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
const origin=process.env.SHADOWING_IMPORT_QA_URL;
assert.equal(process.env.SHADOWING_IMPORT_QA_ISOLATED,'1','Use an explicitly isolated DB/import directory.');
assert.ok(origin&&['127.0.0.1','127.0.0.2'].includes(new URL(origin).hostname));
const api=origin+'/api/shadowing/imports';
async function bootstrap(){const response=await fetch(origin+'/api/study');assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0];}
const first=await bootstrap(),second=await bootstrap();assert.notEqual(first,second);
const headers={Origin:origin,'Content-Type':'application/json',Cookie:first};
assert.equal((await fetch(api)).status,401);
assert.equal((await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({url:'https://youtube.com/watch?v=iisKTQ8D7Ok'})})).status,401);
assert.equal((await fetch(api,{method:'POST',headers:{...headers,Origin:'https://evil.example'},body:'{}'})).status,403);
for(const url of ['http://127.0.0.1:3000/','http://169.254.169.254/','https://youtube.com.evil.example/watch?v=iisKTQ8D7Ok','file:///etc/passwd'])assert.equal((await fetch(api,{method:'POST',headers,body:JSON.stringify({url})})).status,400);
const startedAt=performance.now();
const cachedRequests=await Promise.all([1,2].map(()=>fetch(api,{method:'POST',headers,body:JSON.stringify({url:'https://youtu.be/iisKTQ8D7Ok'})})));
for(const response of cachedRequests)assert.equal(response.status,200);
const [{job},{job:concurrentJob}]=await Promise.all(cachedRequests.map(response=>response.json()));assert.equal(job.id,concurrentJob.id,'Concurrent library imports must share one copy');
assert.equal(job.stage,'ready');console.log('Validated library reuse: '+Math.round(performance.now()-startedAt)+' ms, without model/provider work');
assert.equal((await fetch(api+'/'+job.id,{headers:{Cookie:second}})).status,404,'A second profile must not read the first job');
assert.equal((await fetch(api+'/'+job.id,{method:'DELETE',headers:{Cookie:second,Origin:origin}})).status,404);
const duplicate=await fetch(api,{method:'POST',headers,body:JSON.stringify({url:'https://www.youtube.com/watch?v=iisKTQ8D7Ok'})});assert.equal((await duplicate.json()).job.id,job.id,'Retries must reuse the active/ready job');
let status=job,last='';const deadline=Date.now()+180000;
while(status.stage!=='ready'&&status.stage!=='failed'&&Date.now()<deadline){if(status.stage!==last){console.log('Live import: '+status.stage);last=status.stage;}await new Promise(resolve=>setTimeout(resolve,1000));const response=await fetch(api+'/'+job.id,{headers:{Cookie:first}});assert.equal(response.status,200);status=(await response.json()).job;}
assert.equal(status.stage,'ready',status.error);assert.ok(status.cueCount>0);
const page=await fetch(origin+'/shadowing/import/'+job.id,{headers:{Cookie:first}});assert.equal(page.status,200);assert.ok((await page.text()).includes('shadowing-lines'));
const hidden=await fetch(origin+'/shadowing/import/'+job.id,{headers:{Cookie:second}});assert.equal(hidden.status,404);
const list=await fetch(api,{headers:{Cookie:first}});assert.match(list.headers.get('cache-control'),/private.*no-store/);assert.ok((await list.json()).jobs.some(value=>value.id===job.id&&value.stage==='ready'));
const vtt=await fetch(api+'/'+job.id+'/media?captions=1',{headers:{Cookie:first}});assert.equal(vtt.status,200);assert.match(await vtt.text(),/^WEBVTT/);
assert.equal((await fetch(api+'/'+job.id+'/media?captions=1',{headers:{Cookie:second}})).status,404);
assert.equal((await fetch(api+'/'+job.id,{method:'DELETE',headers})).status,200);
assert.equal((await fetch(api+'/'+job.id+'/media?captions=1',{headers:{Cookie:first}})).status,404);
assert.equal((await fetch(api+'/'+job.id,{method:'POST',headers:{...headers,Cookie:second},body:'{"action":"restore"}'})).status,404);
assert.equal((await fetch(api+'/'+job.id,{method:'POST',headers:{...headers,Origin:'https://evil.example'},body:'{"action":"restore"}'})).status,403);
assert.equal((await fetch(api+'/'+job.id,{method:'POST',headers,body:'{"action":"restore"}'})).status,200);
assert.equal((await fetch(api+'/'+job.id+'/media?captions=1',{headers:{Cookie:first}})).status,200);
// Twenty newer failed entries must not make a saved result disappear from deduplication.
const ownerHash=createHash('sha256').update(first.split('=')[1]).digest('hex');
for(let n=0;n<21;n++){const id=randomUUID(),dir=path.resolve('.cache/shadowing-import-qa/jobs',ownerHash,id);await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,'status.json'),JSON.stringify({...job,id,source:{provider:'youtube',videoId:'QA'+String(n).padStart(9,'0'),url:'https://www.youtube.com/watch?v=QA'+String(n).padStart(9,'0')},stage:'failed',createdAt:new Date(Date.now()+n*1000+1000).toISOString()}));}
const older=await fetch(api,{method:'POST',headers,body:JSON.stringify({url:job.source.url})});assert.equal((await older.json()).job.id,job.id);
const cancelled=await fetch(api,{method:'POST',headers,body:JSON.stringify({url:'https://www.youtube.com/watch?v=M7lc1UVf-VE'})});assert.equal(cancelled.status,202);const cancelId=(await cancelled.json()).job.id;
const preview=await fetch(origin+'/shadowing/import/'+cancelId,{headers:{Cookie:first}});assert.equal(preview.status,200);assert.ok((await preview.text()).includes('shadowing-import-status'),'The player must open before subtitle processing finishes');
assert.equal((await fetch(origin+'/shadowing/import/'+cancelId,{headers:{Cookie:second}})).status,404,'Processing previews remain private');
const cancel=await fetch(api+'/'+cancelId,{method:'DELETE',headers});assert.equal(cancel.status,200);assert.equal((await cancel.json()).job.stage,'cancelled');
await new Promise(resolve=>setTimeout(resolve,1500));assert.equal((await(await fetch(api+'/'+cancelId,{headers:{Cookie:first}})).json()).job.stage,'cancelled');
// Owned fixture verifies media streaming/Range and isolation without a second provider call.
const profile=createHash('sha256').update(first.split('=')[1]).digest('hex'),fixtureId=randomUUID(),dir=path.resolve('.cache/shadowing-import-qa/jobs',profile,fixtureId);
await fs.mkdir(dir,{recursive:true});const now=new Date().toISOString();
await fs.writeFile(path.join(dir,'status.json'),JSON.stringify({id:fixtureId,source:{provider:'vimeo',videoId:'76979871',url:'https://vimeo.com/76979871'},stage:'ready',progress:100,title:'Owned range fixture',createdAt:now,updatedAt:now,cueCount:1}));
await fs.writeFile(path.join(dir,'result.json'),JSON.stringify({title:'Owned range fixture',author:'Local QA',duration:10,method:'asr',cues:[{id:'fixture-1',start:0,end:3,zh:'你好。',py:'nǐ hǎo',vi:'Xin chào.',en:'Hello.'}]}));
const weather=JSON.parse(await fs.readFile('src/lib/shadowing/weather.json','utf8'));await fs.copyFile('public'+weather.video,path.join(dir,'video.mp4'));
const media=await fetch(api+'/'+fixtureId+'/media',{headers:{Cookie:first,Range:'bytes=0-1023'}});assert.equal(media.status,206);assert.equal((await media.arrayBuffer()).byteLength,1024);assert.match(media.headers.get('content-range'),/^bytes 0-1023\//);
assert.equal((await fetch(api+'/'+fixtureId+'/media',{headers:{Cookie:second,Range:'bytes=0-10'}})).status,404);
assert.equal((await fetch(api+'/'+fixtureId+'/media',{headers:{Cookie:first,Range:'bytes=9999999999-'}})).status,416);
const tail=await fetch(api+'/'+fixtureId+'/media',{headers:{Cookie:first,Range:'bytes=-512'}});assert.equal(tail.status,206);assert.equal((await tail.arrayBuffer()).byteLength,512);
const head=await fetch(api+'/'+fixtureId+'/media',{method:'HEAD',headers:{Cookie:first}});assert.equal(head.status,200);assert.ok(Number(head.headers.get('content-length'))>0);assert.equal((await head.arrayBuffer()).byteLength,0);
assert.equal((await fetch(api+'/'+fixtureId+'/media',{headers:{Cookie:first,Range:'bytes=-0'}})).status,416);
console.log('PASS: validated library reuse and concurrent deduplication, persisted/reopened lesson, reuse past 20 history entries, private processing preview, cancellation, hide/undo, private/no-store responses, two-profile isolation, CSRF/URL rejection, WebVTT, HEAD and streamed media ranges. Only isolated QA profiles/storage were mutated.');
