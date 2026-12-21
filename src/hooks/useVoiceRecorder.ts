'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {beginSpeechCapture,releaseSpeechResources} from '@/lib/speech-session';
import {requestSpeechMicrophone,stopSpeechMicrophone,createSpeechRecorder,prepareRecordedAudio} from '@/lib/recording-audio';
type Phase='idle'|'requesting'|'recording'|'processing';
export function useVoiceRecorder(limitMs=20000,deviceId='',onComplete?:(blob:Blob,silent:boolean)=>void){
 const [phase,setPhase]=useState<Phase>('idle'),[url,setUrl]=useState(''),[message,setMessage]=useState('');
 const [level,setLevel]=useState(0),[levelAvailable,setLevelAvailable]=useState(false),[inputName,setInputName]=useState(''),[silent,setSilent]=useState(false);
 const meter=useRef<{context:AudioContext;source:MediaStreamAudioSourceNode;frame:number}|null>(null);
 const alive=useRef(true),generation=useRef(0),locked=useRef(false),objectUrl=useRef(''),blob=useRef<Blob|null>(null);
 const waiters=useRef<((value:Blob|null)=>void)[]>([]);
 const onRecorded=useRef(onComplete);
 useEffect(()=>{onRecorded.current=onComplete;},[onComplete]);
 const complete=useCallback((value:Blob|null)=>{for(const resolve of waiters.current)resolve(value);waiters.current=[];},[]);
 const current=useRef<{recorder:MediaRecorder;stream:MediaStream;timer:ReturnType<typeof setTimeout>}|null>(null),lease=useRef<(()=>void)|null>(null);
 const release=useCallback(()=>{const session=current.current,end=lease.current,monitor=meter.current;current.current=null;lease.current=null;meter.current=null;if(session)clearTimeout(session.timer);releaseSpeechResources(()=>{if(monitor)cancelAnimationFrame(monitor.frame);},()=>monitor?.source.disconnect(),()=>{if(monitor)void monitor.context.close().catch(()=>{});},()=>stopSpeechMicrophone(session?.stream),end);if(alive.current)setLevel(0);},[]);
 const discardRecording=useCallback(()=>{const previous=objectUrl.current;objectUrl.current='';blob.current=null;if(previous)URL.revokeObjectURL(previous);},[]);
 const cancel=useCallback(()=>{generation.current++;const session=current.current;if(session){session.recorder.onstop=null;session.recorder.onerror=null;session.recorder.ondataavailable=null;releaseSpeechResources(()=>{if(session.recorder.state!=='inactive')session.recorder.stop();});}release();locked.current=false;complete(null);if(alive.current)setPhase('idle');},[release,complete]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;cancel();discardRecording()}},[cancel,discardRecording]);
 function stop():Promise<Blob|null>{const r=current.current?.recorder;if(!r&&phase!=='processing')return Promise.resolve(blob.current);const done=new Promise<Blob|null>(resolve=>waiters.current.push(resolve));if(r&&r.state!=='inactive'){setPhase('processing');try{r.stop();}catch{cancel();if(alive.current)setMessage('Ghi âm bị gián đoạn. Hãy kiểm tra micro và thử lại.');}}return done;}
 async function start(){
  if(locked.current)return false;locked.current=true;const run=++generation.current;setMessage('');setSilent(false);setLevelAvailable(false);setPhase('requesting');
  try{
   if(!window.MediaRecorder)throw Error('Trình duyệt chưa hỗ trợ ghi âm. Bạn vẫn có thể nghe mẫu.');
   const endCapture=beginSpeechCapture();lease.current=endCapture;
   const stream=await requestSpeechMicrophone(undefined,deviceId);
   if(!alive.current||run!==generation.current){releaseSpeechResources(()=>stopSpeechMicrophone(stream),endCapture);return false;}
   setInputName(stream.getAudioTracks?.()[0]?.label||'');
   let recorder:MediaRecorder;try{recorder=createSpeechRecorder(stream);}catch(e){stopSpeechMicrophone(stream);throw e;}
   // Monitor input only; never route the microphone back to the speakers.
   const Ctor=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
   if(Ctor){let context:AudioContext|null=null;try{context=new Ctor();const source=context.createMediaStreamSource(stream),analyser=context.createAnalyser();analyser.fftSize=1024;source.connect(analyser);const samples=new Float32Array(analyser.fftSize),monitor={context,source,frame:0};meter.current=monitor;let last=0;
    const tick=(time:number)=>{if(!alive.current||run!==generation.current||meter.current!==monitor)return;if(time-last>=100){last=time;const available=monitor.context.state==='running';setLevelAvailable(available);if(available){try{analyser.getFloatTimeDomainData(samples);let power=0;for(const sample of samples)power+=sample*sample;setLevel(Math.min(1,Math.sqrt(power/samples.length)*8));}catch{setLevelAvailable(false);return;}}}monitor.frame=requestAnimationFrame(tick);};monitor.frame=requestAnimationFrame(tick);void context.resume().catch(()=>{});
   }catch{void context?.close().catch(()=>{});}}
   const parts:BlobPart[]=[];
   recorder.ondataavailable=e=>{if(run===generation.current&&e.data.size)parts.push(e.data);};
   recorder.onerror=()=>{if(run===generation.current){cancel();if(alive.current)setMessage('Ghi âm bị gián đoạn. Hãy kiểm tra micro và thử lại.');}};
   recorder.onstop=()=>{if(!alive.current||run!==generation.current)return;recorder.onstop=null;recorder.onerror=null;recorder.ondataavailable=null;release();setPhase('processing');
    void prepareRecordedAudio(new Blob(parts,{type:recorder.mimeType})).then(result=>{
     if(!alive.current||run!==generation.current)return;
     discardRecording();blob.current=result.blob;objectUrl.current=URL.createObjectURL(result.blob);setUrl(objectUrl.current);setSilent(result.silent);
     setMessage(result.silent?'Bản ghi rất nhỏ hoặc chưa có giọng nói. Đưa micro gần hơn và thử lại.':result.clipped?'Micro thu quá lớn nên có thể bị rè. Đưa micro xa hơn và ghi lại.':'Đã ghi âm. Nghe lại và so sánh với câu mẫu; bản ghi chỉ ở trên thiết bị trong phiên này.');
     onRecorded.current?.(result.blob,result.silent);
    }).catch(e=>{if(alive.current&&run===generation.current){discardRecording();setUrl('');setMessage(e instanceof Error?e.message:'Chưa nghe lại được bản ghi.');}})
    .finally(()=>{if(alive.current&&run===generation.current){locked.current=false;complete(blob.current);setPhase('idle');}});
   };
   current.current={recorder,stream,timer:setTimeout(()=>{if(run===generation.current)void stop();},limitMs)};
   recorder.start(250);
   setPhase('recording');
   return true;
  }catch(e){if(run===generation.current){cancel();if(alive.current)setMessage(e instanceof Error&&e.name==='NotAllowedError'?'Chưa được cấp quyền micro. Bạn vẫn có thể nghe câu mẫu.':e instanceof Error?e.message:'Chưa mở được micro.');}return false;}
 }
 function reset(){cancel();discardRecording();setUrl('');setMessage('');setSilent(false);}
 return {phase,url,message,start,stop,cancel,reset,blob,level,levelAvailable,inputName,silent};
}
