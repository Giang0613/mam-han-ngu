import {FlashcardsPage} from '@/components/study/Flashcards';
import '../flashcards.css';

export default async function Page({searchParams}:{searchParams:Promise<{level?:string|string[];topic?:string|string[];study?:string|string[]}>}){
 const params=await searchParams;
 const level=typeof params.level==='string'&&/^(?:all|[1-9])$/.test(params.level)?params.level:undefined;
 const topic=typeof params.topic==='string'&&/^[a-z-]{1,40}$/.test(params.topic)?params.topic:undefined;
 const mode=params.study==='random'?'random':'sequential';
 return <FlashcardsPage mode={mode} selection={level||topic?{level:level||'all',topic}:undefined}/>;
}
