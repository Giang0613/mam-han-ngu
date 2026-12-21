import assert from 'node:assert/strict';

const origin=process.env.STUDY_TEST_ORIGIN||process.env.SUPERWEB_TEST_URL||'http://127.0.0.1:3000';
// Read-only checks. Do not create a profile or change learner progress.
for(const route of [
 '/hsk/1/materials','/hsk/1/materials/1','/hsk/1/materials/16?book=workbook&page=128',
 '/hsk/1/audio','/api/hsk/materials/draft',
 '/hsk1-materials/textbook.pdf','/hsk1-materials/workbook.pdf',
 '/hsk1-materials/pages/textbook/016.webp','/hsk1-materials/audio/01-2.mp3',
 '/hsk1-materials/workbook-audio/wb-01-2-clip-001.mp3',
 '/hsk1-materials/reference/textbook-key.txt',
])assert.equal((await fetch(origin+route)).status,404,route);
assert.equal((await fetch(origin+'/api/hsk/materials/draft',{
 method:'POST',headers:{'Content-Type':'application/json'},body:'{}',
})).status,404,'Removed book draft endpoint must reject writes');
for(const route of ['/hsk','/hsk/1','/hsk/1/vocabulary','/flashcards','/grammar','/practice']){
 const response=await fetch(origin+route);assert.equal(response.status,200,route);
 const html=await response.text();assert.doesNotMatch(html,/href="\/hsk\/1\/(?:materials|audio)(?:["/?])/);
}
console.log('PASS: withdrawn book pages, static files and API return 404; independent learning pages remain available.');
