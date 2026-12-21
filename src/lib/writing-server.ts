import {publicDataStamp,readPublicJson} from './server/public-data';
import {searchKey} from './course';
import {vocabularyCorpus,vocabularyMatches} from './hsk/vocabulary-server';
import {dictionary} from './dictionary-server';
import {formatDictionaryMeaning} from './dictionary-format';
import type {WritingCharacter,WritingDetail,WritingIndex} from './writing-types';
let cached:WritingCharacter[]|undefined;
let cachedMtime=0;
let byCharacter:Map<string,WritingCharacter>|undefined;
let dictionaryById:Map<string,ReturnType<typeof dictionary>[number]>|undefined;
let dictionarySearchRows:{characters:string;key:string}[]|undefined;
export function writingCharacters(){
 if(process.env.NODE_ENV==='development'){const mtime=publicDataStamp('writing-characters.json');if(mtime!==cachedMtime){cached=undefined;byCharacter=undefined;cachedMtime=mtime;}}
 return cached??=readPublicJson<WritingCharacter[]>('writing-characters.json').filter(item=>item.forms.includes('simplified'));
}
export function writingDetail(character:string):WritingDetail|undefined{
 const characters=writingCharacters();byCharacter??=new Map(characters.map(item=>[item.character,item]));const entry=byCharacter.get(character);if(!entry)return;
 const examples=entry.wordIds.map(id=>{const word=vocabularyCorpus().byId.get(id)!;return {id:word.id,hanzi:word.hanzi.includes(character)?word.hanzi:word.aliases?.find(alias=>alias.includes(character))||word.hanzi,pinyin:word.pinyin,meaning:word.meaning};});
 if(examples.length)return {...entry,examples};
 dictionaryById??=new Map(dictionary().map(word=>[word.id,word]));
 return {...entry,examples:entry.dictionaryIds.map(id=>{const word=dictionaryById!.get(id)!,formatted=formatDictionaryMeaning(word.meaning);return {id,hanzi:word.hanzi,pinyin:word.pinyin,meaning:(formatted.definitions.length?formatted.definitions:formatted.notes).slice(0,3).join('; ')||word.meaning,language:'en' as const};}).filter(word=>word.hanzi.includes(character))};
}
export function searchWriting(q='',level=0,strokes=0,page=0):WritingIndex{
 const catalog=writingCharacters(),all=catalog.filter(item=>item.mode!=='unavailable'),key=searchKey(q),hanQuery=/\p{Script=Han}/u.test(q);
 const phonetic=/[1-5üǖǘǚǜ:]/i.test(q);
 const matches=new Set<string>();
 if(q&&!hanQuery){for(const word of vocabularyCorpus().entries)if(phonetic?!!key&&searchKey(word.pinyin).includes(key):vocabularyMatches(word,q))for(const character of word.hanzi)matches.add(character);
  dictionarySearchRows??=dictionary().map(word=>({characters:word.hanzi,key:searchKey(word.pinyin+' '+word.meaning)}));
  if(key)for(const row of dictionarySearchRows)if(row.key.includes(key))for(const character of row.characters)matches.add(character);
 }
 const rows=all.filter(item=>(!level||(level===99?!item.levels.length:item.levels.includes(level)))&&(!strokes||(strokes===16?item.strokes>=16:item.strokes>=strokes&&item.strokes<=strokes+4))&&(!q||q.includes(item.character)||!!key&&item.readings.some(reading=>searchKey(reading).includes(key))||matches.has(item.character)));
 if(q)rows.sort((a,b)=>Number(q.includes(b.character))-Number(q.includes(a.character))||Number(b.readings.some(reading=>searchKey(reading)===key))-Number(a.readings.some(reading=>searchKey(reading)===key)));
 return {results:rows.slice(page*28,page*28+28),total:rows.length,corpus:all.length,animated:all.filter(item=>item.mode==='animation').length,sequenced:all.filter(item=>item.mode==='sequence').length,unavailable:catalog.length-all.length,page,hasMore:(page+1)*28<rows.length};
}
