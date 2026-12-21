import {notFound,redirect} from 'next/navigation';
import {getProfile,StudyError} from '@/lib/study-server';
import {importedLesson,importedPreview} from '@/lib/server/shadowing-imports';
import {ShadowingOnlineStudio} from '@/components/study/ShadowingOnlineStudio';
import {ShadowingStudio} from '@/components/study/ShadowingStudio';
import '../../shadowing.css';
export default async function Page({params}:{params:Promise<{id:string}>}){
 let profile:string;try{profile=await getProfile();}catch(error){if(error instanceof StudyError&&error.status===401)redirect('/shadowing');throw error;}
 const {id}=await params,result=await importedLesson(profile,id);
 if(!result){const preview=await importedPreview(profile,id);if(!preview)notFound();return <ShadowingOnlineStudio key={id} lesson={preview.lesson} transcript={null} importJob={preview.job}/>;}
 return result.lesson.youtubeId?<ShadowingOnlineStudio key={id} lesson={result.lesson} transcript={result.transcript}/>:<ShadowingStudio lesson={result.lesson}/>;
}
