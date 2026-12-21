import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import Database from 'better-sqlite3';
import {passageClozeExercises,passageClozeHsk2Exercises,passageClozeHsk3Exercises,passageClozeHsk4Exercises,passageClozeHsk5Exercises,passageClozeHsk6Exercises,passageClozeProgress} from '../src/lib/hsk/passage-cloze';
import {CONTENT_VERSION} from '../src/lib/course';

const origin=process.env.STUDY_TEST_ORIGIN,filename=process.env.STUDY_TEST_DATABASE_PATH;
assert.equal(origin,'http://127.0.0.2:3002');
assert.ok(filename&&path.resolve(filename)===path.resolve('.cache/original-hsk1/qa-cloze.db'),'Refusing a learner database');
const db=new Database(filename);
async function session(){const r=await fetch(origin+'/api/study');assert.equal(r.status,200);const cookie=r.headers.get('set-cookie')!.split(';')[0],id=createHash('sha256').update(cookie.split('=')[1]).digest('hex');assert.ok(db.prepare('SELECT 1 FROM study_profiles WHERE id=?').get(id),'Server must use the declared disposable DB');return cookie;}
async function post(cookie:string,payload:unknown){const r=await fetch(origin+'/api/study',{method:'POST',headers:{cookie,origin:origin!,'content-type':'application/json'},body:JSON.stringify(payload)});return {status:r.status,data:await r.json()};}
async function main(){try{
 const a=await session(),b=await session(),e=passageClozeExercises[0];
 const base={action:'attempt',exerciseId:e.id,answer:'错',eventId:randomUUID(),hint:false,version:CONTENT_VERSION};
 assert.equal((await post(a,base)).data.result.correct,false);
 for(const item of passageClozeExercises.slice(0,8)){
  const payload={...base,exerciseId:item.id,answer:item.answer,eventId:randomUUID()};
  const first=await post(a,payload);assert.equal(first.status,200);assert.equal(first.data.result.correct,true);
  const replay=await post(a,payload);assert.equal(replay.data.snapshot.attempts.length,first.data.snapshot.attempts.length);
  assert.equal((await post(a,{...payload,answer:'different'})).status,409);
 }
 const variant=passageClozeExercises.find(e=>e.accepted?.length)!;
 assert.equal((await post(a,{...base,exerciseId:variant.id,answer:variant.accepted![0]+'。',eventId:randomUUID()})).data.result.correct,true);
 const reload=await fetch(origin+'/api/study',{headers:{cookie:a}}).then(r=>r.json());
 assert.equal(reload.attempts.length,10);assert.equal(passageClozeProgress(reload).completed,1);
 assert.equal((await fetch(origin+'/api/study',{headers:{cookie:b}}).then(r=>r.json())).attempts.length,0);
 assert.equal((await post(a,{...base,eventId:randomUUID(),version:'stale'})).status,400);
 for(const route of ['/hsk/1/gap-fill','/hsk/1/gap-fill?passage=40','/hsk/1/gap-fill?passage=invalid','/hsk/2/gap-fill','/hsk/2/gap-fill?passage=24','/hsk/3/gap-fill','/hsk/3/gap-fill?passage=12','/hsk/4/gap-fill','/hsk/4/gap-fill?passage=12','/hsk/5/gap-fill','/hsk/5/gap-fill?passage=12','/hsk/6/gap-fill','/hsk/6/gap-fill?passage=12'])assert.equal((await fetch(origin+route)).status,200,route);
 for(const item of [passageClozeHsk2Exercises[0],passageClozeHsk3Exercises[0],passageClozeHsk4Exercises[0],passageClozeHsk5Exercises[0],passageClozeHsk6Exercises[0]]){
  assert.equal((await post(a,{...base,exerciseId:item.id,answer:item.answer,eventId:randomUUID()})).data.result.correct,true,item.id);
 }
 assert.equal((await fetch(origin+'/hsk/7/gap-fill')).status,404);
 console.log('PASS isolated API: 8-blank grading, variants, replay/conflict, resume, completion, profile isolation, revisions and routes.');
}finally{db.close();}}
void main().catch(e=>{console.error(e);process.exitCode=1;});
