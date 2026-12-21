import {notFound} from 'next/navigation';
import {SproutCourseLesson} from '@/components/study/SproutCourse';
import type {SproutLevel} from '@/lib/hsk/sprout-course';
import {sproutLesson} from '@/lib/hsk/sprout-course-server';
export default async function Page({params,searchParams}:{params:Promise<{level:string;lesson:string}>;searchParams:Promise<{tab?:string}>}){
 const {level,lesson}=await params;if(!/^[1-6]$/.test(level))notFound();const n=Number(level) as SproutLevel;
 const data=sproutLesson(lesson,n);if(!data)notFound();
 return <SproutCourseLesson key={data.lesson.id} level={n} {...data} initialTab={(await searchParams).tab||'text'}/>;
}
