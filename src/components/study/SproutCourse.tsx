'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,BookOpen,CheckCircle2,Compass,Headphones,PenLine} from 'lucide-react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {Button} from '@/components/ui/button';
import {sproutCourse,sproutCourses,sproutProgress,type SproutLesson,type SproutLevel,type Bilingual} from '@/lib/hsk/sprout-course';
import {progressPercent} from '@/lib/study-engine';
import {searchKey,type Exercise} from '@/lib/course';
import type {HskTask} from '@/lib/hsk/catalog';
import type {DictionaryEntry} from '@/lib/dictionary-server';
import hsk1Helpers from '@/lib/hsk/sprout-course-helpers.json';
import hsk2Helpers from '@/lib/hsk/sprout-hsk2-course-helpers.json';
import hsk3Helpers from '@/lib/hsk/sprout-hsk3-course-helpers.json';
import hsk4Helpers from '@/lib/hsk/sprout-hsk4-course-helpers.json';
import hsk5Helpers from '@/lib/hsk/sprout-hsk5-course-helpers.json';
import hsk6Helpers from '@/lib/hsk/sprout-hsk6-course-helpers.json';
const helpersByLevel={1:hsk1Helpers,2:hsk2Helpers,3:hsk3Helpers,4:hsk4Helpers,5:hsk5Helpers,6:hsk6Helpers} as const;
import {useStudyStore} from '@/store/useStudyStore';
import {AudioButton,PageHeading} from './common';
import {ChineseReading} from './ChineseReading';
import {DictionaryWord} from './DictionaryWord';
import {ExerciseCard} from './Exercise';
import {HskOpenTask} from './HskOpenTask';

