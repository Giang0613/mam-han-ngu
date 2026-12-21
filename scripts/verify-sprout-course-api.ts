import assert from 'node:assert/strict';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import Database from 'better-sqlite3';
import {sproutExercises,sproutTasks,SPROUT_REVISION} from '../src/lib/hsk/sprout-course';
import {HSK_REVISION,hskTasks} from '../src/lib/hsk/catalog';
import {CONTENT_VERSION} from '../src/lib/course';

// No default target: this test mutates only an explicit, disposable QA DB.
const origin=process.env.STUDY_TEST_ORIGIN,filename=process.env.STUDY_TEST_DATABASE_PATH;
assert.equal(origin,'http://127.0.0.2:3002','Use the isolated course QA server');
assert.ok(filename&&path.resolve(filename)===path.resolve('.cache/original-hsk1/qa-course.db'),'Refusing a learner database');
const db=new Database(filename);
async function session(){const r=await fetch(origin+'/api/study');assert.equal(r.status,200);const cookie=r.headers.get('set-cookie')!.split(';')[0],id=createHash('sha256').update(cookie.split('=')[1]).digest('hex');assert.ok(db.prepare('SELECT 1 FROM study_profiles WHERE id=?').get(id),'The HTTP server must use the declared isolated DB');return cookie;}
async function post(cookie:string,payload:unknown,route='/api/study',requestOrigin=origin!){const r=await fetch(origin+route,{method:'POST',headers:{cookie,origin:requestOrigin,'content-type':'application/json'},body:JSON.stringify(payload)});return {status:r.status,data:await r.json()};}
async function main(){try{
 const a=await session(),b=await session(),choice=sproutExercises[0];
 const payload={action:'attempt',exerciseId:choice.id,answer:'a1',hint:false,version:CONTENT_VERSION,eventId:randomUUID()};
 assert.equal((await post(a,payload)).data.result.correct,false);
 const correct={...payload,eventId:randomUUID(),answer:choice.answer};
 assert.equal((await post(a,correct)).data.result.correct,true);
 assert.equal((await post(a,correct)).data.snapshot.attempts.length,2,'Duplicate event must not add attempts');
 assert.equal((await post(a,{...correct,answer:'a2'})).status,409);
 const hinted={...correct,eventId:randomUUID(),hint:true};assert.equal((await post(a,hinted)).status,200);
 const typing=sproutExercises.find(e=>e.kind==='typing')!;
 assert.equal((await post(a,{...correct,eventId:randomUUID(),exerciseId:typing.id,answer:typing.answer+'。'})).data.result.correct,true);
 const get=async(cookie:string,id:string)=>{const r=await fetch(origin+'/api/hsk/draft?taskId='+encodeURIComponent(id),{headers:{cookie}});return {status:r.status,data:await r.json()};};
 const draft={taskId:sproutTasks[0].id,revision:SPROUT_REVISION,text:'我叫安安。我在学校学中文。'};
 assert.equal((await post(a,draft,'/api/hsk/draft')).status,200);assert.equal((await get(a,draft.taskId)).data.draft.text,draft.text);assert.equal((await get(b,draft.taskId)).data.draft,null);
 const old={taskId:hskTasks[0].id,revision:HSK_REVISION,text:'旧任务测试'};
 assert.equal((await post(a,old,'/api/hsk/draft')).status,200);assert.equal((await get(a,old.taskId)).data.draft.text,old.text);
 for(const bad of [{...draft,revision:HSK_REVISION},{...old,revision:SPROUT_REVISION},{...draft,text:'中'.repeat(6001)}])assert.equal((await post(a,bad,'/api/hsk/draft')).status,400);
 assert.equal((await post(a,{...draft,taskId:'unknown'},'/api/hsk/draft')).status,404);
 assert.equal((await post(a,draft,'/api/hsk/draft','https://unrelated.invalid')).status,403);
 assert.equal((await fetch(origin+'/api/hsk/draft?taskId='+draft.taskId)).status,401);
 const reload=await fetch(origin+'/api/study',{headers:{cookie:a}}).then(r=>r.json());assert.equal(reload.attempts.length,4);
 assert.equal((await fetch(origin+'/api/study',{headers:{cookie:b}}).then(r=>r.json())).attempts.length,0);
 // Resolve by reading rather than assuming the import row remains unchanged.
 const courseWords=(await import('../src/lib/hsk/sprout-course-words.json')).default;
 const workWord={action:'saveWord',wordId:courseWords.find(w=>w.hanzi==='干'&&w.pinyin==='gàn')!.id,courseRevision:SPROUT_REVISION};
 assert.equal((await post(a,workWord)).status,200);
 const profile=createHash('sha256').update(a.split('=')[1]).digest('hex');
 const saved=db.prepare('SELECT meaning,interval,revision FROM study_cards WHERE profile_id=? AND id=?').get(profile,workWord.wordId) as {meaning:string;interval:number;revision:number};
 assert.equal(saved.meaning,'làm, làm việc');
 assert.equal((await post(a,workWord)).status,200);assert.deepEqual(db.prepare('SELECT meaning,interval,revision FROM study_cards WHERE profile_id=? AND id=?').get(profile,workWord.wordId),saved,'Saving again preserves the learner scheduler');
 assert.equal((await post(a,{...workWord,courseRevision:'stale'})).status,400);
 assert.equal((await post(a,{...workWord,wordId:'unknown'})).status,404);
 for(const route of ['/hsk/1/course','/hsk/1/course/1','/hsk/1/course/40','/hsk/1/course/review-8','/hsk/2/course','/hsk/3/course','/hsk/4/course','/hsk/4/course/1','/hsk/5/course','/hsk/5/course/1','/hsk/6/course','/hsk/6/course/1'])assert.equal((await fetch(origin+route)).status,200,route);
 for(const route of ['/hsk/7/course','/hsk/4/course/17','/hsk/5/course/review-5','/hsk/1/course/0','/hsk/1/course/41','/hsk/1/course/review-9','/hsk/1/materials','/hsk/1/audio'])assert.equal((await fetch(origin+route)).status,404,route);
 console.log('PASS isolated dev API: wrong/correct/hinted/typing answers, replay/conflict, reload, profile isolation, original and legacy drafts, exact revision binding, size limits, CSRF, missing session and routes.');
}finally{db.close();}}
void main().catch(e=>{console.error(e);process.exitCode=1;});
