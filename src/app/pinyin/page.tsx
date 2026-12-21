'use client';

import {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CheckCircle2} from 'lucide-react';
import {Localize} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {AudioButton,PageHeading} from '@/components/study/common';
import {ExerciseCard} from '@/components/study/Exercise';
import {CONTENT_VERSION} from '@/lib/course';
import {
  pinyinExercisesBySet,
  pinyinFinals,
  pinyinInitials,
  pinyinSandhiRules,
  pinyinSets,
  pinyinTones,
  type PinyinPhone,
  type PinyinSetMeta,
} from '@/lib/pinyin-data';
import {useStudyStore} from '@/store/useStudyStore';

export default function Page(){
 const {data}=useStudyStore();
 const passed=new Set(data.attempts.filter(a=>a.version===CONTENT_VERSION&&a.correct&&!a.hint).map(a=>a.exercise_id));
 const [activeSet,setActiveSet]=useState<PinyinSetMeta['id']|null>(null);
 const [position,setPosition]=useState(0);
 const [complete,setComplete]=useState(false);
 const [selectedPhone,setSelectedPhone]=useState<PinyinPhone>(pinyinInitials[14]);

 const currentExercises=activeSet?pinyinExercisesBySet[activeSet]:[];
 const activeMeta=activeSet?pinyinSets.find(s=>s.id===activeSet):undefined;

 function startSet(setId:PinyinSetMeta['id']){
  setActiveSet(setId);
  setPosition(0);
  setComplete(false);
 }

 return <Localize>{<main className="workspace">
  <PageHeading eyebrow="NỀN TẢNG PHÁT ÂM" title="Bắt đầu từ một âm đúng." description="Nghe thử từng thanh mẫu, vận mẫu, quy tắc biến điệu và luyện ngay qua 40 câu thực hành."/>
  {!activeSet?<>
   <div className="tone-grid">{pinyinTones.map(t=><article className="tone-card" key={t.py}><span className="pill">{t.mark}</span><strong lang="zh-Hans">{t.zh}</strong><span className="pinyin" lang="zh-Latn" translate="no">{t.py}</span><h3>{t.title}</h3><p>{t.note}</p><AudioButton text={t.listenZh||t.zh} pinyin={t.listenPy||t.py} label={t.listenLabel||'Nghe mẫu'}/></article>)}</div>

   <section className="pinyin-sets-section">
    <div className="section-heading"><h2>Luyện nhận diện & biến điệu</h2><small>40 câu tự chấm · lưu tiến độ</small></div>
    <div className="pinyin-sets-grid">
     {pinyinSets.map(s=>{
      const list=pinyinExercisesBySet[s.id];
      const done=list.filter(e=>passed.has(e.id)).length;
      return <article key={s.id} className="surface pinyin-set-card" data-tone={s.tone}>
       <div className="row-between">
        <span className="pill">{list.length} <span>câu</span></span>
        {done===list.length?<span className="reading-done-badge"><CheckCircle2 size={15}/><span>Hoàn thành</span></span>:<small>{done}/{list.length} <span>đúng</span></small>}
       </div>
       <h3>{s.title}</h3>
       <p>{s.description}</p>
       <Button variant={done===list.length?'outline':'default'} onClick={()=>startSet(s.id)}>{done>0&&done<list.length?'Luyện tiếp':'Bắt đầu luyện'}<ArrowRight size={15}/></Button>
      </article>;
     })}
    </div>
   </section>

   <section className="surface pinyin-lab-panel">
    <div className="section-heading"><h2>Bảng âm đầu và vần tương tác</h2><small>Bấm vào từng âm để nghe mẫu và xem mẹo đặt lưỡi</small></div>
    <article className="pinyin-inspector" aria-live="polite">
     <div className="pinyin-inspector-main">
      <div className="pinyin-inspector-badge" translate="no">{selectedPhone.symbol}</div>
      <div>
       <span className="pill">{selectedPhone.group}</span>
       <div className="pinyin-inspector-word">
        <strong lang="zh-Hans" translate="no">{selectedPhone.zh}</strong>
        <span className="pinyin" lang="zh-Latn" translate="no">{selectedPhone.py}</span>
        <span>·</span>
        <span>{selectedPhone.vi}</span>
       </div>
       <p>{selectedPhone.tip}</p>
      </div>
     </div>
     <AudioButton text={selectedPhone.zh} pinyin={selectedPhone.py} label="Nghe âm mẫu"/>
    </article>

    <h3>Âm đầu (21 thanh mẫu)</h3>
    <div className="pinyin-chart" role="group" aria-label="Bảng 21 thanh mẫu">
     {pinyinInitials.map(item=><button type="button" key={item.symbol} className={selectedPhone.symbol===item.symbol?'active':''} aria-pressed={selectedPhone.symbol===item.symbol} onClick={()=>setSelectedPhone(item)} translate="no">{item.symbol}</button>)}
    </div>
    <h3>Vần thường gặp (35 vận mẫu)</h3>
    <div className="pinyin-chart" role="group" aria-label="Bảng 35 vận mẫu">
     {pinyinFinals.map(item=><button type="button" key={item.symbol} className={selectedPhone.symbol===item.symbol?'active':''} aria-pressed={selectedPhone.symbol===item.symbol} onClick={()=>setSelectedPhone(item)} translate="no">{item.symbol}</button>)}
    </div>
    <p className="content-note">Âm ghép cần nghe trong từ thật. Âm ü khác u; sau j, q, x, hai dấu chấm được lược trong cách viết pinyin chuẩn.</p>
   </section>

   <section className="pinyin-sandhi-section">
    <div className="section-heading"><h2>Biến điệu trong lời nói tự nhiên</h2><Link href="/practice?mode=speaking" className="text-link">Chuyển sang luyện nói<ArrowRight size={15}/></Link></div>
    <div className="pinyin-sandhi-grid">
     {pinyinSandhiRules.map(rule=><article key={rule.id} className="soft-note pinyin-sandhi-card">
      <h3>{rule.title}</h3>
      <p>{rule.summary}</p>
      <div className="pinyin-sandhi-examples">
       {rule.examples.map(ex=><div key={ex.zh} className="pinyin-sandhi-item">
        <div>
         <strong lang="zh-Hans" translate="no">{ex.zh}</strong>
         <span className="pinyin" lang="zh-Latn" translate="no">{ex.spokenPy}</span>
         <small>{ex.vi}</small>
        </div>
        <AudioButton text={ex.zh} pinyin={ex.dictPy} label={`Nghe ${ex.zh}`} compact/>
       </div>)}
      </div>
     </article>)}
    </div>
   </section>
  </>:complete?<section className="completion">
   <CheckCircle2 size={46}/>
   <h2><span>Đã hoàn thành:</span> {activeMeta?.title}</h2>
   <p>Đây là kết quả nhận diện pinyin bằng chữ và quy tắc phát âm, chưa đo phát âm giọng nói trực tiếp.</p>
   <div className="button-row">
    <Button onClick={()=>setActiveSet(null)}><ArrowLeft size={15}/>Về bảng pinyin</Button>
    <Button variant="outline" onClick={()=>startSet(activeSet)}>Làm lại bộ này</Button>
   </div>
  </section>:<div className="reader">
   <div className="row-between" style={{marginBottom:14}}>
    <Button variant="ghost" onClick={()=>setActiveSet(null)}><ArrowLeft size={15}/>Về bảng pinyin</Button>
    <span className="pill">{activeMeta?.title}</span>
   </div>
   <p className="placement-progress"><span>Câu</span> {position+1}/{currentExercises.length}</p>
   <ExerciseCard key={currentExercises[position].id} exercise={currentExercises[position]} onNext={()=>position+1===currentExercises.length?setComplete(true):setPosition(position+1)} nextLabel={position+1===currentExercises.length?'Hoàn thành':'Câu tiếp theo'}/>
  </div>}
 </main>}</Localize>;
}
