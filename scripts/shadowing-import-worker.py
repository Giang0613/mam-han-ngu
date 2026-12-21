"""Bounded, local Mandarin subtitle preparation for one authenticated import job.
Protocol stdout contains stage/progress codes only. Private content stays in its job.
"""
import sys,os,json,re,time,wave,subprocess,urllib.request,importlib.util,shutil
from pathlib import Path
project=Path.cwd();tools=Path(os.environ.get('SHADOWING_TOOLS_ROOT') or project/'.cache/shadowing-tools')
sys.path.insert(0,str(tools));sys.stdout.reconfigure(encoding='utf-8')
spec=importlib.util.spec_from_file_location('import_network',Path(__file__).with_name('shadowing-import-network.py'));network=importlib.util.module_from_spec(spec);spec.loader.exec_module(network)
MAX_BYTES=100*1024*1024
MEDIA_FORMATS='mov,matroska,webm,flv,ogg,mp3,wav,aac'
class ImportFailure(Exception):pass
def event(stage,progress,**more):print(json.dumps({'stage':stage,'progress':progress,**more}),flush=True)
def check_cancel():
 if (job/'cancel').exists():raise ImportFailure('cancelled')
def command(args,timeout=90):
 check_cancel();process=subprocess.Popen(args,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);started=time.monotonic()
 try:
  while process.poll() is None:
   check_cancel()
   if time.monotonic()-started>timeout:raise ImportFailure('timeout')
   time.sleep(.15)
  if process.returncode:raise ImportFailure('failed')
 finally:
  if process.poll() is None:process.kill();process.wait()
def clean(text):return re.sub(r'\s+',' ',re.sub(r'<[^>]*>','',text)).strip()
def short_words(segments,duration):
 cues=[];words=[]
 def flush():
  if not words:return
  text=''.join(w.word for w in words).strip();start=words[0].start;end=min(duration,words[-1].end+.08)
  if re.search('[\u3400-\u9fff]',text) and end-start>=.15:cues.append({'start':round(start,3),'end':round(end,3),'zh':text})
  words.clear()
 for segment in segments:
  check_cancel();event('transcribing',min(78,30+int(segment.end/duration*48)))
  for word in segment.words or []:
   if word.end<=word.start:continue
   if words and (word.start-words[-1].end>.9 or word.end-words[0].start>7 or len(''.join(w.word for w in words))>34):flush()
   words.append(word)
   if re.search('[。！？!?；;]$',word.word):flush()
 flush();return cues
def captions(info):
 tracks=info.get('subtitles',{})
 choices=[(k,v) for k,v in tracks.items() if k.lower().startswith(('zh','cmn'))]
 if not choices:choices=[(k,v) for k,v in info.get('automatic_captions',{}).items() if k.lower().startswith(('zh','cmn')) and not any('tlang=' in t.get('url','') for t in v)]
 for language,versions in choices:
  selected=next((v for v in versions if v['ext']=='json3'),None)
  if not selected:continue
  check_cancel();network.check_url(selected['url'])
  opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
  try:
   with opener.open(urllib.request.Request(selected['url'],headers={'User-Agent':'Mozilla/5.0'}),timeout=20) as response:
    raw=response.read(2*1024*1024+1)
    if len(raw)>2*1024*1024:raise ImportFailure('tooLarge')
   data=json.loads(raw);rows=[]
   for value in data.get('events',[]):
    text=clean(''.join(s.get('utf8','') for s in value.get('segs',[])))
    if re.search('[\u3400-\u9fff]',text):rows.append({'start':value['tStartMs']/1000,'end':(value['tStartMs']+value.get('dDurationMs',2000))/1000,'zh':text})
   if rows:return rows
  except ImportFailure:raise
  except Exception:continue # An unavailable caption track falls back to actual audio.
 return []
def normalize(cues,duration):
 cues=sorted(cues,key=lambda c:c['start']);result=[]
 for i,cue in enumerate(cues):
  start=max(0,float(cue['start']));end=min(duration,float(cue['end']),float(cues[i+1]['start']) if i+1<len(cues) else duration);text=clean(cue['zh'])
  if end-start>=.15 and 0<len(text)<=1200:result.append({'start':round(start,3),'end':round(end,3),'zh':text})
 if not result or len(result)>2000:raise ImportFailure('noChinese')
 return result
