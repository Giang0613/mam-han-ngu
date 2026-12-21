import {z} from 'zod';
import {sqlite} from '@/db';
import {getProfile,readBody,handleError,StudyError} from '@/lib/study-server';
import {checkOrigin,reserveShadowingImport} from '@/lib/server/study-guards';
import {createImport,listImports,importRuntimeReady} from '@/lib/server/shadowing-imports';
export const runtime='nodejs';
const schema=z.object({url:z.string().trim().min(1).max(2048)}).strict();
const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};
export async function GET(req:Request){try{checkOrigin(req);const profile=await getProfile();return Response.json({available:importRuntimeReady(),jobs:await listImports(profile)},{headers});}catch(error){return handleError(error);}}
export async function POST(req:Request){try{
 const profile=await getProfile(),data=schema.safeParse(await readBody(req,2400));if(!data.success)throw new StudyError(400,'Dán link YouTube, Bilibili, Vimeo hoặc tệp MP4/WebM công khai.');
 const job=await createImport(profile,data.data.url,()=>reserveShadowingImport(sqlite,profile));
 return Response.json({job},{status:job.stage==='ready'?200:202,headers});
}catch(error){return handleError(error);}}
