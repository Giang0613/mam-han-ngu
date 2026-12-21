import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const pub=new Set(),priv=new Set(),isVi=s=>/[đĐăĂâÂêÊôÔơƠưƯ\u1ea0-\u1ef9]/u.test(s);
function add(value,set){if(typeof value==='string'&&value.length<2400&&isVi(value))set.add(value.replace(/\s+/g,' ').trim());else if(Array.isArray(value))value.forEach(x=>add(x,set));else if(value&&typeof value==='object')Object.values(value).forEach(x=>add(x,set));}
const inventory=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));add(inventory,pub);
function walk(dir,set,code=false){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 const f=path.join(dir,e.name);if(e.isDirectory()){if(e.name!=='i18n')walk(f,set,code);continue;}
 if(code&&/\.tsx?$/.test(f)){
  const destination=set;
  const source=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
  function visit(n){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))add(n.text,destination);if(ts.isTemplateExpression(n)){let s=n.head.text;n.templateSpans.forEach((p,i)=>s+=`{${i}}`+p.literal.text);add(s,destination);}ts.forEachChild(n,visit);}visit(source);
 }else if(f.endsWith('.json')){const restricted=/vocabulary-summary/.test(f);add(JSON.parse(fs.readFileSync(f,'utf8')),restricted?priv:set);}
}}
walk('src',pub,true);
for(const f of ['data/hsk-vocabulary-lessons.json','data/hsk-vocabulary-sources.json'])add(JSON.parse(fs.readFileSync(f,'utf8')),priv);
const vocabulary=JSON.parse(fs.readFileSync('data/hsk-vocabulary.json','utf8'));for(const w of vocabulary)add(w,priv);
fs.mkdirSync('.cache/i18n',{recursive:true});fs.writeFileSync('.cache/i18n/public-texts.json',JSON.stringify([...pub]));fs.writeFileSync('.cache/i18n/private-texts.json',JSON.stringify([...priv].filter(s=>!pub.has(s))));
console.log({public:pub.size,private:priv.size});
