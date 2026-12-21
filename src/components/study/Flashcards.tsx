'use client';

import {useEffect,useId,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowLeft,ArrowRight,BookmarkPlus,Check,CheckCircle2,Layers,RotateCcw,RotateCw,Shuffle} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {useStudyStore} from '@/store/useStudyStore';
import {countText} from '@/lib/i18n/counts';
import {FLASHCARD_PAGE_SIZE,type FlashcardCatalog,type FlashcardDeck,type FlashcardMode,type FlashcardSelection,type FlashcardWord} from '@/lib/flashcards';
import {AudioButton,EmptyState,LoadingCards,PageHeading,SearchInput} from './common';

const tones=['mint','blue','coral'] as const;
const numerals=['一','二','三','四','五','六','七','八','九'];
const deckHref=(selection:FlashcardSelection,mode:FlashcardMode)=>`/flashcards?${new URLSearchParams({level:selection.level,...(selection.topic?{topic:selection.topic}:{}),study:mode})}`;

function useFlashcards<T>(query:string){
 const {locale}=useLocale();
 const [attempt,setAttempt]=useState(0);
 const key=`${query}:${locale}:${attempt}`;
 const [result,setResult]=useState<{key:string;data?:T;error?:string}>();
 useEffect(()=>{
  const controller=new AbortController();
  fetch(`/api/flashcards/catalog?${query}`,{signal:controller.signal,cache:'no-store'})
   .then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error);return body as T;})
   .then(data=>{if(!controller.signal.aborted)setResult({key,data});})
   .catch(error=>{if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:'Chưa tải được flashcards. Hãy thử lại.'});});
  return()=>controller.abort();
 },[query,key]);
 return {data:result?.key===key?result.data:undefined,error:result?.key===key?result.error:undefined,retry:()=>setAttempt(n=>n+1)};
}

export function FlashcardsPage({selection,mode='sequential'}:{selection?:FlashcardSelection;mode?:FlashcardMode}){
 return selection?<FlashcardSession key={`${selection.level}:${selection.topic||''}:${mode}`} selection={selection} mode={mode}/>:<FlashcardLibrary/>;
}

export function FlashcardModePicker({mode,onChange}:{mode:FlashcardMode;onChange:(mode:FlashcardMode)=>void}){
 return <Localize><section className="flashcards-mode-picker" aria-label="Chế độ học flashcards">
  <div className="flashcards-mode-options">
   <button type="button" aria-pressed={mode==='sequential'} onClick={()=>onChange('sequential')}><Layers size={19}/><span><strong>Học lần lượt</strong><small>Từ thẻ đầu đến hết bộ</small></span>{mode==='sequential'&&<Check size={17}/>}</button>
   <button type="button" aria-pressed={mode==='random'} onClick={()=>onChange('random')}><Shuffle size={19}/><span><strong>Ngẫu nhiên 20 thẻ</strong><small>Lượt ngắn, tự kiểm tra trí nhớ</small></span>{mode==='random'&&<Check size={17}/>}</button>
  </div>
 </section></Localize>;
}

