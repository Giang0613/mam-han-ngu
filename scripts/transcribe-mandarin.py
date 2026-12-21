"""Private, short microphone transcription. No network/model downloads or audio retention."""
import os,sys,json,subprocess,wave
os.environ['HF_HUB_OFFLINE']='1';os.environ['HF_HUB_DISABLE_TELEMETRY']='1'
from pathlib import Path
tools=Path(os.environ.get('SHADOWING_TOOLS_ROOT') or Path.cwd()/'.cache/shadowing-tools');sys.path.insert(0,str(tools))
sys.stdout.reconfigure(encoding='utf-8')
try:
 import imageio_ffmpeg,numpy as np
 from faster_whisper import WhisperModel
 source=Path(sys.argv[1]);wav=source.with_suffix('.wav')
 subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file,pipe','-format_whitelist','wav,matroska,webm,mov,ogg','-i',str(source),'-t','31','-vn','-ar','16000','-ac','1',str(wav)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True,timeout=12)
 with wave.open(str(wav),'rb') as reader:
  duration=reader.getnframes()/reader.getframerate()
  if duration>30.5:raise ValueError('tooLong')
  samples=np.frombuffer(reader.readframes(reader.getnframes()),dtype=np.int16).astype(np.float32)/32768
 if duration<.25 or not len(samples) or np.sqrt(np.mean(samples*samples))<.001:raise ValueError('noSpeech')
 model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(tools/'models'),local_files_only=True)
 # This is an explicitly Mandarin exercise. Auto language detection on a short
 # learner utterance can reject valid Chinese as another language.
 segments,_=model.transcribe(samples,language='zh',beam_size=5,vad_filter=True,condition_on_previous_text=False,hallucination_silence_threshold=2)
 accepted=[segment.text.strip() for segment in segments if segment.no_speech_prob<.6 and segment.avg_logprob>-1.2]
 text=''.join(accepted).strip()
 if not text or len(text)>1200 or not any('\u3400'<=c<='\u9fff' for c in text):raise ValueError('noSpeech')
 print(json.dumps({'text':text,'language':'zh'},ensure_ascii=False))
except Exception as error:
 code=str(error) if isinstance(error,ValueError) and str(error) in ['noSpeech','tooLong'] else 'unavailable'
 print(json.dumps({'error':code}));sys.exit(1)
