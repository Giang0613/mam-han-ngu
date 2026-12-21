'use client';
import {Localize} from '@/components/i18n/LocaleProvider';
import {useState,useRef} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {ArrowRight,CheckCircle2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {placementExercises} from '@/lib/course';
import {hskLevels} from '@/lib/hsk/catalog';
import {useStudyStore} from '@/store/useStudyStore';
import {PageHeading} from '@/components/study/common';
import {ChineseText} from '@/components/study/ChineseText';

type Result={level:number;correct:number;total:number;scores:number[];scope:string};

export default function Page(){
 const router=useRouter();
 const {data,mutate,ready}=useStudyStore(),[started,setStarted]=useState(false),[answers,setAnswers]=useState<string[]>([]),[choice,setChoice]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<Result|null>(null);
 const event=useRef(''),index=answers.length,e=placementExercises[Math.min(index,15)];

 async function next(){
  if(!choice||busy)return;
  const all=[...answers,choice];
  if(all.length<16){setAnswers(all);setChoice('');return;}
  setBusy(true);setError('');event.current||=crypto.randomUUID();
  try{setResult(await mutate({action:'placement',eventId:event.current,answers:all}));}
  catch(err){setError(err instanceof Error?err.message:'Chưa lưu được.');}
  finally{setBusy(false);}
 }

 async function applyLevel(){
  if(!result)return;
  setBusy(true);
  try{
   await mutate({action:'settings',name:data.profile.name,goal:data.profile.goal,startLevel:result.level,pinyin:!!data.profile.pinyin,muted:!!data.profile.muted,rate:data.profile.rate});
   router.push(`/hsk/${result.level}`);
  }catch(err){setError(err instanceof Error?err.message:'Chưa lưu được.');setBusy(false);}
 }

 const suggested=result?hskLevels[Math.min(8,Math.max(0,result.level-1))]:undefined;

 return <Localize>{<main className="workspace placement-grid">
  <PageHeading eyebrow="TÌM ĐIỂM BẮT ĐẦU CỦA BẠN" title="Mình nên bắt đầu từ đâu?" description="Một bài kiểm tra ngắn để ước lượng bậc HSK phù hợp, bạn luôn có thể điều chỉnh."/>
  {!started?<section className="surface">
   <h3>16 câu · khoảng 5 phút</h3>
   <p style={{fontSize:14,margin:'14px 0'}}>Chọn nghĩa của câu từ dễ đến khó. Nếu chưa biết, cứ chọn “Tôi chưa biết”. Bài này ước lượng vốn từ và nhận diện ngữ pháp để gợi ý cấp HSK phù hợp, có hỗ trợ pinyin và nghe theo cài đặt; chưa đánh giá phát âm hay kỹ năng viết.</p>
   <div className="button-row" style={{justifyContent:'start'}}>
    <Button disabled={!ready} size="lg" onClick={()=>setStarted(true)}>Bắt đầu kiểm tra<ArrowRight/></Button>
    <Link className="text-link" href="/hsk/1/course">Tôi mới bắt đầu →</Link>
   </div>
  </section>:result&&suggested?<section className="completion">
   <CheckCircle2 size={54}/>
   <h2><span>Gợi ý bắt đầu:</span> HSK {result.level}</h2>
   <p>{suggested.title} · {suggested.band}</p>
   <p><span>Bạn chọn đúng</span> {result.correct}/{result.total} <span>câu.</span> {result.scope}</p>
   <div className="score-detail">{result.scores.map((n,i)=><span key={i}>HSK {i+1}: {n}/2</span>)}</div>
   <div className="button-row">
    <Button disabled={busy} onClick={()=>void applyLevel()}><span>Bắt đầu từ</span> HSK {result.level}<ArrowRight/></Button>
    {result.level<=6&&<Link href={`/hsk/${result.level}/course`} className="button-link secondary"><span>Mở Bài Khóa</span> HSK {result.level}</Link>}
   </div>
   <p style={{marginTop:14}}><Link href="/hsk" className="text-link">Xem toàn bộ lộ trình HSK 3.0</Link></p>
  </section>:<><p className="placement-progress"><span>Câu</span> {index+1}/16 · <span>Mức</span> HSK {e.level}</p>
   <section className="exercise-view">
    <h2>Chọn nghĩa đúng</h2>
    <div className="question-zh"><ChineseText text={e.zh} pinyin={e.pinyin} audio/></div>
    <div className="answers" role="radiogroup" aria-label="Chọn nghĩa câu">{e.options.map(o=><button role="radio" aria-checked={choice===o.id} key={o.id} className={'answer '+(choice===o.id?'selected':'')} disabled={busy} onClick={()=>setChoice(o.id)}>{o.text}</button>)}</div>
    {error&&<p className="feedback incorrect" role="alert">{error}</p>}
    <Button disabled={!choice||busy} onClick={()=>void next()} size="lg">{busy?'Đang lưu…':index===15?'Xem gợi ý':'Câu tiếp theo'}<ArrowRight/></Button>
   </section>
  </>}
 </main>}</Localize>;
}
