'use client';

import {Localize} from '@/components/i18n/LocaleProvider';
import Link from 'next/link';
import {useState} from 'react';
import {ArrowLeft,ArrowRight,CheckCircle2} from 'lucide-react';
import {stories} from '@/lib/reading-data';
import {readingExercises} from '@/lib/study-engine';
import {useStudyStore} from '@/store/useStudyStore';
import {Button} from '@/components/ui/button';
import {PageHeading,AudioButton} from './common';
import {ChineseText} from './ChineseText';
import {ExerciseCard} from './Exercise';

export function Reader({id}:{id:string}){
 const storyIndex=stories.findIndex(x=>x.id===id);
 const s=stories[storyIndex];
 const nextStory=storyIndex>=0&&storyIndex+1<stories.length?stories[storyIndex+1]:undefined;
 const storyExercises=readingExercises.filter(e=>e.concept===`story-${id}`);
 const profile=useStudyStore(x=>x.data.profile);
 const [translation,setTranslation]=useState(false);
 const [pinyinOverride,setPinyinOverride]=useState<boolean|null>(null);
 const [qIndex,setQIndex]=useState(0);
 const [done,setDone]=useState(false);
 const pinyinVisible=pinyinOverride??!!profile.pinyin;

 return <Localize>{<main className="workspace reader">
  <Link href="/reading" className="breadcrumb"><ArrowLeft size={15}/>Thư viện đọc</Link>
  <PageHeading eyebrow={`HSK ${s.level} · ${s.minutes} PHÚT`} title={s.title} description="Thử hiểu ý chính bằng tiếng Trung trước khi mở bản dịch." action={<div className="row"><Button variant="outline" onClick={()=>setPinyinOverride(!pinyinVisible)}>{pinyinVisible?'Ẩn pinyin':'Hiện pinyin'}</Button><Button variant="outline" onClick={()=>setTranslation(!translation)}>{translation?'Ẩn bản dịch':'Hiện bản dịch'}</Button></div>}/>
  <section className="surface">
   {s.lines.map(([zh,py,vi],i)=><div className="reading-line" key={i}><strong lang="zh-Hans">{zh}</strong>{pinyinVisible&&<span lang="zh-Latn" translate="no">{py}</span>}{translation&&<p>{vi}</p>}<AudioButton text={zh} pinyin={py} label="Nghe đoạn này"/></div>)}
  </section>
  {!!s.vocab.length&&<section className="reading-vocab">
   <div className="section-heading"><h2>Từ khóa trong bài</h2></div>
   <div className="reading-vocab-grid">{s.vocab.map(([zh,py,meaning])=><article key={zh} className="reading-vocab-card">
    <div className="row-between">
     <ChineseText text={zh} pinyin={py} showPinyin={pinyinVisible} audio={false}/>
     <div className="row">
      <AudioButton text={zh} pinyin={py} label={`Nghe ${zh}`} compact/>
      <Link href={`/dictionary?q=${encodeURIComponent(zh)}`} className="text-link" aria-label={`Tra từ ${zh}`}>Tra</Link>
     </div>
    </div>
    <p>{meaning}</p>
   </article>)}</div>
  </section>}
  <div className="section-heading"><h2>Bạn vừa hiểu điều gì?</h2></div>
  {done?<section className="completion">
   <CheckCircle2 size={45}/>
   <h2>Đã lưu lượt đọc hiểu</h2>
   <div className="button-row">
    {nextStory&&<Link className="button-link" href={`/reading/${nextStory.id}`}><span>Đọc tiếp:</span> {nextStory.title}<ArrowRight size={16}/></Link>}
    <Link className={`button-link ${nextStory?'secondary':''}`} href="/reading">Đọc câu chuyện khác</Link>
   </div>
  </section>:<div className="reader-quiz">
   <p className="placement-progress"><span>Câu</span> {qIndex+1}/{storyExercises.length}</p>
   <ExerciseCard key={storyExercises[qIndex].id} exercise={storyExercises[qIndex]} onNext={()=>{if(qIndex+1<storyExercises.length)setQIndex(qIndex+1);else setDone(true);}} nextLabel={qIndex+1<storyExercises.length?'Câu tiếp theo':'Hoàn thành'}/>
  </div>}
 </main>}</Localize>;
}
