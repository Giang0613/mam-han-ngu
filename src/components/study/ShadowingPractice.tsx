'use client';
import {useEffect,useRef,useState} from 'react';
import {Headphones,Mic,PenLine,Play,SkipBack,SkipForward,Lightbulb,Check} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {VoiceCapture} from './VoiceCapture';
import {canDictatePinyin,gradeShadowingDictation,type DictationKind,type ShadowingMode} from '@/lib/shadowing-practice';
import type {ShadowingCue} from '@/lib/shadowing';

export function ShadowingModes({mode,onChange,disabled=false}:{mode:ShadowingMode;onChange:(mode:ShadowingMode)=>void;disabled?:boolean}){
 return <Localize><div className="shadowing-modes" aria-label="Chế độ luyện tập">{([{id:'shadowing',label:'Shadowing',icon:Headphones},{id:'record',label:'Phát âm',icon:Mic},{id:'dictation',label:'Chép chính tả',icon:PenLine}] as const).map(item=><button type="button" key={item.id} aria-pressed={mode===item.id} className={mode===item.id?'active':''} disabled={disabled&&item.id!=='shadowing'} onClick={()=>onChange(item.id)}><item.icon size={16}/>{item.label}</button>)}</div></Localize>;
}
export function ShadowingPractice({mode,cues,index,ready,onSelect,onListen,beforeRecord,revealed}:{mode:'record'|'dictation';cues:ShadowingCue[];index:number;ready:boolean;onSelect:(index:number)=>void;onListen:()=>void;beforeRecord:()=>void;revealed:boolean}){
 const {locale,t}=useLocale(),[busy,setBusy]=useState(false),strip=useRef<HTMLDivElement>(null),active=useRef<HTMLButtonElement>(null),cue=cues[index];
 useEffect(()=>{const row=strip.current,item=active.current;if(!row||!item)return;const left=item.offsetLeft-row.offsetLeft;if(left<row.scrollLeft)row.scrollLeft=left;else if(left+item.offsetWidth>row.scrollLeft+row.clientWidth)row.scrollLeft=left+item.offsetWidth-row.clientWidth;},[index]);
 return <Localize><aside className="shadowing-practice-panel" aria-label={mode==='record'?'Luyện phát âm':'Luyện chép chính tả'}>
  <header><h2>{mode==='record'?<Mic size={17}/>:<PenLine size={17}/>} {mode==='record'?'Phát âm':'Chép chính tả'}</h2><div><Button size="icon" variant="ghost" aria-label="Câu trước" disabled={index===0} onClick={()=>onSelect(index-1)}><SkipBack/></Button><Button size="icon" variant="ghost" aria-label="Nghe lại câu" disabled={!ready||busy} onClick={onListen}><Play/></Button><Button size="icon" variant="ghost" aria-label="Câu sau" disabled={index===cues.length-1} onClick={()=>onSelect(index+1)}><SkipForward/></Button></div></header>
  <div className="shadowing-practice-count">{t('Câu')} {index+1} / {cues.length}</div>
  <div className="shadowing-sentence-strip" ref={strip}>{cues.map((item,n)=><button type="button" key={item.id} ref={n===index?active:undefined} aria-label={`${t('Chọn câu')} ${n+1}`} aria-current={n===index?'true':undefined} onClick={()=>onSelect(n)}>{n+1}</button>)}</div>
  <p className="shadowing-transcript-draft">Phụ đề, pinyin và bản dịch máy chưa được giáo viên duyệt.</p>
  <div className="shadowing-practice-body">{mode==='record'?<><div className="shadowing-practice-reference"><strong lang="zh-Hans" translate="no">{cue.zh}</strong><span className="pinyin" lang="zh-Latn" translate="no">{cue.py}</span><p>{locale==='en'?cue.en:cue.vi}</p></div><Button variant="outline" size="sm" disabled={!ready||busy} onClick={onListen}><Headphones/>Nghe lại câu</Button><VoiceCapture key={cue.id} beforeRecord={beforeRecord} onBusyChange={setBusy} reference={cue.zh}/><p className="shadowing-note">Ghi âm và tự so sánh với câu mẫu; chưa chấm điểm phát âm tự động.</p></>:<Dictation key={cue.id} cue={cue} ready={ready} onListen={onListen} revealed={revealed}/>}</div>
 </aside></Localize>;
}
function Dictation({cue,ready,onListen,revealed}:{cue:ShadowingCue;ready:boolean;onListen:()=>void;revealed:boolean}){
 const {locale,t}=useLocale(),[kind,setKind]=useState<DictationKind>('hanzi'),[answer,setAnswer]=useState(''),[checked,setChecked]=useState(false),[hints,setHints]=useState(0),composing=useRef(false);
 const correct=gradeShadowingDictation(cue,answer,kind),pinyinAllowed=canDictatePinyin(cue),target=kind==='hanzi'?cue.zh:cue.py;
 function changeKind(next:DictationKind){setKind(next);setAnswer('');setChecked(false);setHints(0);}
 return <Localize><div className="shadowing-dictation"><div className="shadowing-dictation-kinds"><button type="button" aria-pressed={kind==='hanzi'} onClick={()=>changeKind('hanzi')}>汉字 · Chữ Hán</button><button type="button" disabled={!pinyinAllowed} aria-pressed={kind==='pinyin'} onClick={()=>changeKind('pinyin')}>拼音 · Pinyin</button></div><Button variant="outline" size="sm" disabled={!ready} onClick={onListen}><Headphones/>Nghe lại câu</Button>
  <form onSubmit={event=>{event.preventDefault();if(!composing.current&&answer.trim())setChecked(true);}}><label className="field"><span>{kind==='hanzi'?'Nhập chữ Hán bạn nghe được':'Nhập pinyin có thanh điệu'}</span><textarea lang={kind==='hanzi'?'zh-Hans':'zh-Latn'} aria-label={kind==='hanzi'?'Câu chép chính tả':'Pinyin chép chính tả'} maxLength={1200} rows={3} value={answer} onChange={event=>{setAnswer(event.target.value);setChecked(false);}} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onKeyDown={event=>{if(event.key==='Enter'&&(composing.current||event.nativeEvent.isComposing||event.nativeEvent.keyCode===229))event.preventDefault();}}/></label><Button type="submit" disabled={!answer.trim()}><Check/>Kiểm tra câu</Button></form>
  <small>{kind==='hanzi'?'Bỏ qua dấu câu và khoảng trắng; so khớp với chữ trong phụ đề.':'Chấp nhận dấu thanh hoặc số 1–5. Phân biệt u với ü và cần đúng thanh.'}</small>
  <Button variant="ghost" size="sm" disabled={hints>=3} onClick={()=>setHints(value=>value+1)}><Lightbulb/>{t('Gợi ý')} ({3-hints})</Button>{hints>0&&<p className="shadowing-dictation-hint" translate="no">{hints===3?target:kind==='hanzi'?[...cue.zh].slice(0,hints).join('')+'…':cue.py.split(/\s+/).slice(0,hints).join(' ')+'…'}</p>}
  {checked&&<div className={`feedback ${correct?'correct':'incorrect'}`} role="status"><strong>{correct?'Câu chữ khớp với bản chép.':'Chưa khớp. Nghe lại và đối chiếu câu gốc.'}</strong><p lang="zh-Hans" translate="no">{cue.zh}</p><p className="pinyin" lang="zh-Latn" translate="no">{cue.py}</p><p>{locale==='en'?cue.en:cue.vi}</p>{(hints>0||revealed)&&<small>Đã dùng gợi ý hoặc xem video.</small>}</div>}
 </div></Localize>;
}
