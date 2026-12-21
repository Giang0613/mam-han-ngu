import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pinyin,customPinyin} from 'pinyin-pro';
import hsk1Source from '../data/sprout-course-authoring.json';
import type {VocabularyEntry} from '../src/lib/hsk/vocabulary-types';
import type {Exercise} from '../src/lib/course';
import type {HskTask} from '../src/lib/hsk/catalog';
import existingUi from '../src/lib/i18n/ui.en.json';
import existingOverrides from '../src/lib/i18n/overrides.en.json';
import existingReviewed from '../src/lib/i18n/reviewed.en.json';

// Authoring input is independent of the withdrawn textbook. Only lexical IDs
// and meanings are read from the retained vocabulary list.
const levelArg=process.argv.find(a=>/^--level=[1-6]$/.test(a));
const level=levelArg?Number(levelArg.split('=')[1]):1;
const source=level===1?hsk1Source:JSON.parse(fs.readFileSync(`data/sprout-hsk${level}-authoring.json`,'utf8')) as typeof hsk1Source;
const extra=source as typeof source&{pronunciationOverrides?:Record<string,string>;sourceAliases?:Record<string,string>;excludedHsk1Ids?:string[]};
const stem=level===1?'sprout-course':`sprout-hsk${level}-course`;
const words:VocabularyEntry[]=JSON.parse(fs.readFileSync('data/hsk-vocabulary.json','utf8'));
const priorForms=new Set(words.filter(w=>w.level<level).map(w=>w.hanzi));
const selectedIds=level>=3?new Set(source.lessons.flatMap(l=>l.wordIds)):null;
const byId=new Map(words.filter(w=>w.level===level&&(level===1||(!priorForms.has(w.hanzi)&&!extra.sourceAliases?.[w.id]&&(!selectedIds||selectedIds.has(w.id))))).map(w=>[w.id,{...w,pinyin:extra.pronunciationOverrides?.[w.id]||w.pinyin}]));
const targetCount=level===1?499:level===2?746:selectedIds!.size;
const english:Record<string,string>={};
// Compile-time phrase overrides never change the app's global speech lexicon.
// Ambiguous single characters must retain their context-specific readings.
assert.ok(Object.keys(source.phraseReadings).every(s=>[...s].length>1));
const lexicalPhrases:Record<string,string>={};
for(const w of byId.values()){
 if(!/^\p{Script=Han}{2,}$/u.test(w.hanzi)||['地方','东西'].includes(w.hanzi))continue;
 const parts=pinyin(w.hanzi,{type:'array',toneSandhi:false}),compact=w.pinyin.normalize('NFC').replace(/[\s']/g,'').toLowerCase();
 if(parts.reduce((n,p)=>n+p.length,0)!==compact.length)continue;
 let offset=0;lexicalPhrases[w.hanzi]=parts.map(p=>{const value=compact.slice(offset,offset+p.length);offset+=p.length;return value}).join(' ');
}
customPinyin(lexicalPhrases);
customPinyin(source.phraseReadings);
const bilingual=(v:{vi:string;en:string})=>{english[v.vi.replace(/\s+/g,' ').trim()]=v.en;return v.vi;};
const reading=(s:string)=>pinyin(s,{toneSandhi:false}).replace(/\s+([，。！？、；：…“”‘’（）])/g,'$1');
const glossOverrides:Record<string,{vi:string;en:string}>=source.glossOverrides;
assert.equal(Object.keys(glossOverrides).length,targetCount,'Every target needs an explicit bilingual course gloss');
const lexicon=[...byId.values()].map(w=>({id:w.id,hanzi:w.hanzi,pinyin:w.pinyin,meaning:glossOverrides[w.id]}));
for(const w of lexicon){assert.ok(w.meaning?.vi&&w.meaning?.en,w.id);assert.ok(!/[\u00c0-\u024f\u1e00-\u1eff]/u.test(w.meaning.en),`Missing English gloss: ${w.hanzi} ${w.meaning.en}`);}
const lexiconById=new Map(lexicon.map(w=>[w.id,w]));
const bank:Exercise[]=[],tasks:HskTask[]=[];
const coverage:{wordId:string;hanzi:string;pinyin:string;lesson:string;line:number}[]=[];
const overrides:Record<string,number>={'de':3,'dì':6,'gān':0,'gàn':0,'hái':3,'huán':4};
const normalized=(s:string)=>s.replace(/[\s\p{P}]/gu,'');
const lessons=source.lessons.map(l=>{
 const id=`sprout-hsk${level}-v1-${l.slug.padStart(2,'0')}`;
 const lines=l.lines.map(r=>({...r,pinyin:reading(r.zh)}));
 assert.ok(lines.length>=6,id);assert.ok(lines.some(r=>r.speaker==='-'),id);
 bilingual(l.title);bilingual(l.goal);bilingual(l.speaking);bilingual(l.writing);
 for(const r of lines){assert.ok(r.zh&&r.meaning.vi&&r.meaning.en,id);bilingual(r.meaning);}
 for(const v of [l.grammar.title,l.grammar.explanation,l.grammar.example.meaning,l.grammar.mistake,l.cloze.explanation])bilingual(v);
 const exerciseIds:string[]=[];
 function add(key:string,e:Omit<Exercise,'id'|'lessonId'|'concept'>){const exercise={...e,id:`${id}-${key}`,lessonId:id,concept:id};bank.push(exercise);exerciseIds.push(exercise.id);}
 for(const [i,q] of l.questions.entries()){
  assert.ok(lines[q.evidence],`${id}: evidence`);assert.equal(new Set(q.options).size,3,id);
  add(`read-${i+1}`,{kind:'choice',skill:'reading',prompt:bilingual(q.prompt),passage:lines.map(r=>r.zh).join('\n'),passagePinyin:lines.map(r=>r.pinyin).join('\n'),layout:'paragraph',options:q.options.map((text,i)=>({id:`a${i}`,text})),answer:'a0',answerPolicy:'option-id',explanation:bilingual({vi:`Bằng chứng: ${lines[q.evidence].zh} ${lines[q.evidence].meaning.vi}`,en:`Evidence: ${lines[q.evidence].zh} ${lines[q.evidence].meaning.en}`})});
 }
 const selected=lines[l.questions[0].evidence],alternatives=[selected,...lines.filter(r=>r.meaning.vi!==selected.meaning.vi)].slice(0,3);
 assert.equal(alternatives.length,3,id);
 add('listen',{kind:'listening',skill:'listening',prompt:bilingual({vi:'Nghe một câu trong bài khóa và chọn đúng ý.',en:'Listen to a sentence from the lesson and choose its meaning.'}),zh:selected.zh,pinyin:selected.pinyin,options:alternatives.map((r,i)=>({id:`a${i}`,text:bilingual(r.meaning)})),answer:'a0',answerPolicy:'option-id',explanation:bilingual({vi:`Bạn vừa nghe: ${selected.zh} ${selected.meaning.vi}`,en:`You heard: ${selected.zh} ${selected.meaning.en}`})});
 assert.ok(l.cloze.zh.includes('___'),id);
 add('cloze',{kind:'choice',skill:'grammar',prompt:bilingual({vi:'Chọn từ hoàn thành câu theo ngữ cảnh của bài.',en:'Choose the word that completes the sentence in this lesson context.'}),zh:l.cloze.zh,options:[l.cloze.answer,...l.cloze.distractors].map((text,i)=>({id:`a${i}`,text})),answer:'a0',answerPolicy:'option-id',explanation:bilingual(l.cloze.explanation)});
 if(!l.review){
  add('order',{kind:'order',skill:'grammar',prompt:bilingual({vi:`Sắp câu theo nghĩa: ${l.grammar.example.meaning.vi}`,en:`Build the sentence: ${l.grammar.example.meaning.en}`}),tokens:l.grammar.tokens,answer:l.grammar.tokens.join(''),accepted:l.grammar.accepted,answerPolicy:'hanzi',explanation:bilingual({vi:`${l.grammar.example.zh} ${l.grammar.explanation.vi}`,en:`${l.grammar.example.zh} ${l.grammar.explanation.en}`})});
  assert.equal(normalized(l.grammar.example.zh),normalized(l.grammar.tokens.join('')),`${id}: order model`);
  const start=[...l.cloze.zh.split('___')[0]].filter(c=>/\p{Script=Han}/u.test(c)).length;
  const missingReading=pinyin(l.cloze.zh.replace('___',l.cloze.answer),{type:'array',toneSandhi:false,nonZh:'removed'}).slice(start,start+[...l.cloze.answer].length).join(' ');
  add('type',{kind:'typing',skill:'writing',prompt:bilingual({vi:`Viết từ có pinyin “${missingReading}” để hoàn thành mẫu: ${l.cloze.zh}`,en:`Type the word pronounced “${missingReading}” to complete: ${l.cloze.zh}`}),hintText:l.cloze.answer,answer:l.cloze.answer,answerPolicy:'hanzi',explanation:bilingual(l.cloze.explanation)});
 }
 for(const wordId of l.wordIds){
  const w=byId.get(wordId);assert.ok(w,wordId);
  const poly=['地','干','还'].includes(w.hanzi);
  const contextLines:Record<string,number>=source.contextLines;
  const index=contextLines[wordId]??(poly?overrides[w.pinyin]:lines.findIndex(r=>r.zh.includes(w.hanzi)));
  assert.ok(index>=0&&lines[index]?.zh.includes(w.hanzi),`${id}: missing ${w.hanzi}`);
  coverage.push({wordId,hanzi:w.hanzi,pinyin:w.pinyin,lesson:l.slug,line:index});
 }
 const taskIds:string[]=[];
 for(const kind of ['speaking','writing'] as const){
  const prompt=kind==='speaking'?l.speaking:l.writing;
  const title=bilingual({vi:`${kind==='speaking'?'Nói':'Viết'} · ${l.title.vi}`,en:`${kind==='speaking'?'Speaking':'Writing'} · ${l.title.en}`});
  const model=lines.filter(r=>r.speaker==='-').map(r=>r.zh).join(' ');
  const checklist=[{vi:'Đủ yêu cầu về người, nơi chốn và thời gian.',en:'Include the required people, places, and times.'},{vi:'Dùng từ mới trong câu, đọc đúng từ nhiều âm.',en:'Use new words in sentences and check polyphonic readings.'},{vi:'Tự nghe/đọc lại, chỉ ra một chỗ cần sửa.',en:'Replay or reread your work and identify one improvement.'}].map(bilingual);
  const minWriting:Record<number,[number,number]>={1:[20,40],2:[60,80],3:[80,100],4:[100,120],5:[120,160],6:[150,200]};
  const [regMin,revMin]=minWriting[level];
  const t={id:`${id}-${kind}`,kind,title,prompt:bilingual(prompt),model,minimum:kind==='writing'?(l.review?revMin:regMin):0,checklist};
  tasks.push(t);taskIds.push(t.id);
 }
 const vocabularyExerciseIds:string[]=[];
 const pool=l.wordIds.map(wordId=>lexiconById.get(wordId)!);
 for(const w of pool){
  // Every distractor must have distinct spelling and distinct contextual glosses
  // in BOTH locales. Source IDs stay stable, but course attempts are independent.
  const choices=[w];
  for(const x of [...pool,...lexicon]){
   const overlaps=choices.some(c=>source.confusableGroups.some(group=>group.includes(c.hanzi)&&group.includes(x.hanzi)));
   if(!overlaps&&choices.every(c=>c.hanzi!==x.hanzi&&c.meaning.vi!==x.meaning.vi&&c.meaning.en!==x.meaning.en))choices.push(x);
   if(choices.length===4)break;
  }
  assert.equal(choices.length,4,w.id);
  for(const direction of ['m','r']){
   const eid=`${id}-word-${w.id}-${direction}`,meaning=direction==='m';
   const example=lines[coverage.find(c=>c.wordId===w.id)!.line];
   bank.push({id:eid,lessonId:id,concept:w.id,kind:'choice',skill:'vocabulary',prompt:meaning?bilingual({vi:'Chọn nghĩa của từ theo cách dùng trong bài.',en:'Choose the word’s meaning as used in this lesson.'}):bilingual({vi:`Chọn từ trong bài có nghĩa: ${w.meaning.vi}`,en:`Choose the lesson word meaning: ${w.meaning.en}`}),...(meaning?{zh:w.hanzi,pinyin:w.pinyin}:{}),options:choices.map(x=>({id:x.id,text:meaning?bilingual(x.meaning):x.hanzi,...(!meaning?{pinyin:x.pinyin}:{})})),answer:w.id,answerPolicy:'option-id',explanation:bilingual({vi:`${w.hanzi} (${w.pinyin}): ${w.meaning.vi}. Trong bài: ${example.zh}`,en:`${w.hanzi} (${w.pinyin}): ${w.meaning.en}. Lesson example: ${example.zh}`})});
   vocabularyExerciseIds.push(eid);
  }
 }
 return {...l,number:l.number??null,grammar:{...l.grammar,example:{...l.grammar.example,pinyin:reading(l.grammar.example.zh)}},id,prerequisite:l.review?source.lessons.filter(x=>x.stage===l.stage&&!x.review).at(-1)!.slug:l.number!>1?String(l.number!-1):null,lines,exerciseIds,vocabularyExerciseIds,taskIds};
});
assert.equal(byId.size,targetCount);assert.equal(coverage.length,targetCount);assert.equal(new Set(coverage.map(x=>x.wordId)).size,targetCount);
assert.deepEqual([...byId.keys()].sort(),coverage.map(x=>x.wordId).sort());
assert.equal(new Set(bank.map(e=>e.id)).size,bank.length);
assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length);
const summary=lessons.map(({id,slug,number,stage,review,title,goal,wordIds,exerciseIds,vocabularyExerciseIds,prerequisite})=>({id,slug,number,stage,review,title,goal,wordIds,exerciseIds,vocabularyExerciseIds,prerequisite}));
const manifest={revision:source.revision,reviewStatus:source.reviewStatus,alignment:source.alignment,stages:source.stages,lessons:summary,coverage,wordCount:coverage.length,...(level>=2?{level}:{}),...(extra.sourceAliases?{sourceAliases:extra.sourceAliases}:{}),...(extra.excludedHsk1Ids?{excludedHsk1Ids:extra.excludedHsk1Ids}:{})};
const write=(file:string,data:unknown)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
write(`src/lib/hsk/${stem}-lessons.json`,lessons);
write(`src/lib/hsk/${stem}-manifest.json`,manifest);
write(`src/lib/hsk/${stem}-exercises.json`,bank);
write(`src/lib/hsk/${stem}-tasks.json`,tasks);
write(`src/lib/hsk/${stem}-helpers.json`,source.helpers.map(w=>({...w,pinyin:reading(w.zh)})));
write(`src/lib/hsk/${stem}-words.json`,lexicon);
// Keep hand-authored UI labels in a separate input, never in generated output.
const ui=JSON.parse(fs.readFileSync('data/sprout-course-ui.en.json','utf8'));
// A vocabulary gloss such as "Khó" must not replace a reviewed global UI
// label. Keep existing authored/UI wording and add only course-specific keys.
const protectedLabels:Record<string,string>={...existingUi,...existingOverrides,...existingReviewed};
const courseEnglish=Object.fromEntries(Object.entries(english).filter(([key])=>!Object.hasOwn(protectedLabels,key)));
write(`src/lib/i18n/${stem}.en.json`,{...courseEnglish,...ui});
console.log(JSON.stringify({level,lessons:lessons.filter(l=>!l.review).length,reviews:lessons.filter(l=>l.review).length,targetWords:coverage.length,totalExercises:bank.length,tasks:tasks.length}));