function FlashcardLibrary(){
 const {locale,t}=useLocale();
 const [mode,setMode]=useState<'levels'|'topics'>('levels'),[level,setLevel]=useState('all'),[query,setQuery]=useState('');
 const {data,error,retry}=useFlashcards<FlashcardCatalog>(`mode=catalog&level=${level}`);
 const topics=data?.topics.filter(topic=>t(topic.title).toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()));
 return <Localize><main className="workspace flashcards-workspace">
  <PageHeading eyebrow="MỖI NGÀY, MỘT CHÚT GHI NHỚ" title="Flashcards" description="Chọn cấp HSK hoặc một chủ đề bạn thích. Thử nhớ nghĩa, lật thẻ và nghe cách đọc." action={<Link href="/learn" className="text-link">Thẻ đã lưu & lịch ôn<ArrowRight size={16}/></Link>}/>
  <section className="flashcards-intro">
   <div><span className="pill"><Layers size={14}/>HSK 1–9</span><h2>Lật một thẻ.<br/>Nhớ thêm một từ.</h2><p>Học lần lượt toàn bộ bộ từ hoặc luyện ngẫu nhiên 20 thẻ. Lật thẻ để xem nghĩa, nghe cách đọc và lưu từ cần ôn.</p>
    <div className="flashcards-facts"><span><strong>{data?countText(data.total,'word',locale):'…'}</strong><small>Kho từ vựng hiện có</small></span><span><strong>9</strong><small>Cấp độ HSK</small></span></div>
    <div className="flashcards-mix-all"><Link href={deckHref({level:'all'},'random')} className="button-link"><Shuffle size={17}/>Trộn tất cả<ArrowRight size={16}/></Link><span>20 thẻ ngẫu nhiên từ toàn bộ kho HSK 1–9</span></div>
   </div>
   <div className="flashcards-art" aria-hidden="true"><span className="flashcards-art-card"><span lang="zh-Hans">学</span></span><span className="flashcards-art-card"><span lang="zh-Hans">习</span></span><span className="flashcards-art-card"><small>FLASHCARDS</small><span lang="zh-Hans">汉</span><small lang="zh-Latn" translate="no">hàn</small><i/></span></div>
  </section>
  <div className="flashcards-library-heading"><div className="section-tabs" aria-label="Chọn cách học flashcards"><button type="button" className={mode==='levels'?'active':''} aria-pressed={mode==='levels'} onClick={()=>setMode('levels')}>Theo cấp HSK</button><button type="button" className={mode==='topics'?'active':''} aria-pressed={mode==='topics'} onClick={()=>setMode('topics')}>Theo chủ đề</button></div></div>
  {mode==='topics'&&<div className="flashcards-topic-filters"><SearchInput value={query} onChange={setQuery} label="Tìm chủ đề flashcards" placeholder="Tìm chủ đề…"/><label>Cấp HSK<select className="form-select" value={level} onChange={event=>setLevel(event.target.value)}><option value="all">Tất cả cấp HSK</option>{numerals.map((_,i)=><option key={i} value={i+1}>HSK {i+1}</option>)}</select></label></div>}
  {error?<div className="feedback incorrect" role="alert"><p>{error}</p><Button variant="outline" onClick={retry}>Thử lại</Button></div>:!data?<LoadingCards label="Đang tải bộ flashcards…"/>:mode==='levels'?<div className="flashcards-level-grid">{data.levels.map(deck=><Link href={deckHref({level:String(deck.level)},'sequential')} key={deck.level} className="flashcards-deck" data-tone={tones[Math.floor((deck.level-1)/3)]}>
   <span className="flashcards-deck-number" lang="zh-Hans" aria-hidden="true">{numerals[deck.level-1]}</span><div className="row-between"><span className="pill">{deck.level<=3?'Sơ cấp':deck.level<=6?'Trung cấp':'Nâng cao'}</span><Layers size={19}/></div><h2>HSK {deck.level}</h2><p>{countText(deck.count,'card',locale)}</p><div className="flashcards-deck-bottom"><span lang="zh-Hans" translate="no">{deck.preview.join(' · ')}</span><span className="flashcards-deck-arrow"><ArrowRight size={18}/></span></div>
  </Link>)}</div>:topics?.length?<div className="flashcards-topic-grid">{topics.map((deck,i)=><Link href={deckHref({level,topic:deck.id},'sequential')} key={deck.id} className="flashcards-topic" data-tone="mint"><span className="flashcards-topic-index">{String(i+1).padStart(2,'0')}</span><div><h2>{deck.title}</h2><p>{countText(deck.count,'card',locale)} · {level==='all'?'HSK 1–9':`HSK ${level}`}</p><span lang="zh-Hans" translate="no">{deck.preview.join(' / ')}</span></div><ArrowRight size={18}/></Link>)}</div>:<EmptyState title="Chưa có chủ đề phù hợp" description="Thử tên chủ đề khác hoặc chọn tất cả cấp HSK."/>}
  <p className="content-note">HSK 7–9 dùng chung nguồn từ vựng nâng cao; dự án chia thành ba nhóm học, không phải ba danh sách từ chính thức riêng biệt.</p>
 </main></Localize>;
}

