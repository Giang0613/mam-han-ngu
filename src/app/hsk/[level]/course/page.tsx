import {notFound} from 'next/navigation';
import {SproutCourseOverview} from '@/components/study/SproutCourse';
import type {SproutLevel} from '@/lib/hsk/sprout-course';
import {sproutCoverageWords} from '@/lib/hsk/sprout-course-server';
export default async function Page({params}:{params:Promise<{level:string}>}){
 const {level}=await params;if(!/^[1-6]$/.test(level))notFound();const n=Number(level) as SproutLevel;
 return <SproutCourseOverview level={n} words={sproutCoverageWords(n)}/>;
}
