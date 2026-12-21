import {notFound} from 'next/navigation';
import {PassageClozePage} from '@/components/study/PassageCloze';
import {passageClozeByLevel,type PassageClozeLevel} from '@/lib/hsk/passage-cloze';
export default async function Page({params,searchParams}:{params:Promise<{level:string}>;searchParams:Promise<{passage?:string|string[]}>}){
 const {level}=await params;if(!/^[1-6]$/.test(level))notFound();
 const lvl=Number(level) as PassageClozeLevel,max=passageClozeByLevel[lvl].passages.length;
 const {passage}=await searchParams,n=typeof passage==='string'?Number(passage):1;
 return <PassageClozePage level={lvl} initialNumber={Number.isInteger(n)&&n>=1&&n<=max?n:1}/>;
}
