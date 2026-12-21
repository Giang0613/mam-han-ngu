import {z} from 'zod';
import type {ShadowingCue,ShadowingLesson} from './shadowing';

const text=z.string().trim().max(1200);
const transcriptSchema=z.object({
 lessonId:z.string(),videoId:z.string(),method:z.enum(['publisher','asr']),
 translation:z.literal('machine'),review:z.literal('draft'),created:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
 cues:z.array(z.object({id:z.string().max(100),start:z.number().finite().nonnegative(),end:z.number().finite(),zh:text.min(1),py:text.min(1),vi:text.min(1),en:text.min(1)})).min(1).max(3000),
});
export type ShadowingTranscript={method:'publisher'|'asr';created:string;cues:ShadowingCue[]};

// Only the matching, checked catalog video may use this private study sidecar.
export function parseShadowingTranscript(value:unknown,lesson:ShadowingLesson):ShadowingTranscript|null{
 const result=transcriptSchema.safeParse(value);
 if(!result.success||lesson.source.kind!=='youtube-embed')return null;
 const data=result.data;
 if(data.lessonId!==lesson.id||data.videoId!==lesson.youtubeId)return null;
 let previousEnd=0;const ids=new Set<string>();
 for(const cue of data.cues){
  if(cue.start<previousEnd||cue.end<=cue.start||cue.end>lesson.duration||ids.has(cue.id))return null;
  previousEnd=cue.end;ids.add(cue.id);
 }
 return {method:data.method,created:data.created,cues:data.cues};
}
