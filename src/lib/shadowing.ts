export type ShadowingCue={id:string;start:number;end:number;zh:string;py:string;vi:string;en:string};
export type ShadowingLevel='beginner'|'intermediate'|'advanced';
export type ShadowingCategory='animation'|'daily-life'|'nature'|'culture'|'sports'|'science';
export type ShadowingLesson={id:string;title:string;titleEn:string;zhTitle:string;description:string;descriptionEn:string;level:ShadowingLevel;category:ShadowingCategory;topic:string;topicEn:string;video:string;poster:string;captions:string;duration:number;youtubeId?:string;source:{kind?:'original-animation'|'youtube-embed'|'personal-import';personal?:boolean;title:string;author:string;url:string;originalUrl:string;license:string;licenseUrl:string;published:string;reviewed:string;excerpt?:{start:number;end:number}};cues:ShadowingCue[]};
export type ShadowingSummary=Pick<ShadowingLesson,'id'|'title'|'titleEn'|'zhTitle'|'description'|'descriptionEn'|'level'|'category'|'poster'>&{seconds:number;cueCount:number;synthetic:boolean;online:boolean;author:string};
export const shadowingLevels=[{id:'beginner',vi:'Sơ cấp',en:'Beginner'},{id:'intermediate',vi:'Trung cấp',en:'Intermediate'},{id:'advanced',vi:'Nâng cao',en:'Advanced'}] as const;
export const shadowingCategories=[{id:'animation',vi:'Hoạt hình & hội thoại',en:'Animation & dialogues'},{id:'daily-life',vi:'Đời sống',en:'Daily life'},{id:'nature',vi:'Thiên nhiên',en:'Nature'},{id:'culture',vi:'Văn hóa',en:'Culture'},{id:'sports',vi:'Thể thao',en:'Sports'},{id:'science',vi:'Khoa học & công nghệ',en:'Science & technology'}] as const;
export function shadowingSummary(lesson:ShadowingLesson):ShadowingSummary{
 const {id,title,titleEn,zhTitle,description,descriptionEn,level,category,poster,duration}=lesson;
 return {id,title,titleEn,zhTitle,description,descriptionEn,level,category,poster,seconds:duration,cueCount:lesson.cues.length,synthetic:lesson.source.kind==='original-animation',online:lesson.source.kind==='youtube-embed',author:lesson.source.author};
}
export type ShadowingFilters={query:string;level:string;category:string;sort:string};
function searchText(value:string){return value.normalize('NFD').replace(/\p{M}/gu,'').replace(/[đĐ]/g,'d').toLocaleLowerCase().trim();}
export function filterShadowingLessons(lessons:readonly ShadowingSummary[],filters:ShadowingFilters,locale:'vi'|'en'){
 const query=searchText(filters.query);
 return lessons.filter(lesson=>(!filters.level||lesson.level===filters.level)&&(!filters.category||lesson.category===filters.category)&&(!query||searchText([lesson.title,lesson.titleEn,lesson.zhTitle,lesson.description,lesson.descriptionEn].join(' ')).includes(query)))
 .sort((a,b)=>filters.sort==='duration'?a.seconds-b.seconds:filters.sort==='name'?(locale==='en'?a.titleEn:a.title).localeCompare(locale==='en'?b.titleEn:b.title,locale):0);
}

export function cueAtTime(cues:readonly ShadowingCue[],time:number){
 return cues.findIndex(cue=>time>=cue.start&&time<cue.end);
}
export function normalizeShadowingAnswer(value:string){
 return value.normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');
}
export function shadowingTime(seconds:number){
 const whole=Math.max(0,Math.floor(Number.isFinite(seconds)?seconds:0));
 return `${Math.floor(whole/60)}:${String(whole%60).padStart(2,'0')}`;
}

export function shadowingLoop(start:number,end:number,duration:number){
 return Number.isFinite(start)&&Number.isFinite(end)&&Number.isFinite(duration)&&start>=0&&end-start>=.5&&end<=duration?{start,end}:null;
}
