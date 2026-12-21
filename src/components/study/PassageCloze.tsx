'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CheckCircle2,RotateCcw} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {useStudyStore} from '@/store/useStudyStore';
import {CONTENT_VERSION,normalizeAnswer} from '@/lib/course';
import {passageClozeByLevel,passageWords,passageParts,passageGapId,passageClozeProgress,allPassageClozeExercises,completePassage,type ClozePassage,type PassageClozeLevel} from '@/lib/hsk/passage-cloze';
import {sproutCourses} from '@/lib/hsk/sprout-course';
import {PageHeading} from './common';

export function PassageClozeEntry({level=1}:{level?:PassageClozeLevel}){
 const {data,ready}=useStudyStore(),bank=passageClozeByLevel[level],total=bank.passages.length,stats=passageClozeProgress(data,undefined,level);
 return <Localize><section className="surface passage-cloze-entry"><div><h2>Bài Đục Lỗ</h2><p>Đọc đoạn văn dài, chọn từ hoặc tự nhập chữ Hán. Mỗi đoạn có 8 ô trống và giải thích sau khi kiểm tra.</p><small>{ready?stats.completed:0}/{total} <span>đoạn hoàn thành</span> · {ready?stats.passed.size:0}/{total*8} <span>ô đã làm đúng</span></small></div><Link href={`/hsk/${level}/gap-fill`} className="button-link">Làm Bài Đục Lỗ<ArrowRight size={17}/></Link></section></Localize>;
}

export function PassageClozePage({level=1,initialNumber=1}:{level?:PassageClozeLevel;initialNumber?:number}){
 const {locale}=useLocale(),{data,ready}=useStudyStore(),bank=passageClozeByLevel[level],passages=bank.passages,total=passages.length,stages=sproutCourses[level].manifest.stages;
 const [number,setNumber]=useState(Math.min(Math.max(1,initialNumber),total)),[busy,setBusy]=useState(false);
 const p=passages[number-1],stats=passageClozeProgress(data,undefined,level);
 const pick=(text:{vi:string;en:string})=>text[locale];
 function select(next:number){if(busy)return;setNumber(next);window.history.replaceState(null,'',`/hsk/${level}/gap-fill?passage=${next}`);}
 return <Localize><main className="workspace passage-cloze-page"><Link className="breadcrumb" href={`/hsk/${level}`}><ArrowLeft size={16}/>{`Lộ trình HSK ${level}`}</Link><PageHeading title="Đọc đoạn văn, điền từ còn thiếu." description={`${total} tình huống nối tiếp các chặng HSK ${level}. Đọc cả đoạn trước khi chọn từ cho từng ô.`}/>
  <div className="passage-cloze-toolbar"><label><span>Chọn chặng</span><select className="form-select" value={p.stage} disabled={busy} onChange={e=>select(passages.find(x=>x.stage===Number(e.target.value))!.number)}>{stages.map(s=><option value={s.id} key={s.id}>{s.id}. {pick(s.title)}</option>)}</select></label><span>{ready?stats.completed:0}/{total} <span>đoạn hoàn thành</span> · {ready?stats.passed.size:0}/{total*8} <span>ô đã làm đúng</span></span></div>
  <nav className="passage-cloze-selector" aria-label="Chọn đoạn văn">{passages.filter(x=>x.stage===p.stage).map(x=><button type="button" key={x.id} disabled={busy} aria-current={x.id===p.id?'page':undefined} onClick={()=>select(x.number)}><span>{String(x.number).padStart(2,'0')}</span><strong>{pick(x.title)}</strong>{x.blanks.every((_,i)=>stats.passed.has(passageGapId(x,i)))&&<CheckCircle2 size={16}/>}</button>)}</nav>
  <PassageClozeForm key={p.id} level={level} passage={p} onBusy={setBusy}/>
  <footer className="passage-cloze-navigation"><Button variant="outline" disabled={busy||number===1} onClick={()=>select(number-1)}><ArrowLeft/>Đoạn trước</Button><span>{number}/{total}</span><Button variant="outline" disabled={busy||number===total} onClick={()=>select(number+1)}>Đoạn tiếp theo<ArrowRight/></Button></footer>
  <p className="content-note">Đoạn văn nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Đây là bài luyện đọc theo ngữ cảnh, không phải đề thi chính thức.</p>
 </main></Localize>;
}

