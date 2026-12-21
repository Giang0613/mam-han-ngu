import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cueAtTime,filterShadowingLessons,normalizeShadowingAnswer,shadowingTime,shadowingLevels,shadowingCategories,shadowingLoop,type ShadowingFilters} from '../src/lib/shadowing';
import {shadowingLessons,shadowingSummaries,getShadowingLesson} from '../src/lib/shadowing/catalog';
import {parseShadowingTranscript} from '../src/lib/shadowing-transcript';
import {getShadowingTranscript} from '../src/lib/server/shadowing-transcript';

const ids=new Set<string>(),sources=new Set<string>(),media=new Set<string>();
let cueCount=0;
for(const lesson of shadowingLessons){
 assert.ok(!ids.has(lesson.id));ids.add(lesson.id);sources.add(lesson.source.url);
 assert.ok(!media.has(lesson.video),'Do not count one video asset as multiple videos');media.add(lesson.video);
 assert.equal(getShadowingLesson(lesson.id),lesson);
 assert.ok(shadowingLevels.some(level=>level.id===lesson.level));
 assert.ok(shadowingCategories.some(category=>category.id===lesson.category));
 for(const field of ['title','titleEn','zhTitle','description','descriptionEn'] as const)assert.ok(lesson[field].trim());
 if(lesson.source.kind==='youtube-embed'){
  assert.match(lesson.youtubeId!,/^[A-Za-z0-9_-]{11}$/);
  const url=`https://www.youtube.com/watch?v=${lesson.youtubeId}`;
  assert.equal(lesson.video,url);assert.equal(lesson.source.url,url);assert.equal(lesson.source.originalUrl,url);
  assert.equal(lesson.poster,`https://i.ytimg.com/vi/${lesson.youtubeId}/hqdefault.jpg`);
  assert.equal(lesson.cues.length,0,'Do not invent a transcript for embedded videos');assert.equal(lesson.captions,'');
  assert.equal(lesson.source.license,'YouTube embed · © creator','Do not relicense creator media as open source');
  assert.equal(new URL(lesson.source.licenseUrl).hostname,'www.youtube.com');
  assert.ok(lesson.duration>=180&&Number.isFinite(lesson.duration));
  assert.ok(lesson.source.author&&lesson.source.reviewed&&/^\d{4}-\d{2}-\d{2}$/.test(lesson.source.published));
  assert.ok(fs.readFileSync('public/shadowing/ONLINE_SOURCES.md','utf8').includes(lesson.youtubeId!));
  continue;
 }
 assert.ok(lesson.cues.length>=2);
 let previousEnd=0;
 const cueIds=new Set<string>();
 for(const cue of lesson.cues){
  assert.ok(Number.isFinite(cue.start)&&Number.isFinite(cue.end)&&cue.start>=previousEnd&&cue.end>cue.start&&cue.end<=lesson.duration,cue.id);
  previousEnd=cue.end;assert.ok(!cueIds.has(cue.id));cueIds.add(cue.id);cueCount++;
  for(const field of ['zh','py','vi','en'] as const)assert.ok(cue[field].trim(),cue.id+': '+field);
  assert.equal(cueAtTime(lesson.cues,cue.start),lesson.cues.indexOf(cue));
  assert.notEqual(cueAtTime(lesson.cues,cue.end),lesson.cues.indexOf(cue),'Cue ends are exclusive');
 }
 for(const asset of [lesson.video,lesson.poster,lesson.captions]){assert.ok(asset.startsWith('/shadowing/')&&!asset.includes('..'));assert.ok(fs.statSync('public'+asset).size>100);}
 const mp4=fs.readFileSync('public'+lesson.video);assert.ok(mp4.includes(Buffer.from('vide'))&&mp4.includes(Buffer.from('soun')),'Both video and audio tracks are required');
 const vtt=fs.readFileSync('public'+lesson.captions,'utf8');assert.ok(vtt.startsWith('WEBVTT\n'));for(const cue of lesson.cues)assert.ok(vtt.includes(cue.id)&&vtt.includes(cue.zh));
 if(lesson.source.kind==='original-animation'){
  assert.equal(lesson.category,'animation');assert.equal(lesson.cues.length,6);
  assert.equal(lesson.source.url,`/shadowing/ORIGINALS.md#${lesson.id}`);
  assert.equal(lesson.source.originalUrl,lesson.source.url);
  assert.ok(fs.readFileSync('public/shadowing/ORIGINALS.md','utf8').includes(`id="${lesson.id}"`));
  assert.equal(lesson.source.license,'CC BY 4.0');
 }else{
  assert.equal(new URL(lesson.source.url).hostname,'commons.wikimedia.org');
  assert.equal(new URL(lesson.source.originalUrl).protocol,'https:');
 }
 assert.ok(lesson.source.author&&lesson.source.published&&lesson.source.reviewed);
 assert.ok(['CC BY 3.0','CC BY 4.0','Public domain · VOA'].includes(lesson.source.license));
 if(lesson.source.excerpt){assert.equal(Number((lesson.source.excerpt.end-lesson.source.excerpt.start).toFixed(3)),lesson.duration);assert.equal(new URL(lesson.source.licenseUrl).hostname,'creativecommons.org');}
}
assert.equal(shadowingLessons.length,52);assert.equal(sources.size,52,'Each listed video has its own original source or authored dialogue');
assert.equal(shadowingSummaries.filter(lesson=>lesson.synthetic).length,12);
assert.equal(shadowingSummaries.filter(lesson=>lesson.online).length,30);
assert.ok(shadowingSummaries.filter(lesson=>lesson.online).reduce((sum,lesson)=>sum+lesson.seconds,0)>4.5*3600);
for(const level of shadowingLevels)assert.ok(shadowingLessons.some(lesson=>lesson.level===level.id));
for(const category of shadowingCategories)assert.ok(shadowingLessons.some(lesson=>lesson.category===category.id));
assert.equal(getShadowingLesson('not-a-lesson'),undefined,'Unknown route IDs must not select a different lesson');
const defaults:ShadowingFilters={query:'',level:'',category:'',sort:''};
const search=(query:string)=>filterShadowingLessons(shadowingSummaries,{...defaults,query},'vi').map(item=>item.id);
assert.deepEqual(search('gau truc'),['panda-food']);assert.deepEqual(search('熊猫'),['panda-food']);assert.deepEqual(search('panda'),['panda-food']);
assert.deepEqual(filterShadowingLessons(shadowingSummaries,{...defaults,query:'hieu sach',level:'beginner',category:'daily-life'},'vi').map(item=>item.id),['bookshop-hours']);
assert.deepEqual(search('truyen tranh'),['blabla-comics','comic-club']);assert.deepEqual(search('游戏'),['blabla-gaming','game-night']);
assert.equal(filterShadowingLessons(shadowingSummaries,{...defaults,category:'animation'},'en').length,24);
assert.deepEqual(filterShadowingLessons(shadowingSummaries,{...defaults,category:'animation',level:'advanced'},'en').map(item=>item.id),['fox-wishing-well','fox-alice','first-internship','photo-walk']);
assert.equal(search('not in this library').length,0);assert.equal(filterShadowingLessons(shadowingSummaries,{...defaults,level:'unknown'},'en').length,0);
const before=shadowingSummaries.map(item=>item.id),byDuration=filterShadowingLessons(shadowingSummaries,{...defaults,sort:'duration'},'en');
assert.ok(byDuration.every((item,index)=>!index||item.seconds>=byDuration[index-1].seconds));assert.deepEqual(shadowingSummaries.map(item=>item.id),before,'Sorting must not mutate the catalog');
const byName=filterShadowingLessons(shadowingSummaries,{...defaults,sort:'name'},'en');assert.ok(byName.every((item,index)=>!index||byName[index-1].titleEn.localeCompare(item.titleEn,'en')<=0));
assert.equal(cueAtTime(shadowingLessons[0].cues,-1),-1);const weather=getShadowingLesson('weather-2013')!;assert.equal(cueAtTime(weather.cues,9.15),-1);
assert.equal(normalizeShadowingAnswer('  你好，世界！\n'),'你好世界');assert.notEqual(normalizeShadowingAnswer('你好abc'),normalizeShadowingAnswer('你好'));
assert.equal(normalizeShadowingAnswer('１２'),'12');assert.equal(shadowingTime(65.9),'1:05');assert.equal(shadowingTime(NaN),'0:00');
assert.deepEqual(shadowingLoop(10,15,200),{start:10,end:15});assert.deepEqual(shadowingLoop(0,.5,200),{start:0,end:.5});
for(const args of [[NaN,10,200],[0,Infinity,200],[-1,5,200],[5,5,200],[6,5,200],[0,.4,200],[0,201,200],[0,10,NaN]])assert.equal(shadowingLoop(...args as [number,number,number]),null);
console.log(`PASS: ${ids.size} distinct videos (30 online), ${cueCount} local timed bilingual cues, source rights, no fabricated online transcripts, all levels/topics, search/filters/sort and valid A–B ranges. No learner data or microphone used.`);