function FlashcardSession({selection,mode}:{selection:FlashcardSelection;mode:FlashcardMode}){
 const {locale,t}=useLocale(),router=useRouter(),sequential=mode==='sequential';
 const [cursor,setCursor]=useState(0),[offset,setOffset]=useState(0),[seed,setSeed]=useState<number|undefined>(()=>sequential?undefined:crypto.getRandomValues(new Uint32Array(1))[0]),[ratings,setRatings]=useState<boolean[]>([]),[retryIds,setRetryIds]=useState<string[]|null>(null),[showPinyin,setShowPinyin]=useState(false);
 // Fetch bounded pages while browsing presents one continuous, ordered deck.
 const pageOffset=sequential?Math.floor(cursor/FLASHCARD_PAGE_SIZE)*FLASHCARD_PAGE_SIZE:offset;
 const params=new URLSearchParams({mode:'deck',level:selection.level,offset:String(pageOffset),...(selection.topic?{topic:selection.topic}:{}),...(seed!==undefined?{seed:String(seed)}:{})});
 const {data,error,retry}=useFlashcards<FlashcardDeck>(params.toString());
 const queue=retryIds?retryIds.flatMap(id=>data?.cards.find(word=>word.id===id)||[]):data?.cards||[];
 const word=queue[sequential?cursor%FLASHCARD_PAGE_SIZE:ratings.length],complete=!sequential&&!!data&&queue.length>0&&!word;
 const again=queue.filter((_,i)=>ratings[i]===false).map(word=>word.id);
 function reset(){setRatings([]);setRetryIds(null);}
 function shuffle(){setSeed(crypto.getRandomValues(new Uint32Array(1))[0]);setOffset(0);reset();}
 const title=[selection.level==='all'?t('Tất cả cấp HSK'):`HSK ${selection.level}`,selection.topic?(data?.cards[0]?.topicTitle||t('Theo chủ đề')):null].filter(Boolean).join(' · ');
 return <Localize><main className="workspace flashcards-workspace flashcards-session">
  <Link href="/flashcards" className="breadcrumb"><ArrowLeft size={16}/>Chọn bộ flashcards</Link>
  <PageHeading eyebrow="THỬ NHỚ TRƯỚC KHI LẬT" title={title} description="Nhận diện chữ Hán và tự kiểm tra nghĩa. Nghe phát âm để gắn chữ với cách đọc."/>
  <FlashcardModePicker mode={mode} onChange={next=>{if(next!==mode)router.push(deckHref(selection,next),{scroll:false});}}/>
  <p className="flashcards-mode-help">{sequential?'Xem liên tục toàn bộ bộ từ. Dùng nút trước/sau hoặc nhập số thẻ để chuyển đến vị trí muốn xem.':'Mỗi lượt 20 thẻ ngẫu nhiên. Lật thẻ rồi tự đánh giá mức độ nhớ để luyện lại các từ cần ôn.'}</p>
  <div className="flashcards-toolbar"><label><input type="checkbox" checked={showPinyin} onChange={event=>setShowPinyin(event.target.checked)}/>Gợi ý pinyin</label>{sequential?<Button variant="outline" onClick={()=>setCursor(0)} disabled={!cursor}><RotateCcw size={16}/>Về thẻ đầu</Button>:<Button variant="outline" onClick={shuffle} disabled={!data?.total}><Shuffle size={16}/>Trộn 20 thẻ mới</Button>}</div>
  {error?<div className="feedback incorrect" role="alert"><p>{error}</p><Button variant="outline" onClick={retry}>Thử lại</Button></div>:!data?<LoadingCards label="Đang tải thẻ…"/>:!queue.length?<EmptyState title="Bộ thẻ này đang trống" description="Hãy chọn một cấp HSK hoặc chủ đề khác." href="/flashcards" label="Chọn bộ flashcards"/>:<>
   <div className="flashcards-progress"><div className="row-between"><span role="status">{sequential?`${t('Thẻ')} ${cursor+1} / ${data.total}`:`${t('Lượt này')}: ${ratings.length} / ${queue.length}`}</span><small>{sequential?t('Học lần lượt'):`${offset+1}–${Math.min(offset+FLASHCARD_PAGE_SIZE,data.total)} / ${countText(data.total,'card',locale)}`}</small></div><div className="meter" role="progressbar" aria-label={sequential?'Vị trí trong bộ thẻ':'Tiến độ lượt flashcards'} aria-valuemin={0} aria-valuemax={sequential?data.total:queue.length} aria-valuenow={sequential?cursor+1:ratings.length}><span style={{width:`${(sequential?(cursor+1)/data.total:ratings.length/queue.length)*100}%`}}/></div></div>
   {complete?<FlashcardCompletion known={ratings.filter(Boolean).length} total={queue.length} again={again.length} onRetry={()=>{setRetryIds(again);setRatings([]);}} onRestart={()=>reset()} onNext={data.hasMore?()=>{setOffset(n=>n+FLASHCARD_PAGE_SIZE);reset();}:undefined}/>:<>
    <Flashcard key={`${word.id}:${locale}`} word={word} showPinyin={showPinyin} onRate={sequential?undefined:known=>setRatings(previous=>[...previous,known])}/>
    {sequential&&<FlashcardNavigation position={cursor} total={data.total} onGo={setCursor}/>}
   </>}
  </>}
  <p className="content-note">{sequential?'Xem thẻ không tự đánh dấu đã nhớ. Chọn “Lưu để ôn” để đưa từ vào lịch ôn cá nhân.':'Đánh giá ở đây chỉ dành cho lượt luyện hiện tại. Chọn “Lưu để ôn” để giữ thẻ trong hồ sơ và ôn theo lịch tại mục Ôn tập.'}</p>
 </main></Localize>;
}

