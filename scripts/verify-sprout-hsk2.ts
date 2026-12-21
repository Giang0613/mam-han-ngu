import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import source from '../data/sprout-hsk2-authoring.json';
import lessons from '../src/lib/hsk/sprout-hsk2-course-lessons.json';
import words from '../src/lib/hsk/sprout-hsk2-course-words.json';
import {sproutCourses,sproutProgress,SPROUT_HSK2_REVISION} from '../src/lib/hsk/sprout-course';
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
const hsk1=new Set(corpus.filter(w=>w.level===1).map(w=>w.hanzi));
const hsk2=corpus.filter(w=>w.level===2),aliases:Record<string,string>=source.sourceAliases;
const expected=hsk2.filter(w=>!hsk1.has(w.hanzi)&&!aliases[w.id]).map(w=>w.id).sort();
const course=sproutCourses[2],m=course.manifest;
assert.equal(source.reviewStatus,'ai-draft-awaiting-teacher-review');
assert.equal(source.excludedHsk1Ids.length,24);assert.equal(Object.keys(aliases).length,2);
assert.equal(lessons.filter(l=>!l.review).length,48);assert.equal(lessons.filter(l=>l.review).length,8);
assert.equal(words.length,746);assert.equal(m.wordCount,746);assert.equal(course.exercises.length,1812);assert.equal(course.tasks.length,112);
assert.deepEqual(lessons.flatMap(l=>l.wordIds).sort(),expected);assert.deepEqual(m.coverage.map(c=>c.wordId).sort(),expected);
assert.equal(new Set(lessons.flatMap(l=>l.wordIds)).size,746);
assert.ok(words.every(w=>!hsk1.has(w.hanzi)),'No HSK 1 forms in any new-word list');
for(const [alias,id] of Object.entries(aliases)){assert.equal(hsk2.find(w=>w.id===alias)?.hanzi,hsk2.find(w=>w.id===id)?.hanzi);assert.ok(expected.includes(id));}
for(let stage=1;stage<=8;stage++){
 assert.equal(lessons.filter(l=>l.stage===stage&&!l.review).length,6);
 assert.equal(lessons.find(l=>l.slug===`review-${stage}`)?.prerequisite,String(stage*6));
}
let shortest=Infinity,longest=0;
for(const l of lessons){
 const authored=source.lessons.find(x=>x.slug===l.slug)!;
 assert.deepEqual(l.lines.map(r=>({speaker:r.speaker,zh:r.zh,meaning:r.meaning})),authored.lines);
 assert.equal(l.lines.length,6);assert.equal(l.lines.filter(r=>r.speaker==='-').length,2);
 const text=chineseSpeechText(l.lines.map(r=>r.zh).join('\n')),reading=l.lines.map(r=>r.pinyin).join(' ');
 const length=[...text].filter(c=>/\p{Script=Han}/u.test(c)).length;shortest=Math.min(shortest,length);longest=Math.max(longest,length);
 assert.ok(length>=150&&length<=256,l.slug+': joined audio length');
 assert.ok(speechSample(text,reading).reading,l.slug+': full-lesson reading');
 assert.equal(speechSample(text,reading).reading,l.lines.map(r=>speechReading(r.zh,r.pinyin)).join(' '),l.slug+': joined audio preserves line readings');
 for(const line of l.lines){assert.ok(speechReading(line.zh,line.pinyin),l.slug+': '+line.zh);assert.ok(alignReading(line.zh,line.pinyin),l.slug+': alignment '+line.zh);assert.ok(line.meaning.vi&&line.meaning.en);}
 // Review every occurrence, including HSK 1 words reused outside the target
 // vocabulary line. Structural alignment alone cannot catch a wrong tone.
 for(const line of [...l.lines,l.grammar.example]){
  const han=[...line.zh].filter(c=>/\p{Script=Han}/u.test(c)),phones=speechReading(line.zh,line.pinyin)!.split(' ');
  for(const [i,c] of han.entries()){
   if(c==='只')assert.equal(phones[i],han[i-1]==='一'?'zhi1':'zhi3',l.slug+': classifier versus adverb in '+line.zh);
   if(c==='得'){
    const after=han.slice(i+1).join(''),earned=han[i-1]==='取'||/^(第一名|出|到|读第二声)/.test(after);
    assert.equal(phones[i],earned?'de2':'de5',l.slug+': 得 in '+line.zh);
   }
  }
  for(const [phrase,expected] of Object.entries({'数量':'shu4 liang4','小组长':'xiao3 zu3 zhang3','还没收好':'hai2 mei2 shou1 hao3','小书为班级作品':'xiao3 shu1 wei2 ban1 ji2 zuo4 pin3'})){
   const start=line.zh.indexOf(phrase);if(start<0)continue;
   const offset=[...line.zh.slice(0,start)].filter(c=>/\p{Script=Han}/u.test(c)).length;
   assert.equal(phones.slice(offset,offset+[...phrase].length).join(' '),expected,l.slug+': '+phrase);
  }
 }
 assert.ok(alignReading(l.grammar.example.zh,l.grammar.example.pinyin),l.slug+': grammar alignment');
 assert.ok(!/[đĐăĂâÂêÊôÔơƠưƯ\u1ea0-\u1ef9]/u.test(translate(l.grammar.pattern,'en')),l.slug+': English grammar pattern');
 assert.equal(l.exerciseIds.length,l.review?4:6);assert.equal(l.taskIds.length,2);
 const resolved=sproutLesson(l.slug,2)!;assert.deepEqual(resolved.words.map(w=>w.id),l.wordIds);
 assert.ok(resolved.words.every(w=>w.level===2&&!hsk1.has(w.hanzi)));
 assert.ok(hsk1.size&&corpus.some(w=>w.level===1&&l.lines.some(r=>r.zh.includes(w.hanzi))),'HSK 1 words return in the text');
}
for(const c of m.coverage){const l=lessons.find(l=>l.slug===c.lesson)!,w=words.find(w=>w.id===c.wordId)!;assert.ok(l.lines[c.line].zh.includes(w.hanzi));
 const line=l.lines[c.line],start=[...line.zh.slice(0,line.zh.indexOf(w.hanzi))].filter(c=>/\p{Script=Han}/u.test(c)).length;
 if(['长','倒','得','头','实在','背','数','只','为'].includes(w.hanzi))assert.equal(speechReading(line.zh,line.pinyin)!.split(' ').slice(start,start+[...w.hanzi].length).join(' '),speechReading(w.hanzi,w.pinyin),w.hanzi+' '+c.wordId+' context');
}
for(const w of words){assert.ok(speechReading(w.hanzi,w.pinyin),w.hanzi+': lexical reading '+w.pinyin);assert.equal(translate(w.pinyin,'en'),w.pinyin,w.hanzi+': pinyin must not become a glossary translation');assert.deepEqual(w.meaning,source.glossOverrides[w.id as keyof typeof source.glossOverrides]);}
for(const e of course.exercises){assert.equal(allExercises[e.id],e);assert.equal(grade(e,e.answer),true,e.id);assert.equal(grade(e,'__wrong__'),false);for(const accepted of e.accepted||[])assert.equal(grade(e,accepted),true);if(e.answerPolicy==='hanzi')assert.equal(grade(e,e.answer+'。'),true);if(e.options){assert.equal(new Set(e.options.map(o=>o.text)).size,e.options.length,e.id);assert.equal(new Set(e.options.map(o=>translate(o.text,'en'))).size,e.options.length,e.id+' English');}}
for(const task of course.tasks)assert.equal(draftTask(task.id)?.revision,SPROUT_HSK2_REVISION);
const attempt=(id:string,changes:Partial<Attempt>={}):Attempt=>({event_id:randomUUID(),exercise_id:id,answer:allExercises[id].answer,correct:1,hint:0,concept:allExercises[id].concept,skill:allExercises[id].skill,version:CONTENT_VERSION,created_at:new Date().toISOString(),...changes});
const ids=m.lessons.filter(l=>l.stage===1&&!l.review).flatMap(l=>[...l.exerciseIds,...l.vocabularyExerciseIds]);
const saved={...emptySnapshot,attempts:ids.map(id=>attempt(id))};
assert.equal(sproutProgress(saved,m).completed,6);assert.equal(sproutProgress(saved,m).next?.slug,'review-1');
assert.equal(sproutProgress(saved).completed,0,'HSK 2 results do not complete HSK 1');
assert.equal(sproutProgress({...saved,attempts:ids.map(id=>attempt(id,{hint:1}))},m).completed,0);
assert.equal(sproutProgress({...saved,attempts:ids.map(id=>attempt(id,{version:'old'}))},m).completed,0);
assert.equal(derive(saved).xp,derive({...saved,attempts:[...saved.attempts,...ids.map(id=>attempt(id))]}).xp);
assert.equal(sproutCoverageWords(2).length,746);assert.equal(sproutLesson('49',2),undefined);assert.equal(sproutLesson('review-9',2),undefined);
console.log(JSON.stringify({lessons:48,checkpoints:8,newEntries:746,excludedHsk1:24,mergedDuplicates:2,exercises:1812,tasks:112,hanziRange:[shortest,longest],checks:'original content, lexical coverage, no HSK 1 in new lists, contextual polyphones, joined audio, English, grading, progress/revisions and legacy isolation'}));