type CoverageWord=typeof sproutCourse.coverage[number]&{meaning:Bilingual};
const courseCopy:Record<SproutLevel,{heroTitle:string;heroDesc:string;wordCountUnit:string;prepDesc:string;prepHref:string;prepLabel:string;paceDesc:string;coverageTitle:string;coverageDesc:string;summaryNote:string;bridgeNote:string;wordsTitle:string;wordsDesc:string}>={
 1:{
  heroTitle:'HSK 1 · Từ lời chào đến một ngày tự tin.',
  heroDesc:'Học cùng Tiểu Hòa và An An qua những tình huống nối tiếp. Mỗi từ có một bài học chính; từ cũ trở lại trong bài khóa mới.',
  wordCountUnit:'mục từ HSK 1',
  prepDesc:'Làm quen pinyin, bốn thanh và thanh nhẹ. Trong bài, bật pinyin khi cần; thử đọc trước khi nghe lại.',
  prepHref:'/pinyin',prepLabel:'Ôn pinyin và thanh điệu',
  paceDesc:'8–10 tuần · 4–5 bài mỗi tuần. Mỗi bài chia hai buổi 20–25 phút: hiểu bài khóa, rồi tự nhớ và vận dụng. Ôn lại sau 1, 3 và 7 ngày.',
  coverageTitle:'499 từ, không bỏ sót mục nào',
  coverageDesc:'Tra nhanh nơi học từng từ. Chữ trùng nhưng khác cách đọc được tính là các mục riêng.',
  summaryNote:'Bài khóa nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Phân bổ dựa trên 499 mục HSK 1 đang có trong web, kèm một số cụm hỗ trợ; đây là lộ trình giảng dạy riêng, chưa xác nhận bao phủ toàn bộ đề cương thi chính thức.',
  bridgeNote:'小禾 · Tiểu Hòa / Xiao He; 安安 · An An; 林老师 · thầy Lâm / Teacher Lin; 阿文 · A Văn / A Wen. Các cụm dưới đây hỗ trợ hiểu bài, không cộng vào 499 mục chính.',
  wordsTitle:'Từ vựng của bài',
  wordsDesc:'Mỗi từ dưới đây xuất hiện trong bài khóa. Lưu từ cần ôn hoặc chọn chữ để luyện viết.',
 },
 2:{
  heroTitle:'HSK 2 · Mở rộng lời nói, kết nối câu chuyện.',
  heroDesc:'Tiếp tục cùng Tiểu Hòa và An An qua 48 bài khóa. Từ HSK 1 trở lại để ôn; danh sách từ mới chỉ gồm các mục HSK 2 chưa học ở HSK 1.',
  wordCountUnit:'mục mới HSK 2',
  prepDesc:'Ôn cách nói về bản thân, thời gian, gia đình và sinh hoạt ở HSK 1. Trong bài khóa HSK 2, các từ ấy được dùng lại để nối câu chuyện.',
  prepHref:'/hsk/1/course',prepLabel:'Ôn lại Bài Khóa HSK 1',
  paceDesc:'10–12 tuần · 4–5 bài mỗi tuần. Mỗi bài chia hai buổi: hiểu tình huống và từ mới, rồi luyện nghe, nói, viết. Ôn lại sau 1, 3 và 7 ngày.',
  coverageTitle:'746 mục mới, không lặp từ HSK 1',
  coverageDesc:'Bảng này chỉ liệt kê mục mới HSK 2. Từ HSK 1 được dùng lại trong bài khóa để ôn và không được đưa vào danh sách mới.',
  summaryNote:'Bài khóa nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Dựa trên kho HSK 2 của web, đã loại 24 mục trùng HSK 1 và gộp hai bản ghi lặp. Đây là lộ trình riêng, chưa xác nhận bao phủ đề cương thi chính thức.',
  bridgeNote:'小禾 · Tiểu Hòa / Xiao He; 安安 · An An. Các cụm dưới đây hỗ trợ hiểu bài, không thêm vào danh sách từ mới HSK 2.',
  wordsTitle:'Từ mới HSK 2',
  wordsDesc:'Chỉ liệt kê mục mới HSK 2 của bài. Từ HSK 1 xuất hiện trong hội thoại và đoạn đọc để ôn, không lặp lại ở đây.',
 },
 3:{
  heroTitle:'HSK 3 · Diễn đạt tự nhiên, kể trọn câu chuyện.',
  heroDesc:'Tiếp tục cùng Tiểu Hòa và An An qua 16 bài khóa cốt lõi. Từ HSK 1–2 trở lại để ôn; danh sách từ mới gồm 240 mục HSK 3 chưa học ở bậc trước.',
  wordCountUnit:'mục HSK 3 cốt lõi',
  prepDesc:'Ôn lại cách nối câu và từ vựng thiết yếu ở HSK 1–2. Trong bài khóa HSK 3, từ cũ trở lại giúp bạn diễn đạt mạch lạc hơn.',
  prepHref:'/hsk/2/course',prepLabel:'Ôn lại Bài Khóa HSK 2',
  paceDesc:'4–6 tuần · 3–4 bài mỗi tuần. Mỗi bài gồm hai buổi 25 phút: nắm bối cảnh đoạn hội thoại dài, rồi luyện nói và viết đoạn ngắn.',
  coverageTitle:'240 mục HSK 3 cốt lõi, không lặp HSK 1–2',
  coverageDesc:'Phiên bản 1 bao phủ Chặng 1–4 với 240 từ cốt lõi HSK 3. Từ HSK 1–2 được dùng lại trong bài đọc để ôn tập và không lặp trong danh sách mới.',
  summaryNote:'Bài khóa nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Phiên bản 1 gồm 16 bài học gốc và 4 bài ôn tập chặng dựa trên 240 mục HSK 3 cốt lõi.',
  bridgeNote:'小禾 · Tiểu Hòa / Xiao He; 安安 · An An; 阿文 · A Văn / A Wen; 林老师 · thầy Lâm / Teacher Lin. Các cụm dưới đây hỗ trợ hiểu bài, không thêm vào 240 mục từ HSK 3 cốt lõi.',
  wordsTitle:'Từ mới HSK 3',
  wordsDesc:'Chỉ liệt kê mục mới HSK 3 của bài. Từ HSK 1–2 xuất hiện trong hội thoại và đoạn đọc để ôn, không lặp lại ở đây.',
 },
 4:{
  heroTitle:'HSK 4 · Nối ý rõ ràng, diễn đạt thành đoạn.',
  heroDesc:'Tiếp tục cùng Tiểu Hòa và An An qua 16 bài khóa cốt lõi. Từ HSK 1–3 trở lại để ôn; danh sách từ mới gồm 240 mục HSK 4 chưa học ở bậc trước.',
  wordCountUnit:'mục HSK 4 cốt lõi',
  prepDesc:'Ôn lại cách kể chuyện và nối câu ở HSK 1–3. Trong bài khóa HSK 4, từ cũ trở lại để bạn lập luận chặt chẽ hơn.',
  prepHref:'/hsk/3/course',prepLabel:'Ôn lại Bài Khóa HSK 3',
  paceDesc:'4–6 tuần · 3–4 bài mỗi tuần. Mỗi bài gồm hai buổi 30 phút: đọc hiểu ngữ cảnh dài, rồi luyện nói và viết đoạn khoảng 100 chữ.',
  coverageTitle:'240 mục HSK 4 cốt lõi, không lặp HSK 1–3',
  coverageDesc:'Phiên bản 1 bao phủ Chặng 1–4 với 240 từ cốt lõi HSK 4. Từ HSK 1–3 được dùng lại trong bài đọc để ôn tập và không lặp trong danh sách mới.',
  summaryNote:'Bài khóa nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Phiên bản 1 gồm 16 bài học gốc và 4 bài ôn tập chặng dựa trên 240 mục HSK 4 cốt lõi.',
  bridgeNote:'小禾 · Tiểu Hòa / Xiao He; 安安 · An An; 阿文 · A Văn / A Wen; 林老师 · thầy Lâm / Teacher Lin. Các cụm dưới đây hỗ trợ hiểu bài, không thêm vào 240 mục từ HSK 4 cốt lõi.',
  wordsTitle:'Từ mới HSK 4',
  wordsDesc:'Chỉ liệt kê mục mới HSK 4 của bài. Từ HSK 1–3 xuất hiện trong hội thoại và đoạn đọc để ôn, không lặp lại ở đây.',
 },
 5:{
  heroTitle:'HSK 5 · Phân tích đa chiều, trình bày có chiều sâu.',
  heroDesc:'Tiếp tục cùng Tiểu Hòa và An An qua 16 bài khóa cốt lõi. Từ HSK 1–4 trở lại để ôn; danh sách từ mới gồm 240 mục HSK 5 chưa học ở bậc trước.',
  wordCountUnit:'mục HSK 5 cốt lõi',
  prepDesc:'Ôn lại vốn từ và cấu trúc câu ở HSK 1–4. Trong bài khóa HSK 5, bạn luyện đọc ý kiến, báo cáo và trao đổi chuyên đề.',
  prepHref:'/hsk/4/course',prepLabel:'Ôn lại Bài Khóa HSK 4',
  paceDesc:'5–7 tuần · 3 bài mỗi tuần. Mỗi bài chia hai buổi 35 phút: đọc hội thoại và văn bản, rồi nói tóm tắt và viết bài 120–160 chữ.',
  coverageTitle:'240 mục HSK 5 cốt lõi, không lặp HSK 1–4',
  coverageDesc:'Phiên bản 1 bao phủ Chặng 1–4 với 240 từ cốt lõi HSK 5. Từ HSK 1–4 được dùng lại trong bài đọc để ôn tập và không lặp trong danh sách mới.',
  summaryNote:'Bài khóa nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Phiên bản 1 gồm 16 bài học gốc và 4 bài ôn tập chặng dựa trên 240 mục HSK 5 cốt lõi.',
  bridgeNote:'小禾 · Tiểu Hòa / Xiao He; 安安 · An An; 阿文 · A Văn / A Wen; 林老师 · thầy Lâm / Teacher Lin. Các cụm dưới đây hỗ trợ hiểu bài, không thêm vào 240 mục từ HSK 5 cốt lõi.',
  wordsTitle:'Từ mới HSK 5',
  wordsDesc:'Chỉ liệt kê mục mới HSK 5 của bài. Từ HSK 1–4 xuất hiện trong hội thoại và đoạn đọc để ôn, không lặp lại ở đây.',
 },
 6:{
  heroTitle:'HSK 6 · Đọc sâu văn bản, lập luận chặt chẽ.',
  heroDesc:'Tiếp tục cùng Tiểu Hòa và An An qua 16 bài khóa cốt lõi. Từ HSK 1–5 trở lại để ôn; danh sách từ mới gồm 240 mục HSK 6 chưa học ở bậc trước.',
  wordCountUnit:'mục HSK 6 cốt lõi',
  prepDesc:'Ôn lại nền tảng HSK 1–5 trước khi vào ngữ cảnh học thuật và xã hội ở HSK 6, chú ý sắc thái từ và logic đoạn.',
  prepHref:'/hsk/5/course',prepLabel:'Ôn lại Bài Khóa HSK 5',
  paceDesc:'6–8 tuần · 2–3 bài mỗi tuần. Mỗi bài gồm hai buổi 40 phút: đọc phân tích cấu trúc, phản biện và viết bài 150–200 chữ.',
  coverageTitle:'240 mục HSK 6 cốt lõi, không lặp HSK 1–5',
  coverageDesc:'Phiên bản 1 bao phủ Chặng 1–4 với 240 từ cốt lõi HSK 6. Từ HSK 1–5 được dùng lại trong bài đọc để ôn tập và không lặp trong danh sách mới.',
  summaryNote:'Bài khóa nguyên gốc có hỗ trợ AI, chưa được giáo viên duyệt. Phiên bản 1 gồm 16 bài học gốc và 4 bài ôn tập chặng dựa trên 240 mục HSK 6 cốt lõi.',
  bridgeNote:'小禾 · Tiểu Hòa / Xiao He; 安安 · An An; 阿文 · A Văn / A Wen; 林老师 · thầy Lâm / Teacher Lin. Các cụm dưới đây hỗ trợ hiểu bài, không thêm vào 240 mục từ HSK 6 cốt lõi.',
  wordsTitle:'Từ mới HSK 6',
  wordsDesc:'Chỉ liệt kê mục mới HSK 6 của bài. Từ HSK 1–5 xuất hiện trong hội thoại và đoạn đọc để ôn, không lặp lại ở đây.',
 },
};
function useText(){const {locale}=useLocale();return (v:Bilingual)=>v[locale];}
export function SproutCourseOverview({words,level=1}:{words:CoverageWord[];level?:SproutLevel}){
 const course=sproutCourses[level],manifest=course.manifest,copy=courseCopy[level],base=`/hsk/${level}/course`,lessonCount=manifest.lessons.filter(l=>!l.review).length;
 const pick=useText(),{data,ready}=useStudyStore(),stats=sproutProgress(data,manifest),[q,setQ]=useState('');
 const filtered=words.filter(w=>searchKey(w.hanzi+' '+w.pinyin+' '+pick(w.meaning)).includes(searchKey(q)));
 return <Localize><main className="workspace sprout-course">
  <Link href={`/hsk/${level}`} className="breadcrumb"><ArrowLeft size={16}/>HSK {level}</Link>
  <section className="sprout-course-hero surface"><div><span className="eyebrow">MẦM HÁN NGỮ · TỰ BIÊN SOẠN</span><h1>{copy.heroTitle}</h1><p>{copy.heroDesc}</p><Link className="button-link" href={`${base}/${stats.next?.slug||'1'}`}>{ready&&data.attempts.length?'Tiếp tục lộ trình':'Mở bài đầu tiên'}<ArrowRight size={18}/></Link></div><div className="sprout-course-numbers"><div><strong>{lessonCount}</strong><span>bài học gốc</span></div><div><strong>{manifest.wordCount}</strong><span>{copy.wordCountUnit}</span></div><div><strong>{manifest.stages.length}</strong><span>bài ôn chặng</span></div></div></section>
  <section className="sprout-course-plan"><article className="surface"><Compass/><h2>Chuẩn bị trước khi học</h2><p>{copy.prepDesc}</p><Link className="text-link" href={copy.prepHref}>{copy.prepLabel}<ArrowRight size={16}/></Link></article><article className="surface"><BookOpen/><h2>Nhịp học đề xuất</h2><p>{copy.paceDesc}</p></article><article className="surface"><PenLine/><h2>Biết đến đâu, thấy đến đó</h2><p>Tiến độ tính các câu đúng không dùng gợi ý, gồm bài khóa và từ vựng hai chiều. Nói–viết có tiêu chí tự kiểm tra, chưa chấm điểm tự động.</p><strong>{ready?stats.completed:'—'}/{lessonCount} <span>bài đạt phần bài tập</span></strong></article></section>
  <div className="section-heading"><h2>{`${manifest.stages.length} chặng học có liên kết`}</h2><span>{`${lessonCount} bài · ${manifest.stages.length} lần tổng hợp`}</span></div>
  <div className="sprout-stages">{manifest.stages.map(stage=>{const units=stats.lessons.filter(l=>l.stage===stage.id),regular=units.filter(l=>!l.review),done=regular.filter(l=>l.complete).length;return <section key={stage.id} className="surface sprout-stage" data-tone={stage.id%2===1?'mint':'blue'}><header><span className="sprout-stage-number">{String(stage.id).padStart(2,'0')}</span><div><h2>{pick(stage.title)}</h2><small>{regular.reduce((n,l)=>n+l.wordIds.length,0)} <span>từ mới</span> · {done}/{regular.length} <span>bài đạt</span></small></div></header><ol>{units.map(l=><li key={l.id}><Link href={`${base}/${l.slug}`}><span className="sprout-lesson-number">{l.review?<Headphones size={18}/>:String(l.number).padStart(2,'0')}</span><div><strong>{pick(l.title)}</strong><p>{pick(l.goal)}</p><small>{l.review?'Ôn tổng hợp':`${l.wordIds.length} ${pick({vi:'từ mới',en:'new words'})}`} · {ready?l.done:0}/{l.total} <span>câu đúng</span></small></div>{l.complete?<CheckCircle2 size={19}/>:<ArrowRight size={18}/>}</Link></li>)}</ol></section>})}</div>
  <section className="surface sprout-coverage"><h2>{copy.coverageTitle}</h2><p>{copy.coverageDesc}</p><label className="field"><span>Tìm trong bảng phân bổ</span><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Nhập chữ Hán, pinyin hoặc nghĩa…"/></label><p role="status">{filtered.length}/{manifest.wordCount} <span>mục từ</span></p><div className="sprout-coverage-list">{filtered.map(w=><Link key={w.wordId} href={`${base}/${w.lesson}?tab=words#${w.wordId}`}><strong lang="zh-Hans">{w.hanzi}</strong><span className="pinyin" lang="zh-Latn" translate="no">{w.pinyin}</span><span>{pick(w.meaning)}</span><small><span>Bài</span> {w.lesson}<ArrowRight size={13}/></small></Link>)}</div></section>
  <p className="content-note">{copy.summaryNote}</p>
 </main></Localize>;
}
const tabs=[{id:'text',label:'Bài khóa'},{id:'words',label:'Từ vựng'},{id:'grammar',label:'Ngữ pháp'},{id:'practice',label:'Luyện tập'},{id:'produce',label:'Nói & viết'}];
export function SproutCourseLesson({lesson:l,words,exercises,tasks,initialTab,level=1}:{lesson:SproutLesson;words:DictionaryEntry[];exercises:Exercise[];tasks:HskTask[];initialTab:string;level?:SproutLevel}){
 const course=sproutCourses[level],manifest=course.manifest,copy=courseCopy[level],base=`/hsk/${level}/course`,lessonCount=manifest.lessons.filter(x=>!x.review).length,stageSize=manifest.lessons.filter(x=>x.stage===l.stage&&!x.review).length;
 const pick=useText(),{data,ready}=useStudyStore(),stats=sproutProgress(data,manifest),unit=stats.lessons.find(x=>x.id===l.id)!;
 const [tab,setTab]=useState(tabs.some(t=>t.id===initialTab)?initialTab:'text'),[py,setPy]=useState(true),[meaning,setMeaning]=useState(true);
 const [group,setGroup]=useState('core'),[run,setRun]=useState<string[]|null>(null),[position,setPosition]=useState(0),[cycle,setCycle]=useState(0);
 const groups=[{id:'core',label:'Hiểu bài khóa',items:exercises.filter(e=>l.exerciseIds.includes(e.id))},{id:'m',label:'Chữ → nghĩa',items:exercises.filter(e=>e.id.endsWith('-m'))},{id:'r',label:'Nghĩa → chữ',items:exercises.filter(e=>e.id.endsWith('-r'))}].filter(g=>g.items.length);
 const selected=groups.find(g=>g.id===group)||groups[0];
 const current=run&&exercises.find(e=>e.id===run[position]);
 const ordered=manifest.stages.flatMap(s=>manifest.lessons.filter(x=>x.stage===s.id)),index=ordered.findIndex(x=>x.id===l.id),next=ordered[index+1],previous=ordered[index-1];
 const bridges=helpersByLevel[level].filter(w=>l.lines.some(line=>line.zh.includes(w.zh)));
 function start(redo=false,wrongOnly=false){const pool=selected.items.filter(e=>!wrongOnly||!stats.passed.has(e.id));const first=redo?0:pool.findIndex(e=>!stats.answered.has(e.id));setRun(pool.map(e=>e.id));setPosition(first<0?0:first);setCycle(n=>n+1);}
 return <Localize><main className="workspace sprout-course sprout-lesson">
  <Link href={base} className="breadcrumb"><ArrowLeft size={16}/>{`${lessonCount} bài HSK ${level} tự biên soạn`}</Link>
  <PageHeading eyebrow={`${pick({vi:'Chặng',en:'Stage'})} ${l.stage} · ${l.review?pick({vi:'Ôn tổng hợp',en:'Checkpoint'}):`${pick({vi:'Bài',en:'Lesson'})} ${l.number}`}`} title={pick(l.title)} description={pick(l.goal)}/>
  <div className="sprout-lesson-meta"><span>{l.review?`Tổng hợp ${stageSize} bài trước`:`${words.length} ${pick({vi:'từ mới',en:'new words'})}`}</span><span>2 buổi · 20–25 phút/buổi</span><span>{ready?unit.done:0}/{unit.total} <span>câu đúng không gợi ý</span></span>{l.prerequisite&&<Link href={`${base}/${l.prerequisite}`}>Ôn bài trước<ArrowRight size={13}/></Link>}</div>
  <div className="meter"><span style={{width:`${progressPercent(unit.done,unit.total)}%`}}/></div>
  <nav className="sprout-tabs" aria-label="Nội dung bài học">{tabs.map(t=><button key={t.id} aria-current={tab===t.id?'page':undefined} onClick={()=>setTab(t.id)}>{t.label}</button>)}</nav>
  {tab==='text'&&<section className="surface sprout-text"><header className="row-between"><h2>Nghe, đọc, rồi nói lại</h2><div className="sprout-text-controls"><AudioButton text={l.lines.map(r=>r.zh).join("\n")} pinyin={l.lines.map(r=>r.pinyin).join(" ")} label="Nghe toàn bộ bài khóa" variant="outline"/><div className="row"><label><input type="checkbox" checked={py} onChange={e=>setPy(e.target.checked)}/> Pinyin</label><label><input type="checkbox" checked={meaning} onChange={e=>setMeaning(e.target.checked)}/> Nghĩa</label></div></div></header><p className="content-note">Lượt 1: hiểu tình huống. Lượt 2: che nghĩa và thử đọc. Lượt 3: kể lại bằng lời của bạn.</p><h3>Hội thoại</h3>{l.lines.filter(r=>r.speaker!=='-').map((r,i)=><div className="sprout-line" key={i}><span className="sprout-speaker" lang="zh-Hans" translate="no">{r.speaker}</span><div><ChineseReading text={r.zh} reading={r.pinyin} showPinyin={py}/>{meaning&&<p>{pick(r.meaning)}</p>}</div><AudioButton compact text={r.zh} pinyin={r.pinyin}/></div>)}<h3>Đoạn đọc mở rộng</h3>{l.lines.filter(r=>r.speaker==='-').map((r,i)=><div className="sprout-line sprout-reading-line" key={i}><div><ChineseReading text={r.zh} reading={r.pinyin} showPinyin={py}/>{meaning&&<p>{pick(r.meaning)}</p>}</div><AudioButton compact text={r.zh} pinyin={r.pinyin}/></div>)}{!!bridges.length&&<details className="sprout-bridges"><summary>Tên riêng và cụm hỗ trợ</summary><p>{copy.bridgeNote}</p><dl>{bridges.map(w=><div key={w.zh}><dt lang="zh-Hans">{w.zh} <span className="pinyin" lang="zh-Latn" translate="no">{w.pinyin}</span></dt><dd>{pick(w.meaning)}</dd></div>)}</dl><Link href="/dictionary">Tra thêm trong từ điển<ArrowRight size={14}/></Link></details>}<Button onClick={()=>setTab(l.review?'practice':'words')}>Sang bước tiếp theo<ArrowRight/></Button></section>}
  {tab==='words'&&<section><h2>{copy.wordsTitle}</h2><p>{copy.wordsDesc}</p>{!words.length?<p>{`Bài ôn dùng lại từ của ${stageSize} bài trong chặng.`}</p>:<div className="sprout-word-grid">{words.map(w=><div id={w.id} key={w.id}><DictionaryWord word={w} lessonLink={false} courseRevision={course.revision}/></div>)}</div>}<Button onClick={()=>setTab('grammar')}>Sang ngữ pháp<ArrowRight/></Button></section>}
  {tab==='grammar'&&<section className="surface sprout-grammar"><span className="pill">Một điểm cần nắm</span><h2>{pick(l.grammar.title)}</h2><p className="sprout-pattern">{l.grammar.pattern}</p><p>{pick(l.grammar.explanation)}</p><div className="soft-note"><ChineseReading text={l.grammar.example.zh} reading={l.grammar.example.pinyin} showPinyin={false}/><p>{pick(l.grammar.example.meaning)}</p><AudioButton text={l.grammar.example.zh} pinyin={l.grammar.example.pinyin}/></div><h3>Chỗ dễ nhầm</h3><p>{pick(l.grammar.mistake)}</p><Button onClick={()=>setTab('practice')}>Tự kiểm tra<ArrowRight/></Button></section>}
  {tab==='practice'&&<section className="sprout-practice"><h2>Luyện theo ba bước</h2><div className="sprout-practice-groups">{groups.map(g=><button key={g.id} aria-pressed={selected.id===g.id} onClick={()=>{setGroup(g.id);setRun(null)}}><strong>{g.label}</strong><span>{g.items.filter(e=>stats.passed.has(e.id)).length}/{g.items.length} <span>đúng không gợi ý</span></span></button>)}</div>{current?<><p>{position+1}/{run!.length} · {selected.label}</p><ExerciseCard key={`${cycle}-${current.id}`} exercise={current} onNext={()=>position+1<run!.length?setPosition(n=>n+1):setRun(null)} nextLabel={position+1===run!.length?'Về phần luyện':'Câu tiếp theo'}/><Button variant="ghost" onClick={()=>setRun(null)}>Tạm dừng, giữ tiến độ</Button></>:<div className="surface sprout-practice-start"><p>Lượt dùng gợi ý vẫn lưu, nhưng không tính đúng độc lập. Bạn có thể làm lại và xem giải thích sau mỗi câu.</p><div className="row"><Button disabled={!ready} onClick={()=>start()}>Học tiếp phần chưa làm</Button><Button variant="outline" disabled={!ready||selected.items.every(e=>stats.passed.has(e.id))} onClick={()=>start(true,true)}>Ôn câu chưa đúng độc lập</Button><Button variant="ghost" disabled={!ready} onClick={()=>start(true)}>Làm lại cả phần</Button></div></div>}<Button variant="outline" onClick={()=>setTab('produce')}>Vận dụng nói & viết<ArrowRight/></Button></section>}
  {tab==='produce'&&<section className="stack"><h2>Biến từ đã học thành lời của bạn</h2><p>Nghe lại bản ghi để tự sửa. Bản nháp viết được lưu theo hồ sơ; bản ghi tự luyện chỉ ở trong phiên này. Các nhiệm vụ này chưa có điểm phát âm hay điểm viết tự động.</p>{tasks.map(task=><HskOpenTask key={task.id} task={task} revision={course.revision}/>)}</section>}
  <footer className="sprout-course-footer">{previous?<Link className="text-link" href={`${base}/${previous.slug}`}><ArrowLeft size={16}/>{pick(previous.title)}</Link>:<Link href="/pinyin">Ôn pinyin</Link>}{next&&<Link className="button-link" href={`${base}/${next.slug}`}>{pick(next.title)}<ArrowRight size={17}/></Link>}</footer>
  <p className="content-note">Bản tự biên soạn có hỗ trợ AI · Chưa được giáo viên duyệt · Tiến độ bài tập không phải điểm thi.</p>
 </main></Localize>;
}