export function FlashcardNavigation({position,total,onGo}:{position:number;total:number;onGo:(position:number)=>void}){
 const [target,setTarget]=useState('');
 return <Localize><div className="flashcards-browse-navigation">
  <nav className="flashcards-browse-buttons" aria-label="Chuyển thẻ lần lượt"><Button variant="outline" disabled={position===0} onClick={()=>onGo(position-1)}><ArrowLeft size={17}/>Thẻ trước</Button><Button disabled={position+1>=total} onClick={()=>onGo(position+1)}>Thẻ tiếp theo<ArrowRight size={17}/></Button></nav>
  <form className="flashcards-jump" onSubmit={event=>{event.preventDefault();const value=Number(target);if(Number.isInteger(value)&&value>=1&&value<=total){onGo(value-1);setTarget('');}}}>
   <label>Đi tới thẻ<input type="number" inputMode="numeric" min={1} max={total} step={1} required placeholder={String(position+1)} value={target} onChange={event=>setTarget(event.target.value)}/></label><Button type="submit" variant="outline">Xem thẻ</Button>
  </form>
  {position+1===total&&<p className="content-note" role="status">Bạn đang ở thẻ cuối cùng của bộ.</p>}
 </div></Localize>;
}

export function Flashcard({word,showPinyin,onRate}:{word:FlashcardWord;showPinyin:boolean;onRate?:(known:boolean)=>void}){
 const {locale,t}=useLocale();
 const {data,ready,mutate,announce}=useStudyStore();
 const [revealed,setRevealed]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const answerId=useId(),frontId=useId(),saved=data.cards.some(card=>card.id===word.id);
 const face=useRef<HTMLButtonElement>(null);
 useEffect(()=>{face.current?.focus({preventScroll:true});},[]);
 const draft=locale==='en'?word.meaningStatus==='draft':word.translationStatus==='draft';
 async function save(){
  setSaving(true);setError('');
  try{await mutate({action:'saveWord',wordId:word.id});announce('Đã lưu từ vào danh sách ôn.');}
  catch(error){setError(error instanceof Error?error.message:t('Chưa lưu được từ.'));}
  finally{setSaving(false);}
 }
 return <Localize>
  <section className="flashcard-stage" aria-label="Thẻ từ vựng">
   <div className="flashcard-top"><span className="pill">HSK {word.level}</span><small>{word.topicTitle}</small><AudioButton text={word.hanzi} pinyin={word.pinyin} compact/></div>
   <button ref={face} type="button" className="flashcard-flip" onClick={()=>setRevealed(value=>!value)} aria-expanded={revealed} aria-controls={answerId} aria-describedby={revealed?answerId:frontId} aria-label={t(revealed?'Ẩn nghĩa của thẻ':'Lật thẻ xem nghĩa')}>
    <span className={`flashcard-rotor ${revealed?'is-flipped':''}`}>
     <span id={frontId} className="flashcard-side flashcard-front" aria-hidden={revealed}>
      <span className="flashcard-side-label">HSK {word.level} · FLASHCARD</span>
      <span className="flashcard-hanzi" lang="zh-Hans" translate="no">{word.hanzi}</span>
      {showPinyin&&<span className="pinyin" lang="zh-Latn" translate="no">{word.pinyin}</span>}
      <span className="flashcard-flip-hint"><RotateCw size={16}/>Chọn thẻ để xem nghĩa</span>
     </span>
     <span id={answerId} className="flashcard-side flashcard-back" aria-hidden={!revealed}>
      <span className="flashcard-hanzi" lang="zh-Hans" translate="no">{word.hanzi}</span>
      <span className="pinyin" lang="zh-Latn" translate="no">{word.pinyin}</span>
      <span className="flashcard-answer"><small>{locale==='en'?'English meaning':'Nghĩa tiếng Việt'}</small><span lang={locale} translate="no">{word.meaning}</span>{draft&&<small className="flashcard-draft">Nghĩa bản nháp, cần đối chiếu ngữ cảnh.</small>}</span>
      <span className="flashcard-flip-hint"><RotateCw size={16}/>Chọn thẻ để ẩn nghĩa</span>
     </span>
    </span>
   </button>
   <div className="flashcard-footer"><span><Layers size={16}/> {onRate?(revealed?'Tự đánh giá mức độ nhớ bên dưới':'Thử nhớ nghĩa trước khi lật'):'Lật thẻ để xem nghĩa và pinyin'}</span><Button variant="ghost" disabled={!ready||saved||saving} onClick={()=>void save()}>{saved?<Check size={16}/>:<BookmarkPlus size={16}/>} {saved?'Đã lưu':saving?'Đang lưu…':'Lưu để ôn'}</Button></div>
  </section>
  {error&&<p className="feedback incorrect" role="alert">{error}</p>}
  {onRate&&<div className="flashcards-recall-actions"><Button variant="outline" disabled={!revealed} onClick={()=>onRate(false)}><RotateCcw size={17}/>Cần ôn lại</Button><Button disabled={!revealed} onClick={()=>onRate(true)}><Check size={17}/>Đã nhớ<ArrowRight size={17}/></Button></div>}
 </Localize>;
}

