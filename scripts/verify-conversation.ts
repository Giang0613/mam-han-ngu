import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {scenarios,conversationLevels,filterConversations} from '../src/lib/conversation-scenarios';
import {speechReading} from '../src/lib/speech-reading';

const cedict=JSON.parse(fs.readFileSync(path.join(process.cwd(),'data/cedict.json'),'utf8')) as Array<{traditional:string;hanzi:string}>;
const simpSet=new Set<string>();
for(const entry of cedict)for(const ch of entry.hanzi)if(/\p{Script=Han}/u.test(ch))simpSet.add(ch);
const strictTradSet=new Set<string>();
for(const entry of cedict){if(entry.traditional===entry.hanzi)continue;for(const ch of entry.traditional)if(/\p{Script=Han}/u.test(ch)&&!simpSet.has(ch))strictTradSet.add(ch);}

assert.equal(scenarios.length,32);
assert.equal(new Set(scenarios.map(s=>s.id)).size,scenarios.length);
assert.deepEqual(scenarios.slice(0,6).map(s=>s.id),['hello','cafe','directions','restaurant','travel','opinion'],'Existing tutor-history keys must remain stable.');
for(const level of conversationLevels)assert.equal(scenarios.filter(s=>s.level===level).length,4,`Stage ${level}`);
let turns=0;
for(const s of scenarios){
 assert.match(s.id,/^[a-z][a-z-]{1,29}$/);
 assert.ok(s.title&&s.titleEn&&s.goal&&s.goalEn&&s.place&&s.placeEn&&s.icon,s.id);
 assert.equal(s.turns.length,6,s.id);
 const prompts=new Set<string>();
 for(const turn of s.turns){
  turns++;assert.ok(turn.zh&&turn.py&&turn.vi&&turn.en&&turn.hint,s.id);
  assert.match(turn.zh,/\p{Script=Han}/u);assert.match(turn.hint,/\p{Script=Han}/u);
  assert.ok(!prompts.has(turn.zh),'Duplicate prompt within '+s.id);prompts.add(turn.zh);
  assert.ok(speechReading(turn.zh,turn.py),`${s.id}: invalid per-character pinyin: ${turn.py}`);
  for(const text of [turn.zh,turn.py,turn.vi,turn.en,turn.hint])assert.equal(text,text.normalize('NFC'),s.id+': use NFC');
  assert.ok(!/[đĐăĂâÂêÊôÔơƠưƯ\u1ea0-\u1ef9]/u.test(turn.en),s.id+': untranslated English meaning');
  for(const text of [turn.zh,turn.py,turn.hint])for(const ch of text)assert.ok(!strictTradSet.has(ch),`${s.id}: unexpected traditional char ${ch}`);
 }
}
assert.equal(turns,192);
assert.deepEqual(filterConversations('tra sua','','vi').map(s=>s.id),['bubble-tea']);
assert.deepEqual(filterConversations('珍珠','','vi').map(s=>s.id),['bubble-tea']);
assert.ok(filterConversations('internship','','en').some(s=>s.id==='internship'));
assert.ok(filterConversations('xiàkè','','vi').some(s=>s.id==='classroom'));
assert.equal(filterConversations('','8','en').length,4);
assert.equal(filterConversations('trà sữa','8','vi').length,0);
assert.equal(filterConversations('zzzz-no-such-topic','','vi').length,0);
console.log(`PASS: ${scenarios.length} bilingual scenarios, ${turns} prompted exchanges, four scenarios per internal stage, stable legacy IDs, contextual pinyin parsing and Vietnamese/English/Hanzi search/filter checks. Content remains an AI-assisted draft, not a teacher or acoustic review.`);
