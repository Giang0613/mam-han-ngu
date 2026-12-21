'use client';
import {useEffect,useRef,useState} from 'react';
import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import {conversationLevels,filterConversations,scenarios} from '@/lib/conversation-scenarios';
import {SearchInput} from './common';

export function ConversationCatalog({selected,onSelect}:{selected:string;onSelect:(id:string)=>void}){
 const {locale,t}=useLocale(),[query,setQuery]=useState(''),[level,setLevel]=useState('');
 const visible=filterConversations(query,level,locale),list=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(list.current)list.current.scrollTop=0;},[query,level,locale]);
 return <Localize><aside className="conversation-catalog">
  <div className="conversation-filters">
   <SearchInput value={query} onChange={setQuery} placeholder="Tìm tình huống…" label="Tìm hội thoại"/>
   <label className="conversation-stage"><span>Chặng luyện tập</span><select aria-label="Lọc hội thoại theo chặng" value={level} onChange={event=>setLevel(event.target.value)}>
    <option value="">Tất cả các chặng</option>{conversationLevels.map(item=><option key={item} value={item}>{t('Chặng')} {item}</option>)}
   </select></label>
   <p className="conversation-count" role="status">{t('Tình huống')}: {visible.length} / {scenarios.length}</p>
  </div>
  <div className="scenario-list" ref={list}>{visible.map(item=><button type="button" className={'scenario-card '+(selected===item.id?'active':'')} aria-pressed={selected===item.id} key={item.id} onClick={()=>onSelect(item.id)}>
   <span lang="zh-Hans" translate="no">{item.icon}</span><span><strong>{locale==='en'?item.titleEn:item.title}</strong><small>{t('Chặng')} {item.level} · {locale==='en'?item.placeEn:item.place} · {item.turns.length} {t('lượt')}</small></span>
  </button>)}{!visible.length&&<p className="conversation-empty">Không tìm thấy tình huống. Thử từ khóa khác.</p>}</div>
  <p className="content-note">Luyện theo mẫu dùng gợi ý có sẵn để diễn tập. Gia sư AI cần dịch vụ được cấu hình và kết nối mạng.</p>
  <p className="content-note">Nội dung luyện tập do AI hỗ trợ soạn, chưa được giáo viên duyệt.</p>
 </aside></Localize>;
}
