import {spawn,type ChildProcessWithoutNullStreams} from 'node:child_process';
import {createInterface} from 'node:readline';
import {randomUUID} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile,rename,readdir,stat,rm} from 'node:fs/promises';
import path from 'node:path';
import {pinyin} from 'pinyin-pro';
import {z} from 'zod';
import {StudyError} from './study-error';
import {parseVideoSource,type ImportJob,type ImportStage} from '../shadowing-import';
import type {ShadowingLesson} from '../shadowing';
import type {ShadowingTranscript} from '../shadowing-transcript';
import {shadowingLessons} from '../shadowing/catalog';
import {getShadowingTranscript} from './shadowing-transcript';

const root=path.resolve(/* turbopackIgnore: true */ process.env.SHADOWING_IMPORT_ROOT||path.join(process.cwd(),'storage','shadowing-imports'));
const toolsRoot=path.resolve(/* turbopackIgnore: true */ process.env.SHADOWING_TOOLS_ROOT||path.join(process.cwd(),'.cache','shadowing-tools'));
const python=process.env.SHADOWING_IMPORT_PYTHON||path.join(process.cwd(),'.cache','mandarin-audio','venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const stages=new Set<ImportStage>(['queued','metadata','downloading','transcribing','translating','ready','failed','cancelled']);
const terminal=(stage:ImportStage)=>['ready','failed','cancelled'].includes(stage);
const wasCancelled=(item:Pending)=>item.job.stage==='cancelled';
type Pending={profile:string;job:ImportJob;child?:ChildProcessWithoutNullStreams;writes?:Promise<void>;killTimer?:ReturnType<typeof setTimeout>};
type Queue={active:Pending|null;waiting:Pending[]};
const runtime=globalThis as typeof globalThis&{shadowingImportsV1?:Queue;shadowingImportCreationsV1?:Map<string,Promise<ImportJob>>};
const queue=runtime.shadowingImportsV1??={active:null,waiting:[]};
const creations=runtime.shadowingImportCreationsV1??=new Map<string,Promise<ImportJob>>();
function folder(profile:string,id:string){if(!/^[a-f0-9]{64}$/.test(profile)||!uuid.test(id))throw new StudyError(404,'Không tìm thấy video của bạn.');return path.join(root,profile,id);}
async function atomic(file:string,value:unknown){const temp=file+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify(value),'utf8');await rename(temp,file);}
function save(item:Pending){item.job.updatedAt=new Date().toISOString();item.writes=(item.writes??Promise.resolve()).catch(()=>{}).then(()=>atomic(path.join(folder(item.profile,item.job.id),'status.json'),item.job));return item.writes;}
export function importRuntimeReady(){return [python,path.join(toolsRoot,'yt_dlp'),path.join(toolsRoot,'yt_dlp_ejs'),path.join(toolsRoot,'faster_whisper'),path.join(toolsRoot,'models','models--Systran--faster-whisper-small'),path.join(process.env.SHADOWING_ZHVI_ROOT||path.join(process.cwd(),'.cache','hsk1-translator'),'ct2','model.bin'),path.join(process.env.SHADOWING_VIEN_ROOT||path.join(process.cwd(),'.cache','i18n','ct2'),'model.bin')].every(existsSync);}
export async function readImport(profile:string,id:string):Promise<ImportJob|null>{
 const dir=folder(profile,id);
 try{
  const job=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8')) as ImportJob;
  if(job.id!==id||!stages.has(job.stage)||!parseVideoSource(job.source?.url))return null;
  const running=queue.active?.job.id===id||queue.waiting.some(item=>item.job.id===id);
  if(!terminal(job.stage)&&!running){job.stage='failed';job.error='restarted';await writeFile(path.join(dir,'cancel'),'1');await atomic(path.join(dir,'status.json'),job);}
  return job;
 }catch{return null;}
}
export async function listImports(profile:string,includeCancelled=false,limit=20){
 if(!/^[a-f0-9]{64}$/.test(profile))return [];
 let ids:string[]=[];try{ids=(await readdir(path.join(root,profile))).filter(id=>uuid.test(id));}catch{return [];}
 const recent=(await Promise.all(ids.map(async id=>({id,time:(await stat(path.join(root,profile,id))).mtimeMs})))).sort((a,b)=>b.time-a.time).slice(0,100);
 const jobs=(await Promise.all(recent.map(({id})=>readImport(profile,id)))).filter((job):job is ImportJob=>!!job);
 return jobs.filter(job=>includeCancelled||job.stage!=='cancelled').sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,limit);
}
async function findImport(profile:string,url:string){return (await listImports(profile,false,100)).find(job=>job.source.url===url&&job.stage!=='failed');}
function checkImportCapacity(profile:string){
 if(queue.active?.profile===profile||queue.waiting.some(item=>item.profile===profile))throw new StudyError(429,'Bạn đang có một video được xử lý.');
 if(queue.waiting.length>=4)throw new StudyError(429,'Máy đang xử lý nhiều video. Hãy thử lại sau.');
 if(!importRuntimeReady())throw new StudyError(503,'Bộ xử lý phụ đề trên máy chưa sẵn sàng.');
}
export function createImport(profile:string,raw:string,reserve:()=>void=()=>{}){
 const source=parseVideoSource(raw);if(!source)throw new StudyError(400,'Dán link YouTube, Bilibili, Vimeo hoặc tệp MP4/WebM công khai.');
 const key=profile+':'+source.url,existing=creations.get(key);if(existing)return existing;
 const task=startImport(profile,source.url,reserve).finally(()=>creations.delete(key));creations.set(key,task);return task;
}
async function startImport(profile:string,raw:string,reserve:()=>void){
 const source=parseVideoSource(raw);if(!source)throw new StudyError(400,'Dán link YouTube, Bilibili, Vimeo hoặc tệp MP4/WebM công khai.');
 const cached=await findImport(profile,source.url);if(cached)return cached;
 const archived=(await listImports(profile,true,100)).find(job=>job.source.url===source.url&&job.stage==='cancelled');if(archived){const restored=await restoreImport(profile,archived.id);if(restored)return restored;}
 // Reuse only the app's validated public-library study draft, never another learner's import.
 const library=source.provider==='youtube'?shadowingLessons.find(lesson=>lesson.youtubeId===source.videoId):undefined;
 const transcript=library?await getShadowingTranscript(library.id):null;
 if(library&&transcript&&library.duration<=1200&&transcript.cues.length<=2000){
  const now=new Date().toISOString(),id=randomUUID(),job:ImportJob={id,source,stage:'ready',progress:100,title:library.source.title,createdAt:now,updatedAt:now,cueCount:transcript.cues.length,duration:library.duration};
  const result=validateResult({title:library.source.title,author:library.source.author,duration:library.duration,method:transcript.method,cues:transcript.cues});
  reserve();
  const dir=folder(profile,id);await mkdir(dir,{recursive:true});await atomic(path.join(dir,'result.json'),result);await atomic(path.join(dir,'status.json'),job);return job;
 }
 const pending=[queue.active,...queue.waiting].find(item=>item?.profile===profile&&item.job.source.url===source.url&&item.job.stage!=='cancelled');if(pending)return pending.job;
 checkImportCapacity(profile);reserve();const now=new Date().toISOString();
 const item:Pending={profile,job:{id:randomUUID(),source,stage:'queued',progress:0,title:{youtube:'YouTube',bilibili:'Bilibili',vimeo:'Vimeo',file:'Video'}[source.provider],createdAt:now,updatedAt:now}};
 // Reserve synchronously before filesystem awaits, so competing requests cannot pass the same capacity check.
 queue.waiting.push(item);
 try{await mkdir(folder(profile,item.job.id),{recursive:true});await save(item);pump();return item.job;}catch(error){queue.waiting.splice(queue.waiting.indexOf(item),1);throw error;}
}
function pump(){if(queue.active)return;const item=queue.waiting.shift();if(!item)return;queue.active=item;void execute(item).finally(()=>{queue.active=null;pump();});}
const outputSchema=z.object({title:z.string().trim().min(1).max(300),author:z.string().max(200),duration:z.number().finite().min(5).max(1200),method:z.enum(['publisher','asr']),cues:z.array(z.object({start:z.number().finite().nonnegative(),end:z.number().finite(),zh:z.string().trim().min(1).max(1200),vi:z.string().trim().min(1).max(1200),en:z.string().trim().min(1).max(1200)})).min(1).max(2000)});
const resultSchema=outputSchema.extend({cues:z.array(outputSchema.shape.cues.element.extend({id:z.string().min(1).max(100),py:z.string().trim().min(1).max(1200)})).min(1).max(2000)});
function validateResult(value:unknown){const result=resultSchema.parse(value);let previousEnd=0;const ids=new Set<string>();for(const cue of result.cues){if(cue.start<previousEnd||cue.end<=cue.start||cue.end>result.duration||ids.has(cue.id))throw Error('failed');previousEnd=cue.end;ids.add(cue.id);}return result;}
async function execute(item:Pending){
 const dir=folder(item.profile,item.job.id);let timeout:ReturnType<typeof setTimeout>|undefined;
 try{
  item.job.stage='metadata';await save(item);
  // This optional local runtime stays beside the checkout, outside the server bundle.
  const child=spawn(/* turbopackIgnore: true */ python,['-u',path.join(process.cwd(),'scripts','shadowing-import-worker.py'),dir,item.job.source.url],{cwd:process.cwd(),windowsHide:true,stdio:'pipe',env:{...process.env,SHADOWING_TOOLS_ROOT:toolsRoot}});item.child=child;
  let error='failed';let update=Promise.resolve();
  const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{
   if(line.length>3000||item.job.stage==='cancelled')return;
   try{const data=JSON.parse(line);if(data.error&&/^[a-z]+$/.test(data.error))error=data.error;
    if(stages.has(data.stage)&&!terminal(data.stage)){item.job.stage=data.stage;item.job.progress=Math.max(item.job.progress,Math.min(99,Number(data.progress)||0));if(typeof data.title==='string')item.job.title=data.title.slice(0,300);if(Number.isFinite(data.duration)&&data.duration>=5&&data.duration<=1200)item.job.duration=data.duration;update=update.then(()=>save(item)).catch(()=>{});}
   }catch{/* Never echo provider URLs or private captions into logs. */}
  });
  child.stderr.resume(); // Provider output may contain signed URLs; keep it out of logs/responses.
  timeout=setTimeout(()=>{error='timeout';void writeFile(path.join(dir,'cancel'),'1');item.killTimer=setTimeout(()=>terminate(item),20000);},15*60*1000);
  const code=await new Promise<number|null>((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve);});
  lines.close();await update;if(wasCancelled(item))return;
  if(code!==0)throw Error(error);
  const file=path.join(dir,'output.json');if((await stat(file)).size>2*1024*1024)throw Error('tooLarge');
  const data=outputSchema.parse(JSON.parse(await readFile(file,'utf8')));let previousEnd=0;
  const cues=data.cues.map((cue,index)=>{if(cue.start<previousEnd||cue.end<=cue.start||cue.end>data.duration)throw Error('failed');previousEnd=cue.end;return {...cue,id:`${item.job.id}-${index+1}`,py:pinyin(cue.zh,{toneSandhi:false,nonZh:'consecutive'})};});
  await atomic(path.join(dir,'result.json'),validateResult({...data,cues}));
  item.job.stage='ready';item.job.progress=100;item.job.title=data.title;item.job.cueCount=cues.length;item.job.duration=data.duration;
 }catch(error){if(item.job.stage!=='cancelled'){item.job.stage='failed';item.job.error=error instanceof Error&&/^(unavailable|restricted|tooLong|tooLarge|noChinese|network|runtime|timeout)$/.test(error.message)?error.message:'failed';}}
 finally{if(timeout)clearTimeout(timeout);if(item.killTimer)clearTimeout(item.killTimer);await save(item).catch(()=>{});const work=path.resolve(dir,'work');if(work.startsWith(root+path.sep))await rm(work,{recursive:true,force:true}).catch(()=>{});for(const name of ['output.json',...item.job.stage==='ready'?[]:['video.mp4','result.json']])await rm(path.join(dir,name),{force:true}).catch(()=>{});}
}
function terminate(item:Pending){const child=item.child;if(!child?.pid||child.exitCode!==null||child.signalCode!==null||queue.active!==item)return;if(process.platform==='win32')spawn('taskkill',['/pid',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'}).on('error',()=>child.kill());else child.kill('SIGKILL');}
export async function cancelImport(profile:string,id:string){
 const job=await readImport(profile,id);if(!job)return null;
 const item=queue.active?.job.id===id?queue.active:queue.waiting.find(value=>value.job.id===id);
 if(item){item.job.stage='cancelled';await writeFile(path.join(folder(profile,id),'cancel'),'1');await save(item);const index=queue.waiting.indexOf(item);if(index>=0)queue.waiting.splice(index,1);else item.killTimer=setTimeout(()=>terminate(item),20000);return item.job;}
 job.stage='cancelled';await atomic(path.join(folder(profile,id),'status.json'),job);return job;
}
export async function restoreImport(profile:string,id:string){
 const job=await readImport(profile,id);if(!job||job.stage!=='cancelled')return null;
 try{const file=path.join(folder(profile,id),'result.json');if((await stat(file)).size>2*1024*1024)return null;const result=validateResult(JSON.parse(await readFile(file,'utf8')));if(job.source.provider!=='youtube'&&!existsSync(path.join(folder(profile,id),'video.mp4')))return null;job.stage='ready';job.progress=100;job.cueCount=result.cues.length;job.updatedAt=new Date().toISOString();await atomic(path.join(folder(profile,id),'status.json'),job);return job;}catch{return null;}
}
export async function importedLesson(profile:string,id:string):Promise<{lesson:ShadowingLesson;transcript:ShadowingTranscript}|null>{
 if(!uuid.test(id))return null;
 const job=await readImport(profile,id);if(!job||job.stage!=='ready')return null;
 try{
  const file=path.join(folder(profile,id),'result.json');if((await stat(file)).size>2*1024*1024)return null;
  const result=validateResult(JSON.parse(await readFile(file,'utf8')));
  return {lesson:importLesson(job,result),transcript:{method:result.method,created:job.createdAt.slice(0,10),cues:result.cues}};
 }catch{return null;}
}
function importLesson(job:ImportJob,data:{title:string;author:string;duration:number;cues:ShadowingLesson['cues']}):ShadowingLesson{
 const base=`/api/shadowing/imports/${job.id}/media`;
 return {id:'import-'+job.id,title:data.title,titleEn:data.title,zhTitle:data.title,description:'Video bạn thêm để luyện nghe và đọc theo.',descriptionEn:'A video you added for listening and shadowing.',level:'intermediate',category:'daily-life',topic:'Video của bạn',topicEn:'Your video',video:job.source.provider==='youtube'?job.source.url:base,poster:job.source.provider==='youtube'?`https://i.ytimg.com/vi/${job.source.videoId}/hqdefault.jpg`:'/shadowing/import-poster.svg',captions:base+'?captions=1',duration:data.duration,...(job.source.provider==='youtube'?{youtubeId:job.source.videoId}:{}),source:{kind:job.source.provider==='youtube'?'youtube-embed':'personal-import',personal:true,title:data.title,author:data.author,url:job.source.url,originalUrl:job.source.url,license:'© tác giả · Luyện tập cá nhân',licenseUrl:job.source.url,published:job.createdAt.slice(0,10),reviewed:job.createdAt.slice(0,10)},cues:data.cues};
}
export async function importedPreview(profile:string,id:string){
 if(!uuid.test(id))return null;
 const job=await readImport(profile,id);if(!job||job.source.provider!=='youtube'||job.stage==='ready'||job.stage==='cancelled')return null;
 return {job,lesson:importLesson(job,{title:job.title,author:'YouTube',duration:job.duration??0,cues:[]})};
}
export async function importMediaFile(profile:string,id:string){const job=await readImport(profile,id);return job?.stage==='ready'&&job.source.provider!=='youtube'?path.join(folder(profile,id),'video.mp4'):null;}
