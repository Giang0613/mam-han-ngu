import assert from 'node:assert/strict';
import {alignReading} from '../src/lib/reading-alignment';
for(const [zh,py,expected] of [['学生','xuésheng','xué sheng'],['老师','lǎoshī','lǎo shī'],['杯子','bēi zi','bēi zi'],['王一飞','Wáng Yīfēi','Wáng Yī fēi'],['这儿','zhèr','zhèr'],['女儿',"nǚ'ér","nǚ'ér"]]){
 const units=alignReading(zh,py);assert.ok(units);assert.equal(units.map(u=>u.text).join(''),zh);assert.equal(units.map(u=>u.reading||'').join(''),expected);
}
assert.equal(alignReading('你好','nǐ'),undefined,'Incomplete reading must not be guessed');
assert.equal(alignReading('这，儿','zhèr'),undefined,'Erhua must not span punctuation');
assert.deepEqual(alignReading('但是声母和韵母拼合组成音节','dàn shì shēng mǔ hé yùn mǔ pīn hé zǔ chéng yīn jié')?.map(u=>u.text),['但是','声母','和','韵母','拼合','组成','音节'],'Phonetic explanations should wrap by words, not split compounds');
const mixed=alignReading('AI小语，你好！','AI Xiǎoyǔ, nǐ hǎo!');assert.ok(mixed);assert.equal(mixed.map(u=>u.text).join(''),'AI小语，你好！');assert.equal(mixed[0].reading,undefined);
console.log('PASS: compact readings, names, neutral tones, ü, apostrophes, erhua and mixed text.');
