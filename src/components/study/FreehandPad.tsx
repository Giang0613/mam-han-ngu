'use client';
import {useEffect,useRef,type PointerEvent} from 'react';

// A reference pad for characters whose geometric stroke model is still incomplete.
// It never claims that freehand input was checked against a stroke-order model.
export function FreehandPad({active,resetKey}:{active:boolean;resetKey:string}){
 const canvas=useRef<HTMLCanvasElement>(null),last=useRef<number[]|null>(null);
 useEffect(()=>{
  const element=canvas.current!,resize=()=>{const size=element.getBoundingClientRect().width,ratio=Math.min(window.devicePixelRatio||1,2);
   element.width=Math.round(size*ratio);element.height=Math.round(size*ratio);
   const context=element.getContext('2d');if(context){context.scale(ratio,ratio);context.lineWidth=5;context.lineCap='round';context.lineJoin='round';context.strokeStyle='#0b6548';}last.current=null;
  };
  resize();const observer=new ResizeObserver(resize);observer.observe(element);return()=>observer.disconnect();
 },[resetKey,active]);
 const point=(event:PointerEvent<HTMLCanvasElement>)=>{const box=event.currentTarget.getBoundingClientRect();return [event.clientX-box.left,event.clientY-box.top];};
 function start(event:PointerEvent<HTMLCanvasElement>){if(!active||event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);last.current=point(event);}
 function draw(event:PointerEvent<HTMLCanvasElement>){if(!active||!last.current)return;const next=point(event),context=event.currentTarget.getContext('2d');if(context){context.beginPath();context.moveTo(last.current[0],last.current[1]);context.lineTo(next[0],next[1]);context.stroke();}last.current=next;}
 function stop(event:PointerEvent<HTMLCanvasElement>){if(last.current){draw(event);last.current=null;}if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}
 return <canvas ref={canvas} className="writing-freehand" aria-label="Ô tự viết theo chữ mẫu" onPointerDown={start} onPointerMove={draw} onPointerUp={stop} onPointerCancel={()=>{last.current=null;}} style={{pointerEvents:active?'auto':'none'}}/>;
}
