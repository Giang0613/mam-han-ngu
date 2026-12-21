import {ShadowingLibrary} from '@/components/study/ShadowingLibrary';
import {shadowingSummaries} from '@/lib/shadowing/catalog';
import {getShadowingTranscript} from '@/lib/server/shadowing-transcript';
import './library.css';

export default async function Page(){
 const lessons=await Promise.all(shadowingSummaries.map(async lesson=>lesson.online?{...lesson,cueCount:(await getShadowingTranscript(lesson.id))?.cues.length??0}:lesson));
 return <ShadowingLibrary lessons={lessons}/>;
}
