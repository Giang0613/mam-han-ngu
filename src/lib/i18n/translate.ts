import ui from './ui.en.json';
import content from './content.en.json';
import overrides from './overrides.en.json';
import reviewed from './reviewed.en.json';
import sproutCourse from './sprout-course.en.json';
import sproutHsk2 from './sprout-hsk2-course.en.json';
import sproutHsk3 from './sprout-hsk3-course.en.json';
import sproutHsk4 from './sprout-hsk4-course.en.json';
import sproutHsk5 from './sprout-hsk5-course.en.json';
import sproutHsk6 from './sprout-hsk6-course.en.json';
import passageUi from './passage-cloze.en.json';
import {passageClozeEnglish} from '../hsk/passage-cloze';
import {hskEnglishExtras} from '../hsk/english-extras';
import {readingEnglish} from '../reading-data';
import {pinyinEnglish} from '../pinyin-data';
import type {Locale} from './types';

const authored:Record<string,string>={...overrides,...readingEnglish,...pinyinEnglish,...reviewed,...sproutCourse,...sproutHsk2,...sproutHsk3,...sproutHsk4,...sproutHsk5,...sproutHsk6,...passageClozeEnglish,...passageUi,...hskEnglishExtras};
const catalog:Record<string,string>={...content,...ui,...authored};
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Wildcards are executable matching rules: use only authored templates, never
// machine-generated source snippets that might match pinyin or English prose.
const templates=Object.entries(authored).filter(([key])=>/\{\d+\}/.test(key)&&key.replace(/\{\d+\}/g,'').trim().length>0).sort(([a],[b])=>b.replace(/\{\d+\}/g,'').length-a.replace(/\{\d+\}/g,'').length).map(([key,value])=>{
 const parts=key.split(/\{\d+\}/);
 return {key,value,regex:new RegExp('^'+parts.map(escape).join('([\\s\\S]*?)')+'$')};
});
export function translate(source:string,locale:Locale):string{
 if(locale==='vi'||!source)return source;
 const trimmed=source.trim(),key=trimmed.replace(/\s+/g,' ');
 // Reviewed wording and authored patterns take precedence over generated full
 // sentences. Otherwise an old machine translation can conceal a correction.
 let result=authored[key]??ui[key as keyof typeof ui];
 if(result===undefined){
  for(const template of templates){
   // Broad legacy patterns such as "Bài {0}" must not shadow known labels.
   if(catalog[key]!==undefined&&!Object.hasOwn(reviewed,template.key))continue;
   const match=template.regex.exec(key);if(!match)continue;
   result=template.value.replace(/\{(\d+)\}/g,(_,i)=>{
    const captured=match[Number(i)+1]??'';
    return template.key==='Chào {0}.'?captured:translate(captured,locale);
   });break;
  }
 }
 if(result===undefined)result=catalog[key];
 if(result===undefined&&key.includes(' · ')){
  const parts=key.split(' · '),localized=parts.map(part=>translate(part,'en'));
  if(localized.some((part,i)=>part!==parts[i]))result=localized.join(' · ');
 }
 return result===undefined?source:source.slice(0,source.length-source.trimStart().length)+result+source.slice(source.trimEnd().length);
}
export const hasEnglish=(source:string)=>Object.hasOwn(catalog,source.trim().replace(/\s+/g,' '));
export const englishCatalog=catalog;
