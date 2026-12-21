import {Localize} from '@/components/i18n/LocaleProvider';
import {PracticePage} from '@/components/study/Practice';
export default async function Page({searchParams}:{searchParams:Promise<{char?:string;mode?:string}>}){
 const query=await searchParams,char=query.char&&[...query.char].find(c=>/\p{Script=Han}/u.test(c)),character=char||'你';
 return <Localize>{<PracticePage character={character} mode={query.mode==='speaking'?'speaking':'writing'}/>}</Localize>;
}
