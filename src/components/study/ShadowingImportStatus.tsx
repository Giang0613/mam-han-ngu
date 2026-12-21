'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {importErrors,importStages,type ImportJob} from '@/lib/shadowing-import';

export function ShadowingImportStatus({job:initial}:{job:ImportJob}){
 const {t}=useLocale(),router=useRouter();
 const [job,setJob]=useState(initial),[error,setError]=useState(''),[cancelling,setCancelling]=useState(false);
 useEffect(()=>{
  if(initial.stage==='failed')return;
  const abort=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined,retries=0;
  async function poll(){try{
   const response=await fetch('/api/shadowing/imports/'+initial.id,{cache:'no-store',signal:abort.signal}),data=await response.json();if(!response.ok)throw Error(data.error);
   if(abort.signal.aborted)return;setJob(data.job);setError('');retries=0;
   if(data.job.stage==='ready'){router.refresh();return;}
   if(data.job.stage==='cancelled'){router.replace('/shadowing');return;}
   if(data.job.stage!=='failed')timer=setTimeout(()=>void poll(),1000);
  }catch(cause){if(abort.signal.aborted)return;if(retries++<3)timer=setTimeout(()=>void poll(),3000);else setError(cause instanceof Error?cause.message:t('Không tải được video của bạn.'));}}
  void poll();return()=>{abort.abort();if(timer)clearTimeout(timer);};
 },[initial.id,initial.stage,router,t]);
 async function cancel(){setCancelling(true);try{const response=await fetch('/api/shadowing/imports/'+job.id,{method:'DELETE'}),data=await response.json();if(!response.ok)throw Error(data.error);router.replace('/shadowing');}catch(cause){setError(cause instanceof Error?cause.message:t('Chưa hủy được tác vụ.'));setCancelling(false);}}
 return <div className="shadowing-import-status">
  <strong role="status">{t(importStages[job.stage])}</strong>
  {job.stage==='failed'?<p role="alert">{t(importErrors[job.error||'failed']||importErrors.failed)}</p>:<><progress max="100" value={job.progress} aria-label={t('Tiến trình tạo phụ đề')}/><p>{t('Bạn có thể xem video trong khi phụ đề được xử lý. Phụ đề sẽ tự hiện khi hoàn tất.')}</p></>}
  {error&&<p role="alert">{error}</p>}
  {job.stage==='failed'?<Link href="/shadowing">{t('Về thư viện Shadowing')}</Link>:<Button size="sm" variant="outline" disabled={cancelling} onClick={()=>void cancel()}>{t('Hủy tạo phụ đề')}</Button>}
 </div>;
}
