import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import source from '../data/sprout-course-authoring.json';
import lessons from '../src/lib/hsk/sprout-course-lessons.json';
import {sproutCourse,sproutExercises,sproutTasks,sproutProgress,SPROUT_REVISION} from '../src/lib/hsk/sprout-course';
import {draftTask} from '../src/lib/hsk/draft-tasks';
import {hskTasks,HSK_REVISION} from '../src/lib/hsk/catalog';
import {CONTENT_VERSION,grade} from '../src/lib/course';
import {emptySnapshot,type Attempt} from '../src/lib/study-types';
import {allExercises,derive} from '../src/lib/study-engine';
import {translate} from '../src/lib/i18n/translate';
import {speechReading,speechSample} from '../src/lib/speech-reading';
import {chineseSpeechText} from '../src/lib/chinese-reading';
import {alignReading} from '../src/lib/reading-alignment';
import courseWords from '../src/lib/hsk/sprout-course-words.json';
import courseUi from '../data/sprout-course-ui.en.json';

const words=JSON.parse(fs.readFileSync('data/hsk-vocabulary.json','utf8')) as {id:string;level:number;hanzi:string}[];
const expected=words.filter(w=>w.level===1).map(w=>w.id).sort();
assert.equal(source.reviewStatus,'ai-draft-awaiting-teacher-review');
assert.equal(translate('Bài khóa','en'),'Lesson text','An exact label must beat the broad Bài template');
for(const label of Object.keys(courseUi))assert.ok(!/[\u00c0-\u024f\u1e00-\u1eff]/u.test(translate(label,'en')),label);
assert.equal(lessons.filter(l=>!l.review).length,40);assert.equal(lessons.filter(l=>l.review).length,8);
assert.deepEqual(lessons.flatMap(l=>l.wordIds).sort(),expected);
assert.equal(new Set(sproutCourse.coverage.map(c=>c.wordId)).size,499);
assert.equal(sproutExercises.length,1270);assert.equal(sproutTasks.length,96);
assert.equal(new Set(lessons.map(l=>l.title.vi)).size,48);
for(const l of lessons){
 const authored=source.lessons.find(x=>x.slug===l.slug)!;
 assert.deepEqual(l.title,authored.title);
 assert.deepEqual(l.lines.map(r=>({speaker:r.speaker,zh:r.zh,meaning:r.meaning})),authored.lines,'Regenerate after editing a passage');
 assert.deepEqual(l.questions,authored.questions);assert.deepEqual(l.cloze,authored.cloze);
 assert.ok(l.lines.length>=6&&l.lines.some(r=>r.speaker==='-'));
 assert.equal(l.taskIds.length,2);
 assert.equal(l.exerciseIds.length,l.review?4:6);
 assert.ok(!/[đĐăĂâÂêÊôÔơƠưƯ\u1ea0-\u1ef9]/u.test(translate(l.grammar.pattern,'en')),l.grammar.pattern);
 for(const r of l.lines){
  assert.ok(r.meaning.vi&&r.meaning.en&&r.pinyin);
  assert.ok(speechReading(r.zh,r.pinyin),l.slug+': unreadable pinyin '+r.zh);
  assert.ok(alignReading(r.zh,r.pinyin),l.slug+': unaligned pinyin '+r.zh);
 }
 // One clip covers dialogue AND extension reading, preserving every authored
 // syllable (including de/dì, gān/gàn and hái/huán) within the speech limit.
 const fullText=chineseSpeechText(l.lines.map(r=>r.zh).join('\n'));
 const fullReading=l.lines.map(r=>r.pinyin).join(' ');
 assert.ok(fullText.length<=2400,l.slug+': full-lesson audio length');
 assert.equal(speechSample(fullText,fullReading).reading,l.lines.map(r=>speechReading(r.zh,r.pinyin)).join(' '),l.slug+': full-lesson contextual pronunciation');
 for(const id of l.vocabularyExerciseIds){const e=allExercises[id];assert.ok(e);assert.equal(grade(e,e.answer),true);}
}
for(const w of courseWords)assert.deepEqual(w.meaning,source.glossOverrides[w.id as keyof typeof source.glossOverrides],'Regenerate after editing a gloss');
for(const c of sproutCourse.coverage){
 const l=lessons.find(l=>l.slug===c.lesson)!;
 assert.ok((l.wordIds as string[]).includes(c.wordId));assert.ok(l.lines[c.line].zh.includes(c.hanzi));
 if(['地','干','还'].includes(c.hanzi)){
  const line=l.lines[c.line],index=[...line.zh.slice(0,line.zh.indexOf(c.hanzi))].filter(c=>/\p{Script=Han}/u.test(c)).length;
  assert.equal(speechReading(line.zh,line.pinyin)!.split(' ')[index],speechReading(c.hanzi,c.pinyin),c.hanzi+' '+c.pinyin);
 }
}
for(const e of sproutExercises){
 assert.equal(allExercises[e.id],e);assert.equal(grade(e,e.answer),true,e.id);
 assert.equal(grade(e,'__invalid__'),false,e.id);
 for(const variant of e.accepted||[])assert.equal(grade(e,variant),true,e.id+' accepted word order');
 if(e.answerPolicy==='option-id'){assert.equal(grade(e,'a 0'),false);assert.equal(new Set(e.options!.map(o=>o.text)).size,e.options!.length,e.id);assert.equal(new Set(e.options!.map(o=>translate(o.text,'en'))).size,e.options!.length,e.id+' English');}
 if(e.kind==='typing'||e.kind==='order')assert.equal(grade(e,e.answer+'。'),true,e.id);
 if(e.skill==='vocabulary'){
  const labels=e.options!.map(o=>courseWords.find(w=>w.id===o.id)!.hanzi);
  for(const group of source.confusableGroups)assert.ok(labels.filter(zh=>group.includes(zh)).length<2,e.id+' ambiguous near-synonyms');
 }
}
for(const task of sproutTasks){assert.equal(draftTask(task.id)?.revision,SPROUT_REVISION);assert.ok(task.model&&task.checklist.length===3);}
for(const task of hskTasks)assert.equal(draftTask(task.id)?.revision,HSK_REVISION);
assert.equal(draftTask('__unknown__'),undefined);
const first=sproutCourse.lessons[0],ids=[...first.exerciseIds,...first.vocabularyExerciseIds];
const attempt=(id:string,changes:Partial<Attempt>={}):Attempt=>({event_id:randomUUID(),exercise_id:id,answer:'a0',correct:1,hint:0,concept:first.id,skill:'reading',version:CONTENT_VERSION,created_at:new Date().toISOString(),...changes});
assert.equal(sproutProgress(emptySnapshot).next?.slug,'1');
const complete={...emptySnapshot,attempts:ids.map(id=>attempt(id))};
assert.equal(sproutProgress(complete).lessons[0].complete,true);assert.equal(sproutProgress(complete).next?.slug,'2');
const hinted={...emptySnapshot,attempts:ids.map(id=>attempt(id,{hint:1}))};
assert.equal(sproutProgress(hinted).completed,0);assert.equal(sproutProgress(hinted).answered.size,ids.length);
assert.equal(sproutProgress({...emptySnapshot,attempts:ids.map(id=>attempt(id,{version:'stale'}))}).completed,0);
assert.equal(sproutProgress({...emptySnapshot,attempts:first.vocabularyExerciseIds.map(id=>attempt(id))}).completed,0,'Earlier vocabulary practice cannot complete a new passage');
assert.equal(derive({...emptySnapshot,attempts:[attempt(first.exerciseIds[0])]}).xp,10);
const stage=complete;
stage.attempts=sproutCourse.lessons.filter(l=>l.stage===1&&!l.review).flatMap(l=>[...l.exerciseIds,...l.vocabularyExerciseIds].map(id=>attempt(id)));
assert.equal(sproutProgress(stage).next?.slug,'review-1','Checkpoint belongs after its five lessons');
console.log('PASS: 499 exact lexical IDs, 40 original lessons, 8 checkpoints, 272 core + 998 vocabulary items, 96 tasks, aligned readable pinyin, contextual polyphones, answer keys, hints, revisions, resume and checkpoint order.');
