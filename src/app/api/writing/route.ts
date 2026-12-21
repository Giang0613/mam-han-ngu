import {sqlite} from '@/db';
import {reservePublicUsage} from '@/lib/server/study-guards';
import {StudyError} from '@/lib/server/study-error';
import {localizedJson} from '@/lib/i18n/http';
import {writingDetail,searchWriting} from '@/lib/writing-server';
export const runtime='nodejs';
export async function GET(request:Request){
 const params=new URL(request.url).searchParams;
 if(['character','level','strokes','page','q','form'].some(key=>params.getAll(key).length>1))return localizedJson({error:'Bộ lọc luyện viết chưa hợp lệ.'},400);
 const character=params.get('character');
 if(character!==null&&!/^\p{Script=Han}$/u.test(character))return localizedJson({error:'Hãy chọn một chữ Hán.'},400);
 const level=params.get('level')||'0',strokes=params.get('strokes')||'0',page=params.get('page')||'0',q=(params.get('q')||'').trim(),form=params.get('form');
 if(!/^(?:0|[1-6]|79|99)$/.test(level)||!['0','1','6','11','16'].includes(strokes)||!/^\d{1,3}$/.test(page)||q.length>80||(form!==null&&form!=='simplified'))return localizedJson({error:'Bộ lọc luyện viết chưa hợp lệ.'},400);
 try{
  reservePublicUsage(sqlite,request,'catalog');
  if(character!==null){const detail=await writingDetail(character);return detail?await localizedJson(detail):localizedJson({error:'Chữ này chưa có trong kho luyện viết.'},404);}
  return await localizedJson(await searchWriting(q,Number(level),Number(strokes),Number(page)));
 }catch(error){if(error instanceof StudyError)return localizedJson({error:error.message},error.status);return localizedJson({error:'Chưa tải được kho luyện viết. Hãy thử lại.'},503);}
}
