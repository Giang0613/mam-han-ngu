import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// A hidden navigation link is insufficient: book files and readers must be gone.
for(const file of [
 'public/hsk1-materials','data/hsk1-materials',
 'src/app/hsk/[level]/materials','src/app/hsk/[level]/audio',
 'src/app/api/hsk/materials','src/components/study/Hsk1Materials.tsx',
 'src/components/study/BookAudioLibrary.tsx','src/lib/hsk/materials-catalog.ts',
 'src/lib/hsk/material-answer-keys.json','src/lib/hsk/book-audio.ts',
])assert.ok(!fs.existsSync(file),'Withdrawn book content remains: '+file);

const words=JSON.parse(fs.readFileSync('data/hsk-vocabulary.json','utf8'));
const lessons=JSON.parse(fs.readFileSync('data/hsk-vocabulary-lessons.json','utf8'));
assert.equal(words.length,11715);
assert.equal(lessons.length,812);
for(const file of ['src/lib/hsk/catalog.ts','src/lib/hsk/grammar.ts','src/lib/course.ts',
 'src/components/study/Flashcards.tsx','src/components/study/Writing.tsx',
 'data/cedict.json','public/hanzi/LICENSE.txt','public/fonts/OFL-Manrope.txt',
 'CREDITS.md','THIRD_PARTY_NOTICES.md'])assert.ok(fs.existsSync(file),file);
const landing=fs.readFileSync('src/components/study/Hsk.tsx','utf8');
assert.ok(!landing.includes('/hsk/1/materials')&&!landing.includes('/hsk/1/audio')&&!landing.includes('HAS_IMPORTED_MATERIALS'));
const knownBookKeys=['Chào Xiaoyu!','Tôi tên là Lý Văn','Hẹn gặp ở sân bay Đại Hưng!',
 '15 bài học · 93 bản thu','Mở bài học HSK 1'];
for(const directory of ['src/lib/i18n','data'])for(const name of fs.readdirSync(directory)){
 if(!name.endsWith('.en.json'))continue;
 const catalog=JSON.parse(fs.readFileSync(path.join(directory,name),'utf8'));
 for(const key of knownBookKeys)assert.ok(!(key in catalog),'Book translation remains: '+key);
}
console.log(JSON.stringify({vocabulary:words.length,lessons:lessons.length,
 checks:'book readers, static media, answer keys and book-only translations removed; independent resources and license notices retained'}));
