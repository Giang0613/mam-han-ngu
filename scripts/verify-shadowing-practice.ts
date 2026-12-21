import assert from 'node:assert/strict';
import {canDictatePinyin,gradeShadowingDictation} from '../src/lib/shadowing-practice';
import type {ShadowingCue} from '../src/lib/shadowing';

const cue:ShadowingCue={id:'test',start:0,end:3,zh:'你好吗？',py:'nǐ hǎo ma?',vi:'Bạn khỏe không?',en:'How are you?'};
assert.ok(canDictatePinyin(cue));
for(const answer of ['你好吗',' 你 好 吗。\n','你好吗？'])assert.ok(gradeShadowingDictation(cue,answer,'hanzi'),answer);
for(const answer of ['', '你好', '你好嗎', '你好吗a'])assert.ok(!gradeShadowingDictation(cue,answer,'hanzi'),answer);
for(const answer of ['nǐ hǎo ma','ni3 hao3 ma5','NI3 HAO3 MA5','nǐ hǎo ma','ni3hao3ma5',"nǐ'hǎo ma!"])assert.ok(gradeShadowingDictation(cue,answer,'pinyin'),answer);
for(const answer of ['', 'ni hao ma','ni2 hao3 ma5','ni3 hao3','ni3 hao3 ma5 x','你好吗','ni3 hao3 ma5 😀','ni0 hao3 ma5','ni3+hao3+ma5'])assert.ok(!gradeShadowingDictation(cue,answer,'pinyin'),answer);
const umlaut={...cue,zh:'女儿',py:'nǚ ér'};
for(const answer of ['nǚ ér','nv3 er2','nu:3 er2','nü3er2'])assert.ok(gradeShadowingDictation(umlaut,answer,'pinyin'),answer);
assert.ok(!gradeShadowingDictation(umlaut,'nu3 er2','pinyin'));
assert.ok(!gradeShadowingDictation({...cue,py:'not a reading'},'ni3 hao3 ma5','pinyin'));
assert.ok(!canDictatePinyin({...cue,zh:'第1课',py:'dì yī kè'}));
console.log('PASS: Shadowing Hanzi/pinyin dictation: punctuation, spaces, NFC, numbered/marked tones, neutral tone, apostrophes, ü/v/u:, wrong tones, missing/extra syllables and malformed answers.');
