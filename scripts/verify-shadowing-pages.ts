import assert from 'node:assert/strict';
import {shadowingLessons} from '../src/lib/shadowing/catalog';
import {getShadowingTranscript} from '../src/lib/server/shadowing-transcript';
import {LOCALE_COOKIE} from '../src/lib/i18n/types';

// Read-only check of every actual rendered lesson, beyond file/schema coverage.
async function main(){
 const origin=new URL(process.env.SHADOWING_QA_URL||'http://127.0.0.1:3000');
 assert.ok(['127.0.0.1','localhost','[::1]'].includes(origin.hostname),'Run this local resource check against loopback only');
 let checked=0,cues=0;const failures:string[]=[];
 for(let offset=0;offset<shadowingLessons.length;offset+=3){
  await Promise.all(shadowingLessons.slice(offset,offset+3).map(async lesson=>{
   try{
    const expected=lesson.source.kind==='youtube-embed'?(await getShadowingTranscript(lesson.id))?.cues.length??0:lesson.cues.length;
    assert.ok(expected>0,'missing or invalid transcript');
    for(const locale of ['vi','en']){
     const response=await fetch(new URL(`/shadowing/${lesson.id}`,origin),{headers:{cookie:`${LOCALE_COOKIE}=${locale}`},signal:AbortSignal.timeout(30000)});
     assert.equal(response.status,200);const html=await response.text();
     assert.ok(html.includes('class="shadowing-lines"'),'no subtitle column rendered');
     const modes=/class="shadowing-modes"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1]||'';
     for(const label of locale==='en'?['Shadowing','Pronunciation','Dictation']:['Shadowing','Phát âm','Chép chính tả'])assert.ok(modes.includes(label),`${locale}: missing ${label} mode`);
     const lines=[...html.matchAll(/aria-label="(?:Nghe câu|Listen to sentence) (\d+)"/g)];
     assert.equal(lines.length,expected,`${locale}: rendered subtitle count differs from the data`);
     assert.equal(Number(lines.at(-1)?.[1]),expected,'missing the last sentence');
     assert.ok(!html.includes('Chưa có phụ đề rời cho video này.'),'empty-state shown instead of subtitles');
    }
    checked++;cues+=expected;
   }catch(error){failures.push(`${lesson.id}: ${error instanceof Error?error.message:String(error)}`);}
  }));
 }
 assert.deepEqual(failures,[],'Every listed video must render its usable subtitle column');
 const library=await fetch(new URL('/shadowing',origin),{signal:AbortSignal.timeout(30000)});
 assert.equal(library.status,200);const html=await library.text();
 assert.equal([...html.matchAll(/class="shadowing-card-subtitles"/g)].length,shadowingLessons.filter(lesson=>lesson.source.kind==='youtube-embed').length,'Every online card must expose the actual subtitle count');
 console.log(`PASS: all ${checked} / ${shadowingLessons.length} Shadowing pages in Vietnamese and English render ${cues} subtitle lines, including the last sentence; every online card shows its subtitle count. No empty transcript pages, learner mutations or external provider playback.`);
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