const onlineLesson=getShadowingLesson('click-my-home')!;
const draft={lessonId:onlineLesson.id,videoId:onlineLesson.youtubeId,method:'asr',translation:'machine',review:'draft',created:'2026-10-24',cues:[{id:'fixture',start:1,end:3,zh:'你好。',py:'nǐ hǎo',vi:'Xin chào.',en:'Hello.'}]};
assert.equal(parseShadowingTranscript(draft,onlineLesson)?.cues.length,1);
for(const invalid of [null,{}, {...draft,videoId:'wrong-video'}, {...draft,lessonId:'other'}, {...draft,review:'reviewed'}, {...draft,method:'invented'}, {...draft,cues:[]}, {...draft,cues:[{...draft.cues[0],start:NaN}]}, {...draft,cues:[{...draft.cues[0],end:Infinity}]}, {...draft,cues:[{...draft.cues[0],start:-1}]}, {...draft,cues:[{...draft.cues[0],end:onlineLesson.duration+1}]}, {...draft,cues:[{...draft.cues[0],end:1}]}, {...draft,cues:[{...draft.cues[0],zh:'x'.repeat(1201)}]}, {...draft,cues:[draft.cues[0],{...draft.cues[0],id:'overlap',start:2,end:4}]}, {...draft,cues:[draft.cues[0],{...draft.cues[0],start:4,end:5}]}])assert.equal(parseShadowingTranscript(invalid,onlineLesson),null);
assert.equal(parseShadowingTranscript(draft,weather),null,'Private online drafts cannot override local licensed captions');
for(const field of ['zh','py','vi','en'] as const)assert.equal(parseShadowingTranscript({...draft,cues:[{...draft.cues[0],[field]:' '}]},onlineLesson),null,`Empty ${field} must not be shown as a complete transcript`);
// Caption text is plain React text, never HTML. Schema returns only known fields.
const plain=parseShadowingTranscript({...draft,sourceUrl:'https://untrusted.invalid',cues:[{...draft.cues[0],zh:'<script>alert(1)</script>'}]},onlineLesson)!;
assert.equal(plain.cues[0].zh,'<script>alert(1)</script>');assert.ok(!('sourceUrl' in plain));
void(async()=>{
 for(const id of ['../.env','../../credentials','not-a-lesson','weather-2013'])assert.equal(await getShadowingTranscript(id),null);
 let privateCount=0,privateCues=0;const missing:string[]=[];
 for(const lesson of shadowingLessons.filter(item=>item.source.kind==='youtube-embed')){
  const file=`storage/shadowing-transcripts/${lesson.id}.json`;if(!fs.existsSync(file)){missing.push(lesson.id);continue;}
  const transcript=await getShadowingTranscript(lesson.id);assert.ok(transcript,`${lesson.id}: invalid private sidecar`);
  for(const cue of transcript.cues)for(const field of ['zh','py','vi','en'] as const)assert.ok(cue[field].trim(),`${lesson.id}: missing ${field}`);
  privateCount++;privateCues+=transcript.cues.length;
 }
 if(fs.existsSync('storage/shadowing-transcripts')||process.argv.includes('--require-all-transcripts'))assert.deepEqual(missing,[],'Every online video in this local library must have its matching transcript; partial coverage is a failure');
 console.log(`PASS: transcript validation, matching video IDs, finite/nonoverlapping times, plain text, traversal rejection; ${privateCount} local study drafts with ${privateCues} cues. ${missing.length?'Private transcripts not installed in this checkout.':'Every online video has a complete local transcript.'} Creator transcripts stay outside the source catalog.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
