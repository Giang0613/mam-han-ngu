'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Link2,ArrowRight,LoaderCircle,Subtitles,X,RefreshCw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useLocale} from '@/components/i18n/LocaleProvider';
import {useStudyStore} from '@/store/useStudyStore';
import {importErrors,importStages,type ImportJob} from '@/lib/shadowing-import';

const running=(job:ImportJob)=>!['ready','failed','cancelled'].includes(job.stage);
export function ShadowingImport(){
 const {t}=useLocale(),router=useRouter(),ready=useStudyStore(state=>state.ready),load=useStudyStore(state=>state.load);
 const [url,setUrl]=useState(''),[jobs,setJobs]=useState<ImportJob[]>([]),[available,setAvailable]=useState<boolean|null>(null),[submitting,setSubmitting]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0),[wanted,setWanted]=useState('');
 const request=useRef<AbortController|null>(null);
 const [removed,setRemoved]=useState('');
 useEffect(()=>{if(!ready)void load();},[ready,load]);
 useEffect(()=>()=>request.current?.abort(),[]);
 useEffect(()=>{
  if(!ready)return;const abort=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined,retries=0;
  const poll=async()=>{try{
   const response=await fetch('/api/shadowing/imports',{cache:'no-store',signal:abort.signal}),data=await response.json();if(!response.ok)throw Error(data.error);
   if(abort.signal.aborted)return;setJobs(data.jobs);setAvailable(data.available);retries=0;
   const completed=(data.jobs as ImportJob[]).find(job=>job.id===wanted&&job.stage==='ready');
   if(completed){router.push('/shadowing/import/'+completed.id);return;}
   if((data.jobs as ImportJob[]).some(running))timer=setTimeout(()=>void poll(),2000);
  }catch(cause){if(abort.signal.aborted)return;if(retries++<3)timer=setTimeout(()=>void poll(),4000);else setError(cause instanceof Error?cause.message:t('Không tải được video của bạn.'));}};
  void poll();return()=>{abort.abort();if(timer)clearTimeout(timer);};
 },[ready,wanted,refresh,router,t]);
 async function submit(event:FormEvent){
  event.preventDefault();if(submitting)return;setSubmitting(true);setError('');request.current?.abort();const abort=new AbortController();request.current=abort;
  try{
   const response=await fetch('/api/shadowing/imports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:abort.signal}),data=await response.json();if(!response.ok)throw Error(data.error);
   if(abort.signal.aborted)return;const job=data.job as ImportJob;setJobs(current=>[job,...current.filter(value=>value.id!==job.id)]);setWanted(job.id);setUrl('');
   if(job.stage==='ready'||job.source.provider==='youtube')router.push('/shadowing/import/'+job.id);
  }catch(cause){if(!abort.signal.aborted)setError(cause instanceof Error?cause.message:t('Chưa xử lý được video này. Hãy thử link khác.'));}
  finally{if(!abort.signal.aborted)setSubmitting(false);}
 }
 async function cancel(id:string){
  try{const finished=jobs.find(job=>job.id===id)?.stage==='ready';const response=await fetch('/api/shadowing/imports/'+id,{method:'DELETE'}),data=await response.json();if(!response.ok)throw Error(data.error);setJobs(current=>current.filter(job=>job.id!==id));if(finished)setRemoved(id);if(wanted===id)setWanted('');setRefresh(value=>value+1);}catch(cause){setError(cause instanceof Error?cause.message:t('Chưa hủy được tác vụ.'));}
 }
 async function undo(){try{const response=await fetch('/api/shadowing/imports/'+removed,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'restore'})}),data=await response.json();if(!response.ok)throw Error(data.error);setJobs(current=>[data.job,...current]);setRemoved('');setRefresh(value=>value+1);}catch(cause){setError(cause instanceof Error?cause.message:t('Không tải được video của bạn.'));}}
 const busy=jobs.some(running);
 return <section className="shadowing-import" aria-label={t('Tạo bài luyện từ link video')}>
  <div className="shadowing-import-intro"><span><Link2 size={19}/></span><div><h2>{t('Video của bạn. Phụ đề theo từng câu.')}</h2><p>{t('Dán link video tiếng Trung để tạo bài luyện có chữ Hán, pinyin và nghĩa Việt/Anh.')}</p></div></div>
  <form onSubmit={submit} className="shadowing-import-form"><label className="sr-only" htmlFor="shadowing-video-url">{t('Link video tiếng Trung')}</label><input id="shadowing-video-url" name="url" type="text" inputMode="url" autoComplete="off" placeholder="https://www.youtube.com/watch?v=…" maxLength={2048} required value={url} onChange={event=>setUrl(event.target.value)}/><Button type="submit" disabled={!ready||!available||submitting||busy||!url.trim()}>{submitting?<LoaderCircle className="animate-spin"/>:<Subtitles/>}{t('Tạo phụ đề')}<ArrowRight size={16}/></Button></form>
  <p className="shadowing-import-note">{t('YouTube · MP4/WebM · Bilibili · Vimeo. Video công khai tối đa 20 phút, tùy nguồn. Xử lý trên máy, không dùng dịch vụ trả phí.')}</p>
  {available===false&&<p role="status" className="shadowing-import-error">{t('Bộ xử lý phụ đề trên máy chưa sẵn sàng.')}</p>}
  {error&&<p role="alert" className="shadowing-import-error">{error}<button type="button" onClick={()=>{setError('');setRefresh(value=>value+1);}}><RefreshCw size={13}/>{t('Thử lại')}</button></p>}
  {removed&&<p className="shadowing-import-note" role="status">{t('Đã ẩn video khỏi danh sách.')} <button type="button" onClick={()=>void undo()} className="underline">{t('Hoàn tác')}</button></p>}
  {jobs.length>0&&<div className="shadowing-personal-videos"><h3>{t('Video đã thêm của bạn')}</h3>{jobs.map(job=><article key={job.id} className="shadowing-import-job"><div className="shadowing-import-job-icon">{running(job)?<LoaderCircle className="animate-spin" size={17}/>:<Subtitles size={17}/>}</div><div className="shadowing-import-job-body"><strong translate="no">{job.title}</strong><p role={running(job)?'status':undefined}>{job.stage==='failed'?t(importErrors[job.error||'failed']||importErrors.failed):t(importStages[job.stage])}{job.stage==='ready'&&` · ${job.cueCount} ${t('dòng phụ đề')}`}</p>{running(job)&&<progress max="100" value={job.progress} aria-label={t('Tiến trình tạo phụ đề')}/>}</div>{running(job)&&job.source.provider==='youtube'&&<Link className="shadowing-import-open" href={'/shadowing/import/'+job.id}>{t('Mở video')}<ArrowRight size={15}/></Link>}{job.stage==='ready'?<Link className="shadowing-import-open" href={'/shadowing/import/'+job.id}>{t('Mở bài luyện')}<ArrowRight size={15}/></Link>:running(job)?<button type="button" className="shadowing-import-cancel" onClick={()=>void cancel(job.id)} aria-label={t('Hủy tạo phụ đề')}><X size={17}/></button>:<button type="button" className="shadowing-import-open" onClick={()=>{setUrl(job.source.url);setError('');}}>{t('Thử lại')}</button>}{!running(job)&&<button type="button" className="shadowing-import-cancel" onClick={()=>void cancel(job.id)} aria-label={t('Ẩn video khỏi danh sách')}><X size={15}/></button>}</article>)}</div>}
 </section>;
}