function FlashcardCompletion({known,total,again,onRetry,onRestart,onNext}:{known:number;total:number;again:number;onRetry:()=>void;onRestart:()=>void;onNext?:()=>void}){
 const {locale}=useLocale();
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{heading.current?.focus();},[]);
 return <Localize><section className="flashcards-completion"><CheckCircle2 size={42}/><h2 ref={heading} tabIndex={-1}>Đã hoàn thành lượt thẻ.</h2><p>{locale==='en'?`You recalled ${known} of ${countText(total,'card',locale)} in this round.`:`Bạn tự đánh giá đã nhớ ${known} / ${total} thẻ trong lượt này.`}</p><p>{countText(again,'card',locale)} · Cần ôn lại</p><div>{again>0&&<Button variant="outline" onClick={onRetry}><RotateCcw size={16}/>Luyện lại thẻ chưa nhớ</Button>}{onNext?<Button onClick={onNext}>Lượt thẻ tiếp theo<ArrowRight size={16}/></Button>:<Link className="button-link" href="/flashcards">Chọn bộ khác<ArrowRight size={16}/></Link>}</div><Button variant="ghost" onClick={onRestart}>Học lại lượt này</Button><Link href="/learn" className="text-link">Mở lịch ôn thẻ đã lưu<ArrowRight size={16}/></Link></section></Localize>;
}
