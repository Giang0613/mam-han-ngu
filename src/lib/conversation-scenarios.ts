import catalog from './conversation-scenarios.json';
import type {Locale} from './i18n/types';

export type ConversationTurn={zh:string;py:string;vi:string;en:string;hint:string};
export type ConversationScenario={id:string;title:string;titleEn:string;place:string;placeEn:string;icon:string;level:number;goal:string;goalEn:string;turns:ConversationTurn[]};
// Original AI-assisted practice drafts; editorial status and prerequisites:
// docs/CONVERSATION.md. Existing scenario IDs remain stable for tutor history.
export const scenarios:readonly ConversationScenario[]=catalog;
export const conversationLevels=[1,2,3,4,5,6,7,8] as const;
const searchText=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').replace(/[đĐ]/g,'d').toLowerCase().trim();
export function filterConversations(query:string,level:string,locale:Locale){
 const key=searchText(query);
 return scenarios.filter(s=>(!level||s.level===Number(level))&&(!key||searchText([s.title,s.titleEn,s.place,s.placeEn,s.goal,s.goalEn,...s.turns.flatMap(turn=>[turn.zh,turn.py,turn.hint])].join(' ')).includes(key)))
  .sort((a,b)=>a.level-b.level||(locale==='en'?a.titleEn.localeCompare(b.titleEn,'en'):a.title.localeCompare(b.title,'vi')));
}
