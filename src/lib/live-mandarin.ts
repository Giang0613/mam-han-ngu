// Interim browser text is a preview. The recorded-audio recognizer supplies a
// second reading after Stop; neither reading is a pronunciation score.
type SpeechResult={isFinal:boolean;[index:number]:{transcript:string}};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;maxAlternatives:number;onresult:((event:{results:{length:number;[index:number]:SpeechResult}})=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void;abort:()=>void};
type RecognitionWindow={SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
export type LiveSpeechStatus='listening'|'unavailable'|'failed'|'stopped';
export function startLiveMandarin(onText:(text:string)=>void,onStatus:(status:LiveSpeechStatus)=>void,scope:RecognitionWindow=window as RecognitionWindow){
 const Ctor=scope.SpeechRecognition||scope.webkitSpeechRecognition;
 let current:Recognition|null=null,active=true,prefix='',finalText='',restarts=0,retry:ReturnType<typeof setTimeout>|undefined,deadline:ReturnType<typeof setTimeout>|undefined;
 function stop(){active=false;clearTimeout(retry);clearTimeout(deadline);const recognizer=current;current=null;if(recognizer){recognizer.onresult=null;recognizer.onerror=null;recognizer.onend=null;try{recognizer.abort();}catch{}}}
 function begin(){
  if(!active||!Ctor)return;
  try{const recognizer=new Ctor();current=recognizer;recognizer.lang='zh-CN';recognizer.continuous=true;recognizer.interimResults=true;recognizer.maxAlternatives=1;
   recognizer.onresult=event=>{if(!active||current!==recognizer)return;let text=prefix,confirmed=prefix;for(let i=0;i<event.results.length;i++){const result=event.results[i],part=result[0]?.transcript||'';text+=part;if(result.isFinal)confirmed+=part;}finalText=confirmed.slice(0,1200);onText(text.slice(0,1200));};
   recognizer.onerror=event=>{if(!active||current!==recognizer)return;if(event.error!=='no-speech'){stop();onStatus('failed');}};
   recognizer.onend=()=>{if(!active||current!==recognizer)return;recognizer.onresult=null;recognizer.onerror=null;recognizer.onend=null;current=null;if(restarts++<2){prefix=finalText;retry=setTimeout(begin,250);}else{stop();onStatus('failed');}};
   recognizer.start();onStatus('listening');
  }catch{stop();onStatus('failed');}
 }
 if(Ctor){deadline=setTimeout(()=>{stop();onStatus('stopped');},30000);begin();}else{stop();onStatus('unavailable');}
 return {stop};
}