export function PassageClozeForm({passage:p,level=1,onBusy}:{passage:ClozePassage;level?:PassageClozeLevel;onBusy:(busy:boolean)=>void}){
 const {t,locale}=useLocale(),{data,ready,mutate}=useStudyStore();
 const [answers,setAnswers]=useState<Record<string,string>>({}),[ignored,setIgnored]=useState<Set<string>>(new Set());
 const [active,setActive]=useState(0),[checking,setChecking]=useState(false),[error,setError]=useState('');
 const alive=useRef(true),submitting=useRef(false),composing=useRef(false),inputs=useRef<(HTMLInputElement|null)[]>([]);
 const pending=useRef(new Map<string,{action:'attempt';exerciseId:string;eventId:string;answer:string;hint:false;version:string}>());
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const stats=passageClozeProgress(data,ignored,level),ids=p.blanks.map((_,i)=>passageGapId(p,i));
 const values=ids.map(id=>answers[id]??stats.latest.get(id)?.answer??'');
 const feedback=ids.map((id,i)=>{const last=stats.latest.get(id);return last?.answer===values[i].trim()?last:undefined;});
 const checked=feedback.every(Boolean),correct=feedback.filter(a=>a?.correct).length;
 const bank=p.bank.map(id=>passageWords[id]).sort((a,b)=>a.hanzi<b.hanzi?-1:a.hanzi>b.hanzi?1:0);
 function fill(word:string){
  if(checking||composing.current)return;
  setAnswers(a=>({...a,[ids[active]]:word}));
  const next=values.findIndex((value,i)=>i>active&&!value);
  const target=next>=0?next:values.findIndex((value,i)=>i!==active&&!value);
  const index=target<0?active:target;setActive(index);inputs.current[index]?.focus();
 }
 async function check(){
  if(submitting.current||composing.current||!ready||values.some(v=>!normalizeAnswer(v))||checked)return;
  submitting.current=true;setChecking(true);onBusy(true);setError('');
  try{
   for(const [i,id] of ids.entries()){
    if(feedback[i])continue;
    const answer=values[i].trim();let payload=pending.current.get(id);
    if(!payload||payload.answer!==answer){payload={action:'attempt',exerciseId:id,eventId:crypto.randomUUID(),answer,hint:false,version:CONTENT_VERSION};pending.current.set(id,payload);}
    await mutate(payload);
    if(!alive.current)return;
   }
  }catch{if(alive.current)setError('Chưa lưu đủ kết quả. Câu trả lời vẫn được giữ; bấm kiểm tra để thử lại.');}
  finally{if(alive.current){submitting.current=false;setChecking(false);onBusy(false);}}
 }
 function reset(){
  if(checking)return;
  setIgnored(new Set(data.attempts.filter(a=>ids.includes(a.exercise_id)).map(a=>a.event_id)));
  setAnswers({});pending.current.clear();setError('');setActive(0);inputs.current[0]?.focus();
 }
 return <Localize><section className="surface passage-cloze-form" role="form" aria-label="Bài tập điền từ"><header><span className="pill">{`Đoạn ${p.number} · 8 ô trống`}</span><h2>{p.title[locale]}</h2><p>Chọn một ô rồi bấm từ bên dưới, hoặc tự gõ chữ Hán. Có 10 từ để chọn, 2 từ không cần dùng.</p></header>
  <p className="passage-cloze-text" lang="zh-Hans">{passageParts(p.text).map((part,i)=>'text' in part?part.text:<input key={i} ref={el=>{inputs.current[part.gap]=el;}} data-gap={part.gap+1} lang="zh-Hans" aria-label={t(`Chỗ trống ${part.gap+1}`)} aria-invalid={feedback[part.gap]?.correct===0||undefined} className={feedback[part.gap]?(feedback[part.gap]!.correct?'is-correct':'is-incorrect'):undefined} placeholder={`(${part.gap+1})`} value={values[part.gap]} disabled={checking} maxLength={32} autoComplete="off" spellCheck={false} onFocus={()=>setActive(part.gap)} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onChange={e=>setAnswers(a=>({...a,[ids[part.gap]]:e.target.value}))}/>)}</p>
  <div className="passage-cloze-bank"><div className="row-between"><strong>Ngân hàng từ</strong><small>{`Chỗ trống ${active+1}`}</small></div><div>{bank.map(w=><button type="button" lang="zh-Hans" key={w.id} disabled={checking} aria-label={t(`Điền từ ${w.hanzi}`)} onClick={()=>fill(w.hanzi)}>{w.hanzi}</button>)}</div></div>
  <div className="passage-cloze-actions"><Button type="button" disabled={!ready||checking||checked||values.some(v=>!normalizeAnswer(v))} onClick={()=>void check()}>{checking?'Đang kiểm tra…':'Kiểm tra 8 ô'}</Button><Button type="button" variant="ghost" disabled={checking} onClick={reset}><RotateCcw size={16}/>Làm lại</Button><small>Kiểm tra để lưu kết quả.</small></div>
  {error&&<p className="error-text" role="alert">{error}</p>}
  <div aria-live="polite">{checked&&<p className="passage-cloze-result">{correct}/8 <span>ô đúng trong lần kiểm tra này</span></p>}</div>
  {feedback.some(Boolean)&&<ol className="passage-cloze-feedback">{feedback.map((attempt,i)=>attempt&&<li key={ids[i]} data-correct={!!attempt.correct}><strong>{i+1}. {attempt.correct?'Đúng':'Chưa khớp đáp án'}</strong><p>{allPassageClozeExercises.find(e=>e.id===ids[i])!.explanation}</p></li>)}</ol>}
  {checked&&<details className="passage-cloze-complete"><summary>Đoạn văn hoàn chỉnh</summary><p lang="zh-Hans">{completePassage(p)}</p></details>}
 </section></Localize>;
}
