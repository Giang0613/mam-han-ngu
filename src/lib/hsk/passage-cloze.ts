import data from './passage-cloze-data.json';
import hsk2Data from './passage-cloze-hsk2-data.json';
import hsk3Data from './passage-cloze-hsk3-data.json';
import hsk4Data from './passage-cloze-hsk4-data.json';
import hsk5Data from './passage-cloze-hsk5-data.json';
import hsk6Data from './passage-cloze-hsk6-data.json';
import words from './sprout-course-words.json';
import hsk2Words from './sprout-hsk2-course-words.json';
import hsk3Words from './sprout-hsk3-course-words.json';
import hsk4Words from './sprout-hsk4-course-words.json';
import hsk5Words from './sprout-hsk5-course-words.json';
import hsk6Words from './sprout-hsk6-course-words.json';
import {CONTENT_VERSION,type Exercise} from '../course';
import type {Snapshot} from '../study-types';

export type PassageClozeLevel=1|2|3|4|5|6;
export const passageCloze=data;
export const passageClozeHsk2=hsk2Data;
export const passageClozeHsk3=hsk3Data;
export const passageClozeHsk4=hsk4Data;
export const passageClozeHsk5=hsk5Data;
export const passageClozeHsk6=hsk6Data;
export const passageClozeByLevel={1:data,2:hsk2Data,3:hsk3Data,4:hsk4Data,5:hsk5Data,6:hsk6Data} as const;
export type ClozePassage=typeof data.passages[number];
export const passageWords=Object.fromEntries([...words,...hsk2Words,...hsk3Words,...hsk4Words,...hsk5Words,...hsk6Words].map(w=>[w.id,{...w,pinyin:w.pinyin.replace(/\s+/g,' ').trim()}]));
export const passageGapId=(p:ClozePassage,index:number)=>`${p.id}-gap-${index+1}`;
export function passageParts(text:string):({text:string}|{gap:number})[]{
 return text.split(/(\{\{\d+\}\})/g).filter(Boolean).map(text=>{
  const match=/^\{\{(\d+)\}\}$/.exec(text);
  return match?{gap:Number(match[1])-1}:{text};
 });
}
export function completePassage(p:ClozePassage){return p.text.replace(/\{\{(\d+)\}\}/g,(_,n)=>passageWords[p.blanks[Number(n)-1].wordId].hanzi);}
const prompt=(p:ClozePassage,index:number)=>({vi:`Điền từ cho ô ${index+1} trong đoạn “${p.title.vi}”.`,en:`Fill blank ${index+1} in “${p.title.en}”.`});
const explanation=(wordId:string)=>{const w=passageWords[wordId];return {vi:`Đáp án tham khảo: ${w.hanzi} (${w.pinyin}) — ${w.meaning.vi}.`,en:`Reference answer: ${w.hanzi} (${w.pinyin}) — ${w.meaning.en}.`};};
function buildExercises(passages:ClozePassage[]):Exercise[]{
 return passages.flatMap(p=>p.blanks.map((gap,i)=>({
  id:passageGapId(p,i),lessonId:p.id,kind:'typing',skill:'reading',concept:p.id,
  prompt:prompt(p,i).vi,passage:p.text.replace(/\{\{(\d+)\}\}/g,'($1) _____'),layout:'paragraph',
  answer:passageWords[gap.wordId].hanzi,answerPolicy:'hanzi',accepted:gap.accepted,explanation:explanation(gap.wordId).vi,
 })));
}
export const passageClozeExercises:Exercise[]=buildExercises(data.passages);
export const passageClozeHsk2Exercises:Exercise[]=buildExercises(hsk2Data.passages);
export const passageClozeHsk3Exercises:Exercise[]=buildExercises(hsk3Data.passages);
export const passageClozeHsk4Exercises:Exercise[]=buildExercises(hsk4Data.passages);
export const passageClozeHsk5Exercises:Exercise[]=buildExercises(hsk5Data.passages);
export const passageClozeHsk6Exercises:Exercise[]=buildExercises(hsk6Data.passages);
export const passageClozeExercisesByLevel={1:passageClozeExercises,2:passageClozeHsk2Exercises,3:passageClozeHsk3Exercises,4:passageClozeHsk4Exercises,5:passageClozeHsk5Exercises,6:passageClozeHsk6Exercises} as const;
export const allPassageClozeExercises:Exercise[]=[...passageClozeExercises,...passageClozeHsk2Exercises,...passageClozeHsk3Exercises,...passageClozeHsk4Exercises,...passageClozeHsk5Exercises,...passageClozeHsk6Exercises];
export const passageClozeEnglish:Record<string,string>=Object.fromEntries([...data.passages,...hsk2Data.passages,...hsk3Data.passages,...hsk4Data.passages,...hsk5Data.passages,...hsk6Data.passages].flatMap(p=>[
 [p.title.vi,p.title.en],...p.blanks.flatMap((gap,i)=>{const q=prompt(p,i),e=explanation(gap.wordId);return [[q.vi,q.en],[e.vi,e.en]];})
]));
const knownByLevel={
 1:new Set(passageClozeExercises.map(e=>e.id)),
 2:new Set(passageClozeHsk2Exercises.map(e=>e.id)),
 3:new Set(passageClozeHsk3Exercises.map(e=>e.id)),
 4:new Set(passageClozeHsk4Exercises.map(e=>e.id)),
 5:new Set(passageClozeHsk5Exercises.map(e=>e.id)),
 6:new Set(passageClozeHsk6Exercises.map(e=>e.id)),
} as const;
export function passageClozeProgress(snapshot:Snapshot,ignored:ReadonlySet<string>=new Set(),level:PassageClozeLevel=1){
 const known=knownByLevel[level],passages=passageClozeByLevel[level].passages;
 const valid=snapshot.attempts.filter(a=>a.version===CONTENT_VERSION&&known.has(a.exercise_id)&&!ignored.has(a.event_id));
 const latest=new Map(valid.map(a=>[a.exercise_id,a]));
 const passed=new Set(valid.filter(a=>a.correct&&!a.hint).map(a=>a.exercise_id));
 const completed=passages.filter(p=>p.blanks.every((_,i)=>passed.has(passageGapId(p,i)))).length;
 return {latest,passed,completed};
}
