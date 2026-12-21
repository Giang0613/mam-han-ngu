import {speechReading} from './speech-reading';
import {normalizeShadowingAnswer,type ShadowingCue} from './shadowing';
export type ShadowingMode='shadowing'|'record'|'dictation';
export type DictationKind='hanzi'|'pinyin';
export function canDictatePinyin(cue:ShadowingCue){return !!speechReading(cue.zh,cue.py);}
export function gradeShadowingDictation(cue:ShadowingCue,answer:string,kind:DictationKind){
 if(!answer.trim())return false;
 if(kind==='hanzi')return normalizeShadowingAnswer(answer)===normalizeShadowingAnswer(cue.zh);
 if(/[^a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ1-5\s'’.,!?;:，。！？、·-]/iu.test(answer.normalize('NFC')))return false;
 const reference=speechReading(cue.zh,cue.py),actual=speechReading(cue.zh,answer);return !!reference&&actual===reference;
}
