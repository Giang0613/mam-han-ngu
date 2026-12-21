import {getProfile,readBody,handleError,StudyError} from '@/lib/study-server';
import {checkOrigin} from '@/lib/server/study-guards';
import {readImport,cancelImport,restoreImport} from '@/lib/server/shadowing-imports';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){try{
 checkOrigin(req);const profile=await getProfile(),{id}=await params,job=await readImport(profile,id);if(!job)throw new StudyError(404,'Không tìm thấy video của bạn.');return Response.json({job},{headers});
}catch(error){return handleError(error);}}
export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){try{
 const profile=await getProfile(),body=await readBody(req,200);if(!body||body.action!=='restore'||Object.keys(body).length!==1)throw new StudyError(400,'Dữ liệu không hợp lệ.');const {id}=await params,job=await restoreImport(profile,id);if(!job)throw new StudyError(404,'Không tìm thấy video của bạn.');return Response.json({job},{headers});
}catch(error){return handleError(error);}}
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){try{
 checkOrigin(req);const profile=await getProfile(),{id}=await params,job=await cancelImport(profile,id);if(!job)throw new StudyError(404,'Không tìm thấy video của bạn.');return Response.json({job},{headers});
}catch(error){return handleError(error);}}
