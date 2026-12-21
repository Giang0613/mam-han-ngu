import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pinyin} from 'pinyin-pro';
import {alignReading} from '../src/lib/reading-alignment';
import {writingReadings} from '../src/lib/writing-readings';
import {words as courseWords} from '../src/lib/course';
import {displayPinyin} from '../src/lib/pinyin-format';
import type {VocabularyEntry} from '../src/lib/hsk/vocabulary-types';
import type {DictionaryEntry} from '../src/lib/dictionary-server';
import type {WritingCharacter,WritingSource} from '../src/lib/writing-types';
import {supplementalGeometry,type StrokeData} from './writing-geometry';
const source='node_modules/hanzi-writer-data',target='public/hanzi',cache='.cache/writing-sources';
const hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
type Item={levels:Set<number>;ids:Set<string>;dictionaryIds:Set<string>;readings:Map<string,number>};
async function main(){
 const raw=fs.readFileSync('data/hsk-vocabulary.json'),dictionaryRaw=fs.readFileSync('data/cedict.json');
 const words=JSON.parse(raw.toString()) as VocabularyEntry[],dictionary=JSON.parse(dictionaryRaw.toString()) as DictionaryEntry[];
 const byId=new Map(words.map(word=>[word.id,word])),dictById=new Map(dictionary.map(word=>[word.id,word]));
 const simplified=new Set([...dictionary.flatMap(word=>[...word.hanzi]),...words.flatMap(word=>[...word.hanzi]),...courseWords.flatMap(word=>[...word.zh])]),traditional=new Set(dictionary.flatMap(word=>[...word.traditional||word.hanzi]));
 const characters=new Map<string,Item>();
 const register=(text:string)=>{const chars=[...new Set([...text].filter(char=>/\p{Script=Han}/u.test(char)))];for(const char of chars)if(!characters.has(char))characters.set(char,{levels:new Set(),ids:new Set(),dictionaryIds:new Set(),readings:new Map()});return chars;};
 for(const word of words){
  for(const char of register([word.hanzi,...word.aliases||[]].join(''))){const entry=characters.get(char)!;entry.levels.add(word.sourceLevel==='7-9'?79:Number(word.sourceLevel));entry.ids.add(word.id);}
  for(const unit of alignReading(word.hanzi,word.pinyin)||[]){const han=[...unit.text].filter(char=>/\p{Script=Han}/u.test(char)),readings=unit.reading?.split(/\s+/)||[];if(han.length!==readings.length)continue;han.forEach((char,index)=>{const entry=characters.get(char)!,reading=readings[index].toLowerCase().normalize('NFC');entry.readings.set(reading,(entry.readings.get(reading)||0)+1);});}
 }
 for(const word of dictionary)for(const char of register(word.hanzi+(word.traditional||''))){const entry=characters.get(char)!;entry.dictionaryIds.add(word.id);if(!entry.ids.size&&(word.hanzi===char||word.traditional===char)){const reading=word.pinyinSource?displayPinyin(word.pinyinSource):word.pinyin;if(reading&&!/\p{Script=Han}|\s/u.test(reading))entry.readings.set(reading.toLowerCase().normalize('NFC'),1);}}
 for(const word of courseWords)register(word.zh);
 const lock=JSON.parse(fs.readFileSync('data/writing-source-lock.json','utf8')) as {id:WritingSource;repo:string;revision:string;file:string;cache:string;license:string;sha256:string}[];
 fs.mkdirSync(cache,{recursive:true});fs.mkdirSync(target,{recursive:true});
 const datasets=new Map<WritingSource,string>();
 for(const spec of lock){const file=path.join(cache,spec.cache);if(!fs.existsSync(file)){const response=await fetch(`https://raw.githubusercontent.com/${spec.repo}/${spec.revision}/${spec.file}`,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('Source unavailable: '+spec.id);const bytes=Buffer.from(await response.arrayBuffer());if(hash(bytes)!==spec.sha256)throw Error('Source hash mismatch: '+spec.id);fs.writeFileSync(file,bytes);}const bytes=fs.readFileSync(file);if(hash(bytes)!==spec.sha256)throw Error('Source hash mismatch: '+spec.id);datasets.set(spec.id,bytes.toString('utf8'));}
 const additions=new Map<string,{data:StrokeData;source:WritingSource}>();
 for(const id of ['animcjk-hans','animcjk-hant'] as const)for(const line of datasets.get(id)!.trim().split('\n')){const data=JSON.parse(line) as StrokeData;if(data.character&&characters.has(data.character)&&!additions.has(data.character))additions.set(data.character,{data,source:id});}
 const sequences=new Map<string,{sequence:string;source:WritingSource}>();
 for(const line of datasets.get('stroke-order')!.trim().split('\n')){const [,char,,count,sequence]=line.split('\t');if(char&&/^[1-5]+$/.test(sequence)&&sequence.length===Number(count))sequences.set(char,{sequence,source:'stroke-order'});}
 for(const line of datasets.get('rime-stroke')!.split('\n')){const [char,letters]=line.split('\t');if(!characters.has(char)||sequences.has(char)||!letters||!/^[hspnz]+$/.test(letters))continue;const sequence=[...letters].map(letter=>({h:'1',s:'2',p:'3',n:'4',z:'5'})[letter]).join('');sequences.set(char,{sequence,source:'rime-stroke'});}
 const known=new Map<string,StrokeData>();for(const char of characters.keys()){const file=path.join(source,char+'.json');if(fs.existsSync(file))known.set(char,JSON.parse(fs.readFileSync(file,'utf8')));else if(additions.has(char))known.set(char,additions.get(char)!.data);}
 // Components such as 阝 need not occur as dictionary headwords to be useful templates.
 for(const file of fs.readdirSync(source)){const char=file.slice(0,-5);if(file.endsWith('.json')&&[...char].length===1&&!known.has(char))known.set(char,JSON.parse(fs.readFileSync(path.join(source,file),'utf8')));}
 const supplements=supplementalGeometry(known,sequences);
 for(const [character,{data}]of supplements.additions)additions.set(character,{data,source:'glyphwiki-components'});
 const entries:WritingCharacter[]=[],files:{character:string;source:WritingSource;sha256:string}[]=[];
 for(const [character,item] of characters){
  const upstream=path.join(source,character+'.json'),extra=additions.get(character),hasUpstream=fs.existsSync(upstream);
  const bytes=hasUpstream?fs.readFileSync(upstream):extra?Buffer.from(JSON.stringify(extra.data)+'\n'):null;
  const strokeSource:WritingSource=hasUpstream?'hanzi-writer-data':extra?.source||'stroke-order';
  const data=bytes?JSON.parse(bytes.toString()) as StrokeData:null,sequence=sequences.get(character);
  if(data&&(!data.strokes?.length||data.strokes.length!==data.medians?.length||data.strokes.some(stroke=>typeof stroke!=='string'||!stroke.startsWith('M'))||data.medians.some(points=>points.length<2||points.some(point=>point.length!==2||point.some(value=>!Number.isFinite(value))))))throw Error('Invalid stroke data: '+character);
  const allowed=new Set(pinyin(character,{multiple:true,type:'array',toneSandhi:false}).filter(reading=>! /\p{Script=Han}/u.test(reading)));
  const observed=[...item.readings].sort((a,b)=>b[1]-a[1]).map(([reading])=>reading).filter(reading=>!allowed.size||allowed.has(reading));
  const primary=pinyin(character,{toneSandhi:false}),knownPrimary=/\p{Script=Han}/u.test(primary)?'':primary;
  const readings=writingReadings[character]||(character==='一'||character==='不'?[primary]:[...new Set([...(knownPrimary&&(observed.includes(primary)||!observed.length)?[primary]:[]),...observed])]);
  const wordIds=[...item.ids].sort((a,b)=>byId.get(a)!.level-byId.get(b)!.level||[...byId.get(a)!.hanzi].length-[...byId.get(b)!.hanzi].length).slice(0,4);
  const dictPool=simplified.has(character)?[...item.dictionaryIds].filter(id=>dictById.get(id)!.hanzi.includes(character)):[...item.dictionaryIds];
  const dictionaryIds=(dictPool.length?dictPool:[...item.dictionaryIds]).sort((a,b)=>[...dictById.get(a)!.hanzi].length-[...dictById.get(b)!.hanzi].length).slice(0,4);
  entries.push({character,forms:[...(simplified.has(character)?['simplified' as const]:[]),...(traditional.has(character)?['traditional' as const]:[])],readings,strokes:data?.strokes.length||sequence?.sequence.length||0,levels:[...item.levels].sort((a,b)=>a-b),wordIds,dictionaryIds,mode:data?'animation':sequence?'sequence':'unavailable',...(data?{source:strokeSource}:sequence?{source:sequence.source,sequence:sequence.sequence}:{})});
  if(bytes){const destination=path.join(target,character+'.json');if(!fs.existsSync(destination)||!bytes.equals(fs.readFileSync(destination)))fs.writeFileSync(destination,bytes);files.push({character,source:strokeSource,sha256:hash(bytes)});}
 }
 entries.sort((a,b)=>(a.levels[0]||99)-(b.levels[0]||99)||a.strokes-b.strokes||a.character.codePointAt(0)!-b.character.codePointAt(0)!);
 const missing=entries.filter(entry=>entry.mode==='unavailable').map(entry=>entry.character),animated=entries.filter(entry=>entry.mode==='animation').length,sequenced=entries.filter(entry=>entry.mode==='sequence').length;
 const metadata={source:'https://github.com/chanind/hanzi-writer-data',version:JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8')).version,license:'Multiple data licenses; see sources and adjacent notices',characters:entries.length,animated,sequenced,missing,sources:lock,supplements:{...supplements.provenance,characters:supplements.additions.size,sourceSha256:hash(fs.readFileSync('data/writing-glyphs.json')),method:'Chinese stroke templates positioned using GlyphWiki component geometry; remaining font fragments converted to outlines and medians. Counts and five-category sequence matched. Automatically derived references, not independently certified stroke-order pedagogy.'},vocabularySha256:hash(raw),dictionarySha256:hash(dictionaryRaw),levelMeaning:'HSK bands apply only to supplied HSK vocabulary occurrences. Dictionary-only characters have no assigned HSK level.',sequenceMeaning:'Five-category stroke sequence only, not geometric paths or an assessed tracing model.'};
 fs.writeFileSync('data/writing-geometry-review.json',JSON.stringify({derived:[...supplements.additions].map(([character,{glyph}])=>({character,glyph,sequence:sequences.get(character)!.sequence})),pending:supplements.pending,reasons:supplements.reasons})+'\n');
 fs.writeFileSync('data/writing-characters.json',JSON.stringify(entries)+'\n');fs.writeFileSync('data/writing-asset-manifest.json',JSON.stringify(files)+'\n');
 fs.copyFileSync(path.join(source,'ARPHICPL.TXT'),path.join(target,'LICENSE.txt'));fs.writeFileSync(path.join(target,'SOURCE.json'),JSON.stringify(metadata,null,2)+'\n');
 console.log(JSON.stringify({characters:entries.length,animated,sequenced,missing:missing.join('')}));
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
