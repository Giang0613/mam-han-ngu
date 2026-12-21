import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CONTENT_VERSION} from '../src/lib/course';
import {sproutCourses,SPROUT_HSK2_REVISION} from '../src/lib/hsk/sprout-course';
import words from '../src/lib/hsk/sprout-hsk2-course-words.json';

// Mutations are permitted only in our isolated, local workerd preview.
const origin=process.env.CLOUDFLARE_TEST_ORIGIN;
assert.equal(origin,'http://127.0.0.2:3003','Refusing a public or learner instance');
async function get(route:string,cookie=''){
 const response=await fetch(origin+route,{headers:{cookie},signal:AbortSignal.timeout(30000)});
 return {response,data:await response.json()};
}
async function post(route:string,cookie:string,payload:unknown,requestOrigin=origin!){
 const response=await fetch(origin+route,{method:'POST',headers:{cookie,origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
 return {response,data:await response.json()};
}
async function session(){const {response,data}=await get('/api/study');assert.equal(response.status,200);const header=response.headers.get('set-cookie')!;assert.ok(/HttpOnly/i.test(header));assert.equal(data.attempts.length,0);return header.split(';')[0];}
async function main(){
 const a=await session(),b=await session(),exercise=sproutCourses[2].exercises[0];
 const attempt={action:'attempt',eventId:randomUUID(),exerciseId:exercise.id,version:CONTENT_VERSION,answer:'wrong',hint:false};
 assert.equal((await post('/api/study',a,attempt)).data.result.correct,false);
 const right={...attempt,eventId:randomUUID(),answer:exercise.answer};
 assert.equal((await post('/api/study',a,right)).data.result.correct,true);
 assert.equal((await post('/api/study',a,right)).data.snapshot.attempts.length,2);
 assert.equal((await post('/api/study',a,{...right,answer:'different'})).response.status,409);
 assert.equal((await post('/api/study',a,{...right,eventId:randomUUID(),version:'old'})).response.status,400);
 assert.equal((await post('/api/study',a,{...right,eventId:randomUUID()},'https://unrelated.invalid')).response.status,403);
 assert.equal((await get('/api/study',a)).data.attempts.length,2);
 assert.equal((await get('/api/study',b)).data.attempts.length,0);
 const word=words.find(w=>w.hanzi==='请求')!;
 const saved=await post('/api/study',a,{action:'saveWord',wordId:word.id,courseRevision:SPROUT_HSK2_REVISION});
 assert.equal(saved.response.status,200);const card=saved.data.snapshot.cards.find((c:{id:string})=>c.id===word.id);assert.equal(card.pinyin,word.pinyin);
 const review={action:'review',eventId:randomUUID(),cardId:word.id,rating:4,revision:card.revision};
 const reviewed=await post('/api/study',a,review);assert.equal(reviewed.response.status,200);assert.equal(reviewed.data.result.revision,card.revision+1);
 assert.equal((await post('/api/study',a,review)).data.result.revision,card.revision+1);
 assert.equal((await post('/api/study',a,{...review,eventId:randomUUID()})).response.status,409);
 const again=await post('/api/study',a,{action:'saveWord',wordId:word.id,courseRevision:SPROUT_HSK2_REVISION});assert.equal(again.data.snapshot.cards[0].revision,card.revision+1);
 assert.equal((await get('/api/study',b)).data.cards.length,0);
 const task=sproutCourses[2].tasks[0];
 assert.equal((await post('/api/hsk/draft',a,{taskId:task.id,revision:SPROUT_HSK2_REVISION,text:'你好，我在练习。'})).response.status,200);
 assert.equal((await get('/api/hsk/draft?taskId='+task.id,a)).data.draft.text,'你好，我在练习。');
 assert.equal((await get('/api/hsk/draft?taskId='+task.id,b)).data.draft,null);
 const recovery=await post('/api/profile/recovery',a,{action:'create'});assert.equal(recovery.response.status,200);
 const restored=await post('/api/profile/recovery','',{action:'restore',code:recovery.data.code});assert.equal(restored.response.status,200);
 const recoveredCookie=restored.response.headers.get('set-cookie')!.split(';')[0];assert.equal((await get('/api/study',recoveredCookie)).data.attempts.length,2);
 const dictionary=await get('/api/dictionary?q=你好');assert.equal(dictionary.response.status,200);assert.equal(dictionary.data.corpus,125208);assert.ok(dictionary.data.results.some((w:{hanzi:string})=>w.hanzi==='你好'));
 assert.equal((await get('/api/dictionary?q='+encodeURIComponent("' OR 1=1--"))).data.total,0);
 const flashcards=await get('/api/flashcards/catalog');assert.equal(flashcards.data.total,11715);assert.equal(flashcards.data.levels.length,9);
 const writing=await get('/api/writing?character=你');assert.equal(writing.response.status,200);assert.equal(writing.data.character,'你');assert.ok(writing.data.examples.length);
 assert.equal((await get('/api/shadowing/imports',a)).data.available,false);
 for(const route of ['/','/hsk/1','/hsk/2/course/48','/hsk/2/course/review-8','/shadowing/fox-friends']){const response=await fetch(origin+route);assert.equal(response.status,200,route);assert.ok(response.headers.get('content-security-policy'));}
 console.log('PASS isolated workerd: transactional attempts/replays, conflicts, SRS, course drafts, profile separation/recovery, CSRF, D1 dictionary, 11,715 flashcards, writing, course routes and CSP. No microphone or AI request sent.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
