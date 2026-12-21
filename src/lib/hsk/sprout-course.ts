import manifest from './sprout-course-manifest.json';
import exerciseData from './sprout-course-exercises.json';
import taskData from './sprout-course-tasks.json';
import type lessonData from './sprout-course-lessons.json';
import hsk2Manifest from './sprout-hsk2-course-manifest.json';
import hsk2Exercises from './sprout-hsk2-course-exercises.json';
import hsk2Tasks from './sprout-hsk2-course-tasks.json';
import hsk3Manifest from './sprout-hsk3-course-manifest.json';
import hsk3Exercises from './sprout-hsk3-course-exercises.json';
import hsk3Tasks from './sprout-hsk3-course-tasks.json';
import hsk4Manifest from './sprout-hsk4-course-manifest.json';
import hsk4Exercises from './sprout-hsk4-course-exercises.json';
import hsk4Tasks from './sprout-hsk4-course-tasks.json';
import hsk5Manifest from './sprout-hsk5-course-manifest.json';
import hsk5Exercises from './sprout-hsk5-course-exercises.json';
import hsk5Tasks from './sprout-hsk5-course-tasks.json';
import hsk6Manifest from './sprout-hsk6-course-manifest.json';
import hsk6Exercises from './sprout-hsk6-course-exercises.json';
import hsk6Tasks from './sprout-hsk6-course-tasks.json';
import {CONTENT_VERSION,type Exercise} from '../course';
import type {Snapshot} from '../study-types';
import type {HskTask} from './catalog';

export type SproutLevel=1|2|3|4|5|6;
export const sproutCourse=manifest;
export const SPROUT_REVISION=manifest.revision;
export const sproutExercises=exerciseData as Exercise[];
export const sproutTasks=taskData as HskTask[];
export const SPROUT_HSK2_REVISION=hsk2Manifest.revision;
export const SPROUT_HSK3_REVISION=hsk3Manifest.revision;
export const SPROUT_HSK4_REVISION=hsk4Manifest.revision;
export const SPROUT_HSK5_REVISION=hsk5Manifest.revision;
export const SPROUT_HSK6_REVISION=hsk6Manifest.revision;
export const sproutCourses={
 1:{level:1,manifest:sproutCourse,revision:SPROUT_REVISION,exercises:sproutExercises,tasks:sproutTasks},
 2:{level:2,manifest:hsk2Manifest,revision:SPROUT_HSK2_REVISION,exercises:hsk2Exercises as Exercise[],tasks:hsk2Tasks as HskTask[]},
 3:{level:3,manifest:hsk3Manifest,revision:SPROUT_HSK3_REVISION,exercises:hsk3Exercises as Exercise[],tasks:hsk3Tasks as HskTask[]},
 4:{level:4,manifest:hsk4Manifest,revision:SPROUT_HSK4_REVISION,exercises:hsk4Exercises as Exercise[],tasks:hsk4Tasks as HskTask[]},
 5:{level:5,manifest:hsk5Manifest,revision:SPROUT_HSK5_REVISION,exercises:hsk5Exercises as Exercise[],tasks:hsk5Tasks as HskTask[]},
 6:{level:6,manifest:hsk6Manifest,revision:SPROUT_HSK6_REVISION,exercises:hsk6Exercises as Exercise[],tasks:hsk6Tasks as HskTask[]},
} as const;
export type SproutLesson=typeof lessonData[number];
export type Bilingual={vi:string;en:string};
export function sproutProgress(data:Snapshot,course=manifest){
 const valid=data.attempts.filter(a=>a.version===CONTENT_VERSION);
 const answered=new Set(valid.map(a=>a.exercise_id));
 const passed=new Set(valid.filter(a=>a.correct&&!a.hint).map(a=>a.exercise_id));
 const lessons=course.lessons.map(l=>{
  const ids=[...l.exerciseIds,...l.vocabularyExerciseIds];
  const done=ids.filter(id=>passed.has(id)).length;
  return {...l,total:ids.length,done,complete:done===ids.length};
 });
 // Reviews follow their stage rather than appearing after all regular lessons.
 const ordered=course.stages.flatMap(s=>lessons.filter(l=>l.stage===s.id));
 return {answered,passed,lessons,next:ordered.find(l=>!l.complete),completed:lessons.filter(l=>!l.review&&l.complete).length};
}
