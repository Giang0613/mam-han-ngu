import weather from './weather.json';
import added from './lessons.json';
import originals from './originals.json';
import online from './online.json';
import {shadowingSummary,type ShadowingLesson} from '../shadowing';

export const shadowingLessons=[...online,...originals,...added,weather] as ShadowingLesson[];
export const shadowingSummaries=shadowingLessons.map(shadowingSummary);
export function getShadowingLesson(id:string){return shadowingLessons.find(lesson=>lesson.id===id);}
