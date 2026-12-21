import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {writingCharacters,writingDetail,searchWriting} from '../src/lib/writing-server';
import {vocabularyCorpus} from '../src/lib/hsk/vocabulary-server';
import {dictionary} from '../src/lib/dictionary-server';
import {words} from '../src/lib/course';
import {writingReadings} from '../src/lib/writing-readings';
import type {WritingCharacter} from '../src/lib/writing-types';
const archive=JSON.parse(fs.readFileSync('data/writing-characters.json','utf8')) as WritingCharacter[];
const catalog=writingCharacters();
const expectedArchive=new Set([...vocabularyCorpus().entries.flatMap(word=>[...word.hanzi,...(word.aliases||[]).join('')]),...dictionary().flatMap(word=>[...word.hanzi,...word.traditional||'']),...words.flatMap(word=>[...word.zh])].filter(char=>/\p{Script=Han}/u.test(char)));
const expectedSimplified=new Set([...vocabularyCorpus().entries.flatMap(word=>[...word.hanzi,...(word.aliases||[]).join('')]),...dictionary().flatMap(word=>[...word.hanzi]),...words.flatMap(word=>[...word.zh])].filter(char=>/\p{Script=Han}/u.test(char)));
assert.deepEqual(new Set(archive.map(item=>item.character)),expectedArchive);
assert.deepEqual(new Set(catalog.map(item=>item.character)),expectedSimplified);
assert.ok(catalog.every(item=>item.forms.includes('simplified')));
const simplifiedHeadChars=new Set(dictionary().flatMap(word=>[...word.hanzi]).filter(char=>/\p{Script=Han}/u.test(char)));
const strictTraditionalOnly=new Set<string>();
for(const word of dictionary()){
 if(!word.traditional||word.traditional===word.hanzi)continue;
 const s=[...word.hanzi],t=[...word.traditional];
 if(s.length!==t.length)continue;
 for(let i=0;i<t.length;i++)if(s[i]!==t[i]&&/\p{Script=Han}/u.test(t[i])&&!simplifiedHeadChars.has(t[i]))strictTraditionalOnly.add(t[i]);
}
for(const word of vocabularyCorpus().entries){
 for(const char of [...word.hanzi,...(word.aliases||[]).join('')])assert.ok(!strictTraditionalOnly.has(char),`Traditional-only char ${char} mixed in vocabulary ${word.id}: ${word.hanzi}`);
}
for(const item of catalog)assert.ok(!strictTraditionalOnly.has(item.character),`Traditional-only char ${item.character} in Simplified writing catalog`);
const assets=JSON.parse(fs.readFileSync('data/writing-asset-manifest.json','utf8')) as {character:string;source:string;sha256:string}[],manifest=new Map(assets.map(item=>[item.character,item]));
const hsk=vocabularyCorpus().byId,dict=new Map(dictionary().map(word=>[word.id,word]));let assetBytes=0;
for(const entry of archive){
 assert.ok(entry.forms.length&&entry.forms.every(form=>form==='simplified'||form==='traditional'));
 assert.ok(new Set(entry.readings).size===entry.readings.length);assert.ok(entry.levels.every(level=>[1,2,3,4,5,6,79].includes(level)));assert.ok(entry.wordIds.length<=4&&entry.dictionaryIds.length<=4);
 for(const id of entry.wordIds){const word=hsk.get(id)!;assert.ok(word&&(word.hanzi+(word.aliases||[]).join('')).includes(entry.character));}
 for(const id of entry.dictionaryIds){const word=dict.get(id)!;assert.ok(word&&(entry.forms.includes('simplified')?word.hanzi:word.hanzi+(word.traditional||'')).includes(entry.character),`Non-simplified dictionary example ${id} on ${entry.character}`);}
 if(entry.mode==='animation'){
  const raw=fs.readFileSync('public/hanzi/'+entry.character+'.json'),data=JSON.parse(raw.toString());assetBytes+=raw.length;
  assert.equal(data.strokes.length,entry.strokes);assert.equal(data.medians.length,entry.strokes);assert.ok(entry.strokes>0);
  assert.equal(createHash('sha256').update(raw).digest('hex'),manifest.get(entry.character)?.sha256);
  if(entry.source==='hanzi-writer-data'){const upstream=fs.readFileSync('node_modules/hanzi-writer-data/'+entry.character+'.json');assert.ok(raw.equals(upstream));}
  for(const median of data.medians)assert.ok(median.length>=2&&median.every((point:number[])=>point.length===2&&point.every(Number.isFinite)));
 }else if(entry.mode==='sequence'){assert.match(entry.sequence!,/^[1-5]+$/);assert.equal(entry.sequence!.length,entry.strokes);assert.ok(!manifest.has(entry.character));}
 else {assert.equal(entry.strokes,0);assert.ok(!/^\p{Unified_Ideograph}$/u.test(entry.character),'Every dictionary ideograph must have at least a stroke sequence.');}
}
for(const word of vocabularyCorpus().entries)for(const char of [...word.hanzi].filter(char=>/\p{Script=Han}/u.test(char)))assert.equal(writingDetail(char)?.mode,'animation');
for(const [character,readings] of Object.entries(writingReadings))assert.deepEqual(writingDetail(character)?.readings,readings);
assert.deepEqual(writingDetail('一')?.readings,['yī']);assert.deepEqual(writingDetail('不')?.readings,['bù']);assert.ok(writingDetail('吗')?.readings.includes('ma'));
assert.equal(writingDetail('𠀀'),undefined);for(const char of ['㐄','匞','𠮶','龘'])assert.equal(writingDetail(char)?.mode,'animation',char);assert.equal(writingDetail('匞')?.strokes,5);assert.equal(writingDetail('龘')?.strokes,48);assert.equal(writingDetail('〡')?.mode,'unavailable');
for(const [character,count]of [['雰',12],['餤',16]] as const){assert.equal(writingDetail(character)?.mode,'animation');assert.equal(writingDetail(character)?.strokes,count);}
const carpenter=JSON.parse(fs.readFileSync('public/hanzi/匞.json','utf8')).medians as number[][][];
const average=(values:number[])=>values.reduce((sum,value)=>sum+value,0)/values.length;
assert.ok(average(carpenter[0].map(p=>p[1]))>average(carpenter[1].map(p=>p[1])),'Outer top horizontal precedes the inner 工.');
assert.ok(average(carpenter[1].map(p=>p[1]))>average(carpenter[3].map(p=>p[1])));
assert.ok(carpenter[2][0][1]>carpenter[2].at(-1)![1],'The inner vertical is written downwards.');
assert.ok(Math.max(...carpenter[4].map(p=>p[0]))-Math.min(...carpenter[4].map(p=>p[0]))>300,'The enclosing bent stroke closes last.');
const dragons=JSON.parse(fs.readFileSync('public/hanzi/龘.json','utf8')).medians as number[][][];
assert.ok(average(dragons.slice(0,16).flat().map(p=>p[1]))>average(dragons.slice(16).flat().map(p=>p[1])));
assert.ok(average(dragons.slice(16,32).flat().map(p=>p[0]))<average(dragons.slice(32).flat().map(p=>p[0])),'Bottom-left 龍 precedes bottom-right 龍.');
for(const char of ['学','龘','㐖','𠮶']){const detail=writingDetail(char)!;assert.ok(detail.examples.length&&detail.examples.every(word=>word.hanzi.includes(char)&&word.pinyin&&word.meaning),char);}
const available=catalog.filter(item=>item.mode!=='unavailable');
const allSimplified=searchWriting('');
assert.equal(allSimplified.total,available.length);
assert.ok(allSimplified.results.every(item=>item.forms.includes('simplified')));
assert.equal(searchWriting('學').results.length,0);
assert.equal(searchWriting('贏').results.length,0);
assert.equal(writingDetail('學'),undefined);
assert.equal(writingDetail('贏'),undefined);
assert.ok(writingDetail('学')?.forms.includes('simplified'));
assert.ok(!writingDetail('学')?.forms.includes('traditional'));
assert.ok(writingDetail('赢')?.levels.includes(3));
assert.ok(writingDetail('赢')?.examples.some(word=>word.id==='hskpdf-3-0849'&&word.hanzi==='赢'));
for(const level of [1,2,3,4,5,6,79,99]){const result=searchWriting('',level);assert.equal(result.total,available.filter(item=>level===99?!item.levels.length:item.levels.includes(level)).length);}
for(const stroke of [1,6,11,16])assert.ok(searchWriting('',0,stroke).results.every(item=>item.strokes>=stroke&&(stroke===16||item.strokes<=stroke+4)));
const seen=new Set<string>();for(let page=0;page<Math.ceil(available.length/28);page++){const result=searchWriting('',0,0,page);assert.equal(result.hasMore,(page+1)*28<available.length);for(const item of result.results){assert.ok(!seen.has(item.character));seen.add(item.character);}}assert.equal(seen.size,available.length);
assert.equal(searchWriting('学校').results.some(item=>item.character==='学'),true);assert.equal(searchWriting('𠮶').results[0].character,'𠮶');
assert.deepEqual(searchWriting('nǚ').results,searchWriting('nu:3').results);assert.deepEqual(searchWriting('nv3').results,searchWriting('nu:3').results);
assert.equal(searchWriting('zzzzzzzz').total,0);assert.equal(searchWriting('',0,0,999).results.length,0);
const availableArchive=archive.filter(item=>item.mode!=='unavailable'),archiveByChar=new Map(archive.map(item=>[item.character,item]));
const source=JSON.parse(fs.readFileSync('public/hanzi/SOURCE.json','utf8'));assert.equal(source.characters,archive.length);assert.equal(source.animated,assets.length);assert.equal(source.animated+source.sequenced,availableArchive.length);assert.equal(source.version,'2.0.1');
for(const name of ['LICENSE.txt','ANIMCJK-NOTICE.txt','STROKE-ORDER-CC0.txt','RIME-LGPL-3.0.txt','RIME-AUTHORS.txt','GPL-3.0.txt','GLYPHWIKI-LICENSE.txt'])assert.ok(fs.statSync('public/hanzi/'+name).size>100);
const review=JSON.parse(fs.readFileSync('data/writing-geometry-review.json','utf8')) as {derived:{character:string;glyph:string;sequence:string}[];pending:string[]};
assert.deepEqual(new Set(review.pending),new Set(archive.filter(entry=>entry.mode==='sequence').map(entry=>entry.character)));
assert.equal(review.derived.length,archive.filter(entry=>entry.source==='glyphwiki-components').length);
for(const entry of review.derived){assert.equal(entry.sequence.length,archiveByChar.get(entry.character)?.strokes);assert.match(entry.sequence,/^[1-5]+$/);}
assert.equal(source.supplements.sourceSha256,createHash('sha256').update(fs.readFileSync('data/writing-glyphs.json')).digest('hex'));
console.log(JSON.stringify({simplifiedCharacters:catalog.length,archiveCharacters:archive.length,animated:assets.length,sequenced:source.sequenced,unsupportedSymbols:source.missing,assetBytes,checks:'Simplified-only writing catalog, zero Traditional mixing in vocabulary/writing, geometry integrity and upstream hashes, fallback sequences, rare Unicode, source licenses, word examples, and search/filter/pagination passed'}));
