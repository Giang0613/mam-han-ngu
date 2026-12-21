'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import Script from 'next/script';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ExternalLink,Play,Pause,Repeat2,RotateCcw,Video,Subtitles,SkipBack,SkipForward,Eye,EyeOff} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {cueAtTime,shadowingLoop,shadowingTime,type ShadowingCue,type ShadowingLesson} from '@/lib/shadowing';
import type {ShadowingTranscript} from '@/lib/shadowing-transcript';
import type {ImportJob} from '@/lib/shadowing-import';
import {ShadowingImportStatus} from './ShadowingImportStatus';
import {ShadowingModes,ShadowingPractice} from './ShadowingPractice';
import type {ShadowingMode} from '@/lib/shadowing-practice';
import {clearSpeechPlayback,isSpeechCapturing,registerSpeechPlayback,stopSpeechPlayback} from '@/lib/speech-session';

type YouTubePlayer={playVideo():void;pauseVideo():void;seekTo(seconds:number,allowSeekAhead:boolean):void;getCurrentTime():number;getDuration():number;getPlaybackRate():number;getAvailablePlaybackRates():number[];setPlaybackRate(rate:number):void;destroy():void};
type YouTubeApi={Player:new(target:HTMLIFrameElement,options:{events:{onReady():void;onStateChange(event:{data:number}):void;onPlaybackRateChange(event:{data:number}):void;onError(event:{data:number}):void;onAutoplayBlocked():void}})=>YouTubePlayer};
declare global{interface Window{YT?:YouTubeApi;onYouTubeIframeAPIReady?:()=>void}}