def bilibili_public(dl,url):
 # Ordinary public view/playback endpoints; never request cookies or premium qualities.
 ident=urllib.parse.urlsplit(url).path.strip('/').split('/')[-1];key='bvid' if ident.startswith('BV') else 'aid';value=ident if key=='bvid' else ident[2:]
 def read(address):
  with dl.urlopen(address) as response:
   raw=response.read(2*1024*1024+1)
   if len(raw)>2*1024*1024:raise ImportFailure('tooLarge')
  result=json.loads(raw)
  if result.get('code')!=0:raise ImportFailure('unavailable')
  return result['data']
 data=read('https://api.bilibili.com/x/web-interface/view?'+key+'='+value)
 if data.get('state')!=0 or len(data.get('pages',[]))!=1 or data.get('rights',{}).get('pay') or data.get('rights',{}).get('is_upower_exclusive'):raise ImportFailure('unavailable')
 playback=read('https://api.bilibili.com/x/player/playurl?bvid='+data['bvid']+'&cid='+str(data['cid'])+'&qn=16&fnval=0&fourk=0')
 if playback.get('is_preview') or playback.get('need_login') or len(playback.get('durl',[]))!=1:raise ImportFailure('unavailable')
 stream=playback['durl'][0];network.check_url(stream['url'])
 return {'id':data['bvid'],'title':data['title'],'uploader':data.get('owner',{}).get('name',''),'duration':data['duration'],'availability':'public','webpage_url':url,'extractor':'BiliBili','extractor_key':'BiliBili','formats':[{'format_id':'public-360','url':stream['url'],'ext':'flv','protocol':'https','vcodec':'h264','acodec':'aac','height':360,'filesize':stream.get('size'),'http_headers':{'Referer':url,'User-Agent':'Mozilla/5.0'}}]}
def meanings(cues):
 import ctranslate2,sentencepiece as sp
 zroot=Path(os.environ.get('SHADOWING_ZHVI_ROOT') or project/'.cache/hsk1-translator');eroot=Path(os.environ.get('SHADOWING_VIEN_ROOT') or project/'.cache/i18n/ct2')
 z=ctranslate2.Translator(str(zroot/'ct2'),device='cpu',compute_type='int8',intra_threads=2);e=ctranslate2.Translator(str(eroot),device='cpu',compute_type='int8',intra_threads=2)
 zsrc=sp.SentencePieceProcessor(model_file=str(zroot/'source.spm'));vtgt=sp.SentencePieceProcessor(model_file=str(zroot/'target.spm'));vsrc=sp.SentencePieceProcessor(model_file=str(eroot/'source.spm'));etgt=sp.SentencePieceProcessor(model_file=str(eroot/'target.spm'))
 # Repeated dialogue keeps every time range, but each exact phrase is translated once.
 texts=list(dict.fromkeys(cue['zh'] for cue in cues));meanings_by_text={};english={}
 for offset in range(0,len(texts),16):
  check_cancel();batch=texts[offset:offset+16];event('translating',80+int(offset/len(texts)*18))
  vi=[vtgt.decode(r.hypotheses[0]).strip() for r in z.translate_batch([zsrc.encode(text,out_type=str) for text in batch],beam_size=3,max_decoding_length=192,max_input_length=384)]
  missing=list(dict.fromkeys(text for text in vi if text not in english))
  translated=[etgt.decode(r.hypotheses[0]).strip() for r in e.translate_batch([vsrc.encode(text,out_type=str)+['</s>'] for text in missing],beam_size=2,max_decoding_length=192,max_input_length=384)] if missing else []
  english.update(zip(missing,translated))
  for text,v in zip(batch,vi):
   if not v or not english.get(v):raise ImportFailure('failed')
   meanings_by_text[text]=(v,english[v])
 for cue in cues:cue['vi'],cue['en']=meanings_by_text[cue['zh']]
