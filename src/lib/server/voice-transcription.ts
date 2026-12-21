import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {z} from 'zod';
import {StudyError} from './study-error';

const root=path.resolve(/* turbopackIgnore: true */ process.cwd(),'.cache','voice-transcription');
const python=process.env.SHADOWING_IMPORT_PYTHON||path.join(process.cwd(),'.cache','mandarin-audio','venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
const tools=process.env.SHADOWING_TOOLS_ROOT||path.join(process.cwd(),'.cache','shadowing-tools');
const state=globalThis as typeof globalThis&{voiceTranscriptionBusy?:boolean};
const message='Chưa nhận diện được tiếng Trung. Hãy nói rõ hơn và thử lại.';
export const MAX_VOICE_BYTES=8*1024*1024;
export async function readVoiceBody(req:Request){
 const type=req.headers.get('content-type')?.split(';')[0].trim();
 if(!['audio/wav','audio/webm','audio/ogg','audio/mp4'].includes(type||''))throw new StudyError(415,'Định dạng bản ghi chưa được hỗ trợ.');
 if(Number(req.headers.get('content-length'))>MAX_VOICE_BYTES)throw new StudyError(413,'Bản ghi quá lớn. Hãy nói trong tối đa 30 giây.');
 const reader=req.body?.getReader();if(!reader)throw new StudyError(400,'Bản ghi trống. Hãy thử nói lại.');
 const parts:Uint8Array[]=[];let bytes=0;
 try{while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>MAX_VOICE_BYTES){await reader.cancel();throw new StudyError(413,'Bản ghi quá lớn. Hãy nói trong tối đa 30 giây.');}parts.push(chunk.value);}}finally{reader.releaseLock();}
 const body=Buffer.concat(parts),magic=body.subarray(0,12);
 const valid=type==='audio/wav'?magic.toString('ascii',0,4)==='RIFF'&&magic.toString('ascii',8,12)==='WAVE':type==='audio/webm'?magic.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])):type==='audio/ogg'?magic.toString('ascii',0,4)==='OggS':magic.toString('ascii',4,8)==='ftyp';
 if(body.length<44||!valid)throw new StudyError(400,'Bản ghi chưa đọc được. Hãy ghi âm lại.');return body;
}
export async function transcribeVoice(body:Buffer,signal:AbortSignal,reserve:()=>void){
 if(state.voiceTranscriptionBusy)throw new StudyError(429,'Máy đang nhận diện một bản ghi khác. Hãy thử lại sau.');
 // Optional private runtime paths are provisioned beside the checkout, not bundled.
 if(!existsSync(/* turbopackIgnore: true */ python)||!existsSync(/* turbopackIgnore: true */ path.join(tools,'models','models--Systran--faster-whisper-small')))throw new StudyError(503,'Bộ nhận diện giọng nói chưa sẵn sàng. Bạn vẫn có thể nghe lại bản ghi hoặc nhập chữ.');
 reserve();state.voiceTranscriptionBusy=true;let dir='';
 try{
  if(signal.aborted)throw new StudyError(499,'Đã hủy nhận diện giọng nói.');
  await mkdir(root,{recursive:true});dir=await mkdtemp(path.join(root,'clip-'));const input=path.join(dir,'recording.input');await writeFile(input,body);
  return await new Promise<string>((resolve,reject)=>{
   const child=spawn(/* turbopackIgnore: true */ python,['-u',path.join(process.cwd(),'scripts','transcribe-mandarin.py'),input],{cwd:process.cwd(),windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,SHADOWING_TOOLS_ROOT:tools}});
   let output='',failure:StudyError|null=null;
   const stop=()=>{if(child.pid&&child.exitCode===null){if(process.platform==='win32')spawn('taskkill',['/pid',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'}).on('error',()=>child.kill());else child.kill('SIGKILL');}};
   const cancel=()=>{failure=new StudyError(499,'Đã hủy nhận diện giọng nói.');stop();};
   const timer=setTimeout(()=>{failure=new StudyError(503,'Nhận diện quá lâu. Hãy ghi một câu ngắn hơn.');stop();},60000);
   signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();
   const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);};
   child.stderr.resume();child.stdout.on('data',data=>{output+=data.toString('utf8');if(output.length>20000){failure=new StudyError(503,message);stop();}});
   child.once('error',()=>{cleanup();reject(new StudyError(503,message));});
   child.once('close',()=>{cleanup();if(failure){reject(failure);return;}try{const data=JSON.parse(output);if(data.error==='tooLong')throw new StudyError(400,'Bản ghi cần ngắn hơn 30 giây.');if(data.error==='noSpeech')throw new StudyError(422,message);const parsed=z.object({text:z.string().trim().min(1).max(1200),language:z.literal('zh')}).parse(data);resolve(parsed.text);}catch(error){reject(error instanceof StudyError?error:new StudyError(503,message));}});
  });
 }finally{state.voiceTranscriptionBusy=false;if(dir&&path.dirname(dir)===root)await rm(dir,{recursive:true,force:true}).catch(()=>{});}
}
