import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import {passageCloze,passageClozeHsk2,passageClozeHsk3,passageClozeHsk4,passageClozeHsk5,passageClozeHsk6,passageClozeByLevel,passageClozeExercises,passageClozeHsk2Exercises,passageClozeHsk3Exercises,passageClozeHsk4Exercises,passageClozeHsk5Exercises,passageClozeHsk6Exercises,allPassageClozeExercises,passageWords,completePassage,passageParts,passageGapId,passageClozeProgress} from '../src/lib/hsk/passage-cloze';
import {grade,CONTENT_VERSION} from '../src/lib/course';
import {allExercises,derive} from '../src/lib/study-engine';
import {emptySnapshot,type Attempt} from '../src/lib/study-types';
import {translate} from '../src/lib/i18n/translate';
import ui from '../src/lib/i18n/passage-cloze.en.json';

const cedict=JSON.parse(fs.readFileSync('data/cedict.json','utf8')) as {hanzi:string;traditional?:string}[];
const simplifiedHeads=new Set(cedict.flatMap(w=>[...w.hanzi]).filter(c=>/\p{Script=Han}/u.test(c)));
const strictTraditional=new Set<string>();
for(const w of cedict){
 if(!w.traditional||w.traditional===w.hanzi)continue;
 const s=[...w.hanzi],t=[...w.traditional];if(s.length!==t.length)continue;
 for(let i=0;i<t.length;i++)if(s[i]!==t[i]&&/\p{Script=Han}/u.test(t[i])&&!simplifiedHeads.has(t[i]))strictTraditional.add(t[i]);
}
const viRegex=/[đĐăĂâÂêÊôÔơƠưƯ\u1ea0-\u1ef9]/u;
const seenTitlesVi=new Set<string>();
for(const bank of [passageCloze,passageClozeHsk2,passageClozeHsk3,passageClozeHsk4,passageClozeHsk5,passageClozeHsk6])assert.equal(bank.reviewStatus,'ai-draft-awaiting-teacher-review');
assert.equal(passageCloze.passages.length,40);assert.equal(passageClozeExercises.length,320);
assert.equal(passageClozeHsk2.passages.length,24);assert.equal(passageClozeHsk2Exercises.length,192);
for(const [ex,passages] of [[passageClozeHsk3Exercises,passageClozeHsk3.passages],[passageClozeHsk4Exercises,passageClozeHsk4.passages],[passageClozeHsk5Exercises,passageClozeHsk5.passages],[passageClozeHsk6Exercises,passageClozeHsk6.passages]] as const){
 assert.equal(passages.length,12);assert.equal(ex.length,96);
}
assert.equal(allPassageClozeExercises.length,896);
assert.equal(new Set(allPassageClozeExercises.map(e=>e.id)).size,896);
for(const [lvl,perStage,maxStage] of [[1,5,8],[2,3,8],[3,3,4],[4,3,4],[5,3,4],[6,3,4]] as const){
 const bank=passageClozeByLevel[lvl];
 for(let stage=1;stage<=maxStage;stage++)assert.equal(bank.passages.filter(p=>p.stage===stage).length,perStage);
 for(const [index,p] of bank.passages.entries()){
  assert.equal(p.number,index+1);assert.equal(p.stage,Math.ceil(p.number/perStage));
  assert.equal(p.blanks.length,8);assert.equal(new Set(p.bank).size,10);
  const tokens=[...p.text.matchAll(/\{\{(\d+)\}\}/g)].map(m=>Number(m[1])).sort((a,b)=>a-b);
  assert.deepEqual(tokens,[1,2,3,4,5,6,7,8]);
  assert.equal(passageParts(p.text).filter(x=>'gap' in x).length,8);
  const completed=completePassage(p);
  const chars=[...completed].filter(c=>/\p{Script=Han}/u.test(c)).length;
  assert.equal(chars,p.characterCount);assert.ok(chars>=150&&chars<=220,p.id+': passage length');
  if(lvl>=3){
   assert.ok(!/[0-9]/.test(p.text.replace(/\{\{\d+\}\}/g,'')),p.id+': ASCII digits forbidden');
   for(const ch of [...completed])assert.ok(!strictTraditional.has(ch),p.id+': traditional char '+ch);
  }
  assert.equal(new Set(p.bank.map(id=>passageWords[id].hanzi)).size,10,p.id+': distinct bank hanzi');
  for(const id of p.bank)assert.ok(passageWords[id],id);
  for(const gap of p.blanks)assert.ok(p.bank.includes(gap.wordId));
  assert.equal(translate(p.title.vi,'en'),p.title.en);
  assert.ok(!viRegex.test(p.title.en),p.id+': Vietnamese diacritics in title.en');
  assert.ok(!/\p{Script=Han}/u.test(p.title.vi),'Passage navigation uses Vietnamese titles');
  assert.ok(!seenTitlesVi.has(p.title.vi),p.id+': unique title.vi');
  seenTitlesVi.add(p.title.vi);
 }
}
assert.equal(seenTitlesVi.size,112);
for(const e of allPassageClozeExercises){
 assert.equal(allExercises[e.id],e);assert.equal(e.answerPolicy,'hanzi');
 assert.equal(grade(e,e.answer),true);assert.equal(grade(e,'错误答案'),false);
 assert.equal(grade(e,' '+e.answer+'。'),true);
 for(const accepted of e.accepted||[])assert.equal(grade(e,accepted),true);
 const enPrompt=translate(e.prompt,'en'),enExp=translate(e.explanation,'en');
 assert.match(enPrompt,/^Fill blank /);assert.match(enExp,/^Reference answer:/);
 assert.ok(!viRegex.test(enPrompt),e.id+': EN prompt');assert.ok(!viRegex.test(enExp),e.id+': EN explanation');
}
for(const [vi,en] of Object.entries(ui))assert.equal(translate(vi,'en'),en,vi);
assert.equal(translate('Đoạn 40 · 8 ô trống','en'),'Passage 40 · 8 blanks');
assert.equal(translate('Chỗ trống 8','en'),'Blank 8');
assert.equal(translate('Lộ trình HSK 2','en'),'HSK 2 learning path');
const p=passageCloze.passages[0];
const attempts:Attempt[]=p.blanks.map((b,i)=>({event_id:randomUUID(),exercise_id:passageGapId(p,i),answer:passageWords[b.wordId].hanzi,correct:1,hint:0,concept:p.id,skill:'reading',version:CONTENT_VERSION,created_at:new Date().toISOString()}));
const saved={...emptySnapshot,attempts};
assert.equal(passageClozeProgress(saved).completed,1);assert.equal(passageClozeProgress(saved).passed.size,8);
for(const lvl of [2,3,4,5,6] as const)assert.equal(passageClozeProgress(saved,new Set(),lvl).completed,0,`HSK 1 progress must not complete HSK ${lvl}`);
assert.equal(passageClozeProgress({...saved,attempts:attempts.map(a=>({...a,hint:1}))}).completed,0);
assert.equal(passageClozeProgress({...saved,attempts:attempts.map(a=>({...a,version:'stale'}))}).passed.size,0);
const ignored=new Set(attempts.map(a=>a.event_id));assert.equal(passageClozeProgress(saved,ignored).latest.size,0);
const last={...attempts[0],event_id:randomUUID(),answer:'错',correct:0};
assert.equal(passageClozeProgress({...saved,attempts:[...attempts,last]}).latest.get(last.exercise_id)?.answer,'错');
assert.equal(passageClozeProgress({...saved,attempts:[...attempts,last]}).completed,1,'Previously achieved progress is retained');
assert.equal(derive(saved).xp,derive({...saved,attempts:[...attempts,...attempts.map(a=>({...a,event_id:randomUUID()}))]}).xp,'Repeat practice must not farm XP');
const hsk=fs.readFileSync('src/components/study/Hsk.tsx','utf8');
assert.ok(hsk.includes('level>=1&&level<=6&&<PassageClozeEntry'));
console.log('PASS 112 original passages (40 HSK1 + 24 HSK2 + 12x4 HSK3-6), 896 blanks, 10-word banks, length/IDs, grading/variants, English, level 1-6 isolation, resume, retry progress and XP.');