def direct_media(url,work):
 network.check_url(url);source=work/('source-video'+Path(urllib.parse.urlsplit(url).path).suffix.lower());opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
 event('downloading',15);size=0;last=0
 with opener.open(urllib.request.Request(url,headers={'User-Agent':'MandarinSprout/0.1'}),timeout=15) as response,source.open('wb') as output:
  total=response.headers.get('Content-Length','')
  if total.isdigit() and int(total)>MAX_BYTES:raise ImportFailure('tooLarge')
  if 'text/html' in response.headers.get('Content-Type',''):raise ImportFailure('unavailable')
  while True:
   check_cancel();chunk=response.read(64*1024)
   if not chunk:break
   size+=len(chunk)
   if size>MAX_BYTES:raise ImportFailure('tooLarge')
   output.write(chunk)
   if time.monotonic()-last>.8:event('downloading',15+int(min(.99,size/max(1,int(total) if total.isdigit() else MAX_BYTES))*12));last=time.monotonic()
 return source,probe_media(source)
def probe_media(source):
 ffprobe=os.environ.get('SHADOWING_FFPROBE') or (str(tools/'node/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe') if os.name=='nt' else shutil.which('ffprobe'))
 if not ffprobe or not Path(ffprobe).exists():raise ImportFailure('runtime')
 probe=subprocess.run([ffprobe,'-v','error','-protocol_whitelist','file,pipe','-format_whitelist',MEDIA_FORMATS,'-show_entries','format=duration:stream=codec_type','-of','json',str(source)],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=20,check=True)
 if len(probe.stdout)>64*1024:raise ImportFailure('unavailable')
 metadata=json.loads(probe.stdout);types={stream.get('codec_type') for stream in metadata.get('streams',[])}
 if not {'video','audio'}<=types:raise ImportFailure('unavailable')
 duration=float(metadata['format']['duration'])
 return duration
