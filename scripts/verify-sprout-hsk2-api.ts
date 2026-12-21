import assert from 'node:assert/strict';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import Database from 'better-sqlite3';
import {sproutCourses,SPROUT_REVISION,SPROUT_HSK2_REVISION} from '../src/lib/hsk/sprout-course';
import {HSK_REVISION,hskTasks} from '../src/lib/hsk/catalog';
import {CONTENT_VERSION} from '../src/lib/course';
import newWords from '../src/lib/hsk/sprout-hsk2-course-words.json';
import oldWords from '../src/lib/hsk/sprout-course-words.json';
const origin=process.env.STUDY_TEST_ORIGIN,filename=process.env.STUDY_TEST_DATABASE_PATH;
assert.equal(origin,'http://127.0.0.2:3002');
assert.ok(filename&&path.resolve(filename)===path.resolve('.cache/original-hsk1/qa-hsk2.db'),'Refusing a learner DB');
const db=new Database(filename);
async function session(){const r=await fetch(origin+'/api/study');assert.equal(r.status,200);const cookie=r.headers.get('set-cookie')!.split(';')[0],id=createHash('sha256').update(cookie.split('=')[1]).digest('hex');assert.ok(db.prepare('SELECT 1 FROM study_profiles WHERE id=?').get(id));return cookie;}
async function post(cookie:string,payload:unknown,route='/api/study',requestOrigin=origin!){const r=await fetch(origin+route,{method:'POST',headers:{cookie,origin:requestOrigin,'content-type':'application/json'},body:JSON.stringify(payload)});return {status:r.status,data:await r.json()};}
async function main(){try{
 const a=await session(),b=await session(),course=sproutCourses[2];
 const payload={action:'attempt',exerciseId:course.exercises[0].id,answer:'wrong',eventId:randomUUID(),hint:false,version:CONTENT_VERSION};
 assert.equal((await post(a,payload)).data.result.correct,false);
 const right={...payload,answer:course.exercises[0].answer,eventId:randomUUID()};assert.equal((await post(a,right)).data.result.correct,true);
 assert.equal((await post(a,right)).data.snapshot.attempts.length,2);assert.equal((await post(a,{...right,answer:'different'})).status,409);
 const typing=course.exercises.find(e=>e.kind==='typing')!;assert.equal((await post(a,{...right,exerciseId:typing.id,answer:typing.answer+'。',eventId:randomUUID()})).data.result.correct,true);
 assert.equal((await post(a,{...right,hint:true,eventId:randomUUID()})).status,200);
 assert.equal((await post(a,{...right,version:'stale',eventId:randomUUID()})).status,400);
 assert.equal((await post(a,right,'/api/study','https://unrelated.invalid')).status,403);
 const drafts=[{taskId:course.tasks[0].id,revision:SPROUT_HSK2_REVISION},{taskId:sproutCourses[1].tasks[0].id,revision:SPROUT_REVISION},{taskId:hskTasks[0].id,revision:HSK_REVISION}];
 for(const item of drafts){assert.equal((await post(a,{...item,text:'我和朋友先讨论计划，再一起完成。'},'/api/hsk/draft')).status,200);const response=await fetch(origin+'/api/hsk/draft?taskId='+item.taskId,{headers:{cookie:b}}).then(r=>r.json());assert.equal(response.draft,null);}
 assert.equal((await post(a,{...drafts[0],revision:SPROUT_REVISION,text:'test'},'/api/hsk/draft')).status,400);
 assert.equal((await post(a,{...drafts[0],text:'中'.repeat(6001)},'/api/hsk/draft')).status,400);
 const fixed=newWords.find(w=>w.hanzi==='请求')!,save={action:'saveWord',wordId:fixed.id,courseRevision:SPROUT_HSK2_REVISION};
 assert.equal((await post(a,save)).status,200);const profile=createHash('sha256').update(a.split('=')[1]).digest('hex');
 const row=()=>db.prepare('SELECT pinyin,meaning,interval,revision FROM study_cards WHERE profile_id=? AND id=?').get(profile,fixed.id) as {pinyin:string;meaning:string;interval:number;revision:number};
 const original=row();assert.equal(original.pinyin,'qǐng qiú');assert.equal(original.meaning,fixed.meaning.vi);
 assert.equal((await post(a,save)).status,200);assert.deepEqual(row(),original,'Saving again preserves scheduling');
 assert.equal((await post(a,{...save,courseRevision:SPROUT_REVISION})).status,404,'Reject a word bound to the wrong course');
 assert.equal((await post(a,{...save,wordId:oldWords[0].id})).status,404,'HSK 1 words are not HSK 2 course words');
 assert.equal((await post(a,{...save,wordId:oldWords[0].id,courseRevision:SPROUT_REVISION})).status,200);
 const reload=await fetch(origin+'/api/study',{headers:{cookie:a}}).then(r=>r.json());assert.equal(reload.attempts.length,4);assert.equal(reload.cards.length,2);
 assert.equal((await fetch(origin+'/api/study',{headers:{cookie:b}}).then(r=>r.json())).cards.length,0);
 for(const url of ['/hsk/2','/hsk/2/course','/hsk/2/course/1','/hsk/2/course/48','/hsk/2/course/review-8','/hsk/1/course/40','/hsk/3/course','/hsk/4/course','/hsk/5/course','/hsk/6/course'])assert.equal((await fetch(origin+url)).status,200,url);
 for(const url of ['/hsk/2/course/0','/hsk/2/course/49','/hsk/2/course/review-9','/hsk/7/course'])assert.equal((await fetch(origin+url)).status,404,url);
 console.log('PASS isolated HSK 2 API: grades, replay/conflict, revisions, corrected card pronunciation, SRS preservation, three draft families, profile isolation, CSRF, size limits, reload and routes.');
}finally{db.close();}}
void main().catch(e=>{console.error(e);process.exitCode=1;});
