'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Headphones,Play,Pause,SkipBack,SkipForward,Repeat2,Eye,EyeOff,Subtitles,ArrowUpRight,ArrowLeft} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {ShadowingModes,ShadowingPractice} from './ShadowingPractice';
import {clearSpeechPlayback,isSpeechCapturing,registerSpeechPlayback,stopSpeechPlayback} from '@/lib/speech-session';
import {cueAtTime,shadowingTime,type ShadowingCue,type ShadowingLesson} from '@/lib/shadowing';
import type {ShadowingMode as Mode} from '@/lib/shadowing-practice';

export function ShadowingStudio({lesson}:{lesson:ShadowingLesson}){
 return <main className="workspace shadowing-workspace">
  <ShadowingPlayer key={lesson.id} lesson={lesson}/>
 </main>;
}

function ShadowingPlayer({lesson}:{lesson:ShadowingLesson}){
 const {locale,t}=useLocale();
 const [mode,setMode]=useState<Mode>('shadowing'),[selected,setSelected]=useState(0),[time,setTime]=useState(0),[playing,setPlaying]=useState(false),[waiting,setWaiting]=useState(false),[loop,setLoop]=useState(false),[rate,setRate]=useState(1),[pinyin,setPinyin]=useState(true),[translation,setTranslation]=useState(true),[revealed,setRevealed]=useState(true),[follow,setFollow]=useState(true),[error,setError]=useState('');
 const player=useRef<HTMLVideoElement>(null),line=useRef<HTMLButtonElement>(null),transcript=useRef<HTMLDivElement>(null),owner=useRef(Symbol('shadowing-video')),delay=useRef<ReturnType<typeof setTimeout>|null>(null),range=useRef<ShadowingCue|null>(null),boundaryHandled=useRef(false),pending=useRef(0),alive=useRef(true);
 const cue=lesson.cues[selected],active=cueAtTime(lesson.cues,time),showText=revealed;
 const cancelDelay=useCallback(()=>{if(delay.current)clearTimeout(delay.current);delay.current=null;setWaiting(false);},[]);
 const pause=useCallback(()=>{pending.current++;cancelDelay();player.current?.pause();clearSpeechPlayback(owner.current);},[cancelDelay]);
 const play=useCallback(async()=>{
  const video=player.current;if(!video)return;
  if(isSpeechCapturing()){setError('Dừng ghi âm trước khi phát video.');return;}
  const run=++pending.current;setError('');
  try{await video.play();}catch{if(alive.current&&run===pending.current)setError('Chưa phát được video. Hãy bấm phát lại.');}
 },[]);
 const selectLine=useCallback((index:number,start=true)=>{
  pause();const next=Math.min(lesson.cues.length-1,Math.max(0,index)),item=lesson.cues[next];
  setSelected(next);setTime(item.start);range.current=item;
  if(mode!=='shadowing')setRevealed(false);
  if(player.current)player.current.currentTime=item.start;
  if(start)void play();
 },[lesson.cues,pause,play,mode]);
 const toggle=()=>{if(playing||waiting)pause();else{cancelDelay();const video=player.current;if(video&&range.current&&video.currentTime>=range.current.end-.05)video.currentTime=range.current.start;else if(video&&video.currentTime>=lesson.duration-.1)video.currentTime=0;void play();}};
 useEffect(()=>{
  alive.current=true;
  const video=player.current,identity=owner.current;
  return()=>{alive.current=false;if(delay.current)clearTimeout(delay.current);video?.pause();clearSpeechPlayback(identity);};
 },[]);
 const syncPlayback=useCallback(()=>{
  const video=player.current;if(!video)return;
  const current=video.currentTime,segment=range.current??{start:0,end:lesson.duration};
  if(current>=segment.end){
   if(video.paused||boundaryHandled.current)return;
   boundaryHandled.current=true;video.pause();setTime(segment.end);clearSpeechPlayback(owner.current);
   if(loop){setWaiting(true);delay.current=setTimeout(()=>{delay.current=null;setWaiting(false);video.currentTime=segment.start;void play();},1200);}
   return;
  }
  setTime(current);const index=cueAtTime(lesson.cues,current);if(index>=0)setSelected(index);
 },[loop,lesson.cues,lesson.duration,play]);
 useEffect(()=>{
  if(!playing)return;
  let frame=0,lastUpdate=0;
  const tick=(now:number)=>{if(now-lastUpdate>=60){lastUpdate=now;syncPlayback();}frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[playing,syncPlayback]);
 useEffect(()=>{
  if(!follow||!playing||!window.matchMedia('(min-width: 1100px)').matches)return;
  const panel=transcript.current,item=line.current;if(!panel||!item)return;
  // Scroll only the transcript pane; following a cue must not move the video.
  const top=item.getBoundingClientRect().top-panel.getBoundingClientRect().top+panel.scrollTop,bottom=top+item.offsetHeight;
  if(top<panel.scrollTop)panel.scrollTop=top;
  else if(bottom>panel.scrollTop+panel.clientHeight)panel.scrollTop=bottom-panel.clientHeight;
 },[selected,follow,playing]);
 function changeMode(next:Mode){pause();setLoop(false);range.current=cue;setMode(next);setRevealed(next==='shadowing');}
 function startVideo(){
  if(isSpeechCapturing()){player.current?.pause();setError('Dừng ghi âm trước khi phát video.');return;}
  boundaryHandled.current=false;stopSpeechPlayback();registerSpeechPlayback(owner.current,()=>{pending.current++;if(delay.current)clearTimeout(delay.current);delay.current=null;setWaiting(false);player.current?.pause();});setPlaying(true);
 }
 return <Localize><section className="shadowing-studio" data-mode={mode} aria-label="Không gian luyện shadowing">
  <header className="shadowing-heading"><div className="shadowing-heading-title"><Link href="/shadowing" className="shadowing-back" aria-label="Về thư viện Shadowing"><ArrowLeft size={20}/></Link><h1 className="sr-only">Shadowing</h1><ShadowingModes mode={mode} onChange={changeMode}/></div></header>
  <div className="shadowing-grid">
   <div className="shadowing-left">
    <div className="shadowing-screen" data-masked={mode!=='shadowing'&&!revealed}>
     <video ref={player} src={lesson.video} poster={lesson.poster} preload="metadata" controls playsInline aria-label={locale==='en'?lesson.titleEn:lesson.title} onPlay={startVideo} onTimeUpdate={syncPlayback} onPause={()=>{setPlaying(false);clearSpeechPlayback(owner.current);}} onEnded={()=>{setPlaying(false);clearSpeechPlayback(owner.current);}} onSeeking={()=>{if(player.current){const current=player.current.currentTime;setTime(current);const index=cueAtTime(lesson.cues,current);if(index>=0)setSelected(index);if(range.current&&(current<range.current.start-.1||current>range.current.end+.1))range.current=null;}}} onError={()=>{pause();setError('Chưa tải được video. Hãy tải lại trang hoặc mở nguồn gốc.');}}>
      <track kind="captions" src={lesson.captions} srcLang="zh" label="中文"/>
     </video>
     <span className="shadowing-screen-label"><Headphones size={13}/> SHADOWING STUDIO</span>
     {mode!=='shadowing'&&<button type="button" className="shadowing-mask-toggle" onClick={()=>setRevealed(!revealed)}>{revealed?<EyeOff size={17}/>:<Eye size={17}/>} {revealed?'Ẩn video':'Hiện video để xem phụ đề'}</button>}
    </div>
    {mode==='shadowing'&&<div className="shadowing-caption" aria-label="Câu đang luyện">
     <span className="shadowing-cue-number">{t('Câu')} {selected+1} / {lesson.cues.length}</span>
     {showText?<><strong lang="zh-Hans" translate="no">{cue.zh}</strong>{pinyin&&<span className="pinyin" lang="zh-Latn" translate="no">{cue.py}</span>}{translation&&<p>{locale==='en'?cue.en:cue.vi}</p>}</>:<p>Phụ đề đang ẩn. Tập trung nghe câu mẫu.</p>}
    </div>}
    <div className="shadowing-transport">
     <div className="shadowing-play-controls"><Button variant="ghost" size="icon" aria-label="Câu trước" disabled={selected===0} onClick={()=>selectLine(selected-1,mode==='shadowing')}><SkipBack/></Button><Button className="shadowing-main-play" aria-label={playing||waiting?'Dừng video':'Phát video'} onClick={toggle}>{playing||waiting?<Pause/>:<Play/>}{playing?'Tạm dừng':waiting?'Dừng lặp':'Phát video'}</Button><Button variant="ghost" size="icon" aria-label="Câu sau" disabled={selected===lesson.cues.length-1} onClick={()=>selectLine(selected+1,mode==='shadowing')}><SkipForward/></Button><span className="shadowing-clock">{shadowingTime(time)} / {shadowingTime(lesson.duration)}</span></div>
     <div className="shadowing-play-options"><button type="button" aria-pressed={loop} className={loop?'active':''} onClick={()=>{if(waiting)pause();setLoop(!loop);range.current=loop?null:cue;}}><Repeat2 size={16}/>Lặp câu</button><label>Tốc độ<select aria-label="Tốc độ video" value={rate} onChange={event=>{const speed=Number(event.target.value);setRate(speed);if(player.current){player.current.playbackRate=speed;player.current.preservesPitch=true;}}}>{[.5,.75,1,1.25].map(speed=><option key={speed} value={speed}>{speed}×</option>)}</select></label></div>
    </div>
    {error&&<p className="shadowing-error feedback incorrect" role="alert">{error} <a href={lesson.source.url} target="_blank" rel="noreferrer">Mở nguồn gốc</a></p>}
    <footer className="shadowing-player-footer">
     <p className={waiting?'shadowing-turn':'shadowing-hint'} role="status">{waiting?'Đến lượt bạn nhại lại. Câu mẫu sẽ tự lặp.':'Nghe trước, nói theo sau.'}</p>
    </footer>
   </div>
   <div className="shadowing-sidebar">
    {mode!=='shadowing'&&<ShadowingPractice key={mode+cue.id} mode={mode} cues={lesson.cues} index={selected} ready onSelect={index=>selectLine(index,false)} onListen={()=>selectLine(selected)} beforeRecord={pause} revealed={revealed}/>}
   {mode==='shadowing'&&<aside className="shadowing-transcript" aria-label="Phụ đề video">
    <header><h2><Subtitles size={20}/>Phụ đề</h2><button type="button" className="shadowing-reveal" aria-label={showText?'Ẩn phụ đề':'Hiện phụ đề'} aria-pressed={showText} onClick={()=>setRevealed(!showText)}>{showText?<Eye size={18}/>:<EyeOff size={18}/>}</button></header>
    {lesson.source.personal&&<p className="shadowing-transcript-draft">Phụ đề, pinyin và bản dịch máy chưa được giáo viên duyệt.</p>}
    <div className="shadowing-display-options"><label><input type="checkbox" checked={pinyin} onChange={event=>setPinyin(event.target.checked)}/>Pinyin</label><label><input type="checkbox" checked={translation} onChange={event=>setTranslation(event.target.checked)}/>Nghĩa</label><label><input type="checkbox" checked={follow} onChange={event=>setFollow(event.target.checked)}/>Tự cuộn</label></div>
    <div ref={transcript} className="shadowing-lines">{lesson.cues.map((item,index)=><button type="button" ref={index===selected?line:undefined} key={item.id} className={`shadowing-line ${index===selected?'active':''}`} aria-current={index===selected?'true':undefined} aria-label={`${t('Nghe câu')} ${index+1}`} onClick={()=>selectLine(index)}><span className="shadowing-line-play">{index===selected&&playing?<Pause size={16}/>:<Play size={16}/>}</span><span className="shadowing-line-copy"><span className="shadowing-line-meta">{String(index+1).padStart(2,'0')} <time>{shadowingTime(item.start)}</time></span>{showText?<><strong lang="zh-Hans" translate="no">{item.zh}</strong>{pinyin&&<span lang="zh-Latn" translate="no">{item.py}</span>}{translation&&<small>{locale==='en'?item.en:item.vi}</small>}</>:<span>Câu đang ẩn để luyện nghe</span>}</span>{index===selected&&active===index&&playing&&<span className="shadowing-playing-dot" aria-hidden="true"/>}</button>)}</div>
    <footer><span>{lesson.cues.length} {t('câu luyện')}</span><a href="/dictionary" target="_blank" rel="noreferrer">Tra từ điển<ArrowUpRight size={13}/></a></footer>
   </aside>}
   </div>
  </div>
 </section></Localize>;
}