def main():
 global job
 if len(sys.argv)!=3:raise ImportFailure('failed')
 job=Path(sys.argv[1]).resolve();raw=sys.argv[2];parsed=urllib.parse.urlsplit(raw);direct=bool(re.search(r'\.(?:mp4|webm)$',parsed.path,re.I))
 if direct:network.EXTRA_HOST=parsed.hostname
 url=network.check_url(raw);work=job/'work';work.mkdir(exist_ok=True)
 import yt_dlp,imageio_ffmpeg
 from yt_dlp.networking._urllib import UrllibRH
 network.install()
 class SafeYDL(yt_dlp.YoutubeDL):
  def urlopen(self,request):
   check_cancel();network.check_url(request if isinstance(request,str) else request.url if hasattr(request,'url') else request.full_url)
   return super().urlopen(request)
 class Quiet:
  def debug(self,*args):pass
  def warning(self,*args):pass
  def error(self,*args):pass
 last=0
 def progress(value):
  nonlocal last
  check_cancel();downloaded=value.get('downloaded_bytes',0)
  if downloaded>MAX_BYTES:raise ImportFailure('tooLarge')
  now=time.monotonic()
  if now-last>.7:event('downloading',15+int(min(.99,downloaded/max(1,value.get('total_bytes') or value.get('total_bytes_estimate') or MAX_BYTES))*12));last=now
 options={'quiet':True,'logger':Quiet(),'noplaylist':True,'skip_download':True,'socket_timeout':15,'retries':1,'fragment_retries':0,'max_filesize':MAX_BYTES,'progress_hooks':[progress],'proxy':'','js_runtimes':{'node':{}},'ffmpeg_location':imageio_ffmpeg.get_ffmpeg_exe(),'cachedir':False,'ignore_no_formats_error':True}
 event('metadata',5)
 with SafeYDL(options) as dl:
  dl._request_director=dl.build_request_director([UrllibRH])
  direct_file=None
  if direct:
   direct_file,duration=direct_media(url,work);info={'id':'direct','title':urllib.parse.unquote(Path(parsed.path).name)[:300],'uploader':parsed.hostname,'duration':duration,'availability':'public','formats':[{'format_id':'direct','url':url,'ext':direct_file.suffix[1:],'protocol':'https','vcodec':'unknown','acodec':'unknown','height':480}]}
  else:
   try:info=dl.extract_info(url,download=False)
   except yt_dlp.utils.DownloadError:
    if urllib.parse.urlsplit(url).hostname in ['www.bilibili.com','bilibili.com']:info=bilibili_public(dl,url)
    else:raise
  if not info or info.get('_type') in ['playlist','multi_video'] or info.get('is_live') or info.get('availability') not in [None,'public','unlisted'] or info.get('age_limit',0)>0:raise ImportFailure('unavailable')
  duration=info.get('duration')
  if not isinstance(duration,(int,float)) or not 5<=duration<=1200:raise ImportFailure('tooLong')
  event('metadata',10,title=clean(info.get('title') or 'Video')[:300],duration=duration);check_cancel()
  is_youtube='youtube.com' in urllib.parse.urlsplit(url).hostname
  rows=captions(info);method='publisher' if rows else 'asr'
  formats=[f for f in info.get('formats',[]) if f.get('protocol') in ['https','http'] and not f.get('has_drm') and f.get('url') and (f.get('filesize') or 0)<=MAX_BYTES]
  def download(selected,name):
   if direct_file:return direct_file
   network.check_url(selected['url']);target=work/(name+'.'+re.sub('[^a-z0-9]','',selected.get('ext','mp4')))
   dl.params.update(skip_download=False,outtmpl={'default':str(target)},format=selected['format_id'])
   record={**info,**selected}
   for key in ['requested_formats','requested_downloads','entries','filepath']:record.pop(key,None)
   dl.process_info(record)
   if not target.exists() or target.stat().st_size>MAX_BYTES:raise ImportFailure('tooLarge')
   return target
  audio=None;video=None
  if not is_youtube:
   choices=[f for f in formats if f.get('vcodec') not in [None,'none'] and (f.get('height') or 0)<=720]
   if not choices:raise ImportFailure('unavailable')
   choices.sort(key=lambda f:(f.get('acodec') not in [None,'none'],-abs((f.get('height') or 0)-480),f.get('tbr') or 0));selected=choices[-1];video=download(selected,'source-video')
   if selected.get('acodec') not in [None,'none']:audio=video
  if not rows or (not is_youtube and audio is None):
   choices=[f for f in formats if f.get('acodec') not in [None,'none']]
   if not choices:raise ImportFailure('unavailable')
   if audio is None:
    choices.sort(key=lambda f:(f.get('vcodec')=='none',f.get('abr') or f.get('tbr') or 0));audio=download(choices[-1],'source-audio')
  ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
  if not is_youtube:
   args=[ffmpeg,'-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file,pipe','-format_whitelist',MEDIA_FORMATS,'-i',str(video)]
   if audio!=video:args+=['-protocol_whitelist','file,pipe','-format_whitelist',MEDIA_FORMATS,'-i',str(audio),'-map','0:v:0','-map','1:a:0']
   args+=['-c:v','libx264','-preset','veryfast','-crf','25','-c:a','aac','-movflags','+faststart','-fs',str(MAX_BYTES),str(job/'video.mp4')];command(args,180)
   if (job/'video.mp4').stat().st_size>=MAX_BYTES-1024*1024:raise ImportFailure('tooLarge')
  if not rows:
   event('transcribing',30);wav=work/'speech.wav';command([ffmpeg,'-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file,pipe','-format_whitelist',MEDIA_FORMATS,'-i',str(audio),'-vn','-ar','16000','-ac','1',str(wav)])
   import numpy as np
   from faster_whisper import WhisperModel
   with wave.open(str(wav),'rb') as reader:samples=np.frombuffer(reader.readframes(reader.getnframes()),dtype=np.int16).astype(np.float32)/32768
   model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(tools/'models'),local_files_only=True)
   segments,language=model.transcribe(samples,beam_size=3,vad_filter=True,word_timestamps=True,condition_on_previous_text=False,hallucination_silence_threshold=2)
   if language.language!='zh' or language.language_probability<.35:raise ImportFailure('noChinese')
   rows=short_words(segments,duration)
  cues=normalize(rows,duration);meanings(cues);check_cancel()
  result={'title':clean(info.get('title') or 'Video')[:300],'author':clean(info.get('uploader') or info.get('channel') or '')[:200],'duration':duration,'method':method,'cues':cues}
  (job/'output.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':
 try:main()
 except Exception as error:
  code='restricted' if getattr(error,'status',getattr(error,'code',None)) in (403,412,429) else str(error) if isinstance(error,ImportFailure) else 'runtime' if isinstance(error,(ImportError,FileNotFoundError)) else 'network' if isinstance(error,(network.NetworkBlocked,TimeoutError,OSError)) else 'unavailable'
  print(json.dumps({'error':code}),flush=True);sys.exit(1)
