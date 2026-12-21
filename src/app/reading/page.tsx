'use client';

import {useState} from 'react';
import Link from 'next/link';
import {ArrowRight,CheckCircle2,Clock3} from 'lucide-react';
import {Localize} from '@/components/i18n/LocaleProvider';
import {CONTENT_VERSION} from '@/lib/course';
import {stories} from '@/lib/reading-data';
import {useStudyStore} from '@/store/useStudyStore';
import {PageHeading} from '@/components/study/common';

const HSK_LEVELS=[1,2,3,4,5,6] as const;

export default function Page(){
 const {data}=useStudyStore();
 const [levelFilter,setLevelFilter]=useState<'all'|1|2|3|4|5|6>('all');
 const passed=new Set(data.attempts.filter(a=>a.version===CONTENT_VERSION&&a.correct&&!a.hint).map(a=>a.exercise_id));
 const visible=levelFilter==='all'?stories:stories.filter(s=>s.level===levelFilter);

 return <Localize>{<main className="workspace">
  <PageHeading eyebrow="ĐỌC MỘT CHÚT, HIỂU THÊM NHIỀU" title="Những câu chuyện nhỏ." description="Đọc tiếng Trung theo cấp HSK 1–6, bật pinyin và kiểm tra điều bạn vừa hiểu."/>
  <div className="section-tabs" role="tablist" aria-label="Lọc bài đọc theo cấp HSK">
   <button type="button" className={levelFilter==='all'?'active':''} onClick={()=>setLevelFilter('all')}><span>Tất cả</span> ({stories.length})</button>
   {HSK_LEVELS.map(lv=><button type="button" key={lv} className={levelFilter===lv?'active':''} onClick={()=>setLevelFilter(lv)}>HSK {lv}</button>)}
  </div>
  <div className="stories-grid">{visible.map(s=>{
   const qIds=s.questions.map((_,qi)=>qi===0?`reading-${s.id}`:`reading-${s.id}-${qi+1}`);
   const doneCount=qIds.filter(qid=>passed.has(qid)).length;
   const complete=doneCount===qIds.length;
   return <article key={s.id} className="story-card" data-tone={s.level<=3?'mint':'blue'}>
    <div className="story-cover" aria-hidden="true"><span>{s.cover}</span><small lang="zh-Hans" translate="no">读懂生活</small></div>
    <div className="story-content">
     <div className="row-between">
      <span className="pill">HSK {s.level} · {s.tag}</span>
      {complete&&<span className="reading-done-badge"><CheckCircle2 size={14}/><span>Đã đọc hiểu</span></span>}
     </div>
     <h3>{s.title}</h3>
     <p><Clock3 size={13} style={{display:'inline',marginRight:4}}/>{s.minutes} <span>phút</span> · {s.lines.length} <span>đoạn ngắn</span> · {doneCount}/{qIds.length} <span>câu</span></p>
     <Link className="text-link" href={`/reading/${s.id}`}>Đọc và khám phá<ArrowRight size={15}/></Link>
    </div>
   </article>;
  })}</div>
 </main>}</Localize>;
}
