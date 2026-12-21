'use client';
import {create} from 'zustand';import {emptySnapshot,type Snapshot} from '@/lib/study-types';
type StudyState={data:Snapshot;ready:boolean;loading:boolean;error:string;notice:string;load:()=>Promise<void>;reloadSession:()=>Promise<void>;setSnapshot:(snapshot:Snapshot)=>void;mutate:<T=Record<string,unknown>>(payload:unknown)=>Promise<T>;announce:(s:string)=>void};
async function fetchStudySnapshot(){
 const r=await fetch('/api/study',{cache:'no-store'}),data=await r.json();
 if(!r.ok)throw Error(data.error);
 return data as Snapshot;
}
export const useStudyStore=create<StudyState>((set,get)=>({data:emptySnapshot,ready:false,loading:false,error:'',notice:'',announce:s=>set({notice:s}),setSnapshot:snapshot=>set({data:snapshot,ready:true,error:''}),load:async()=>{if(get().loading)return;set({loading:true,error:''});try{set({data:await fetchStudySnapshot(),ready:true})}catch(e){set({error:e instanceof Error?e.message:'Không tải được hồ sơ.'})}finally{set({loading:false})}},reloadSession:async()=>{set({loading:true,error:''});try{set({data:await fetchStudySnapshot(),ready:true})}catch(e){set({error:e instanceof Error?e.message:'Không tải được hồ sơ.'})}finally{set({loading:false})}},mutate:async<T,>(payload:unknown)=>{const r=await fetch('/api/study',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),data=await r.json();if(!r.ok)throw Error(data.error||'Chưa lưu được. Hãy thử lại.');set({data:data.snapshot,error:''});return data.result as T}}));
