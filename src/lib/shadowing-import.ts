export type VideoSource={provider:'youtube'|'bilibili'|'vimeo'|'file';videoId:string;url:string};
export type ImportStage='queued'|'metadata'|'downloading'|'transcribing'|'translating'|'ready'|'failed'|'cancelled';
export type ImportJob={id:string;source:VideoSource;stage:ImportStage;progress:number;title:string;createdAt:string;updatedAt:string;error?:string;cueCount?:number;duration?:number};
export const importStages:Record<ImportStage,string>={queued:'Đang chờ xử lý',metadata:'Đang đọc thông tin video',downloading:'Đang lấy âm thanh',transcribing:'Đang nhận dạng tiếng Trung',translating:'Đang thêm pinyin và bản dịch',ready:'Sẵn sàng luyện tập',failed:'Chưa tạo được phụ đề',cancelled:'Đã hủy'};
export const importErrors:Record<string,string>={restricted:'Nguồn video đang giới hạn truy cập từ máy này. Hãy thử YouTube hoặc link khác.',invalidUrl:'Dán link YouTube, Bilibili, Vimeo hoặc tệp MP4/WebM công khai.',unavailable:'Video không công khai, bị giới hạn hoặc nguồn chưa cho phép xử lý.',tooLong:'Video cần dài từ 5 giây đến 20 phút.',tooLarge:'Video quá lớn. Hãy chọn video ngắn hơn.',noChinese:'Không nhận được lời thoại tiếng Trung rõ ràng trong video này.',network:'Không kết nối được nguồn video. Hãy thử lại sau.',runtime:'Bộ xử lý phụ đề trên máy chưa sẵn sàng.',busy:'Máy đang xử lý nhiều video. Hãy thử lại sau.',restarted:'Máy chủ đã khởi động lại. Hãy tạo lại bài luyện.',timeout:'Xử lý quá lâu. Hãy thử một video ngắn hơn.',failed:'Chưa xử lý được video này. Hãy thử link khác.'};
export function parseVideoSource(raw:string):VideoSource|null{
 if(typeof raw!=='string'||raw.length>2048||/[\x00-\x20\\]/.test(raw.trim()))return null;
 let url:URL;try{url=new URL(raw.includes('://')?raw.trim():'https://'+raw.trim());}catch{return null;}
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return null;
 const host=url.hostname.toLowerCase();let id='';
 if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(host)){
  id=host==='youtu.be'?url.pathname.slice(1):url.pathname==='/watch'?url.searchParams.get('v')||'':/^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1]||'';
  return /^[\w-]{11}$/.test(id)?{provider:'youtube',videoId:id,url:`https://www.youtube.com/watch?v=${id}`}:null;
 }
 if(['www.bilibili.com','bilibili.com','m.bilibili.com'].includes(host)){
  id=/^\/video\/(BV[\w]{10}|av\d{1,14})\/?$/.exec(url.pathname)?.[1]||'';
  return id?{provider:'bilibili',videoId:id,url:`https://www.bilibili.com/video/${id}/`}:null;
 }
 if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)){
  id=/^\/(?:video\/)?(\d{4,14})\/?$/.exec(url.pathname)?.[1]||'';
  return id?{provider:'vimeo',videoId:id,url:`https://vimeo.com/${id}`}:null;
 }
 if(url.protocol==='https:'&&/\.(?:mp4|webm)$/i.test(url.pathname)&&/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host)&&!host.endsWith('.local')&&!host.endsWith('.localhost'))return {provider:'file',videoId:'direct',url:url.href};
 return null;
}
