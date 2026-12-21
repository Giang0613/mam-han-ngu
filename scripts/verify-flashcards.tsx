import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocaleProvider} from '../src/components/i18n/LocaleProvider';
import {Flashcard,FlashcardModePicker,FlashcardNavigation,FlashcardsPage} from '../src/components/study/Flashcards';
import {FLASHCARD_PAGE_SIZE} from '../src/lib/flashcards';
import {flashcardCatalog,flashcardDeck,flashcardFilters} from '../src/lib/flashcards-server';
import {vocabularyCorpus} from '../src/lib/hsk/vocabulary-server';

const {entries}=vocabularyCorpus(),catalog=flashcardCatalog();
const originalIds=entries.map(word=>word.id);
assert.equal(catalog.total,11715);
assert.deepEqual(catalog.levels.map(deck=>deck.level),[1,2,3,4,5,6,7,8,9]);
assert.equal(catalog.levels.reduce((sum,deck)=>sum+deck.count,0),entries.length);
assert.equal(catalog.topics.length,19);
assert.equal(catalog.topics.reduce((sum,deck)=>sum+deck.count,0),entries.length);
for(const level of catalog.levels){
 const source=entries.filter(word=>word.level===level.level);
 assert.equal(level.count,source.length);
 assert.equal(flashcardCatalog(level.level).topics.reduce((sum,topic)=>sum+topic.count,0),source.length);
 const first=flashcardDeck({level:level.level});
 assert.equal(first.cards.length,FLASHCARD_PAGE_SIZE);
 assert.equal(first.total,source.length);
 assert.ok(first.hasMore);
 assert.ok(first.cards.every(word=>word.level===level.level));
 const offset=Math.floor((source.length-1)/FLASHCARD_PAGE_SIZE)*FLASHCARD_PAGE_SIZE;
 const last=flashcardDeck({level:level.level,offset});
 assert.equal(last.cards.length,source.length-offset);
 assert.ok(!last.hasMore);
}
// Every topic is a real subset, including intersections with a chosen level.
for(const topic of catalog.topics){
 const source=entries.filter(word=>word.topic===topic.id);
 const actual=[];
 for(let offset=0;offset<topic.count;offset+=FLASHCARD_PAGE_SIZE){
  const page=flashcardDeck({topic:topic.id,offset});
  assert.equal(page.total,topic.count);
  actual.push(...page.cards.map(word=>word.id));
 }
 assert.deepEqual(actual,source.map(word=>word.id));
 for(let level=1;level<=9;level++){
  const deck=flashcardDeck({level,topic:topic.id});
  assert.equal(deck.total,source.filter(word=>word.level===level).length);
  assert.ok(deck.cards.every(word=>word.topic===topic.id&&word.level===level));
 }
}
// The same seed spans the full selected deck without duplicates or omissions.
for(const seed of [0,4294967295]){
 const ids=[];
 for(let offset=0;offset<499;offset+=FLASHCARD_PAGE_SIZE){
  const page=flashcardDeck({level:1,offset,seed});
  assert.deepEqual(page,flashcardDeck({level:1,offset,seed}));
  ids.push(...page.cards.map(word=>word.id));
 }
 assert.equal(new Set(ids).size,499);
 assert.deepEqual([...ids].sort(),entries.filter(word=>word.level===1).map(word=>word.id).sort());
 assert.notDeepEqual(ids.slice(0,20),flashcardDeck({level:1}).cards.map(word=>word.id));
}
assert.deepEqual(entries.map(word=>word.id),originalIds,'Shuffling must not reorder the source corpus');
assert.deepEqual(flashcardDeck({offset:100000}),{cards:[],total:11715,offset:100000,hasMore:false});
const readings=entries.filter(word=>word.sourceLevel==='7-9'&&word.hanzi==='挨');
assert.equal(readings.length,2);
for(const word of readings){
 const pool=entries.filter(entry=>entry.level===word.level&&entry.topic===word.topic);
 const offset=Math.floor(pool.findIndex(entry=>entry.id===word.id)/20)*20;
 const card=flashcardDeck({level:word.level,topic:word.topic,offset}).cards.find(card=>card.id===word.id)!;
 assert.equal(card.pinyin,word.pinyin);assert.equal(card.meaning,word.meaning);
}
assert.ok(flashcardFilters.safeParse({}).success);
assert.ok(flashcardFilters.safeParse({mode:'deck',level:'9',topic:'food',offset:'20',seed:'0'}).success);
for(const query of [{level:'0'},{level:'79'},{level:'1.5'},{offset:'-1'},{offset:'Infinity'},{offset:'1.5'},{seed:'NaN'},{seed:'4294967296'},{topic:'../private'},{topic:'x'.repeat(41)},{mode:'write'}])assert.ok(!flashcardFilters.safeParse(query).success,JSON.stringify(query));
// Checking translation strings alone missed a missing Localize boundary inside
// the child card. Render the actual component to protect its visible controls.
const fixture={...flashcardDeck({level:1}).cards[0],meaning:'love',topicTitle:'Emotions and attitudes'};
const html=renderToStaticMarkup(<LocaleProvider initialLocale="en"><Flashcard word={fixture} showPinyin onRate={()=>{}}/></LocaleProvider>);
for(const label of ['Save for review','Needs practice','Remembered','Select the card to reveal its meaning','Vocabulary flashcard'])assert.ok(html.includes(label),label);
for(const label of ['Lưu để ôn','Cần ôn lại','Đã nhớ','Chọn thẻ để xem nghĩa'])assert.ok(!html.includes(label),label);
assert.ok(html.includes('aria-expanded="false"'));
assert.match(html,/class="flashcard-side flashcard-front" aria-hidden="false"/);
assert.match(html,/class="flashcard-side flashcard-back" aria-hidden="true"/);
assert.ok(html.includes(fixture.hanzi)&&html.includes(fixture.pinyin),'Hanzi and pinyin stay intact');
const browsing=renderToStaticMarkup(<LocaleProvider initialLocale="en"><Flashcard word={fixture} showPinyin={false}/></LocaleProvider>);
assert.ok(!browsing.includes('Needs practice')&&!browsing.includes('Remembered'),'Browsing must not require recall ratings to advance');
assert.ok(browsing.includes('Save for review')&&browsing.includes('Flip the card to see its meaning and pinyin'));
for(const locale of ['vi','en'] as const){
 const library=renderToStaticMarkup(<LocaleProvider initialLocale={locale}><FlashcardsPage mode="random"/></LocaleProvider>);
 assert.ok(!library.includes('flashcards-mode-picker'),'Mode controls belong inside a deck, not in the library');
 assert.ok(!library.includes('flashcards-session-size'),'The removed global mode hint must not remain');
 assert.match(library,/<a[^>]*href="\/flashcards\?level=all&amp;study=random"/);
 assert.ok(library.includes(locale==='en'?'Shuffle all':'Trộn tất cả'));
}
const mixed=flashcardDeck({seed:0});
assert.equal(mixed.total,entries.length,'Shuffle all must use the full corpus');
assert.equal(mixed.cards.length,20);
assert.ok(new Set(mixed.cards.map(card=>card.level)).size>1);
assert.ok(new Set(mixed.cards.map(card=>card.topic)).size>1);
for(const mode of ['sequential','random'] as const){
 const picker=renderToStaticMarkup(<LocaleProvider initialLocale="en"><FlashcardModePicker mode={mode} onChange={()=>{}}/></LocaleProvider>);
 assert.ok(picker.includes('Browse in order')&&picker.includes('Random 20 cards'));
 const buttons=picker.match(/<button\b[^>]*>[\s\S]*?<\/button>/g)!;
 assert.equal(buttons.length,2);
 assert.equal(buttons[mode==='sequential'?0:1].includes('aria-pressed="true"'),true);
 assert.ok(!picker.includes('Học lần lượt')&&!picker.includes('Ngẫu nhiên'));
}
for(const position of [0,19,20,498]){
 const navigation=renderToStaticMarkup(<LocaleProvider initialLocale="en"><FlashcardNavigation position={position} total={499} onGo={()=>{}}/></LocaleProvider>);
 const buttons=navigation.match(/<button\b[^>]*>[\s\S]*?<\/button>/g)!;
 assert.equal(buttons.find(button=>button.includes('Previous card'))?.includes('disabled=""'),position===0);
 assert.equal(buttons.find(button=>button.includes('Next card'))?.includes('disabled=""'),position===498);
 assert.match(navigation,/<input[^>]*min="1"[^>]*max="499"/);
 assert.ok(navigation.includes('Go to card')&&navigation.includes('View card'));
 assert.equal(navigation.includes('You are at the last card in this deck.'),position===498);
}
// Ordered browsing must cross the internal 20-card boundary without omissions.
assert.deepEqual([...flashcardDeck({level:1}).cards,...flashcardDeck({level:1,offset:20}).cards].map(card=>card.id),entries.filter(word=>word.level===1).slice(0,40).map(word=>word.id));
console.log('PASS: all 11,715 cards, 9 HSK decks, 19 topics, ordered page boundaries, seeded shuffling, input validation, distinct readings, two study modes, browse navigation boundaries and rendered English controls.');
