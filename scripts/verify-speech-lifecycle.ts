import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as speechSession from '../src/lib/speech-session';
import * as recordingAudio from '../src/lib/recording-audio';
import * as speechReading from '../src/lib/speech-reading';
import {normalizeShadowingAnswer} from '../src/lib/shadowing';
import {scenarios} from '../src/lib/conversation-scenarios';

// Execute the maintained modules with deterministic hook/media adapters.
// These unit checks never open a microphone or contact a speech provider.
function deferred<T>(){let resolve!:(value:T)=>void,reject!:(error:unknown)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
const same=(left:unknown[]|undefined,right:unknown[])=>left?.length===right.length&&left.every((value,index)=>Object.is(value,right[index]));
function harness(){
 const slots:any[]=[],timers=new Map<number,()=>void>(),urls=new Set<string>(),revoked:string[]=[];
 let cursor=0,timerId=0,urlId=0,dirty=false,mounted=true,lateUpdates=0,entry:()=>any,value:any;
 const pending:(()=>void)[]=[];
 const react={
  useRef(initial:unknown){const index=cursor++;return slots[index]??(slots[index]={current:initial});},
  useState(initial:unknown){const index=cursor++,slot=slots[index]??(slots[index]={value:typeof initial==='function'?initial():initial});return [slot.value,(next:any)=>{if(!mounted){lateUpdates++;return;}const result=typeof next==='function'?next(slot.value):next;if(!Object.is(slot.value,result)){slot.value=result;dirty=true;}}];},
  useEffect(effect:()=>void|(()=>void),deps:unknown[]){const index=cursor++,slot=slots[index]??(slots[index]={});if(!same(slot.deps,deps)){slot.deps=deps;slot.effect=effect;pending.push(()=>{slot.cleanup?.();slot.cleanup=effect();});}},
  useCallback(callback:unknown,deps:unknown[]){const index=cursor++,slot=slots[index]??(slots[index]={});if(!same(slot.deps,deps)){slot.deps=deps;slot.callback=callback;}return slot.callback;},
 };
 const recorders:FakeRecorder[]=[],players:FakeAudio[]=[],streams:{stops:number;getTracks:()=>any[]}[]=[];
 class FakeRecorder{
  state='inactive';mimeType='audio/webm';onstop:any=null;onerror:any=null;ondataavailable:any=null;throwStop=false;throwStart=false;
  constructor(){recorders.push(this);}
  start(){if(this.throwStart)throw Error('recorder-start');this.state='recording';}
  stop(){if(this.throwStop)throw Error('recorder-stop');this.state='inactive';this.ondataavailable?.({data:new Blob(['voice'])});const done=this.onstop;queueMicrotask(()=>done?.());}
 }
 class FakeAudio{
  onended:any=null;onerror:any=null;paused=0;loaded=0;src='';throwPause=false;
  constructor(src=''){this.src=src;players.push(this);}
  play(){return Promise.resolve();}
  pause(){this.paused++;if(this.throwPause)throw Error('audio-pause');}
  removeAttribute(){this.src='';}
  load(){this.loaded++;}
 }
 const state={microphone:()=>Promise.resolve(stream()),prepare:async(blob:Blob)=>({blob,silent:false,clipped:false,normalized:true}),createRecorder:()=>new FakeRecorder(),fetch:async(_url:string,_init:any)=>({ok:true,blob:async()=>new Blob(['x'.repeat(100)],{type:'audio/wav'}),json:async()=>({token:'unit-token',region:'unit-region'})})};
 function stream(){const result={stops:0,getTracks:()=>[{stop:()=>{result.stops++;}}]};streams.push(result);return result as unknown as MediaStream;}
 const jsx=(type:unknown,props:unknown)=>({type,props});
 const dependencies:Record<string,any>={
  react,'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},
  '@/lib/speech-session':speechSession,
  '@/lib/recording-audio':{...recordingAudio,requestSpeechMicrophone:()=>state.microphone(),createSpeechRecorder:()=>state.createRecorder(),prepareRecordedAudio:(blob:Blob)=>state.prepare(blob)},
  '@/store/useStudyStore':{useStudyStore:(selector:any)=>selector({data:{profile:{rate:1,muted:0}},announce:()=>{}})},
  '@/lib/speech-reading':speechReading,
  '@/lib/shadowing':{normalizeShadowingAnswer},
  '@/lib/chinese-reading':{chineseSpeechText:(text:string)=>/\p{Script=Han}/u.test(text)?text:''},
  '@/lib/course':{grammar:[{id:'g001',zh:'你好',pinyin:'nǐ hǎo',vi:'hello',title:'Greeting'}]},
  '@/components/i18n/LocaleProvider':{Localize:'localize',useLocale:()=>({locale:'vi',t:(text:string)=>text})},
  '@/app/voice-capture.css':{},
  '@/components/ui/button':{Button:'button'},
  './ChineseText':{ChineseText:'ChineseText'},'./common':{AudioButton:'AudioButton'},
  'lucide-react':new Proxy({},{get:(_target,key)=>String(key)}),
 };
 const context=vm.createContext({console,Blob,Error,AbortController,queueMicrotask,
  setTimeout:(callback:()=>void)=>{timers.set(++timerId,callback);return timerId;},clearTimeout:(id:number)=>timers.delete(id),
  URL:{createObjectURL:()=>{const url='blob:unit-'+(++urlId);urls.add(url);return url;},revokeObjectURL:(url:string)=>{revoked.push(url);urls.delete(url);}},
  window:{MediaRecorder:FakeRecorder},Audio:FakeAudio,SpeechSynthesisUtterance:class{},fetch:async(url:string,init:any)=>{const response=await state.fetch(url,init);return {...response,headers:(response as any).headers||new Headers()};},
 });
 function load(file:string){const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const module={exports:{}};new vm.Script('(function(require,module,exports){'+source+'\n})',{filename:file}).runInContext(context)((name:string)=>{if(!(name in dependencies))throw Error('Unexpected test import '+name);return dependencies[name];},module,module.exports);return module.exports as any;}
 dependencies['@/hooks/useVoiceRecorder']=load('src/hooks/useVoiceRecorder.ts');
 dependencies['@/lib/live-mandarin']=load('src/lib/live-mandarin.ts');
 function render(){for(let count=0;count<10;count++){dirty=false;cursor=0;value=entry();while(pending.length)pending.shift()!();if(!dirty)return value;}throw Error('Unit render did not settle');}
 return {state,context,dependencies,slots,timers,urls,revoked,recorders,players,streams,stream,load,
  mount(fn:()=>any){entry=fn;return render();},render,get value(){return value;},get lateUpdates(){return lateUpdates;},
  async flush(){for(let index=0;index<12;index++)await Promise.resolve();if(mounted)render();},
  unmount(){if(!mounted)return;mounted=false;for(const slot of slots)slot.cleanup?.();},
  strictCycle(){for(const slot of slots)slot.cleanup?.();for(const slot of slots)if(slot.effect)slot.cleanup=slot.effect();return render();},
 };
}
function childText(value:any):string{if(typeof value==='string')return value;if(Array.isArray(value))return value.map(childText).join('');return value&&typeof value==='object'?childText(value.props?.children):'';}
function button(tree:any,label:string):any{if(!tree||typeof tree!=='object')return;if(tree.type==='button'&&childText(tree.props.children)===label)return tree.props;for(const item of Object.values(tree.props||{}).flat()){const found=button(item,label);if(found)return found;}}
function labelledButton(tree:any,label:string):any{if(!tree||typeof tree!=='object')return;if(tree.type==='button'&&tree.props['aria-label']===label)return tree.props;for(const item of Object.values(tree.props||{}).flat()){const found=labelledButton(item,label);if(found)return found;}}
function audioElement(tree:any):any{if(!tree||typeof tree!=='object')return;if(tree.type==='audio')return tree.props;for(const item of Object.values(tree.props||{}).flat()){const found=audioElement(item);if(found)return found;}}
function elementProps(tree:any,type:string):any{if(!tree||typeof tree!=='object')return;if(tree.type===type)return tree.props;for(const item of Object.values(tree.props||{}).flat()){const found=elementProps(item,type);if(found)return found;}}
async function main(){
 // Repeated recordings replace object URLs; reset and unmount own the last URL.
 let h=harness();h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());h.strictCycle();
 for(let count=0;count<3;count++){await h.value.start();h.render();const stopped=h.value.stop();await h.flush();assert.ok(await stopped);assert.equal(h.urls.size,1);assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.timers.size,0);}
 assert.equal(h.revoked.length,2);h.value.reset();h.render();assert.equal(h.urls.size,0);assert.equal(h.value.url,'');h.unmount();assert.equal(h.lateUpdates,0);
 h=harness();h.state.microphone=async()=>{throw Object.assign(Error('denied'),{name:'NotAllowedError'});};h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());await h.value.start();h.render();assert.equal(h.value.phase,'idle');assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.timers.size,0);h.unmount();
 h=harness();const create=h.state.createRecorder;h.state.createRecorder=()=>{const recorder=create();recorder.throwStart=true;return recorder;};h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());await h.value.start();h.render();assert.equal(h.value.phase,'idle');assert.equal(h.streams[0].stops,1);assert.equal(h.timers.size,0);assert.ok(!speechSession.isSpeechCapturing());h.unmount();
 // A live input meter must close its analyser context and frame on cancellation.
 // An unavailable/suspended meter is different from a functioning but silent mic.
 h=harness();const frames=new Map<number,(time:number)=>void>();let frameId=0,closedContexts=0,disconnectedSources=0;
 h.context.requestAnimationFrame=(callback:(time:number)=>void)=>{frames.set(++frameId,callback);return frameId;};h.context.cancelAnimationFrame=(id:number)=>frames.delete(id);
 h.context.window.AudioContext=class{state='running';createMediaStreamSource(){return {connect(){},disconnect(){disconnectedSources++;}};}createAnalyser(){return {fftSize:1024,getFloatTimeDomainData(samples:Float32Array){samples.fill(.1);}};}resume(){return Promise.resolve();}close(){closedContexts++;return Promise.resolve();}};
 h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());await h.value.start();h.render();const firstFrame=[...frames.values()][0];frames.clear();firstFrame(120);h.render();assert.ok(h.value.level>.5);assert.equal(h.value.levelAvailable,true);h.value.cancel();h.render();assert.equal(frames.size,0);assert.equal(closedContexts,1);assert.equal(disconnectedSources,1);assert.equal(h.value.level,0);h.unmount();assert.equal(h.lateUpdates,0);
 // A pending permission result and a pending decode must not resurrect capture after unmount.
 h=harness();const permission=deferred<MediaStream>();h.state.microphone=()=>permission.promise;h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());
 const opening=h.value.start();h.unmount();const lateStream=h.stream();permission.resolve(lateStream);await opening;assert.equal(h.streams[0].stops,1);assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.lateUpdates,0);
 h=harness();const decode=deferred<any>();h.state.prepare=()=>decode.promise;h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());await h.value.start();h.render();const waiting=h.value.stop();await h.flush();h.unmount();assert.equal(await waiting,null);decode.resolve({blob:new Blob(['late']),silent:false,clipped:false});await h.flush();assert.equal(h.urls.size,0);assert.equal(h.lateUpdates,0);
 // Recorder exceptions still release tracks, waiters, the capture lock and the timer.
 h=harness();h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());await h.value.start();h.render();h.recorders[0].throwStop=true;assert.equal(await h.value.stop(),null);h.render();assert.equal(h.streams[0].stops,1);assert.equal(h.value.phase,'idle');assert.equal(h.timers.size,0);assert.ok(!speechSession.isSpeechCapturing());h.unmount();
 // Already queued old callbacks cannot cancel a new recording.
 h=harness();h.mount(()=>h.dependencies['@/hooks/useVoiceRecorder'].useVoiceRecorder());await h.value.start();h.render();const oldError=h.recorders[0].onerror,oldStop=h.recorders[0].onstop,oldTimer=[...h.timers.values()][0];h.value.cancel();await h.value.start();h.render();oldError();oldStop();oldTimer();assert.equal(h.recorders[1].state,'recording');assert.equal(h.streams[1].stops,0);assert.ok(speechSession.isSpeechCapturing());h.unmount();assert.ok(!speechSession.isSpeechCapturing());
 // In-flight playback cancellation must abort the fetch and ignore its late body.
 h=harness();const audioResponse=deferred<any>();let signal:AbortSignal|undefined;h.state.fetch=(_url,init)=>{signal=init.signal;return audioResponse.promise;};const useAudio=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>useAudio());assert.equal(h.value.speak(''),false);assert.equal(h.value.speak('你好'),true);h.unmount();assert.ok(signal?.aborted);audioResponse.resolve({ok:true,blob:async()=>new Blob(['x'.repeat(100)],{type:'audio/wav'})});await h.flush();assert.equal(h.urls.size,0);assert.equal(h.players.length,0);assert.equal(h.lateUpdates,0);assert.equal(h.timers.size,0);
 // A player cleanup exception must not prevent URL revocation or src release.
 h=harness();const audio=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>audio());h.value.speak('你好');await h.flush();assert.equal(h.urls.size,1);h.players[0].throwPause=true;h.unmount();assert.equal(h.urls.size,0);assert.equal(h.players[0].src,'');assert.equal(h.players[0].loaded,1);assert.equal(h.timers.size,0);
 // Replaying a downloaded word works without another network request.
 h=harness();let downloads=0;const fetchAudio=h.state.fetch;h.state.fetch=(url,init)=>{downloads++;return fetchAudio(url,init);};
 const Replay=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>Replay());
 for(let i=0;i<3;i++){h.value.speak('包',{pinyin:'bāo'});await h.flush();assert.equal(h.value.state,'playing');h.players.at(-1)!.onended();h.render();assert.equal(h.value.state,'idle');assert.equal(h.urls.size,0);}
 assert.equal(downloads,1);h.unmount();assert.equal(h.lateUpdates,0);
 // Workers TTS encodes at a fixed pace. Its declared playback rate survives
 // cached replays; ordinary local WAV clips retain their baked-in pace.
 h=harness();h.state.fetch=async()=>({ok:true,headers:new Headers({'X-Audio-Playback-Rate':'0.8'}),blob:async()=>new Blob(['x'.repeat(100)],{type:'audio/mpeg'}),json:async()=>({token:'',region:''})}) as any;
 const CloudAudio=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>CloudAudio());
 for(let i=0;i<2;i++){h.value.speak('你好');await h.flush();assert.equal((h.players.at(-1) as any).playbackRate,.8);h.players.at(-1)!.onended();h.render();}h.unmount();assert.equal(h.urls.size,0);
 // Switching buttons stops the previous sound; its late callbacks cannot stop
 // the new player or revoke the new player's object URL.
 h=harness();const Shared=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>[Shared(),Shared()]);
 h.value[0].speak('包');await h.flush();const oldEnd=h.players[0].onended;
 h.value[1].speak('爱');await h.flush();oldEnd();h.render();
 assert.equal(h.value[0].state,'idle');assert.equal(h.value[1].state,'playing');assert.equal(h.urls.size,1);assert.equal(h.players[0].src,'');
 h.unmount();assert.equal(h.urls.size,0);assert.equal(h.timers.size,0);
 // A late response to a cancelled word cannot start over the latest selection.
 h=harness();const late=deferred<Awaited<ReturnType<typeof fetchAudio>>>();let cancelled:AbortSignal|undefined;
 h.state.fetch=(url,init)=>{if(url.includes(encodeURIComponent('包'))){cancelled=init.signal;return late.promise;}return fetchAudio(url,init);};
 const Latest=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>Latest());h.value.speak('包');h.value.speak('爱');await h.flush();
 assert.ok(cancelled?.aborted);late.resolve({ok:true,blob:async()=>new Blob(['x'.repeat(100)],{type:'audio/wav'}),json:async()=>({token:'unit-token',region:'unit-region'})});await h.flush();assert.equal(h.players.length,1);assert.equal(h.value.state,'playing');h.unmount();
 // A device fallback is allowed only when its default reading matches the
 // authored pinyin. Alternate standalone polyphones must never silently change.
 for(const [text,pinyin,allowed] of [['包','bāo',true],['行','háng',false]] as const){
  h=harness();let spoken=0;h.context.window.speechSynthesis={getVoices:()=>[{lang:'zh-CN'}],addEventListener:()=>{},removeEventListener:()=>{},cancel:()=>{},speak:()=>{spoken++;}};
  h.state.fetch=async()=>{throw Error('provider unavailable');};const Device=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>Device());h.value.speak(text,{pinyin});await h.flush();assert.equal(spoken,Number(allowed));assert.equal(h.value.source,allowed?'device':'reference');h.unmount();assert.equal(h.timers.size,0);
 }
 // A synthesis timeout must cancel the utterance and remove voice listeners.
 h=harness();let utterance:any,synthesisCancelled=0;const listeners=new Set<unknown>();h.context.window.speechSynthesis={getVoices:()=>[{lang:'zh-CN'}],addEventListener:(_name:string,listener:unknown)=>listeners.add(listener),removeEventListener:(_name:string,listener:unknown)=>listeners.delete(listener),cancel:()=>{synthesisCancelled++;},speak:(speech:unknown)=>{utterance=speech;}};
 h.state.fetch=async()=>{throw Error('audio unavailable');};const Fallback=h.load('src/hooks/useChineseAudio.ts').useChineseAudio;h.mount(()=>Fallback());h.value.speak('你好');await h.flush();assert.ok(utterance);const synthesisTimeout=[...h.timers.values()][0];synthesisTimeout();h.render();assert.ok(synthesisCancelled>=2);assert.equal(utterance.onend,null);assert.equal(utterance.onstart,null);assert.equal(listeners.size,0);assert.equal(h.timers.size,0);h.unmount();
 // Browser recognition abort failure must not retain the capture lock or timeout.
 h=harness();let browser:any;class BrowserRecognizer{onend:any;onresult:any;onerror:any;start(){}abort(){throw Error('already-closed');}constructor(){browser=this;}}
 h.context.window.SpeechRecognition=BrowserRecognizer;const Speaking=h.load('src/components/study/Speaking.tsx').SpeakingLab;h.mount(()=>Speaking({pinyin:true,service:false,signedIn:true}));button(h.value,'Nói để nhận diện').onClick();h.render();assert.ok(speechSession.isSpeechCapturing());h.unmount();assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.timers.size,0);assert.equal(browser.onresult,null);assert.equal(browser.onend,null);assert.equal(h.lateUpdates,0);
 h=harness();h.context.window.SpeechRecognition=BrowserRecognizer;const Timed=h.load('src/components/study/Speaking.tsx').SpeakingLab;h.mount(()=>Timed({pinyin:true,service:false,signedIn:true}));button(h.value,'Nói để nhận diện').onClick();h.render();const timeout=[...h.timers.values()][0];timeout();h.render();assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.timers.size,0);assert.equal(button(h.value,'Nói để nhận diện').disabled,false);h.unmount();
 // Cancellation during a token request must not open the microphone afterwards.
 h=harness();const token=deferred<any>();let tokenSignal:AbortSignal|undefined,microphoneCalls=0;h.state.fetch=(_url,init)=>{tokenSignal=init.signal;return token.promise;};h.state.microphone=()=>{microphoneCalls++;return Promise.resolve(h.stream());};h.dependencies['microsoft-cognitiveservices-speech-sdk']={};
 const Pending=h.load('src/components/study/Speaking.tsx').SpeakingLab;h.mount(()=>Pending({pinyin:true,service:true,signedIn:true}));button(h.value,'Bắt đầu đánh giá').onClick();h.unmount();assert.ok(tokenSignal?.aborted);token.resolve({ok:true,json:async()=>({token:'unit-token',region:'unit-region'})});await h.flush();assert.equal(microphoneCalls,0);assert.equal(h.lateUpdates,0);assert.ok(!speechSession.isSpeechCapturing());
 h=harness();const cloudPermission=deferred<MediaStream>();h.state.microphone=()=>cloudPermission.promise;h.dependencies['microsoft-cognitiveservices-speech-sdk']={};const Delayed=h.load('src/components/study/Speaking.tsx').SpeakingLab;h.mount(()=>Delayed({pinyin:true,service:true,signedIn:true}));button(h.value,'Bắt đầu đánh giá').onClick();await h.flush();h.unmount();cloudPermission.resolve(h.stream());await h.flush();assert.equal(h.streams[0].stops,1);assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.lateUpdates,0);
 // A partial Azure constructor failure must close the audio configuration and microphone.
 h=harness();let audioClosed=0;h.dependencies['microsoft-cognitiveservices-speech-sdk']={SpeechConfig:{fromAuthorizationToken:()=>({})},AudioConfig:{fromStreamInput:()=>({close:()=>audioClosed++})},SpeechRecognizer:class{constructor(){throw Error('constructor');}}};
 const Cloud=h.load('src/components/study/Speaking.tsx').SpeakingLab;h.mount(()=>Cloud({pinyin:true,service:true,signedIn:true}));await button(h.value,'Bắt đầu đánh giá').onClick();await h.flush();assert.equal(audioClosed,1);assert.equal(h.streams[0].stops,1);assert.ok(!speechSession.isSpeechCapturing());h.unmount();
 // An Azure close failure must not skip the remaining cleanup.
 h=harness();audioClosed=0;let closed=0;h.dependencies['microsoft-cognitiveservices-speech-sdk']={SpeechConfig:{fromAuthorizationToken:()=>({})},AudioConfig:{fromStreamInput:()=>({close:()=>audioClosed++})},SpeechRecognizer:class{recognizeOnceAsync(){}close(){closed++;throw Error('already-closed');}},PronunciationAssessmentConfig:class{applyTo(){}},PronunciationAssessmentGradingSystem:{HundredMark:1},PronunciationAssessmentGranularity:{Phoneme:1}};
 const Azure=h.load('src/components/study/Speaking.tsx').SpeakingLab;h.mount(()=>Azure({pinyin:true,service:true,signedIn:true}));await button(h.value,'Bắt đầu đánh giá').onClick();await h.flush();assert.ok(speechSession.isSpeechCapturing());h.unmount();assert.equal(closed,1);assert.equal(audioClosed,1);assert.equal(h.streams[0].stops,1);assert.equal(h.timers.size,0);assert.ok(!speechSession.isSpeechCapturing());assert.equal(h.lateUpdates,0);
 // The capture sends one completed recording; a cancelled or late transcription
 // must not deliver a conversation turn.
 h=harness();let transcriptions=0;const words:string[]=[],recognition=deferred<any>();let recognitionSignal:AbortSignal|undefined;
 h.state.fetch=async(_url,init)=>{transcriptions++;recognitionSignal=init.signal;return recognition.promise;};
 const Capture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture,onText=(text:string)=>words.push(text);
 h.mount(()=>Capture({onText,compact:true}));h.strictCycle();
 labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();
 assert.equal(transcriptions,1);h.render();await h.flush();assert.equal(transcriptions,1);assert.equal(words.length,0);
 assert.ok(audioElement(h.value),'Replay must stay visible while recognition is pending.');
 button(h.value,'Hủy nhận diện').onClick();h.render();assert.ok(recognitionSignal?.aborted);
 recognition.resolve({ok:true,json:async()=>({text:'你好',language:'zh'})});await h.flush();assert.equal(words.length,0);h.unmount();assert.equal(h.urls.size,0);assert.equal(h.lateUpdates,0);
 h=harness();transcriptions=0;h.state.fetch=async()=>{transcriptions++;return {ok:true,json:async()=>({text:'今天晚上有空',language:'zh'})} as any;};
 const Success=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>Success({onText}));
 labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();await h.flush();
 assert.equal(transcriptions,1);assert.deepEqual(words,[],'Even agreeing readings stay editable before sending.');button(h.value,'Gửi câu này vào hội thoại').onClick();await h.flush();assert.deepEqual(words,['今天晚上有空']);assert.equal(h.urls.size,1);assert.equal(h.timers.size,0);
 // Playback ownership must stop the actual element even after its React ref is
 // detached while transcription replaces the replay controls.
 let replayPaused=0;audioElement(h.value).onPlay({currentTarget:{pause:()=>replayPaused++}});speechSession.stopSpeechPlayback();assert.equal(replayPaused,1);
 await button(h.value,'Nhờ AI nghe lại').onClick();await h.flush();assert.equal(transcriptions,2);assert.deepEqual(words,['今天晚上有空'],'Retrying one clip must not deliver a duplicate chat message.');
 h.unmount();assert.equal(h.urls.size,0);
 h=harness();const lateTranscript=deferred<any>();let unmountedSignal:AbortSignal|undefined;h.state.fetch=async(_url,init)=>{unmountedSignal=init.signal;return lateTranscript.promise;};
 const Departing=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>Departing({onText}));
 labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();h.unmount();assert.ok(unmountedSignal?.aborted);
 lateTranscript.resolve({ok:true,json:async()=>({text:'不应出现',language:'zh'})});await h.flush();assert.deepEqual(words,['今天晚上有空']);assert.equal(h.lateUpdates,0);assert.equal(h.timers.size,0);
 // Shadowing has no conversation callback, but must still recognize on Stop.
 h=harness();let shadowingRequests=0;h.state.fetch=async()=>{shadowingRequests++;return {ok:true,json:async()=>({text:'你好',language:'zh'})} as any;};
 const ShadowCapture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>ShadowCapture({reference:'你好！'}));
 labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();await h.flush();
 assert.equal(shadowingRequests,1);assert.ok(childText(h.value).includes('你好'));assert.ok(childText(h.value).includes('Câu chữ nhận diện khớp câu mẫu.'));h.unmount();
 // Silent audio gets a useful microphone warning and never consumes ASR work.
 h=harness();shadowingRequests=0;h.state.prepare=async(blob:Blob)=>({blob,silent:true,clipped:false,normalized:true});h.state.fetch=async()=>{shadowingRequests++;throw Error('must not transcribe silence');};
 const SilentCapture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>SilentCapture({}));labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();await h.flush();
 assert.equal(shadowingRequests,0);assert.ok(audioElement(h.value));assert.ok(childText(h.value).includes('Không thu được giọng nói rõ.'));h.unmount();
 // Interim results replace each other immediately, without making chat turns.
 h=harness();let liveRecognizer:any;class LiveRecognizer{onresult:any;onend:any;onerror:any;continuous=false;interimResults=false;lang='';start(){}abort(){}constructor(){liveRecognizer=this;}}
 h.context.window.SpeechRecognition=LiveRecognizer;
 const liveDrafts:string[]=[],liveTurns:string[]=[];h.state.fetch=async()=>({ok:true,json:async()=>({text:'你好吗？'})}) as any;
 const LiveCapture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>LiveCapture({onDraft:(text:string)=>liveDrafts.push(text),onText:(text:string)=>liveTurns.push(text)}));
 labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();assert.equal(liveRecognizer.interimResults,true);assert.equal(liveRecognizer.continuous,true);assert.equal(liveRecognizer.lang,'zh-CN');
 const interim=(text:string,final=false)=>({results:[{0:{transcript:text},isFinal:final}]});
 liveRecognizer.onresult(interim('你好'));await h.flush();assert.equal(liveDrafts.at(-1),'你好');assert.deepEqual(liveTurns,[]);
 liveRecognizer.onresult(interim('你好吗',true));await h.flush();assert.equal(liveDrafts.at(-1),'你好吗');
 const lateResult=liveRecognizer.onresult;labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();await h.flush();assert.deepEqual(liveTurns,[]);assert.equal(liveDrafts.at(-1),'你好吗？');button(h.value,'Gửi câu này vào hội thoại').onClick();await h.flush();assert.deepEqual(liveTurns,['你好吗？']);assert.equal(liveDrafts.at(-1),'');lateResult(interim('不应该出现'));assert.equal(liveDrafts.at(-1),'');h.unmount();assert.equal(h.timers.size,0);
 // Disagreeing AI/browser readings wait for an explicit choice/edit, rather than
 // silently posting a different word into the conversation.
 h=harness();h.context.window.SpeechRecognition=LiveRecognizer;h.state.fetch=async()=>({ok:true,json:async()=>({text:'我要买书。'})}) as any;
 const choices:string[]=[];const ChoiceCapture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>ChoiceCapture({onText:(text:string)=>choices.push(text)}));
 labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();liveRecognizer.onresult(interim('我要卖书。',true));labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();await h.flush();assert.deepEqual(choices,[]);assert.ok(childText(h.value).includes('Hai kết quả nhận diện khác nhau.'));
 elementProps(h.value,'textarea').onChange({target:{value:'我要买一本书。'}});h.render();button(h.value,'Gửi câu này vào hội thoại').onClick();await h.flush();assert.deepEqual(choices,['我要买一本书。']);h.unmount();assert.equal(h.timers.size,0);
 h=harness();h.context.window.SpeechRecognition=LiveRecognizer;h.state.fetch=async()=>{throw Error('local AI unavailable');};
 const FallbackCapture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>FallbackCapture({}));labelledButton(h.value,'Bắt đầu ghi âm').onClick();await h.flush();liveRecognizer.onresult(interim('你好',true));labelledButton(h.value,'Dừng ghi âm').onClick();await h.flush();await h.flush();assert.ok(childText(h.value).includes('你好'),'A failed local worker must not erase the live Shadowing transcript.');h.unmount();
 h=harness();h.context.window.SpeechRecognition=LiveRecognizer;const FailedRecorderCapture=h.load('src/components/study/VoiceCapture.tsx').VoiceCapture;h.mount(()=>FailedRecorderCapture({}));const startButton=labelledButton(h.value,'Bắt đầu ghi âm');startButton.onClick();startButton.onClick();await h.flush();assert.equal(h.recorders.length,1);assert.ok(liveRecognizer.onresult,'Double-click must not suppress live recognition.');h.recorders[0].onerror();await h.flush();assert.equal(liveRecognizer.onresult,null);assert.equal(h.timers.size,0);h.unmount();
 // Failed live service keeps recording/local AI available. Cancellation rejects
 // its queued callbacks and releases all native recognition timers/listeners.
 h=harness();h.context.window.SpeechRecognition=LiveRecognizer;const statuses:string[]=[],drafts:string[]=[];
 const native=h.dependencies['@/lib/live-mandarin'].startLiveMandarin((text:string)=>drafts.push(text),(status:string)=>statuses.push(status));
 const staleLive=liveRecognizer.onresult;liveRecognizer.onerror({error:'network'});assert.equal(statuses.at(-1),'failed');assert.equal(h.timers.size,0);assert.equal(liveRecognizer.onresult,null);staleLive(interim('晚到'));assert.deepEqual(drafts,[]);native.stop();
 h=harness();h.context.window.SpeechRecognition=LiveRecognizer;const continued:string[]=[];const restarting=h.dependencies['@/lib/live-mandarin'].startLiveMandarin((text:string)=>continued.push(text),()=>{});
 liveRecognizer.onresult(interim('你好',true));liveRecognizer.onend();const restart=[...h.timers.values()].at(-1)!;restart();liveRecognizer.onresult(interim('再见',true));assert.equal(continued.at(-1),'你好再见');restarting.stop();assert.equal(h.timers.size,0);
 // Exercise the real conversation component: ASR must create a chat bubble even
 // while VoiceCapture is finishing its busy state, not only fill an input box.
 h=harness();h.dependencies['@/hooks/useChineseAudio']=h.load('src/hooks/useChineseAudio.ts');
 h.dependencies['@/components/study/VoiceCapture']={VoiceCapture:'voice-capture'};
 h.dependencies['@/components/study/ConversationCatalog']={ConversationCatalog:'catalog'};
 h.dependencies['@/components/study/ChineseText']={ChineseText:'ChineseText'};
 h.dependencies['@/components/study/common']={PageHeading:'heading',AudioButton:'AudioButton'};
 h.dependencies['@/lib/conversation-scenarios']={scenarios};
 h.dependencies['@/store/useStudyStore']={useStudyStore:(selector:any)=>selector({data:{services:{ai:false},profile:{rate:1,muted:0}},announce:()=>{}})};
 const Conversation=h.load('src/app/conversation/page.tsx').default;h.mount(()=>Conversation());
 elementProps(h.value,'voice-capture').onBusyChange(true);h.render();
 elementProps(h.value,'voice-capture').onDraft('我叫小',false);await h.flush();assert.ok(JSON.stringify(h.value).includes('我叫小'),'Interim speech appears in a draft chat bubble before Stop.');
 elementProps(h.value,'voice-capture').onDraft('',false);h.render();
 elementProps(h.value,'voice-capture').onText('我叫小林。',true);await h.flush();
 assert.ok(JSON.stringify(h.value).includes('我叫小林。'),'Spoken text must appear in chat.');
 assert.ok(JSON.stringify(h.value).includes('很高兴认识你！你是哪国人？'),'Guided conversation advances after the spoken reply.');
 assert.equal(h.players.length,0,'A reply must not interrupt the learner listening to their own clip.');
 const expiredVoice=elementProps(h.value,'voice-capture').onText;elementProps(h.value,'catalog').onSelect('cafe');h.render();expiredVoice('过期录音不该发送',false);await h.flush();
 assert.ok(!JSON.stringify(h.value).includes('过期录音不该发送'));h.unmount();
 console.log('PASS: actual hook/component cleanup under deterministic adapters: repeated URL replacement, strict-effect replay, cancellation, delayed permission/decode/playback/transcription, one transcription per completed recording, stale callbacks, recorder/recognizer/SDK failures, tracks, timers and capture locks. No microphone or cloud requests.');
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
