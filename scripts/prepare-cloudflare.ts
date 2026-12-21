import fs from 'node:fs';
import path from 'node:path';
import {dictionary,courseDictionary,dictionaryEnglish} from '../src/lib/dictionary-server';
import {vocabularyCorpus} from '../src/lib/hsk/vocabulary-server';
import {searchKey} from '../src/lib/course';
import {shadowingLessons} from '../src/lib/shadowing/catalog';
import {parseShadowingTranscript} from '../src/lib/shadowing-transcript';
import {readingIdentity} from '../src/lib/dictionary-english';

fs.mkdirSync('cloudflare/generated',{recursive:true});
for(const [source,target] of [['vocabulary-examples.en.json','examples.json'],['vocabulary-example-overrides.en.json','example-overrides.json']]){
 const file=path.join('data',source);
 fs.writeFileSync(path.join('cloudflare/generated',target),fs.existsSync(file)?fs.readFileSync(file,'utf8'):'{}');
}
const english=Object.fromEntries([...courseDictionary,...vocabularyCorpus().entries].map(w=>[w.id,dictionaryEnglish(w)]).filter(([,v])=>v));
fs.writeFileSync('cloudflare/generated/english.json',JSON.stringify(english));
fs.writeFileSync('cloudflare/generated/english-keys.json',JSON.stringify(Object.fromEntries([...courseDictionary,...vocabularyCorpus().entries].filter(w=>english[w.id]).map(w=>[w.hanzi+'\0'+readingIdentity(w.pinyin),w.id]))));
const transcripts:Record<string,unknown>={};
for(const lesson of shadowingLessons){
 const file=path.join('storage','shadowing-transcripts',lesson.id+'.json');
 if(lesson.source.kind!=='youtube-embed'||!fs.existsSync(file))continue;
 const value=JSON.parse(fs.readFileSync(file,'utf8'));
 if(parseShadowingTranscript(value,lesson))transcripts[lesson.id]=value;
}
fs.writeFileSync('cloudflare/generated/transcripts.json',JSON.stringify(transcripts));
const plain=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
const quote=(s:string)=>"'"+s.replaceAll("'","''")+"'";
const sql=[`CREATE TABLE IF NOT EXISTS dictionary(id TEXT PRIMARY KEY,hanzi TEXT NOT NULL,traditional TEXT NOT NULL,pykey TEXT NOT NULL,meaningkey TEXT NOT NULL,data TEXT NOT NULL);`,
 'CREATE INDEX IF NOT EXISTS dictionary_hanzi ON dictionary(hanzi);',
 'CREATE INDEX IF NOT EXISTS dictionary_pykey ON dictionary(pykey);'];
const entries=dictionary();
let batch:string[]=[],batchBytes=0;
const flush=()=>{if(batch.length)sql.push('INSERT OR REPLACE INTO dictionary VALUES'+batch.join(',')+';');batch=[];batchBytes=0;};
for(const entry of entries){
 const row=`(${[entry.id,entry.hanzi,entry.traditional||'',searchKey(entry.pinyin).replace(/[-’']/g,''),plain(entry.meaning),JSON.stringify(entry)].map(quote).join(',')})`;
 const bytes=Buffer.byteLength(row);if(batchBytes+bytes>60000)flush();batch.push(row);batchBytes+=bytes;
}
flush();
fs.writeFileSync('cloudflare/catalog.sql',sql.join('\n')+'\n');
console.log(JSON.stringify({dictionary:entries.length,english:Object.keys(english).length,publicTranscripts:Object.keys(transcripts).length,personalDataExported:false}));
