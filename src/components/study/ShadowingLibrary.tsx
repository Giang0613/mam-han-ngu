'use client';

import {useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {Headphones,Folder,Search,ArrowUpRight,Play,Subtitles,X,SlidersHorizontal,Video} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {ShadowingImport} from './ShadowingImport';
import {filterShadowingLessons,shadowingCategories,shadowingLevels,shadowingTime,type ShadowingFilters,type ShadowingSummary} from '@/lib/shadowing';

const initialFilters:ShadowingFilters={query:'',level:'',category:'',sort:''};
export function ShadowingLibrary({lessons}:{lessons:ShadowingSummary[]}){
 const {locale}=useLocale(),[filters,setFilters]=useState(initialFilters);
 const visible=filterShadowingLessons(lessons,filters,locale),filtered=Boolean(filters.query||filters.level||filters.category);
 const category=shadowingCategories.find(item=>item.id===filters.category);
 const videoCount=(count:number)=>`${count} ${locale==='en'&&count!==1?'videos':'video'}`;
 return <Localize><main className="workspace shadowing-library">
  <header className="shadowing-library-heading"><span className="shadowing-library-icon"><Headphones size={25}/></span><div><h1>Shadowing</h1><p>Luyện nghe, bắt nhịp và nói theo video tiếng Trung.</p></div><span className="shadowing-library-total">{videoCount(lessons.length)}</span></header>
  <ShadowingImport/>
  <section className="shadowing-folders" aria-label="Chủ đề shadowing">
   <div className="shadowing-section-heading"><h2><Folder size={19}/>Khám phá theo chủ đề</h2>{filters.category&&<button type="button" onClick={()=>setFilters({...filters,category:''})}>Tất cả chủ đề<ArrowUpRight size={14}/></button>}</div>
   <div className="shadowing-folder-grid">{shadowingCategories.map(item=>{const count=lessons.filter(lesson=>lesson.category===item.id).length;return <button type="button" key={item.id} className={`shadowing-folder ${filters.category===item.id?'active':''}`} aria-pressed={filters.category===item.id} onClick={()=>setFilters({...filters,category:filters.category===item.id?'':item.id})}><Folder size={22}/><span><strong>{locale==='en'?item.en:item.vi}</strong><small>{videoCount(count)}</small></span><ArrowUpRight size={15}/></button>;})}</div>
  </section>
  <section className="shadowing-catalog" data-filtered={filtered} aria-label="Danh sách video shadowing">
   <div className="shadowing-catalog-toolbar">
    <label className="shadowing-search"><Search size={17}/><input type="search" aria-label="Tìm video shadowing" placeholder="Tìm chủ đề, tên video hoặc chữ Hán…" value={filters.query} onChange={event=>setFilters({...filters,query:event.target.value})}/></label>
    <div className="shadowing-level-filter" aria-label="Lọc độ khó"><button type="button" aria-pressed={!filters.level} className={!filters.level?'active':''} onClick={()=>setFilters({...filters,level:''})}>Tất cả</button>{shadowingLevels.map(item=><button type="button" key={item.id} aria-pressed={filters.level===item.id} className={filters.level===item.id?'active':''} onClick={()=>setFilters({...filters,level:item.id})}>{locale==='en'?item.en:item.vi}</button>)}</div>
    <label className="shadowing-sort"><SlidersHorizontal size={16}/><select aria-label="Sắp xếp video" value={filters.sort} onChange={event=>setFilters({...filters,sort:event.target.value})}><option value="">Đề xuất</option><option value="name">Tên A–Z</option><option value="duration">Ngắn nhất trước</option></select></label>
   </div>
   <div className={filtered?'shadowing-results-heading':'sr-only'}><h2>{category?(locale==='en'?category.en:category.vi):'Tất cả video'}</h2><div><span role="status" aria-live="polite">{visible.length} / {videoCount(lessons.length)}</span>{filtered&&<button type="button" onClick={()=>setFilters(initialFilters)}><X size={14}/>Xóa bộ lọc</button>}</div></div>
   {visible.length?<div className="shadowing-video-grid">{visible.map(lesson=>{const level=shadowingLevels.find(item=>item.id===lesson.level)!,folder=shadowingCategories.find(item=>item.id===lesson.category)!;return <Link key={lesson.id} href={`/shadowing/${lesson.id}`} className="shadowing-video-card">
    <div className="shadowing-video-thumbnail"><Image src={lesson.poster} alt="" width={640} height={360} unoptimized/><span className="shadowing-card-folder">{locale==='en'?folder.en:folder.vi}</span><span className={`shadowing-card-level ${level.id}`}>{locale==='en'?level.en:level.vi}</span><span className="shadowing-card-play"><Play size={23} fill="currentColor"/></span>{lesson.online&&lesson.cueCount>0&&<span className="shadowing-card-subtitles"><Subtitles size={12}/>{lesson.cueCount} {locale==='en'?'subtitles':'dòng phụ đề'}</span>}<span className="shadowing-card-duration">{shadowingTime(lesson.seconds)}</span></div>
    <div className="shadowing-video-copy"><h3><span lang="zh-Hans" translate="no">{lesson.zhTitle}</span><span aria-hidden="true"> · </span>{locale==='en'?lesson.titleEn:lesson.title}</h3><footer>{lesson.online?<span className="shadowing-channel"><Video size={15}/>{lesson.author}</span>:<span><Subtitles size={15}/>{lesson.cueCount} {locale==='en'?(lesson.cueCount===1?'sentence':'sentences'):'câu luyện'}</span>}{lesson.synthetic&&<span className="shadowing-synthetic">Giọng tổng hợp</span>}<ArrowUpRight size={16}/></footer></div>
   </Link>;})}</div>:<div className="shadowing-empty"><Search size={30}/><h3>Chưa có video phù hợp</h3><p>Thử tên khác hoặc bỏ bớt bộ lọc để tìm bài luyện.</p><button type="button" onClick={()=>setFilters(initialFilters)}>Xem tất cả video<ArrowUpRight size={15}/></button></div>}
  </section>
 </main></Localize>;
}
