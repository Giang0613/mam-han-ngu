import {sqlite} from '@/db';
import {getProfile,handleError} from '@/lib/study-server';
import {checkOrigin,reserveVoiceTranscription} from '@/lib/server/study-guards';
import {readVoiceBody,transcribeVoice} from '@/lib/server/voice-transcription';
export const runtime='nodejs';
export async function POST(req:Request){try{
 checkOrigin(req);const profile=await getProfile(),body=await readVoiceBody(req);
 const text=await transcribeVoice(body,req.signal,()=>reserveVoiceTranscription(sqlite,profile));
 // Recognized learner text must not pass through display-string translation.
 return Response.json({text,language:'zh'},{headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
}catch(error){return handleError(error);}}
