import assert from 'node:assert/strict';

// Read-only catalog requests: no profile bootstrap, progress writes or providers.
const origin=process.env.STUDY_TEST_ORIGIN||'http://127.0.0.1:3000';
async function get(query='',locale='en',headers={}){
 const response=await fetch(`${origin}/api/flashcards/catalog${query}`,{headers:{Cookie:`mam_locale=${locale}`,...headers}});
 assert.equal(response.headers.get('set-cookie'),null,'Catalog must not create a learner session');
 assert.equal(response.headers.get('access-control-allow-origin'),null);
 assert.ok(response.headers.get('cache-control')?.includes('no-store'));
 return {response,body:await response.json()};
}
const {body:catalog,response}=await get();
assert.equal(response.status,200);assert.equal(catalog.total,11715);assert.equal(catalog.levels.length,9);assert.equal(catalog.topics.length,19);
for(let level=1;level<=9;level++){
 const {response,body}=await get(`?mode=deck&level=${level}`);
 assert.equal(response.status,200);assert.equal(body.total,catalog.levels[level-1].count);
 assert.equal(body.cards.length,20);assert.ok(body.cards.every(card=>card.level===level));
 assert.ok(body.cards.every(card=>card.id&&card.pinyin&&card.meaning));
}
const vi=await get('?mode=deck&level=1&topic=food','vi');
const en=await get('?mode=deck&level=1&topic=food','en');
assert.equal(vi.body.total,20);assert.ok(vi.body.cards.every(card=>card.topic==='food'));
assert.deepEqual(en.body.cards.map(card=>card.id),vi.body.cards.map(card=>card.id));
assert.deepEqual(en.body.cards.map(card=>card.pinyin),vi.body.cards.map(card=>card.pinyin));
assert.notEqual(en.body.cards[0].meaning,vi.body.cards[0].meaning);
assert.equal(en.body.cards[0].topicTitle,'Food and drink');
assert.ok(en.body.cards.every(card=>!/(?:\bCL:|\[[a-z]+[1-5]\])/i.test(card.meaning)));
const first=await get('?mode=deck&level=7&seed=0');
const second=await get('?mode=deck&level=7&seed=0&offset=20');
assert.ok(second.body.cards.every(card=>!first.body.cards.some(previous=>previous.id===card.id)));
assert.deepEqual((await get('?mode=deck&level=7&seed=0')).body,first.body);
const mixed=await get('?mode=deck&level=all&seed=0');
assert.equal(mixed.response.status,200);
assert.equal(mixed.body.total,catalog.total);
assert.equal(mixed.body.cards.length,20);
assert.ok(new Set(mixed.body.cards.map(card=>card.level)).size>1);
assert.ok(new Set(mixed.body.cards.map(card=>card.topic)).size>1);
const orderedFirst=await get('?mode=deck&level=1');
const orderedNext=await get('?mode=deck&level=1&offset=20');
const orderedBoundary=await get('?mode=deck&level=1&offset=19');
assert.deepEqual(orderedBoundary.body.cards.map(card=>card.id),[orderedFirst.body.cards[19],...orderedNext.body.cards.slice(0,19)].map(card=>card.id));
const orderedLast=await get('?mode=deck&level=1&offset=480');
assert.equal(orderedLast.body.cards.length,19);assert.equal(orderedLast.body.hasMore,false);
for(const query of ['?level=0','?level=10','?offset=-1','?seed=NaN','?topic=unknown-topic','?mode=write'])assert.equal((await get(query)).response.status,400,query);
assert.equal((await get('?mode=deck&level=1','en',{'Sec-Fetch-Site':'cross-site'})).response.status,403);
assert.equal((await get('','en',{Origin:'https://unrelated.invalid'})).response.status,403);
assert.equal((await fetch(origin+'/api/flashcards/catalog',{method:'POST'})).status,405);
assert.equal((await fetch(origin+'/api/flashcards')).status,404,'Retired mutation API stays retired');
console.log('PASS: live catalog, all 9 levels, topic intersection, English/Vietnamese lexical identity, shuffle pagination, invalid filters, cross-site rejection, no session allocation and read-only route.');
