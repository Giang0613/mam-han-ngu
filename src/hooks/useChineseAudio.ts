'use client';
import {useState,useEffect,useCallback,useRef} from 'react';
import {useStudyStore} from '@/store/useStudyStore';
import {speechSample,speechReading} from '@/lib/speech-reading';
import {chineseSpeechText} from '@/lib/chinese-reading';
import {stopSpeechPlayback,registerSpeechPlayback,clearSpeechPlayback,isSpeechCapturing,releaseSpeechResources} from '@/lib/speech-session';
export type AudioState='idle'|'loading'|'playing'|'failed';
type Callbacks={onStart?:()=>void;onEnd?:()=>void;onError?:()=>void;rate?:number;pinyin?:string};

// Replays do not need a new download. Bound both clip count and retained bytes;
// object URLs still belong to each playback and are released on stop/unmount.
type Clip={blob:Blob;playbackRate:number};
const clips=new Map<string,Clip>();
let clipBytes=0;
function forgetClip(key:string){const blob=clips.get(key);if(blob){clipBytes-=blob.blob.size;clips.delete(key);}}
function rememberClip(key:string,blob:Blob,playbackRate:number){
 if(blob.size>8*1024*1024)return;
 const previous=clips.get(key);if(previous)clipBytes-=previous.blob.size;
 clips.delete(key);clips.set(key,{blob,playbackRate});clipBytes+=blob.size;
 while(clips.size>32||clipBytes>8*1024*1024){const oldest=clips.keys().next().value!;clipBytes-=clips.get(oldest)!.blob.size;clips.delete(oldest);}
}

export function useChineseAudio(){
 const rate=useStudyStore(s=>s.data.profile.rate),muted=useStudyStore(s=>s.data.profile.muted),announce=useStudyStore(s=>s.announce);
 const [state,setState]=useState<AudioState>('idle'),[source,setSource]=useState<'reference'|'device'>('reference'),owner=useRef(Symbol('audio')),alive=useRef(true);
 const stop=useCallback(()=>stopSpeechPlayback(owner.current),[]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;stop()}},[stop]);
 useEffect(()=>{if(muted)stop()},[muted,stop]);
 const speak=useCallback((raw:string,callbacks:Callbacks={})=>{
  if(isSpeechCapturing()){announce('Dừng ghi âm trước khi nghe mẫu để giọng không bị lẫn.');callbacks.onError?.();return false;}
  if(muted){announce('Âm thanh đang tắt. Bạn có thể bật lại trong cài đặt.');callbacks.onError?.();return false;}
  const hanzi=chineseSpeechText(raw);if(!hanzi){announce('Câu này chưa có chữ Hán để đọc.');callbacks.onError?.();return false;}
  const {text,reading}=speechSample(hanzi,callbacks.pinyin),speed=callbacks.rate??rate;
  stopSpeechPlayback();setState('loading');setSource('reference');
  const controller=new AbortController();let player:HTMLAudioElement|null=null,objectUrl='',utterance:SpeechSynthesisUtterance|null=null,done=false,fallback=false;
  let timer:ReturnType<typeof setTimeout>|undefined,voiceListener:(()=>void)|undefined;
  const update=(next:AudioState)=>{if(alive.current)setState(next)};
  const release=()=>{
   const audio=player,src=objectUrl,speech=utterance;player=null;objectUrl='';utterance=null;
   if(audio){audio.onended=null;audio.onerror=null;}if(speech){speech.onstart=null;speech.onend=null;speech.onerror=null;}
   clearSpeechPlayback(owner.current);
   releaseSpeechResources(
    ()=>{if(timer)clearTimeout(timer);timer=undefined;},
    ()=>{if(voiceListener)window.speechSynthesis?.removeEventListener('voiceschanged',voiceListener);voiceListener=undefined;},
    ()=>controller.abort(),()=>audio?.pause(),()=>{audio?.removeAttribute('src');audio?.load();},
    ()=>{if(src)URL.revokeObjectURL(src);},()=>{if(speech)window.speechSynthesis?.cancel();},
   );
  };
  const finish=()=>{if(done)return;done=true;release();update('idle');callbacks.onEnd?.()};
  const fail=()=>{if(done)return;done=true;release();update('failed');callbacks.onError?.();announce('Chưa phát được giọng đọc. Hãy bấm nghe lại.');};
  const cancel=()=>{if(done)return;done=true;release();update('idle');};
  registerSpeechPlayback(owner.current,cancel);
  const started=()=>{if(done)return;if(timer)clearTimeout(timer);update('playing');callbacks.onStart?.()};
  const browserFallback=()=>{
   // A device voice cannot honour an alternate authored polyphonic reading.
   if(done||fallback)return;if(reading&&reading!==speechReading(text)){fail();return;}fallback=true;if(timer)clearTimeout(timer);if(player){player.onended=null;player.onerror=null;releaseSpeechResources(()=>player?.pause());}const synth=window.speechSynthesis;
   if(!synth){fail();return;}update('loading');
   const tryVoice=()=>{if(done||utterance)return;const voice=synth.getVoices().find(v=>/^zh[-_](CN|SG)/i.test(v.lang))||synth.getVoices().find(v=>/^zh[-_]TW/i.test(v.lang));if(!voice)return;if(voiceListener)synth.removeEventListener('voiceschanged',voiceListener);if(timer)clearTimeout(timer);
    synth.cancel();setSource('device');announce('Đang dùng giọng dự phòng của thiết bị.');utterance=new SpeechSynthesisUtterance(text);utterance.voice=voice;utterance.lang='zh-CN';utterance.rate=speed;utterance.volume=1;utterance.pitch=1;
    utterance.onstart=started;utterance.onend=finish;utterance.onerror=fail;timer=setTimeout(fail,15000);synth.speak(utterance);
   };
   voiceListener=tryVoice;synth.addEventListener('voiceschanged',tryVoice);timer=setTimeout(fail,2500);tryVoice();
  };
  // Only Chinese lesson text is requested; microphone recordings stay separate.
  timer=setTimeout(fail,90000);
  const url=`/api/audio?v=7&rate=${speed.toFixed(2)}&text=${encodeURIComponent(text)}${reading?`&py=${encodeURIComponent(reading)}`:''}`,cached=clips.get(url);
  if(cached){clips.delete(url);clips.set(url,cached);}
  const download=cached?Promise.resolve(cached):fetch(url,{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw Error('audio-unavailable');const blob=await response.blob();
   if(!blob.type.startsWith('audio/')||blob.size<44)throw Error('invalid-audio');const value=Number(response.headers.get('X-Audio-Playback-Rate')||1),playbackRate=Number.isFinite(value)&&value>=.5&&value<=1.2?value:1;rememberClip(url,blob,playbackRate);return {blob,playbackRate};
  });
  void download.then(async ({blob,playbackRate})=>{
   if(done)return;
   objectUrl=URL.createObjectURL(blob);player=new Audio(objectUrl);player.playbackRate=playbackRate;player.volume=1;player.preservesPitch=true;player.onended=finish;player.onerror=()=>{forgetClip(url);browserFallback();};
   await player.play();started();
  }).catch(()=>{if(!done)browserFallback()});
  return true;
 },[rate,muted,announce]);
 return {speak,stop,state,source};
}
