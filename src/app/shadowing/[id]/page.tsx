import {notFound} from 'next/navigation';
import {ShadowingStudio} from '@/components/study/ShadowingStudio';
import {ShadowingOnlineStudio} from '@/components/study/ShadowingOnlineStudio';
import {getShadowingLesson} from '@/lib/shadowing/catalog';
import {getShadowingTranscript} from '@/lib/server/shadowing-transcript';
import '../shadowing.css';

export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params,lesson=getShadowingLesson(id);
 if(!lesson)notFound();
 return lesson.source.kind==='youtube-embed'?<ShadowingOnlineStudio key={lesson.id} lesson={lesson} transcript={await getShadowingTranscript(id)}/>:<ShadowingStudio lesson={lesson}/>;
}
