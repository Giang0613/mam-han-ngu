import lessons from './sprout-course-lessons.json';
import hsk2Lessons from './sprout-hsk2-course-lessons.json';
import hsk2Words from './sprout-hsk2-course-words.json';
import hsk3Lessons from './sprout-hsk3-course-lessons.json';
import hsk3Words from './sprout-hsk3-course-words.json';
import hsk4Lessons from './sprout-hsk4-course-lessons.json';
import hsk4Words from './sprout-hsk4-course-words.json';
import hsk5Lessons from './sprout-hsk5-course-lessons.json';
import hsk5Words from './sprout-hsk5-course-words.json';
import hsk6Lessons from './sprout-hsk6-course-lessons.json';
import hsk6Words from './sprout-hsk6-course-words.json';
import {sproutCourses,type SproutLevel} from './sprout-course';
import {vocabularyCorpus} from './vocabulary-server';
import type {DictionaryEntry} from '../dictionary-server';
import courseWords from './sprout-course-words.json';

const lessonByLevel={1:lessons,2:hsk2Lessons,3:hsk3Lessons,4:hsk4Lessons,5:hsk5Lessons,6:hsk6Lessons} as const;
const lexiconByLevel={1:courseWords,2:hsk2Words,3:hsk3Words,4:hsk4Words,5:hsk5Words,6:hsk6Words} as const;

export function sproutLesson(slug:string,level:SproutLevel=1){
 const course=sproutCourses[level],lexicon=lexiconByLevel[level];
 const lesson=lessonByLevel[level].find(l=>l.slug===slug);if(!lesson)return;
 const words=lesson.wordIds.map(id=>{
  const original=vocabularyCorpus().byId.get(id)!;
  const entry=lexicon.find(w=>w.id===id)!,gloss=entry.meaning;
  const context=course.manifest.coverage.find(c=>c.wordId===id)!;
  const line=lesson.lines[context.line];
  return {...original,pinyin:entry.pinyin,meaning:gloss.vi,meaningEn:gloss.en,
   senses:[{meaning:gloss.vi,example:line.zh,examplePinyin:line.pinyin,exampleMeaning:line.meaning.vi}]} satisfies DictionaryEntry;
 });
 const exercises=course.exercises.filter(e=>e.lessonId===lesson.id);
 return {lesson,words,exercises,tasks:course.tasks.filter(t=>lesson.taskIds.includes(t.id))};
}
export function sproutCoverageWords(level:SproutLevel=1){const lexicon=lexiconByLevel[level];return sproutCourses[level].manifest.coverage.map(c=>{
 return {...c,meaning:lexicon.find(w=>w.id===c.wordId)!.meaning};
});}
