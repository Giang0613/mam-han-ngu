import {z} from 'zod';
import {vocabularyCorpus} from './hsk/vocabulary-server';
import {FLASHCARD_PAGE_SIZE,type FlashcardCatalog,type FlashcardDeck} from './flashcards';

export const flashcardFilters=z.object({
 mode:z.enum(['catalog','deck']).default('catalog'),
 level:z.enum(['all','1','2','3','4','5','6','7','8','9']).default('all'),
 topic:z.string().regex(/^[a-z-]{1,40}$/).optional(),
 offset:z.coerce.number().int().min(0).max(100000).default(0),
 seed:z.coerce.number().int().min(0).max(4294967295).optional(),
});

export function flashcardCatalog(level?:number):FlashcardCatalog{
 const {entries}=vocabularyCorpus();
 const levels=Array.from({length:9},(_,i)=>{
  const words=entries.filter(w=>w.level===i+1);
  return {level:i+1,count:words.length,preview:words.slice(0,3).map(w=>w.hanzi)};
 });
 const topics=new Map<string,FlashcardCatalog['topics'][number]>();
 for(const word of entries){
  if(level&&word.level!==level)continue;
  const topic=topics.get(word.topic)||{id:word.topic,title:word.topicTitle,count:0,preview:[]};
  topic.count++;
  if(topic.preview.length<3&&!topic.preview.includes(word.hanzi))topic.preview.push(word.hanzi);
  topics.set(word.topic,topic);
 }
 return {total:entries.length,levels,topics:[...topics.values()]};
}

export function flashcardDeck({level,topic,offset=0,seed}:{level?:number;topic?:string;offset?:number;seed?:number}={}):FlashcardDeck{
 const pool=vocabularyCorpus().entries.filter(w=>(!level||w.level===level)&&(!topic||w.topic===topic));
 // A seeded Fisher-Yates permutation keeps pages stable, without repeating or
 // dropping words as the learner moves through a shuffled deck.
 if(seed!==undefined){
  let state=seed>>>0;
  const random=()=>{
   state=(state+0x6d2b79f5)>>>0;
   let value=Math.imul(state^(state>>>15),state|1);
   value^=value+Math.imul(value^(value>>>7),value|61);
   return ((value^(value>>>14))>>>0)/4294967296;
  };
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 }
 const cards=pool.slice(offset,offset+FLASHCARD_PAGE_SIZE).map(w=>({
  id:w.id,hanzi:w.hanzi,pinyin:w.pinyin,meaning:w.meaning,meaningEn:w.meaningEn,aliases:w.aliases,
  level:w.level,topic:w.topic,topicTitle:w.topicTitle,language:w.language,translationStatus:w.translationStatus,
 }));
 return {cards,total:pool.length,offset,hasMore:offset+FLASHCARD_PAGE_SIZE<pool.length};
}
