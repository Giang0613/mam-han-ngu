import {HSK_REVISION,hskTaskById} from './catalog';
import {sproutCourses} from './sprout-course';
const originalTasks=new Map(Object.values(sproutCourses).flatMap(c=>c.tasks.map(task=>[task.id,{task,revision:c.revision}] as const)));
export function draftTask(id:string){
 const original=originalTasks.get(id);
 if(original)return original;
 const existing=hskTaskById[id];
 if(existing)return {task:existing,revision:HSK_REVISION};
}
