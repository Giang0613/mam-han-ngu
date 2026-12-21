import fs from 'node:fs';
import path from 'node:path';

const filename=(name:string)=>{
 if(!/^[a-z0-9.-]+\.json$/i.test(name))throw new Error('Invalid content filename');
 return path.join(process.cwd(),'data',name);
};
export const hasPublicData=(name:string)=>fs.existsSync(filename(name));
export const publicDataStamp=(name:string)=>fs.statSync(filename(name)).mtimeMs;
export const readPublicJson=<T,>(name:string):T=>JSON.parse(fs.readFileSync(filename(name),'utf8')) as T;
