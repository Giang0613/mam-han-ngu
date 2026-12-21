import {open} from 'node:fs/promises';
import path from 'node:path';
import {getShadowingLesson} from '@/lib/shadowing/catalog';
import {parseShadowingTranscript,type ShadowingTranscript} from '@/lib/shadowing-transcript';

export async function getShadowingTranscript(id:string):Promise<ShadowingTranscript|null>{
 const lesson=getShadowingLesson(id);
 if(!lesson||lesson.source.kind!=='youtube-embed'||!/^[a-z0-9-]+$/.test(id))return null;
 try{
  const file=await open(path.join(process.cwd(),'storage','shadowing-transcripts',`${id}.json`),'r');
  try{
   if((await file.stat()).size>2*1024*1024)return null;
   return parseShadowingTranscript(JSON.parse(await file.readFile('utf8')),lesson);
  }finally{await file.close();}
 }catch{return null;} // Missing or invalid drafts must not break the video player.
}
