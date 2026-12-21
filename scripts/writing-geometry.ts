import fs from 'node:fs';
import {Kage,Polygons} from '@kurgm/kage-engine';

export type StrokeData={character?:string;strokes:string[];medians:number[][][]};
type Template={data:StrokeData;sequence:string};
type Snapshot={provenance:Record<string,string>;targets:string[];glyphs:Record<string,string>};
type Part={index:number;code:string;character?:string;primitives:Primitive[]};
type DrawnStroke={path:string;median:number[][];code:string};
type Primitive=ReturnType<Glyph['flatten']>[number];
const round=(n:number)=>Math.round(n*100)/100;
const coordinate=([x,y]:number[])=>[round(x*5.12),round(900-y*5.12)];
const end=(s:Primitive)=>s.a1_100===1?[s.x2,s.y2]:[6,7,12].includes(s.a1_100)?[s.x4,s.y4]:[s.x3,s.y3];

// Keep component identity while KAGE applies all nested positioning/stretching.
class Glyph extends Kage{
 records:{character:string;primitives:Primitive[]}[]=[];
 names=new Map<string,string>();
 constructor(readonly templates:Map<string,Template>,glyphs:Snapshot['glyphs'],root:string){
  super();const seen=new Set<string>();
  const add=(name:string)=>{if(seen.has(name))return;seen.add(name);const data=glyphs[name];if(!data)throw Error('Missing glyph component: '+name);this.kBuhin.push(name,data);if(!this.names.has(data))this.names.set(data,name);for(const row of data.split('$')){const columns=row.split(':');if(+columns[0]===99)add(columns[7]);}};
  add(root);
 }
 flatten(data:string){return this.getEachStrokes(data);}
 protected override getEachStrokesOfBuhin(data:string,x1:number,y1:number,x2:number,y2:number,sx:number,sy:number,sx2:number,sy2:number){
  const primitives=super.getEachStrokesOfBuhin(data,x1,y1,x2,y2,sx,sy,sx2,sy2);
  const name=this.names.get(data),match=name?.match(/^u([0-9a-f]+)(?:-(?:[gjktvh](?:[nv]|[0-9]{2})?|ue0[0-9a-f]{3}|[0-9]{2})(?:-var-[0-9]{3})?)?(?:@\d+)?$/);
  // The Chinese left-side silk radical uses three dots, not Japanese 糸's 小.
  const character=name&&/^u7cf8-(?:[gt]01|01)(?:@\d+)?$/.test(name)?'糹':name&&/^u96e8-03(?:-var-\d+)?(?:@\d+)?$/.test(name)?'@rain-top':name&&/^u2967f-01(?:@\d+)?$/.test(name)?'飠':match&&String.fromCodePoint(parseInt(match[1],16));
  if(character&&this.templates.has(character))this.records.push({character,primitives:primitives.filter(s=>s.a1_100!==0)});
  return primitives;
 }
}
function primitiveCode(s:Primitive){
 const [x,y]=end(s),dx=x-s.x1,dy=y-s.y1;
 if([3,4].includes(s.a1_100))return '5';
 if(dx>0&&Math.abs(dy)<dx*(dy<0?1.5:.45)&&s.a3_100!==8&&(dy<0||s.a2_100!==7))return s.a3_100===4?'5':'1';
 if(s.a2_100===7||s.a3_100===8)return '4';
 if([2,6,7,12].includes(s.a1_100)&&s.a3_100===7&&dx<0)return '3';
 if(s.a1_100===7&&dx>=-15||s.a3_100===5)return '5';
 if(dx<-Math.abs(dy)*.28&&dy>0)return '3';
 if(dx>Math.abs(dy)*.28&&dy>0)return '4';
 return '2';
}
function rawParts(items:{primitive:Primitive;index:number}[]){
 const result=items.map(({primitive,index})=>({index,code:primitiveCode(primitive),primitives:[primitive]} as Part));
 // A KAGE top-right corner is two font fragments but one writing stroke.
 for(let j=1;j<result.length;j++){
  const next=result[j].primitives[0];if(next.a2_100!==22)continue;
  const previous=result.slice(0,j).findLast(part=>{const p=end(part.primitives.at(-1)!);return Math.hypot(p[0]-next.x1,p[1]-next.y1)<3;});
  if(previous){previous.primitives.push(...result[j].primitives);previous.code='5';result.splice(j--,1);}
 }
 return result;
}
function connectedParts(parts:Part[],expected:string){
 const signature=(rows:Part[])=>rows.map(row=>row.code).join('');
 const matches=(rows:Part[])=>[...signature(rows)].sort().join('')===[...expected].sort().join('');
 if(matches(parts))return parts;
 const queue=[parts],seen=new Set<string>();
 // Some curved/bent strokes are also split into connected font fragments.
 // Only join actual endpoint neighbours, never disconnected strokes or templates.
 for(let at=0;at<queue.length&&at<256;at++){
  const current=queue[at];if(signature(current).length<=expected.length)continue;
  for(let i=0;i<current.length;i++)for(let j=0;j<current.length;j++){
   if(i===j)continue;
   const a=current[i],b=current[j];if(a.character||b.character)continue;
   const p=end(a.primitives.at(-1)!),q=b.primitives[0];if(Math.hypot(p[0]-q.x1,p[1]-q.y1)>8)continue;
   const rows=[...current.filter((_,index)=>index!==i&&index!==j),{index:Math.min(a.index,b.index),code:'5',primitives:[...a.primitives,...b.primitives]}].sort((a,b)=>a.index-b.index);
   const key=rows.map(row=>row.primitives.map(s=>s.x1+','+s.y1).join('/')).join('|');if(seen.has(key))continue;seen.add(key);
   if(matches(rows))return rows;if(queue.length<256)queue.push(rows);
  }
 }
 return null;
}
function median(s:Primitive):number[][]{
 const a=[s.x1,s.y1],b=[s.x2,s.y2],c=[s.x3,s.y3],d=[s.x4,s.y4];
 const curve=(points:number[][])=>Array.from({length:13},(_,i)=>{const t=i/12,u=1-t;return [0,1].map(axis=>points.length===3?u*u*points[0][axis]+2*u*t*points[1][axis]+t*t*points[2][axis]:u*u*u*points[0][axis]+3*u*u*t*points[1][axis]+3*u*t*t*points[2][axis]+t*t*t*points[3][axis]);});
 let points=s.a1_100===1?[a,b]:s.a1_100===2?curve([a,b,c]):s.a1_100===12?[...curve([a,b,c]),d]:s.a1_100===6?curve([a,b,c,d]):s.a1_100===7?[a,...curve([b,c,d])]:[3,4].includes(s.a1_100)?[a,b,c]:[];
 if(!points.length)throw Error('Unsupported KAGE primitive: '+s.a1_100);
 if(s.a3_100===4){const p=points.at(-1)!;points=[...points,[p[0]-7,p[1]-3]];}
 return points;
}
function bounds(points:number[][]){return {x:Math.min(...points.map(p=>p[0])),y:Math.min(...points.map(p=>p[1])),right:Math.max(...points.map(p=>p[0])),top:Math.max(...points.map(p=>p[1]))};}
function transform(template:StrokeData,primitives:Primitive[]):StrokeData{
 const original=bounds(template.medians.flat()),destination=bounds(primitives.flatMap(median).map(coordinate));
 const width=original.right-original.x,height=original.top-original.y,dw=destination.right-destination.x,dh=destination.top-destination.y;
 const sx=width<8||dw<8?dh/Math.max(height,1):dw/width,sy=height<8||dh<8?sx:dh/height;
 const point=(p:number[])=>[round((destination.x+destination.right)/2+(p[0]-(original.x+original.right)/2)*sx),round((destination.y+destination.top)/2+(p[1]-(original.y+original.top)/2)*sy)];
 // Source paths use absolute M/L/Q/C/Z coordinates, never arcs or relative commands.
 const strokes=template.strokes.map(path=>{if(/[a-km-pr-wy]/i.test(path.replace(/[MLQCZ]/g,'')))throw Error('Unsupported template path');let axis=0;return path.replace(/-?\d+(?:\.\d+)?/g,value=>{const p=axis++%2===0?[Number(value),original.y]:[original.x,Number(value)];return String(point(p)[(axis-1)%2]);});});
 return {strokes,medians:template.medians.map(points=>points.map(point))};
}
function outline(glyph:Glyph,primitives:Primitive[],all:Primitive[]):StrokeData{
 const drawers=glyph.kFont.getDrawers(all),strokes:string[]=[],medians:number[][][]=[];
 let path='';const points:number[][]=[];
 for(const primitive of primitives){
  const polygons=new Polygons();drawers[all.indexOf(primitive)](polygons);polygons.normalizeWinding();
  for(const polygon of polygons.array){const vertices=polygon.array.map(p=>coordinate([p.x,p.y]));if(vertices.length<3)throw Error('Empty contour');path+=vertices.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ')+'Z ';}
  points.push(...median(primitive).map(coordinate));
 }
 if(!path||points.length<2)throw Error('Empty stroke');
 strokes.push(path.trim());medians.push(points);return {strokes,medians};
}
function orderedBlocks(blocks:DrawnStroke[][],sequence:string):DrawnStroke[]|null{
 if(blocks.map(rows=>rows.map(row=>row.code).join('')).join('')===sequence)return blocks.flat();
 if(blocks.length>24)return null;
 const failed=new Set<string>();
 const visit=(offset:number,used:number):DrawnStroke[]|null=>{
  if(offset===sequence.length)return [];
  const key=offset+':'+used;if(failed.has(key)||failed.size>5000)return null;
  for(let index=0;index<blocks.length;index++){
   if(used&(1<<index))continue;const rows=blocks[index],code=rows.map(row=>row.code).join('');
   if(!sequence.startsWith(code,offset))continue;
   const rest=visit(offset+code.length,used|(1<<index));if(rest)return [...rows,...rest];
  }
  failed.add(key);return null;
 };
 return visit(0,0);
}
function convert(snapshot:Snapshot,root:string,sequence:string,templates:Map<string,Template>,diagnose:(message:string)=>void=()=>{},omit=new Set<string>(),components=new Set<string>()):StrokeData|null{
 const glyph=new Glyph(templates,snapshot.glyphs,root),raw=glyph.flatten(snapshot.glyphs[root]);
 if(raw.some(s=>s.a1_100===0&&[97,98,99].includes(s.a2_100))){diagnose('Unsupported font transform');return null;}
 const all=raw.filter(s=>s.a1_100!==0);
 if(all.some(s=>![1,2,3,4,6,7,12].includes(s.a1_100))){diagnose('Unsupported primitive');return null;}
 const taken=new Set<Primitive>(),parts:Part[]=[];
 for(const record of glyph.records.sort((a,b)=>b.primitives.length-a.primitives.length)){
  components.add(record.character);if(omit.has(record.character)||!record.primitives.length)continue;
  if(record.primitives.some(s=>taken.has(s)))continue;
  record.primitives.forEach(s=>taken.add(s));parts.push({index:all.indexOf(record.primitives[0]),code:templates.get(record.character)!.sequence,character:record.character,primitives:record.primitives});
 }
 parts.push(...rawParts(all.map((primitive,index)=>({primitive,index})).filter(row=>!taken.has(row.primitive))));parts.sort((a,b)=>a.index-b.index);
 const combined=connectedParts(parts,sequence);if(!combined){diagnose('Expected '+sequence+'; components '+parts.map(p=>(p.character||'_')+':'+p.code).join('/'));return null;}
 const blocks:DrawnStroke[][]=[],after:DrawnStroke[][]=[];
 for(const part of combined){
  const data=part.character?transform(templates.get(part.character)!.data,part.primitives):outline(glyph,part.primitives,all);
  const rows=data.strokes.map((path,i)=>({path,median:data.medians[i],code:part.code[i]}));
  // Closing enclosing forms comes after their contents, unlike font component order.
  if(part.character&&['囗','匚','匸'].includes(part.character)&&combined.length>1)after.push([rows.pop()!]);
  if(part.character&&['辶','廴','凵'].includes(part.character)&&combined.length>1)after.push(rows);else blocks.push(rows);
 }
 const strokes=[...blocks,...after].flat();
 if(strokes.length!==sequence.length||[...strokes.map(row=>row.code).join('')].sort().join('')!==[...sequence].sort().join(''))return null;
 // Stable matching retains the order of equal-category strokes within each component.
 const ordered=orderedBlocks([...blocks,...after],sequence)||[...sequence].map(code=>{const index=strokes.findIndex(row=>row.code===code);return strokes.splice(index,1)[0];});
 return {strokes:ordered.map(row=>row.path),medians:ordered.map(row=>row.median)};
}
export function supplementalGeometry(known:Map<string,StrokeData>,sequences:Map<string,{sequence:string}>){
 const snapshot=JSON.parse(fs.readFileSync('data/writing-glyphs.json','utf8')) as Snapshot;
 const templates=new Map([...known].flatMap(([character,data])=>{const sequence=sequences.get(character)?.sequence;return sequence?.length===data.strokes.length?[[character,{data,sequence}] as const]:[];}));
 const frost=known.get('霜');if(frost)templates.set('@rain-top',{sequence:'14524444',data:{strokes:frost.strokes.slice(0,8),medians:frost.medians.slice(0,8)}});
 const additions=new Map<string,{data:StrokeData;glyph:string}>(),pending=new Map(snapshot.targets.filter(c=>!known.has(c)).map(c=>[c,sequences.get(c)?.sequence]));
 const reasons=new Map<string,string>();
 for(let pass=0;pass<8;pass++){
  let count=0;
  for(const [character,sequence]of pending){
   if(!sequence)continue;const base='u'+character.codePointAt(0)!.toString(16).padStart(4,'0');
   for(const suffix of ['-g','-t','','-j','-h']){
    const root=base+suffix;if(!snapshot.glyphs[root])continue;
    try{const components=new Set<string>(),diagnose=(message:string)=>reasons.set(character,root+' '+message);
     let data=convert(snapshot,root,sequence,templates,diagnose,new Set(),components);
     // A positional component can use a different stroke shape from its full character.
     // Fall back to the actual positioned font fragments instead of relabelling a template.
     if(!data)data=convert(snapshot,root,sequence,new Map(),diagnose);
     if(!data)for(const component of components){data=convert(snapshot,root,sequence,templates,diagnose,new Set([component]));if(data)break;}
     if(!data)continue;
     if(data.medians.some(points=>points.length<2||points.some(p=>p.some(n=>!Number.isFinite(n)))))continue;
     additions.set(character,{data:{character,...data},glyph:root});templates.set(character,{data,sequence});pending.delete(character);count++;break;
    }catch(error){reasons.set(character,root+' '+(error instanceof Error?error.message:'Conversion failed'));}
   }
  }
  if(!count)break;
 }
 return {additions,pending:[...pending.keys()],reasons:Object.fromEntries([...reasons].filter(([character])=>pending.has(character))),provenance:snapshot.provenance};
}
