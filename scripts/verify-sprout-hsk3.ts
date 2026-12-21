import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import source from '../data/sprout-hsk3-authoring.json';
import lessons from '../src/lib/hsk/sprout-hsk3-course-lessons.json';
import words from '../src/lib/hsk/sprout-hsk3-course-words.json';
import {sproutCourses,sproutProgress,SPROUT_HSK3_REVISION} from '../src/lib/hsk/sprout-course';
import {draftTask} from '../src/lib/hsk/draft-tasks';
import {allExercises,derive} from '../src/lib/study-engine';
import {grade,CONTENT_VERSION} from '../src/lib/course';
import {emptySnapshot,type Attempt} from '../src/lib/study-types';
import {translate} from '../src/lib/i18n/translate';
import {speechReading,speechSample} from '../src/lib/speech-reading';
import {alignReading} from '../src/lib/reading-alignment';
import {chineseSpeechText} from '../src/lib/chinese-reading';
import {sproutLesson,sproutCoverageWords} from '../src/lib/hsk/sprout-course-server';

const corpus=JSON.parse(fs.readFileSync('data/hsk-vocabulary.json','utf8')) as {id:string;level:number;hanzi:string}[];
const prior=new Set(corpus.filter(w=>w.level<3).map(w=>w.hanzi));
const cedict=JSON.parse(fs.readFileSync('data/cedict.json','utf8')) as {hanzi:string;traditional?:string}[];
const simplifiedHeads=new Set(cedict.flatMap(w=>[...w.hanzi]).filter(c=>/\p{Script=Han}/u.test(c)));
const strictTraditional=new Set<string>();
for(const w of cedict){
 if(!w.traditional||w.traditional===w.hanzi)continue;
 const s=[...w.hanzi],t=[...w.traditional];if(s.length!==t.length)continue;
 for(let i=0;i<t.length;i++)if(s[i]!==t[i]&&/\p{Script=Han}/u.test(t[i])&&!simplifiedHeads.has(t[i]))strictTraditional.add(t[i]);
}
const course=sproutCourses[3],m=course.manifest;
assert.equal(source.reviewStatus,'ai-draft-awaiting-teacher-review');
assert.equal(m.stages.length,4);
assert.equal(lessons.filter(l=>!l.review).length,16);assert.equal(lessons.filter(l=>l.review).length,4);
assert.equal(words.length,240);assert.equal(m.wordCount,240);assert.equal(course.exercises.length,592);assert.equal(course.tasks.length,40);
assert.equal(new Set(lessons.flatMap(l=>l.wordIds)).size,240);
assert.deepEqual(lessons.flatMap(l=>l.wordIds).sort(),m.coverage.map(c=>c.wordId).sort());
assert.ok(words.every(w=>!prior.has(w.hanzi)),'No HSK 1-2 forms in HSK 3 new-word lists');
for(let stage=1;stage<=4;stage++){
 assert.equal(lessons.filter(l=>l.stage===stage&&!l.review).length,4);
 assert.equal(lessons.find(l=>l.slug===`review-${stage}`)?.prerequisite,String(stage*4));
}
let shortest=Infinity,longest=0;
for(const l of lessons){
 const authored=source.lessons.find(x=>x.slug===l.slug)!;
 assert.deepEqual(l.lines.map(r=>({speaker:r.speaker,zh:r.zh,meaning:r.meaning})),authored.lines);
 assert.equal(l.lines.length,6);assert.equal(l.lines.filter(r=>r.speaker==='-').length,2);
 const text=chineseSpeechText(l.lines.map(r=>r.zh).join('\n')),reading=l.lines.map(r=>r.pinyin).join(' ');
 const length=[...text].filter(c=>/\p{Script=Han}/u.test(c)).length;shortest=Math.min(shortest,length);longest=Math.max(longest,length);
 assert.ok(length>=150&&length<=260,l.slug+': joined audio length '+length);
 assert.ok(speechSample(text,reading).reading,l.slug+': full-lesson reading');
 assert.equal(speechSample(text,reading).reading,l.lines.map(r=>speechReading(r.zh,r.pinyin)).join(' '),l.slug+': joined audio preserves line readings');
 for(const line of l.lines){
  assert.ok(speechReading(line.zh,line.pinyin),l.slug+': '+line.zh);
  assert.ok(alignReading(line.zh,line.pinyin),l.slug+': alignment '+line.zh);
  assert.ok(line.meaning.vi&&line.meaning.en);
  for(const ch of [...line.zh])assert.ok(!strictTraditional.has(ch),`${l.slug}: traditional char ${ch}`);
  const phones=speechReading(line.zh,line.pinyin)!.split(' ');
  for(const [phrase,expected] of Object.entries({'读书':'du2 shu1','只在':'zhi3 zai4','只听':'zhi3 ting1','耐心地':'nai4 xin1 de5','冷静地':'leng3 jing4 de5','箱子':'xiang1 zi5','大夫':'dai4 fu5','长城':'chang2 cheng2'})){
   const start=line.zh.indexOf(phrase);if(start<0)continue;
   const offset=[...line.zh.slice(0,start)].filter(c=>/\p{Script=Han}/u.test(c)).length;
   assert.equal(phones.slice(offset,offset+[...phrase].length).join(' '),expected,l.slug+': '+phrase);
  }
 }
 assert.ok(alignReading(l.grammar.example.zh,l.grammar.example.pinyin),l.slug+': grammar alignment');
 assert.ok(!/[đĐăĂâÂêÊôÔơƠưƯ\u1ea0-\u1ef9]/u.test(translate(l.grammar.pattern,'en')),l.slug+': English grammar pattern');
 assert.equal(l.exerciseIds.length,l.review?4:6);assert.equal(l.taskIds.length,2);
 const resolved=sproutLesson(l.slug,3)!;assert.deepEqual(resolved.words.map(w=>w.id),l.wordIds);
 assert.ok(resolved.words.every(w=>w.level===3&&!prior.has(w.hanzi)));
}
for(const c of m.coverage){const l=lessons.find(x=>x.slug===c.lesson)!,w=words.find(x=>x.id===c.wordId)!;assert.ok(l.lines[c.line].zh.includes(w.hanzi));}
for(const w of words){assert.ok(speechReading(w.hanzi,w.pinyin),w.hanzi+': lexical reading '+w.pinyin);assert.equal(translate(w.pinyin,'en'),w.pinyin,w.hanzi+': pinyin must not translate');assert.deepEqual(w.meaning,source.glossOverrides[w.id as keyof typeof source.glossOverrides]);}
for(const e of course.exercises){assert.equal(allExercises[e.id],e);assert.equal(grade(e,e.answer),true,e.id);assert.equal(grade(e,'__wrong__'),false);for(const accepted of e.accepted||[])assert.equal(grade(e,accepted),true);if(e.answerPolicy==='hanzi')assert.equal(grade(e,e.answer+'。'),true);if(e.options){assert.equal(new Set(e.options.map(o=>o.text)).size,e.options.length,e.id);assert.equal(new Set(e.options.map(o=>translate(o.text,'en'))).size,e.options.length,e.id+' English');}}
for(const task of course.tasks)assert.equal(draftTask(task.id)?.revision,SPROUT_HSK3_REVISION);
const attempt=(id:string,changes:Partial<Attempt>={}):Attempt=>({event_id:randomUUID(),exercise_id:id,answer:allExercises[id].answer,correct:1,hint:0,concept:allExercises[id].concept,skill:allExercises[id].skill,version:CONTENT_VERSION,created_at:new Date().toISOString(),...changes});
const ids=m.lessons.filter(l=>l.stage===1&&!l.review).flatMap(l=>[...l.exerciseIds,...l.vocabularyExerciseIds]);
const saved={...emptySnapshot,attempts:ids.map(id=>attempt(id))};
assert.equal(sproutProgress(saved,m).completed,4);assert.equal(sproutProgress(saved,m).next?.slug,'review-1');
assert.equal(sproutProgress(saved).completed,0,'HSK 3 results do not complete HSK 1');
assert.equal(sproutProgress(saved,sproutCourses[2].manifest).completed,0,'HSK 3 results do not complete HSK 2');
assert.equal(sproutProgress({...saved,attempts:ids.map(id=>attempt(id,{hint:1}))},m).completed,0);
assert.equal(derive(saved).xp,derive({...saved,attempts:[...saved.attempts,...ids.map(id=>attempt(id))]}).xp);
assert.equal(sproutCoverageWords(3).length,240);assert.equal(sproutLesson('17',3),undefined);assert.equal(sproutLesson('review-5',3),undefined);
console.log(JSON.stringify({lessons:16,checkpoints:4,stages:4,coreEntries:240,exercises:592,tasks:40,hanziRange:[shortest,longest],checks:'original HSK3 content, 0 HSK1-2 overlap, 0 Traditional, joined audio, polyphone alignment, English, grading, progress isolation'}));
