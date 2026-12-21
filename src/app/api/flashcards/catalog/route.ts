import {sqlite} from '@/db';
import {flashcardFilters,flashcardCatalog,flashcardDeck} from '@/lib/flashcards-server';
import {localizedJson} from '@/lib/i18n/http';
import {StudyError} from '@/lib/server/study-error';
import {reservePublicUsage} from '@/lib/server/study-guards';

export const runtime='nodejs';
export async function GET(req:Request){
 const parsed=flashcardFilters.safeParse(Object.fromEntries(new URL(req.url).searchParams));
 if(!parsed.success)return localizedJson({error:'Bộ lọc flashcards chưa hợp lệ.'},400);
 try{
  reservePublicUsage(sqlite,req,'catalog');
  const {mode,level,topic,offset,seed}=parsed.data;
  const selected=level==='all'?undefined:Number(level);
  if(topic&&!flashcardCatalog().topics.some(t=>t.id===topic))return localizedJson({error:'Chủ đề flashcards không tồn tại.'},400);
  return await localizedJson(mode==='catalog'?flashcardCatalog(selected):flashcardDeck({level:selected,topic,offset,seed}));
 }catch(error){
  if(error instanceof StudyError)return localizedJson({error:error.message},error.status);
  return localizedJson({error:'Chưa tải được flashcards. Hãy thử lại.'},503);
 }
}