const noCues:ShadowingCue[]=[];
export function ShadowingOnlineStudio({lesson,transcript,importJob}:{lesson:ShadowingLesson;transcript:ShadowingTranscript|null;importJob?:ImportJob}){
 const {locale,t}=useLocale(),[activated,setActivated]=useState(!!lesson.source.personal),[ready,setReady]=useState(false),[playing,setPlaying]=useState(false),[waiting,setWaiting]=useState(false),[error,setError]=useState('');
 const [time,setTime]=useState(0),[duration,setDuration]=useState(lesson.duration),[rate,setRate]=useState(1),[rates,setRates]=useState([1]),[start,setStart]=useState(0),[end,setEnd]=useState(10),[loop,setLoop]=useState(false);
 const [selected,setSelected]=useState(0),[pinyin,setPinyin]=useState(true),[translation,setTranslation]=useState(true),[follow,setFollow]=useState(true),[panel,setPanel]=useState<'subtitles'|'tools'>('subtitles');
 const [mode,setMode]=useState<ShadowingMode>('shadowing'),[videoVisible,setVideoVisible]=useState(false);
 const cues=transcript?.cues??noCues;
 const mount=useRef<HTMLDivElement>(null),player=useRef<YouTubePlayer|null>(null),owner=useRef(Symbol('shadowing-youtube')),delay=useRef<ReturnType<typeof setTimeout>|null>(null),bounds=useRef<{start:number;end:number}|null>(null),repeating=useRef(false),segment=useRef<ShadowingCue|null>(null),lines=useRef<HTMLDivElement>(null),line=useRef<HTMLButtonElement>(null),cueList=useRef(cues);
 const active=cueAtTime(cues,time),focused=active>=0?active:selected,cue=cues[focused];
 const completed=useRef<{start:number;end:number}|null>(null);
 const range=shadowingLoop(start,end,duration);
 useEffect(()=>{bounds.current=shadowingLoop(start,end,duration);repeating.current=loop;},[start,end,duration,loop]); // The player survives edits to loop bounds.
 useEffect(()=>{cueList.current=cues;},[cues]); // Locale refreshes must not recreate the YouTube iframe.
 const pause=useCallback(()=>{if(delay.current)clearTimeout(delay.current);delay.current=null;repeating.current=false;segment.current=null;setLoop(false);setWaiting(false);player.current?.pauseVideo();clearSpeechPlayback(owner.current);},[]);
 const play=useCallback(()=>{
  if(isSpeechCapturing()){setError('Dừng ghi âm trước khi phát video.');return;}
  completed.current=null;setError('');player.current?.playVideo();
 },[]);
 useEffect(()=>{
  if(!follow||panel!=='subtitles')return;
  const list=lines.current,item=line.current;if(!list||!item)return;
  // Following a sentence must never scroll the page or move the video.
  const top=item.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop,bottom=top+item.offsetHeight;
  if(top<list.scrollTop)list.scrollTop=top;
  else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight;
 },[focused,follow,panel,pinyin,translation]);
 useEffect(()=>{
  if(!activated||!mount.current)return;
  let alive=true,mediaPlaying=false,instance:YouTubePlayer|null=null,timeout:ReturnType<typeof setTimeout>|null=null,poll:ReturnType<typeof setInterval>|null=null;
  const identity=owner.current,container=mount.current,previous=window.onYouTubeIframeAPIReady;
  // Load the embed and its control API in parallel, after the learner opens it.
  const frame=document.createElement('iframe');
  frame.title='YouTube';
  frame.src=`https://www.youtube-nocookie.com/embed/${lesson.youtubeId}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&playsinline=1&rel=0&cc_load_policy=1&cc_lang_pref=zh`;
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  container.replaceChildren(frame);
  const cancelGap=()=>{if(delay.current)clearTimeout(delay.current);delay.current=null;if(alive)setWaiting(false);};
  const repeat=()=>{
   if(!repeating.current||!bounds.current||delay.current||!instance)return;
   completed.current=bounds.current;mediaPlaying=false;instance.pauseVideo();clearSpeechPlayback(identity);setWaiting(true);
   delay.current=setTimeout(()=>{
    delay.current=null;if(!alive||!instance||!repeating.current||!bounds.current)return;
    setWaiting(false);if(isSpeechCapturing())return;
    instance.seekTo(bounds.current.start,true);instance.playVideo();
   },1200);
  };
  const initialize=()=>{
   if(!alive||instance||!window.YT?.Player)return;
   instance=new window.YT.Player(frame,{events:{
    onReady(){
     if(!alive||!instance)return;if(timeout)clearTimeout(timeout);
     setReady(true);setError('');const actualDuration=instance.getDuration();if(actualDuration>0)setDuration(actualDuration);
     const available=instance.getAvailablePlaybackRates();setRates(available.length?available:[1]);
     poll=setInterval(()=>{
      if(!alive||!instance)return;
      const current=instance.getCurrentTime();
      if(mediaPlaying&&repeating.current&&bounds.current&&current>=bounds.current.end&&!delay.current)repeat();
      else if(mediaPlaying&&segment.current){
       const chosen=segment.current;
       if(current<chosen.start-.5||current>chosen.end+1)segment.current=null; // Native seeking leaves sentence mode.
       else if(current>=chosen.end){completed.current=chosen;segment.current=null;mediaPlaying=false;instance.pauseVideo();clearSpeechPlayback(identity);setPlaying(false);}
      }
      // YouTube acknowledges pause after the boundary. Keep the completed sentence,
      // rather than briefly selecting the next adjacent caption during that latency.
      const held=completed.current;if(held&&(current<held.start-.5||current>held.end+1))completed.current=null;
      const display=!mediaPlaying&&held&&current>=held.end&&current<=held.end+1?held.end-.001:current;
      setTime(display);const currentLine=cueAtTime(cueList.current,display);if(currentLine>=0)setSelected(currentLine);
     },150);
    },
    onStateChange({data}){
     if(!alive||!instance)return;
     if(data===1){
      if(isSpeechCapturing()){instance.pauseVideo();return;}
      // YouTube also emits PLAYING after buffering; don't stop this same player.
      completed.current=null;mediaPlaying=true;clearSpeechPlayback(identity);stopSpeechPlayback();registerSpeechPlayback(identity,()=>{mediaPlaying=false;cancelGap();repeating.current=false;segment.current=null;setLoop(false);instance?.pauseVideo();});setPlaying(true);setError('');
     }else if(data===2||data===0){mediaPlaying=false;setPlaying(false);clearSpeechPlayback(identity);if(data===0)repeat();}
    },
    onPlaybackRateChange({data}){if(alive)setRate(data);},
    onError(){if(alive){mediaPlaying=false;cancelGap();clearSpeechPlayback(identity);setPlaying(false);setError('YouTube chưa phát được video này. Bạn có thể mở kênh gốc để xem.');}},
    onAutoplayBlocked(){if(alive){mediaPlaying=false;cancelGap();clearSpeechPlayback(identity);setPlaying(false);setError('Hãy bấm nút phát bên trong video YouTube.');}},
   }});player.current=instance;
  };
  const apiReady=()=>{previous?.();initialize();};window.onYouTubeIframeAPIReady=apiReady;initialize();
  timeout=setTimeout(()=>{if(alive&&!poll)setError('YouTube chưa phát được video này. Bạn có thể mở kênh gốc để xem.');},15000);
  return()=>{alive=false;cancelGap();if(timeout)clearTimeout(timeout);if(poll)clearInterval(poll);clearSpeechPlayback(identity);if(window.onYouTubeIframeAPIReady===apiReady)window.onYouTubeIframeAPIReady=previous;try{instance?.destroy();}catch{}player.current=null;container.replaceChildren();};
 },[activated,lesson.id,lesson.youtubeId]);
 // Metadata/captions can arrive while watching; update the title without recreating the iframe.
 useEffect(()=>{const frame=mount.current?.querySelector('iframe');if(frame)frame.title=lesson.source.title;},[activated,lesson.source.title]);
 function changeRange(which:'start'|'end',value:number){pause();setLoop(false);repeating.current=false;if(which==='start')setStart(value);else setEnd(value);}
 function toggleLoop(){
  pause();if(loop){setLoop(false);repeating.current=false;return;}
  if(!range||!ready)return;bounds.current=range;repeating.current=true;setLoop(true);player.current?.seekTo(range.start,true);play();
 }
 function selectLine(index:number,start=true){
  const item=cues[index];if(!item)return;
  pause();setSelected(index);setTime(item.start);setStart(item.start);setEnd(item.end);bounds.current=item;segment.current=item;
  if(mode!=='shadowing'&&index!==focused)setVideoVisible(false);
  player.current?.seekTo(item.start,true);if(start&&ready)play();
 }
 function changeMode(next:ShadowingMode){pause();setLoop(false);repeating.current=false;segment.current=cue??null;setMode(next);setVideoVisible(false);}
 function repeatLine(){
  pause();if(loop||!cue||!ready||!shadowingLoop(cue.start,cue.end,duration))return;
  setStart(cue.start);setEnd(cue.end);bounds.current=cue;repeating.current=true;setLoop(true);player.current?.seekTo(cue.start,true);play();
 }
 return <Localize><main className="workspace shadowing-workspace shadowing-online-workspace">
  {activated&&<Script id="youtube-iframe-api" src="https://www.youtube.com/iframe_api" strategy="afterInteractive" onReady={()=>window.onYouTubeIframeAPIReady?.()} onError={()=>setError('YouTube chưa phát được video này. Bạn có thể mở kênh gốc để xem.')}/>}
  <section className="shadowing-studio" data-mode={mode} aria-label="Không gian luyện shadowing">
   <header className="shadowing-heading shadowing-online-heading"><div className="shadowing-heading-title"><Link href="/shadowing" className="shadowing-back" aria-label="Về thư viện Shadowing"><ArrowLeft size={20}/></Link><h1 className="sr-only">Shadowing</h1><ShadowingModes mode={mode} onChange={changeMode} disabled={!cue}/></div>{mode==='shadowing'?<div className="shadowing-online-tabs" aria-label="Bảng luyện video"><button type="button" aria-pressed={panel==='subtitles'} onClick={()=>setPanel('subtitles')}><Subtitles size={16}/>Phụ đề</button><button type="button" aria-pressed={panel==='tools'} onClick={()=>setPanel('tools')}><Repeat2 size={16}/>Lặp đoạn</button></div>:<Button variant="ghost" size="sm" className="shadowing-practice-source" onClick={()=>{changeMode('shadowing');setPanel('tools');}}><Repeat2/>Lặp đoạn</Button>}</header>
   <div className="shadowing-grid">
    <div className="shadowing-left">
     <div className="shadowing-screen shadowing-online-screen" aria-busy={activated&&!ready} data-masked={activated&&mode!=='shadowing'&&!videoVisible}>
      {!activated?<button className="shadowing-load-video" type="button" onClick={()=>setActivated(true)}><Image src={lesson.poster} alt="" width={1280} height={720} unoptimized/><span><Video size={30}/><strong>Tải video từ YouTube</strong><small>Phát từ kênh của tác giả</small></span></button>:<div className="shadowing-youtube-mount" ref={mount}/>}
      {activated&&!ready&&<div className="shadowing-loading" role="status"><span>{error||t('Đang tải video…')}</span></div>}
      {activated&&ready&&mode!=='shadowing'&&<button type="button" className="shadowing-mask-toggle" onClick={()=>setVideoVisible(!videoVisible)}>{videoVisible?<EyeOff size={17}/>:<Eye size={17}/>} {videoVisible?'Ẩn video':'Hiện video để xem phụ đề'}</button>}
     </div>
     {mode==='shadowing'&&(!importJob||cue)&&<div className="shadowing-caption shadowing-online-caption" aria-label="Câu đang luyện"><strong lang="zh-Hans" translate="no">{cue?.zh??lesson.zhTitle}</strong>{cue&&pinyin&&<span className="pinyin" lang="zh-Latn" translate="no">{cue.py}</span>}{translation&&<p>{cue?(locale==='en'?cue.en:cue.vi):(locale==='en'?lesson.descriptionEn:lesson.description)}</p>}</div>}
     <div className="shadowing-transport"><div className="shadowing-play-controls">{cue&&<Button variant="ghost" size="icon" aria-label="Câu trước" disabled={!ready||focused===0} onClick={()=>selectLine(focused-1,mode==='shadowing')}><SkipBack/></Button>}<Button className="shadowing-main-play" disabled={!ready} aria-label={playing||waiting?'Dừng video':'Phát video'} onClick={()=>playing||waiting?pause():mode==='shadowing'||!cue?play():selectLine(focused)}>{playing||waiting?<Pause/>:<Play/>}{playing?'Tạm dừng':waiting?'Dừng lặp':'Phát video'}</Button>{cue&&<Button variant="ghost" size="icon" aria-label="Câu sau" disabled={!ready||focused===cues.length-1} onClick={()=>selectLine(focused+1,mode==='shadowing')}><SkipForward/></Button>}<span className="shadowing-clock" aria-live="off">{shadowingTime(time)} / {shadowingTime(duration)}</span></div><div className="shadowing-play-options">{cue&&<button type="button" disabled={!ready||!shadowingLoop(cue.start,cue.end,duration)} aria-pressed={loop} className={loop?'active':''} onClick={repeatLine}><Repeat2 size={16}/>Lặp câu</button>}<label>Tốc độ<select aria-label="Tốc độ video" value={rate} disabled={!ready} onChange={event=>player.current?.setPlaybackRate(Number(event.target.value))}>{rates.map(speed=><option key={speed} value={speed}>{speed}×</option>)}</select></label></div></div>
     {error&&<p className="shadowing-error feedback incorrect" role="alert">{error}</p>}
     <footer className="shadowing-player-footer"><p role="status" className={waiting?'shadowing-turn':'shadowing-hint'}>{waiting?'Đến lượt bạn nhại lại. Đoạn mẫu sẽ tự lặp.':'Chọn đoạn ngắn, nghe kỹ và nói theo.'}</p><a href={lesson.source.originalUrl} target="_blank" rel="noreferrer" className="shadowing-origin-link"><ExternalLink size={14}/>Mở trên YouTube</a></footer>
    </div>
    <aside className="shadowing-sidebar shadowing-online-sidebar">
     {mode!=='shadowing'&&cue?<ShadowingPractice key={mode+cue.id} mode={mode} cues={cues} index={focused} ready={ready} onSelect={index=>selectLine(index,false)} onListen={()=>selectLine(focused)} beforeRecord={pause} revealed={videoVisible}/>:<>
     {panel==='subtitles'?<section className="shadowing-transcript" aria-label="Phụ đề video">
      <header><h2><Subtitles size={20}/>Phụ đề</h2></header>
      {importJob&&!transcript?<ShadowingImportStatus job={importJob}/>:transcript?<><p className="shadowing-transcript-draft">{transcript.method==='publisher'?'Phụ đề Trung từ nguồn gốc · pinyin và dịch máy, chưa duyệt.':'Nhận dạng giọng nói · pinyin và dịch máy, chưa duyệt.'}</p><div className="shadowing-display-options"><label><input type="checkbox" checked={pinyin} onChange={event=>setPinyin(event.target.checked)}/>Pinyin</label><label><input type="checkbox" checked={translation} onChange={event=>setTranslation(event.target.checked)}/>Nghĩa</label><label><input type="checkbox" checked={follow} onChange={event=>setFollow(event.target.checked)}/>Tự cuộn</label></div>
      <div ref={lines} className="shadowing-lines">{cues.map((item,index)=><button type="button" disabled={!ready} ref={index===focused?line:undefined} key={item.id} className={`shadowing-line ${index===focused?'active':''}`} aria-current={index===focused?'true':undefined} aria-label={`${t('Nghe câu')} ${index+1}`} onClick={()=>selectLine(index)}><span className="shadowing-line-play">{index===active&&playing?<Pause size={16}/>:<Play size={16}/>}</span><span className="shadowing-line-copy"><span className="shadowing-line-meta">{String(index+1).padStart(2,'0')} <time>{shadowingTime(item.start)}</time></span><strong lang="zh-Hans" translate="no">{item.zh}</strong>{pinyin&&<span lang="zh-Latn" translate="no">{item.py}</span>}{translation&&<small>{locale==='en'?item.en:item.vi}</small>}</span>{index===active&&playing&&<span className="shadowing-playing-dot" aria-hidden="true"/>}</button>)}</div><footer><span>{cues.length} {t('câu luyện')}</span><span>{!ready?'Tải video để chọn câu':'Bấm câu để nghe lại'}</span></footer></>:<div className="shadowing-transcript-empty"><Subtitles size={32}/><p>Nguồn này chỉ có chữ trong hình hoặc phụ đề CC. Chưa có dữ liệu câu và thời gian phù hợp để hiển thị tại đây.</p><Button variant="outline" onClick={()=>setPanel('tools')}>Luyện với lặp A–B</Button><a href={lesson.source.originalUrl} target="_blank" rel="noreferrer">Mở trên YouTube<ExternalLink size={13}/></a></div>}
     </section>:<div className="shadowing-online-tools">
     <section className="shadowing-online-panel"><h2><Repeat2 size={18}/>Lặp đoạn A–B</h2><p>Đặt A ở đầu câu, B ở cuối câu, rồi bật lặp. Mỗi lượt có khoảng nghỉ để bạn nói theo.</p><div className="shadowing-ab-fields"><label>Điểm A (giây)<input aria-label="Điểm A (giây)" type="number" min="0" max={duration} step="0.1" value={Number.isFinite(start)?start:''} onChange={event=>changeRange('start',event.target.value===''?NaN:Number(event.target.value))}/></label><label>Điểm B (giây)<input aria-label="Điểm B (giây)" type="number" min="0" max={duration} step="0.1" value={Number.isFinite(end)?end:''} onChange={event=>changeRange('end',event.target.value===''?NaN:Number(event.target.value))}/></label></div><div className="shadowing-ab-markers"><Button size="sm" variant="outline" disabled={!ready} onClick={()=>changeRange('start',Math.round(time*10)/10)}>Đặt A tại đây</Button><Button size="sm" variant="outline" disabled={!ready} onClick={()=>changeRange('end',Math.round(time*10)/10)}>Đặt B tại đây</Button></div>{!range&&<p className="shadowing-ab-error" role="status">B phải sau A ít nhất nửa giây và nằm trong video.</p>}<Button className="shadowing-ab-loop" disabled={!ready||!range} aria-pressed={loop} onClick={toggleLoop}><Repeat2 size={16}/>{loop?'Tắt lặp đoạn':'Bật lặp đoạn'}</Button><Button variant="ghost" size="sm" disabled={!ready} onClick={()=>{pause();setLoop(false);repeating.current=false;player.current?.seekTo(0,true);}}><RotateCcw size={14}/>Về đầu video</Button></section>
     <section className="shadowing-online-panel"><h2>Phụ đề & chất lượng</h2><p>Chọn chất lượng hình trong cài đặt YouTube. Tốc độ thực tế và chất lượng phụ thuộc video, thiết bị và đường truyền.</p></section>
     </div>}
     </>}
    </aside>
   </div>
  </section>
 </main></Localize>;
}
