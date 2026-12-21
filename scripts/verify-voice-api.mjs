import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const origin=process.env.STUDY_TEST_ORIGIN;
assert.ok(origin&&process.env.SECURITY_QA_CONFIRM_ISOLATED==='1','Use only an explicitly isolated QA database/server.');
const fixtureRoot=path.resolve('.cache/voice-practice-qa'),temporaryRoot=path.resolve('.cache/voice-transcription');
const python=process.env.SHADOWING_IMPORT_PYTHON||path.resolve('.cache/mandarin-audio/venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
const prepare=spawnSync(python,['-c',`
from pathlib import Path
import os,sys,subprocess,wave
sys.path.insert(0,str(Path(os.environ.get('SHADOWING_TOOLS_ROOT') or '.cache/shadowing-tools').resolve()))
import imageio_ffmpeg
root=Path('.cache/voice-practice-qa');root.mkdir(exist_ok=True,parents=True)
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-hide_banner','-loglevel','error','-y','-ss','0.7','-i','public/shadowing/game-night.mp4','-t','7','-vn','-ar','16000','-ac','1',str(root/'mandarin-fixture.wav')],check=True)
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-hide_banner','-loglevel','error','-y','-ss','0.65','-i','public/shadowing/bubble-tea.mp4','-t','2.25','-vn','-ar','16000','-ac','1',str(root/'short-mandarin.wav')],check=True)
for name,seconds in [('silence',2),('too-long',31)]:
 with wave.open(str(root/(name+'.wav')),'wb') as out:
  out.setnchannels(1);out.setsampwidth(2);out.setframerate(16000);out.writeframes(bytes(2*16000*seconds))
`],{encoding:'utf8',windowsHide:true,timeout:20000});
assert.equal(prepare.status,0,'The optional local FFmpeg/Python runtime is required: '+(prepare.error?.message||prepare.stderr));
const fixture=await readFile(path.join(fixtureRoot,'mandarin-fixture.wav'));
const headers={Origin:origin,'Content-Type':'audio/wav'};
const post=(body,extra={})=>fetch(origin+'/api/speech/transcribe',{method:'POST',headers:{...headers,...extra},body});
assert.equal((await post(fixture)).status,401);
const profile=await fetch(origin+'/api/study'),cookie=profile.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);headers.Cookie=cookie;
assert.equal((await post(fixture,{Origin:'https://evil.example'})).status,403);
assert.equal((await post(fixture,{'sec-fetch-site':'cross-site'})).status,403);
assert.equal((await post('{}',{'Content-Type':'application/json'})).status,415);
const englishCookie=cookie+'; mam_locale=en';
const englishError=await post('{}',{'Content-Type':'application/json',Cookie:englishCookie});assert.match((await englishError.json()).error,/format.*not supported/i);
assert.equal((await post(Buffer.alloc(64))).status,400);
assert.equal((await post(Buffer.alloc(8*1024*1024+1))).status,413);
assert.equal((await post(await readFile(path.join(fixtureRoot,'silence.wav')))).status,422);
assert.equal((await post(await readFile(path.join(fixtureRoot,'too-long.wav')))).status,400);
const clips=async()=>new Set(await readdir(temporaryRoot).catch(()=>[]));
const before=await clips(),started=performance.now(),pending=post(fixture);
for(let count=0;count<40;count++){if((await clips()).size>before.size)break;await new Promise(resolve=>setTimeout(resolve,50));}
assert.equal((await post(fixture)).status,429,'Only one transcription worker can run.');
const result=await pending,body=await result.json();assert.equal(result.status,200,JSON.stringify(body));assert.equal(body.language,'zh');assert.match(body.text,/\p{Script=Han}/u);assert.ok(body.text.length>3);
assert.equal(result.headers.get('cache-control'),'private, no-store');assert.ok(result.headers.get('vary')?.split(',').map(value=>value.trim()).includes('Cookie'));
assert.deepEqual(await clips(),before,'The request must remove its own temporary audio directory.');
const english=await post(fixture,{Cookie:englishCookie});assert.equal(english.status,200);assert.equal((await english.json()).text,body.text,'UI locale must never translate the recognized Chinese draft.');
const short=await post(await readFile(path.join(fixtureRoot,'short-mandarin.wav')));assert.equal(short.status,200);assert.match((await short.json()).text,/喝/,'A short Mandarin question should not be rejected by automatic language detection.');
const interrupted=new AbortController(),cancelled=fetch(origin+'/api/speech/transcribe',{method:'POST',headers,body:fixture,signal:interrupted.signal}).catch(error=>error.name);
for(let count=0;count<40;count++){if((await clips()).size>before.size)break;await new Promise(resolve=>setTimeout(resolve,50));}
interrupted.abort();assert.equal(await cancelled,'AbortError');
for(let count=0;count<80;count++){if((await clips()).size===before.size)break;await new Promise(resolve=>setTimeout(resolve,100));}
assert.deepEqual(await clips(),before,'Cancelling must kill the worker and remove its temporary audio.');
console.log(JSON.stringify({checks:'PASS: authentication, CSRF, content type/magic, 8 MiB bound, silence, 30-second limit, busy worker, real cached Whisper transcription, private response headers, completion/cancellation cleanup',fixture:'Public original game-night audio; no personal microphone recording',recognized:body.text,seconds:Math.round((performance.now()-started)/100)/10}));
