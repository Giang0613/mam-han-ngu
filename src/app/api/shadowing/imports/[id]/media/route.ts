import {open,stat} from 'node:fs/promises';
import {getProfile,handleError,StudyError} from '@/lib/study-server';
import {checkOrigin} from '@/lib/server/study-guards';
import {importedLesson,importMediaFile} from '@/lib/server/shadowing-imports';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'};
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){try{
 checkOrigin(req);const profile=await getProfile(),{id}=await params;
 if(new URL(req.url).searchParams.has('captions')){
  const result=await importedLesson(profile,id);if(!result)throw new StudyError(404,'Không tìm thấy video của bạn.');
  const time=(n:number)=>new Date(n*1000).toISOString().slice(11,23),escape=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const vtt='WEBVTT\n\n'+result.lesson.cues.map(cue=>`${cue.id}\n${time(cue.start)} --> ${time(cue.end)}\n${escape(cue.zh)}\n`).join('\n');
  return new Response(vtt,{headers:{...headers,'Content-Type':'text/vtt; charset=utf-8'}});
 }
 const file=await importMediaFile(profile,id);if(!file)throw new StudyError(404,'Không tìm thấy video của bạn.');
 const size=(await stat(file)).size,range=req.headers.get('range');let start=0,end=size-1;
 if(range){const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${size}`}});if(!match[1]){if(Number(match[2])<1)return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${size}`}});start=Math.max(0,size-Number(match[2]));}else{start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),size-1):Math.min(start+4*1024*1024-1,size-1);}if(!Number.isSafeInteger(start)||start>=size||end<start)return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${size}`}});}
 const mediaHeaders={...headers,'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(end-start+1),...(range?{'Content-Range':`bytes ${start}-${end}/${size}`}:{})};
 if(req.method==='HEAD')return new Response(null,{status:range?206:200,headers:mediaHeaders});
 // Stream bounded chunks; never read a whole learner video into server memory.
 const handle=await open(file,'r');let position=start,closed=false;
 const close=async()=>{if(!closed){closed=true;await handle.close();}};
 const stream=new ReadableStream<Uint8Array>({async pull(controller){try{const buffer=Buffer.alloc(Math.min(64*1024,end-position+1));const {bytesRead}=await handle.read(buffer,0,buffer.length,position);if(!bytesRead){await close();controller.close();return;}position+=bytesRead;controller.enqueue(buffer.subarray(0,bytesRead));if(position>end){await close();controller.close();}}catch(error){await close();controller.error(error);}},cancel:close});
 return new Response(stream,{status:range?206:200,headers:mediaHeaders});
}catch(error){return handleError(error);}}
export const HEAD=GET;
