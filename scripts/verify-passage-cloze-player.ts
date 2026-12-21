import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {randomUUID} from 'node:crypto';
import * as cloze from '../src/lib/hsk/passage-cloze';
import * as course from '../src/lib/course';
import {emptySnapshot,type Snapshot,type Attempt} from '../src/lib/study-types';

// Run the maintained player with deterministic React/store adapters. No learner
// storage, network or OS keyboard settings are accessed by these simulations.
type NodeProps={
 children?:unknown;disabled?:boolean;value?:string;lang?:string;role?:string;'aria-invalid'?:boolean;
 onClick?:()=>void;onChange?:(e:{target:{value:string}})=>void;onCompositionStart?:()=>void;onCompositionEnd?:()=>void;
 [key:string]:unknown;
};
type Node={type:string;props:NodeProps};
type Slot={value?:unknown;current?:unknown;cleanup?:()=>void};
type AttemptPayload={action:string;exerciseId:string;eventId:string;answer:string;hint:boolean;version:string};
type PlayerExports={PassageClozeForm:(props:{passage:cloze.ClozePassage;onBusy:(busy:boolean)=>void})=>Node};
const text=(node:unknown):string=>typeof node==='string'?node:Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'?text((node as Node).props?.children):'';
function find(tree:unknown,predicate:(n:Node)=>boolean):Node[]{
 if(!tree||typeof tree!=='object')return [];
 if(Array.isArray(tree))return tree.flatMap(n=>find(n,predicate));
 const node=tree as Node;
 return [...(predicate(node)?[node]:[]),...find(node.props?.children,predicate)];
}
function harness(initial:Snapshot=emptySnapshot){
 const slots:Slot[]=[],effects:(()=>void)[]=[],calls:AttemptPayload[]=[],server=new Map<string,Attempt>();
 let cursor=0,mounted=true,late=0,tree!:Node,busy=false;
 const state={data:initial,ready:true,wait:Promise.resolve(),loseAck:false};
 const react={
  useState<T>(value:T){const n=cursor++;if(!slots[n])slots[n]={value};return [slots[n].value as T,(next:T|((prev:T)=>T))=>{if(!mounted){late++;return;}slots[n].value=typeof next==='function'?(next as (prev:T)=>T)(slots[n].value as T):next;}];},
  useRef(value:unknown){const n=cursor++;return slots[n]??(slots[n]={current:value});},
  useEffect(callback:()=>unknown){const n=cursor++;if(!slots[n]){slots[n]={};effects.push(()=>{const cleanup=callback();if(typeof cleanup==='function')slots[n].cleanup=cleanup as ()=>void;});}},
 };
 async function mutate(payload:AttemptPayload){
  calls.push(payload);await state.wait;
  const e=cloze.passageClozeExercises.find(e=>e.id===payload.exerciseId)!;
  if(!server.has(payload.eventId))server.set(payload.eventId,{event_id:payload.eventId,exercise_id:e.id,answer:payload.answer,correct:Number(course.grade(e,payload.answer)),hint:0,concept:e.concept,skill:e.skill,version:payload.version,created_at:new Date().toISOString()});
  if(state.loseAck){state.loseAck=false;throw Error('Acknowledgement lost after save');}
  state.data={...state.data,attempts:[...initial.attempts,...server.values()]};return {correct:!!server.get(payload.eventId)!.correct};
 }
 const jsx=(type:unknown,props:unknown)=>({type,props});
 const dependencies:Record<string,unknown>={react,'react/jsx-runtime':{jsx,jsxs:jsx},'next/link':{__esModule:true,default:'link'},
  'lucide-react':new Proxy({},{get:(_target,key)=>String(key)}),
  '@/components/i18n/LocaleProvider':{Localize:'localize',useLocale:()=>({locale:'vi',t:(s:string)=>s})},
  '@/components/ui/button':{Button:'button'},'@/store/useStudyStore':{useStudyStore:()=>({...state,mutate})},
  '@/lib/course':course,'@/lib/hsk/passage-cloze':cloze,'@/lib/hsk/sprout-course':{sproutCourse:{stages:[]},sproutCourses:{1:{manifest:{stages:[]}},2:{manifest:{stages:[]}},3:{manifest:{stages:[]}},4:{manifest:{stages:[]}},5:{manifest:{stages:[]}},6:{manifest:{stages:[]}}}},'./common':{PageHeading:'heading'},
 };
 const output=ts.transpileModule(fs.readFileSync('src/components/study/PassageCloze.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const mod={exports:{} as PlayerExports};
 new vm.Script('(function(require,module,exports){'+output+'\n})').runInNewContext({crypto:{randomUUID}})((id:string)=>{assert.ok(id in dependencies,id);return dependencies[id];},mod,mod.exports);
 function render(){cursor=0;tree=mod.exports.PassageClozeForm({passage:cloze.passageCloze.passages[0],onBusy:(value:boolean)=>{busy=value;}});while(effects.length)effects.shift()!();return tree;}
 render();
 const inputs=()=>find(tree,n=>n.type==='input');
 const button=(label:string)=>find(tree,n=>n.type==='button'&&text(n)===label)[0].props;
 return {state,calls,server,render,inputs,button,get tree(){return tree;},get busy(){return busy;},get late(){return late;},
  fill(wrong=false){inputs().forEach((input,i)=>input.props.onChange!({target:{value:wrong&&i===0?'错':cloze.passageWords[cloze.passageCloze.passages[0].blanks[i].wordId].hanzi}}));render();},
  async settle(){for(let i=0;i<60;i++)await Promise.resolve();if(mounted)render();},
  unmount(){mounted=false;for(const slot of slots)slot?.cleanup?.();},
 };
}
async function main(){
 let h=harness();assert.equal(h.inputs().length,8);assert.equal(h.button('Kiểm tra 8 ô').disabled,true);
 // Clicking the bank writes into the focused inline blank without submitting.
 const bank=find(h.tree,n=>n.type==='button'&&n.props.lang==='zh-Hans');assert.equal(bank.length,10);bank[0].props.onClick!();h.render();assert.equal(h.inputs()[0].props.value,text(bank[0]));assert.equal(h.calls.length,0);
 h.fill(true);h.inputs()[0].props.onCompositionStart!();h.button('Kiểm tra 8 ô').onClick!();await h.settle();assert.equal(h.calls.length,0,'Composition cannot submit');
 assert.equal(find(h.tree,n=>n.type==='form').length,0,'No implicit Enter submission when committing an IME candidate');
 h.inputs()[0].props.onCompositionEnd!();const click=h.button('Kiểm tra 8 ô').onClick!;click();click();await h.settle();
 assert.equal(h.calls.length,8,'Double clicks submit each blank once');assert.equal(h.state.data.attempts.filter(a=>a.correct).length,7);assert.equal(h.inputs()[0].props['aria-invalid'],true);
 const saved=h.state.data;h.unmount();h=harness(saved);assert.ok(h.inputs().every(n=>n.props.value),'Checked answers resume after reload');
 assert.equal(h.button('Kiểm tra 8 ô').disabled,true);h.button('Làm lại').onClick!();h.render();assert.ok(h.inputs().every(n=>n.props.value===''));assert.equal(h.state.data.attempts.length,8,'Reset does not delete learner history');
 h.fill();h.button('Kiểm tra 8 ô').onClick!();await h.settle();assert.equal(cloze.passageClozeProgress(h.state.data).completed,1);assert.equal(h.inputs().filter(n=>n.props['aria-invalid']).length,0);h.unmount();
 h=harness();h.fill();h.state.loseAck=true;h.button('Kiểm tra 8 ô').onClick!();await h.settle();assert.equal(h.calls.length,1);assert.equal(find(h.tree,n=>n.props?.role==='alert').length,1);assert.ok(h.inputs().every(n=>n.props.value));
 h.button('Kiểm tra 8 ô').onClick!();await h.settle();assert.equal(h.calls.length,9);assert.equal(h.calls[0].eventId,h.calls[1].eventId,'Retry reuses the attempt UUID');assert.equal(h.server.size,8);h.unmount();
 h=harness();h.fill();let release!:()=>void;h.state.wait=new Promise<void>(resolve=>{release=resolve;});h.button('Kiểm tra 8 ô').onClick!();assert.equal(h.busy,true);h.unmount();release();await h.settle();assert.equal(h.calls.length,1,'Unmount stops the remaining requests');assert.equal(h.late,0,'Late results do not update an unmounted player');
 console.log('PASS player simulations: inline/bank entry, IME guard, wrong/correct feedback, double submit, saved resume/reset, timeout replay and late unmount. Real-device IME remains a manual check.');
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
