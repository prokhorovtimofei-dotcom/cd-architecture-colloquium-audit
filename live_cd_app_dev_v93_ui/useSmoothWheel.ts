import {useEffect,useRef,type RefObject} from 'react';
import type {ReactFlowInstance,Viewport} from '@xyflow/react';
import {MIN_CANVAS_ZOOM,MAX_CANVAS_ZOOM} from './canvasCameraSettings';
import {wheelZoomStep} from './cameraEasing';
import {createCanvasInteractionOwner} from './canvasActivity';
/** Wheel-only camera easing. No React state per frame; persist once after settling. */
export function useSmoothWheel(host:RefObject<HTMLDivElement|null>,flow:ReactFlowInstance,canvasId:string,settled:(v:Viewport)=>void){
 const active=useRef(false),callback=useRef(settled);callback.current=settled;
 useEffect(()=>{const surface=host.current?.querySelector<HTMLElement>('.react-flow');if(!surface)return;
 let frame=0,last=0,target=flow.getViewport(),anchor={x:0,y:0},world={x:0,y:0};const interaction=createCanvasInteractionOwner(document.documentElement);
 const commit=(camera=flow.getViewport())=>{active.current=false;interaction.stop();frame=0;callback.current(camera)};
 const tick=(now:number)=>{const current=flow.getViewport(),zoom=wheelZoomStep(current.zoom,target.zoom,now-last||16);last=now;const next={zoom,x:anchor.x-world.x*zoom,y:anchor.y-world.y*zoom};host.current?.style.setProperty('--canvas-zoom',String(zoom));void flow.setViewport(next);if(zoom===target.zoom)commit(next);else frame=requestAnimationFrame(tick)};
 const wheel=(event:WheelEvent)=>{if((event.target as Element).closest('input,textarea,select,button,.nowheel,.thought-workspace,[role=dialog]'))return;if(!event.deltaY)return;event.preventDefault();event.stopImmediatePropagation();const current=flow.getViewport(),rect=surface.getBoundingClientRect(),nextAnchor={x:event.clientX-rect.left,y:event.clientY-rect.top};if(!active.current||Math.hypot(nextAnchor.x-anchor.x,nextAnchor.y-anchor.y)>6){anchor=nextAnchor;world={x:(anchor.x-current.x)/current.zoom,y:(anchor.y-current.y)/current.zoom};}const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?rect.height:1);target={...current,zoom:Math.max(MIN_CANVAS_ZOOM,Math.min(MAX_CANVAS_ZOOM,(active.current?target.zoom:current.zoom)*Math.exp(-Math.max(-200,Math.min(200,delta))*.0012)))};active.current=true;interaction.start();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.animations==='minimal'||document.documentElement.dataset.motion==='off'){cancelAnimationFrame(frame);const next={zoom:target.zoom,x:anchor.x-world.x*target.zoom,y:anchor.y-world.y*target.zoom};void flow.setViewport(next);commit(next);return}if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}};
 const interrupt=()=>{if(frame){cancelAnimationFrame(frame);commit()}};
 surface.addEventListener('wheel',wheel,{passive:false,capture:true});surface.addEventListener('pointerdown',interrupt,true);window.addEventListener('cd:camera-interrupt',interrupt);
 return()=>{cancelAnimationFrame(frame);active.current=false;interaction.stop();surface.removeEventListener('wheel',wheel,true);surface.removeEventListener('pointerdown',interrupt,true);window.removeEventListener('cd:camera-interrupt',interrupt)};
 },[host,flow,canvasId]);return active;
}
