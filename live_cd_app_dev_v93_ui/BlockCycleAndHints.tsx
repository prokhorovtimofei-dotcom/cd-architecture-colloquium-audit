import {useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {ViewportPortal,useReactFlow,useStore,type Node} from '@xyflow/react';
import {ArrowRight,X} from 'lucide-react';
import {type Entity} from './api';
import {KindIcon,kindLabels,visualFor} from './KindVisuals';
import './block-cycle-hints.css';

export type MagneticGuides={vertical?:number;horizontal?:number};

/**
 * Smooth 8px micro-grid + 12px neighbor alignment snap (left, center, right, top, middle, bottom).
 * Hold Shift while dragging to bypass snapping for freehand placement.
 */
export function computeMagneticSnap(
 dragging:Node,
 allNodes:Node[],
 rawPos:{x:number;y:number},
 bypassSnap=false,
):{position:{x:number;y:number};guides:MagneticGuides}{
 if(bypassSnap)return {position:rawPos,guides:{}};
 const w=Number(dragging.style?.width||dragging.measured?.width||600);
 const h=Number(dragging.style?.height||dragging.measured?.height||400);
 const SNAP_DIST=12;
 let bestX=Math.round(rawPos.x/8)*8;
 let bestY=Math.round(rawPos.y/8)*8;
 let minDx=SNAP_DIST+1;
 let minDy=SNAP_DIST+1;
 let guideX:number|undefined;
 let guideY:number|undefined;

 for(const other of allNodes){
  if(other.id===dragging.id||other.hidden||other.type!==dragging.type)continue;
  const ow=Number(other.style?.width||other.measured?.width||600);
  const oh=Number(other.style?.height||other.measured?.height||400);
  const ox=other.position.x,oy=other.position.y;
  const xPairs:[number,number][]=[
   [ox,ox],
   [ox+ow/2-w/2,ox+ow/2],
   [ox+ow-w,ox+ow],
  ];
  for(const [targetX,lineX] of xPairs){
   const d=Math.abs(rawPos.x-targetX);
   if(d<minDx){minDx=d;bestX=Math.round(targetX);guideX=Math.round(lineX);}
  }
  const yPairs:[number,number][]=[
   [oy,oy],
   [oy+oh/2-h/2,oy+oh/2],
   [oy+oh-h,oy+oh],
  ];
  for(const [targetY,lineY] of yPairs){
   const d=Math.abs(rawPos.y-targetY);
   if(d<minDy){minDy=d;bestY=Math.round(targetY);guideY=Math.round(lineY);}
  }
 }
 return {position:{x:bestX,y:bestY},guides:{vertical:guideX,horizontal:guideY}};
}

export function MagneticAlignmentOverlay({guides}:{guides:MagneticGuides}){
 if(guides.vertical===undefined&&guides.horizontal===undefined)return null;
 return <ViewportPortal>
  <div className="cd-magnetic-guides" aria-hidden="true">
   {guides.vertical!==undefined&&<div className="cd-guide-line is-vertical" style={{transform:`translateX(${guides.vertical}px)`}}/>}
   {guides.horizontal!==undefined&&<div className="cd-guide-line is-horizontal" style={{transform:`translateY(${guides.horizontal}px)`}}/>}
  </div>
 </ViewportPortal>;
}

/** T4: Canonical word-based kind inference when manual kind chip is not pinned. */
export function inferKindFromWords(text:string,fallback='thought'):string{
 const s=text.trim();
 if(!s)return fallback;
 if(/(проблем|мешает|сломал|не работ|ошибк|баг|тормоз|лаг\b|тупик|узкое место|стен[аеуы]|конфликт|боль\b)/i.test(s))return 'problem';
 if(/(не понимаю|откуда|почему|зачем|как\s+именно|где\s+взять|неизвестн|\?$)/i.test(s))return 'question';
 if(/(цель\b|хочу\s+достичь|нужно\s+прийти|главная\s+задача|итоговый\s+результат)/i.test(s))return 'goal';
 if(/(сделать|шаг\s*\d|проверить|внедрить|удалить|починить|настроить|запустить)/i.test(s))return 'task';
 if(/(идея\b|можно\s+сделать|предлагаю|придумал|вариант\s+решения|попробовать)/i.test(s))return 'idea';
 return fallback;
}

export type HintSpec={
 label:string;
 kind:string;
 rel:string;
 relLabel:string;
 placeholder:string;
};

const CONTINUE_OPTIONS:Record<'thought'|'question'|'task',HintSpec[]>={
 thought:[
  {label:'В какую стену упёрся?',kind:'question',rel:'contradicts',relLabel:'упирается в',placeholder:'Что мешает или чего не хватает?'},
  {label:'Что это за сущность?',kind:'concept',rel:'contains',relLabel:'вводит',placeholder:'Назови сущность и её главные свойства…'},
  {label:'Что сделать дальше?',kind:'task',rel:'leads_to',relLabel:'ведёт к',placeholder:'Следующий конкретный шаг…'},
 ],
 question:[
  {label:'Что уже известно?',kind:'fact',rel:'answers',relLabel:'опирается на',placeholder:'Проверенный факт или исходное условие…'},
  {label:'Где взять ответ?',kind:'evidence',rel:'supports',relLabel:'источник',placeholder:'Источник, замер, код или эксперимент…'},
  {label:'Гипотеза',kind:'hypothesis',rel:'answers',relLabel:'гипотеза',placeholder:'Предположение, которое можно проверить…'},
 ],
 task:[
  {label:'Что получилось?',kind:'conclusion',rel:'leads_to',relLabel:'результат',placeholder:'Фактический результат шага…'},
  {label:'Чем проверить?',kind:'hypothesis',rel:'checks',relLabel:'проверяется',placeholder:'Критерий или проверка…'},
  {label:'Что мешает?',kind:'problem',rel:'contradicts',relLabel:'мешает',placeholder:'Что блокирует выполнение?'},
 ],
};

export function hintsForKind(kind:string):HintSpec[]{
 if(kind==='question'||kind==='unknown')return CONTINUE_OPTIONS.question;
 if(['task','step','action','plan'].includes(kind))return CONTINUE_OPTIONS.task;
 return CONTINUE_OPTIONS.thought;
}

export function areSmartHintsEnabled():boolean{
 try{return localStorage.getItem('cd:smart-hints')!=='off';}catch{return true;}
}

export function setSmartHintsEnabled(enabled:boolean):void{
 try{localStorage.setItem('cd:smart-hints',enabled?'on':'off');}catch{}
 window.dispatchEvent(new CustomEvent('cd:smart-hints-changed',{detail:enabled}));
}

type InlineEditSession={
 objectId:string;
 placeholder:string;
 isFreshEmpty:boolean;
 returnFocusViewId?:string;
 autoKind:boolean;
};

const QUICK_CHIPS:[string,string][]=[
 ['problem','Проблема'],
 ['idea','Идея'],
 ['goal','Цель'],
];

const RECENT_BORN_OBJECTS=new Map<string,number>();
const RECENT_BORN_EDGES=new Map<string,number>();

export function isRecentlyBornObject(id:string):boolean{
 const t=RECENT_BORN_OBJECTS.get(id);
 if(!t)return false;
 if(Date.now()-t>900){RECENT_BORN_OBJECTS.delete(id);return false;}
 return true;
}

export function isRecentlyBornEdge(id:string):boolean{
 const t=RECENT_BORN_EDGES.get(id);
 if(!t)return false;
 if(Date.now()-t>1100){RECENT_BORN_EDGES.delete(id);return false;}
 return true;
}

export function markBornObject(id:string){
 RECENT_BORN_OBJECTS.set(id,Date.now());
}

export function markBornEdge(id:string){
 RECENT_BORN_EDGES.set(id,Date.now());
}

export function SmartBlockCycleOverlay({
 views,
 entities,
 selected,
 canvasId,
 paused,
 mutate,
 onSelectView,
 onThinkAction,
}:{
 views:Entity[];
 entities:Record<string,Entity>;
 selected:string[];
 canvasId:string;
 paused:boolean;
 mutate:(op:string,p:any)=>Promise<any>;
 onSelectView:(viewId:string)=>void;
 onThinkAction?:(ids:string[],op:string)=>void;
}){
 const flow=useReactFlow();
 const zoom=useStore(st=>st.transform[2]);
 const [hintsEnabled,setHintsEnabledState]=useState(areSmartHintsEnabled);
 const [forcedObjectId,setForcedObjectId]=useState<string|null>(null);
 const [firstBlockObjectId,setFirstBlockObjectId]=useState<string|null>(null);
 const [idleShown,setIdleShown]=useState(false);
 const [draggingNow,setDraggingNow]=useState(false);
 const [inlineSession,setInlineSession]=useState<InlineEditSession|null>(null);
 const [inlineDraft,setInlineDraft]=useState('');
 const [manualKind,setManualKind]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const textareaRef=useRef<HTMLTextAreaElement>(null);
 const idleTimerRef=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);

 // Sync hint setting across header toggle & localStorage
 useEffect(()=>{
  const onSync=()=>{setHintsEnabledState(areSmartHintsEnabled());};
  const onToggle=()=>{setSmartHintsEnabled(!areSmartHintsEnabled());};
  const onForce=(ev:Event)=>{
   const oid=(ev as CustomEvent<{objectId:string}>).detail?.objectId;
   if(oid)setForcedObjectId(oid);
  };
  const onFirst=(ev:Event)=>{
   const oid=(ev as CustomEvent<{objectId:string}>).detail?.objectId;
   if(oid)setFirstBlockObjectId(oid);
  };
  const onStartInline=(ev:Event)=>{
   const detail=(ev as CustomEvent<{objectId:string;initialText?:string;placeholder?:string;isFreshEmpty?:boolean;returnFocusViewId?:string;autoKind?:boolean}>).detail;
   if(!detail?.objectId)return;
   setInlineDraft(detail.initialText??'');
   setManualKind(null);
   setInlineSession({
    objectId:detail.objectId,
    placeholder:detail.placeholder||'Что пришло в голову?',
    isFreshEmpty:!!detail.isFreshEmpty,
    returnFocusViewId:detail.returnFocusViewId,
    autoKind:detail.autoKind!==false,
   });
  };
  window.addEventListener('cd:smart-hints-changed',onSync);
  window.addEventListener('cd:toggle-smart-hints',onToggle);
  window.addEventListener('cd:open-continue-card',onForce);
  window.addEventListener('cd:first-block-created',onFirst);
  window.addEventListener('cd:start-inline-edit',onStartInline);
  return()=>{
   window.removeEventListener('cd:smart-hints-changed',onSync);
   window.removeEventListener('cd:toggle-smart-hints',onToggle);
   window.removeEventListener('cd:open-continue-card',onForce);
   window.removeEventListener('cd:first-block-created',onFirst);
   window.removeEventListener('cd:start-inline-edit',onStartInline);
  };
 },[]);

 // Track drag start/stop so card hides immediately on drag (T2)
 useEffect(()=>{
  const checkDrag=()=>setDraggingNow(document.documentElement.dataset.canvasInteracting==='true');
  const obs=new MutationObserver(checkDrag);
  obs.observe(document.documentElement,{attributes:true,attributeFilter:['data-canvas-interacting']});
  return()=>obs.disconnect();
 },[]);

 // Clear forcedObjectId if selection changes away
 useEffect(()=>{
  if(!selected.length)setForcedObjectId(null);
 },[selected]);

 const objectViews=useMemo(
  ()=>views.filter(v=>!v.deleted&&entities[v.ref]?.entity==='object'&&!entities[v.ref]?.deleted),
  [views,entities],
 );

 const selectedView=useMemo(()=>{
  if(selected.length!==1)return undefined;
  return objectViews.find(v=>v.id===selected[0]);
 },[selected,objectViews]);

 const latestObjectView=useMemo(()=>{
  if(!objectViews.length)return undefined;
  return [...objectViews].sort((a,b)=>
   String(entities[b.ref]?.created_at||'').localeCompare(String(entities[a.ref]?.created_at||'')),
  )[0];
 },[objectViews,entities]);

 // T3: 8-second idle ghost appearance near latest block when hints are ON (never moves camera)
 useEffect(()=>{
  setIdleShown(false);
  clearTimeout(idleTimerRef.current);
  if(!hintsEnabled||paused||inlineSession||!objectViews.length)return;
  const arm=()=>{
   clearTimeout(idleTimerRef.current);
   idleTimerRef.current=setTimeout(()=>setIdleShown(true),8000);
  };
  const onUserAct=(ev:Event)=>{
   if((ev.target as HTMLElement)?.closest?.('.cd-continue-card'))return;
   setIdleShown(false);
   arm();
  };
  arm();
  window.addEventListener('keydown',onUserAct,true);
  window.addEventListener('pointerdown',onUserAct,true);
  return()=>{
   clearTimeout(idleTimerRef.current);
   window.removeEventListener('keydown',onUserAct,true);
   window.removeEventListener('pointerdown',onUserAct,true);
  };
 },[hintsEnabled,paused,inlineSession,objectViews.length,canvasId]);

 // Focus inline textarea immediately when session opens
 useEffect(()=>{
  if(!inlineSession)return;
  const t=setTimeout(()=>{
   const el=textareaRef.current;
   if(el){
    el.focus({preventScroll:true});
    const len=el.value.length;
    el.setSelectionRange(len,len);
   }
  },24);
  return()=>clearTimeout(t);
 },[inlineSession?.objectId]);

 // Active inline target view & entity
 const inlineView=inlineSession?objectViews.find(v=>v.ref===inlineSession.objectId):undefined;
 const inlineObj=inlineSession?entities[inlineSession.objectId]:undefined;

 // Active Continue Card anchor: selected block (if hintsEnabled or forced or first-block), else 8s idle latest block
 const continueAnchorView=useMemo(()=>{
  if(paused||draggingNow||inlineSession)return undefined;
  if(selectedView){
   const oid=selectedView.ref;
   if(hintsEnabled||forcedObjectId===oid||(firstBlockObjectId===oid&&hintsEnabled)){
    return selectedView;
   }
   return undefined;
  }
  if(hintsEnabled&&idleShown&&latestObjectView)return latestObjectView;
  return undefined;
 },[paused,draggingNow,inlineSession,selectedView,hintsEnabled,forcedObjectId,firstBlockObjectId,idleShown,latestObjectView]);

 const continueObj=continueAnchorView?entities[continueAnchorView.ref]:undefined;

 const findFreeSlotBelow=(baseX:number,baseY:number,width=520,height=230)=>{
  const collides=(cx:number,cy:number)=>objectViews.some(v=>{
   const vx=v.position?.x||0,vy=v.position?.y||0,vw=v.size?.width||520,vh=v.size?.height||260;
   return cx<vx+vw+28&&cx+width+28>vx&&cy<vy+vh+28&&cy+height+28>vy;
  });
  const x=Math.round(baseX/8)*8;
  let y=Math.round(baseY/8)*8;
  for(let step=0;step<14&&collides(x,y);step++){
   y=Math.round((baseY+(step+1)*(height+56))/8)*8;
  }
  return {x,y};
 };

 const spawnContinuation=(spec:HintSpec)=>{
  if(!continueAnchorView||!continueObj||busy)return;
  const internal=flow.getInternalNode(continueAnchorView.id);
  const pos=internal?.internals.positionAbsolute||continueAnchorView.position||{x:0,y:0};
  const w=Number(internal?.measured?.width||continueAnchorView.size?.width||520);
  const h=Number(internal?.measured?.height||continueAnchorView.size?.height||240);
  const cardW=Math.max(460,Math.min(600,Math.round(w)));
  const targetPos=findFreeSlotBelow(pos.x,pos.y+h+72,cardW,220);

  const validKinds=['thought','idea','question','hypothesis','decision','task','fact','goal','problem','concept','evidence','conclusion'];
  const safeKind=validKinds.includes(spec.kind)?spec.kind:'thought';
  const safeRel=['explains','solves','checks','leads_to','answers','contradicts','contains','next_step','requires','supports','related'].includes(spec.rel)?spec.rel:'leads_to';
  const parentHeading=String(continueObj.title||continueObj.content||'Блок').split('\n')[0].trim().slice(0,48);

  setFirstBlockObjectId(null);
  setForcedObjectId(null);
  window.dispatchEvent(new CustomEvent('cd:open-capture-linked',{
   detail:{
    class_id:continueObj.primary_class||undefined,
    position:targetPos,
    initialKind:safeKind,
    continuationFrom:`${parentHeading} → ${spec.label}`,
    linkFrom:{
     sourceId:continueObj.id,
     relType:safeRel,
     relLabel:spec.relLabel,
     cardWidth:cardW,
    },
   },
  }));
 };

 const commitInlineSession=async()=>{
  if(!inlineSession||!inlineObj||busy)return;
  const trimmed=inlineDraft.trim();
  if(!trimmed){
   await cancelInlineSession();
   return;
  }
  setBusy(true);
  try{
   const lines=trimmed.split('\n').map(l=>l.trim()).filter(Boolean);
   const rawFirst=lines[0]||trimmed;
   // Keep title concise (<=54 chars on whole word) when user wrote a long single paragraph so body text renders cleanly below!
   let conciseTitle=rawFirst.slice(0,140);
   if(lines.length===1&&rawFirst.length>56){
    const cut=rawFirst.slice(0,54),sp=cut.lastIndexOf(' ');
    conciseTitle=(sp>=24?cut.slice(0,sp):cut).trim();
   }
   const chosenKind=manualKind||(inlineSession.autoKind?inferKindFromWords(trimmed,inlineObj.kind||'thought'):inlineObj.kind||'thought');
   const wasFirstOnCanvas=objectViews.length===1;
   await mutate('object.update',{
    id:inlineObj.id,
    version:inlineObj.version,
    title:conciseTitle,
    content:trimmed,
    kind:chosenKind,
   });
   if(inlineView&&!inlineView.manual_size){
    const estLines=Math.max(2,Math.min(5,Math.ceil(trimmed.length/46)+lines.length-1));
    const neededH=Math.max(Number(inlineView.size?.height||210),148+estLines*26);
    if(neededH>Number(inlineView.size?.height||0)+8){
     const freshView=views.find(v=>v.id===inlineView.id)||inlineView;
     await mutate('presentation.update',{
      id:freshView.id,
      version:freshView.version,
      manual_size:false,
      size:{width:Math.max(440,Number(freshView.size?.width||480)),height:neededH},
     }).catch(()=>{});
    }
   }
   const savedId=inlineObj.id;
   setInlineSession(null);
   setInlineDraft('');
   setManualKind(null);
   if(wasFirstOnCanvas&&hintsEnabled){
    setFirstBlockObjectId(savedId);
   }
  }finally{
   setBusy(false);
  }
 };

 const cancelInlineSession=async()=>{
  if(!inlineSession)return;
  const sess=inlineSession;
  setInlineSession(null);
  setInlineDraft('');
  setManualKind(null);
  if(sess.isFreshEmpty&&inlineObj&&!String(inlineObj.content||'').trim()){
   try{
    await mutate('entity.delete',{id:inlineObj.id,version:inlineObj.version,mode:'only',confirmed:true});
   }catch{}
   if(sess.returnFocusViewId)onSelectView(sess.returnFocusViewId);
  }
 };

 if(zoom<0.2)return null;

 // Compute inline editor box if active
 let inlineNodeUI:ReactNode=null;
 if(inlineSession&&inlineView&&inlineObj){
  const internal=flow.getInternalNode(inlineView.id);
  const pos=internal?.internals.positionAbsolute||inlineView.position||{x:0,y:0};
  const w=Number(internal?.measured?.width||inlineView.size?.width||480);
  const effectiveKind=manualKind||(inlineSession.autoKind?inferKindFromWords(inlineDraft,inlineObj.kind||'thought'):inlineObj.kind||'thought');
  const vis=visualFor(effectiveKind);

  inlineNodeUI=<div
   className="cd-inline-card-editor nodrag nopan nowheel"
   style={{
    transform:`translate(${pos.x}px,${pos.y}px)`,
    width:`${Math.max(420,w)}px`,
    pointerEvents:'all',
    '--thought-accent':vis.color,
   } as CSSProperties}
   onPointerDown={e=>e.stopPropagation()}
   onMouseDown={e=>e.stopPropagation()}
   onClick={e=>e.stopPropagation()}
   onDoubleClick={e=>e.stopPropagation()}
   onWheel={e=>e.stopPropagation()}
  >
   <div className="cd-ice-top">
    <span className="cd-ice-kind">
     <span className="cd-ice-icon"><KindIcon kind={effectiveKind} size={18}/></span>
     <b>{kindLabels[effectiveKind]||effectiveKind}</b>
     {!manualKind&&inlineSession.autoKind&&inlineDraft.trim()&&<small>авто по словам</small>}
    </span>
    <button type="button" className="cd-ice-close" onClick={()=>void cancelInlineSession()} aria-label="Отменить ввод (Esc)">
     <X size={16}/>
    </button>
   </div>
   <textarea
    ref={textareaRef}
    rows={Math.min(8,Math.max(3,inlineDraft.split('\n').length+1))}
    value={inlineDraft}
    placeholder={inlineSession.placeholder}
    aria-label="Текст мысли"
    onChange={e=>setInlineDraft(e.target.value)}
    onKeyDown={e=>{
     e.stopPropagation();
     if(e.key==='Enter'&&!e.shiftKey){
      e.preventDefault();
      void commitInlineSession();
     }else if(e.key==='Escape'){
      e.preventDefault();
      void cancelInlineSession();
     }
    }}
   />
   <div className="cd-ice-foot">
    <div className="cd-ice-chips" role="group" aria-label="Быстрый выбор типа">
     {QUICK_CHIPS.map(([kId,kLabel])=>{
      const active=manualKind===kId||(!manualKind&&effectiveKind===kId&&inlineDraft.trim().length>0);
      return <button
       key={kId}
       type="button"
       className={'cd-ice-chip'+(active?' is-on':'')}
       style={{'--chip-accent':visualFor(kId).color} as CSSProperties}
       onClick={()=>setManualKind(prev=>prev===kId?null:kId)}
      >
       {kLabel}
      </button>;
     })}
    </div>
    <div className="cd-ice-actions">
     <span className="cd-ice-hint">Enter — сохранить · Esc — отмена</span>
     <button type="button" className="cd-ice-save" disabled={busy||!inlineDraft.trim()} onClick={()=>void commitInlineSession()}>
      Сохранить
     </button>
    </div>
   </div>
  </div>;
 }

 // Compute Continue Thought Card (T2 + T3)
 let continueCardUI:ReactNode=null;
 if(continueAnchorView&&continueObj){
  const internal=flow.getInternalNode(continueAnchorView.id);
  const pos=internal?.internals.positionAbsolute||continueAnchorView.position||{x:0,y:0};
  const w=Number(internal?.measured?.width||continueAnchorView.size?.width||520);
  const h=Number(internal?.measured?.height||continueAnchorView.size?.height||260);
  const cardWidth=304;
  // Place on the side that has screen room — NEVER move camera (T3, T7)
  let cardPos={x:pos.x+w+22,y:pos.y};
  try{
   const rightScreen=flow.flowToScreenPosition({x:pos.x+w+22+cardWidth,y:pos.y});
   const leftScreen=flow.flowToScreenPosition({x:pos.x-22-cardWidth,y:pos.y});
   if(rightScreen.x>window.innerWidth-16){
    cardPos=leftScreen.x>=260?{x:pos.x-cardWidth-22,y:pos.y}:{x:pos.x,y:pos.y+h+20};
   }
  }catch{}

  const options=hintsForKind(continueObj.kind);
  const accent=visualFor(continueObj.kind).color;
  const isIdleOnly=!selectedView&&idleShown;

  continueCardUI=<aside
   className={'cd-continue-card nodrag nopan'+(isIdleOnly?' is-idle-ghost':'')}
   aria-label="Продолжить мысль"
   style={{
    transform:`translate(${cardPos.x}px,${cardPos.y}px)`,
    pointerEvents:'all',
    '--thought-accent':accent,
   } as CSSProperties}
   onPointerDown={e=>{e.preventDefault();e.stopPropagation();}}
   onMouseDown={e=>{e.preventDefault();e.stopPropagation();}}
   onClick={e=>e.stopPropagation()}
   onDoubleClick={e=>e.stopPropagation()}
  >
   <header className="cd-continue-head">
    <span>Продолжить мысль</span>
    {forcedObjectId&&<button type="button" className="cd-continue-dismiss" aria-label="Скрыть карточку продолжения" onClick={()=>setForcedObjectId(null)}><X size={14}/></button>}
   </header>
   <div className="cd-continue-options">
    {options.map((opt,idx)=>{
     const optVis=visualFor(opt.kind);
     return <button
      key={idx}
      type="button"
      disabled={busy}
      className="cd-continue-option"
      style={{'--opt-accent':optVis.color} as CSSProperties}
      onClick={()=>void spawnContinuation(opt)}
     >
      <span className="cd-co-icon"><KindIcon kind={opt.kind} size={18}/></span>
      <span className="cd-co-label">{opt.label}</span>
      <ArrowRight size={15} className="cd-co-arrow"/>
     </button>;
    })}
   </div>
   <footer className="cd-continue-links">
    <button
     type="button"
     disabled={busy}
     onClick={()=>void spawnContinuation({label:'Свой блок',kind:'thought',rel:'leads_to',relLabel:'ведёт к',placeholder:'Что пришло в голову?'})}
    >
     Свой блок
    </button>
    <span aria-hidden="true">·</span>
    <button
     type="button"
     onClick={()=>onThinkAction?onThinkAction([continueObj.id],'continue'):window.dispatchEvent(new CustomEvent('cd:card-think',{detail:{id:continueObj.id,op:'continue'}}))}
    >
     Развить мысль
    </button>
    <span aria-hidden="true">·</span>
    <button
     type="button"
     onClick={()=>window.dispatchEvent(new CustomEvent('cd:find-links-for',{detail:{id:continueObj.id}}))}
    >
     Найти связи
    </button>
   </footer>
  </aside>;
 }

 return <ViewportPortal>
  {inlineNodeUI}
  {continueCardUI}
 </ViewportPortal>;
}

/**
 * Floating "Selection -> New Linked Block" pill whenever user highlights text inside any card.
 */
export function SelectionToBlockFloatingBar({
 canvasId,
 views,
 entities,
 mutate,
 onCreatedView,
}:{
 canvasId:string;
 views:Entity[];
 entities:Record<string,Entity>;
 mutate:(op:string,p:any)=>Promise<any>;
 onCreatedView:(viewId:string)=>void;
}){
 const flow=useReactFlow();
 const [sel,setSel]=useState<{text:string;x:number;y:number;sourceObjectId?:string}|null>(null);
 const [busy,setBusy]=useState(false);

 useEffect(()=>{
  const check=()=>{
   const s=window.getSelection();
   if(!s||s.isCollapsed){setSel(null);return;}
   const txt=s.toString().trim();
   if(txt.length<3||txt.length>5000){setSel(null);return;}
   const anchorEl=(s.anchorNode instanceof HTMLElement?s.anchorNode:s.anchorNode?.parentElement) as HTMLElement|null;
   if(!anchorEl||anchorEl.closest('input,textarea,[contenteditable="true"]')){setSel(null);return;}
   const cardEl=anchorEl.closest<HTMLElement>('[data-object-id]');
   if(!cardEl){setSel(null);return;}
   const rect=s.getRangeAt(0).getBoundingClientRect();
   if(!rect.width&&!rect.height){setSel(null);return;}
   setSel({
    text:txt,
    x:Math.max(24,Math.min(window.innerWidth-360,rect.left)),
    y:Math.max(58,rect.top-48),
    sourceObjectId:cardEl?.dataset.objectId||undefined,
   });
  };
  document.addEventListener('mouseup',check);
  document.addEventListener('keyup',check);
  return()=>{
   document.removeEventListener('mouseup',check);
   document.removeEventListener('keyup',check);
  };
 },[]);

 if(!sel)return null;

 const extractBlock=async(kind:'thought'|'fact'|'task')=>{
  if(busy)return;
  setBusy(true);
  try{
   const srcObj=sel.sourceObjectId?entities[sel.sourceObjectId]:undefined;
   const srcView=srcObj?views.find(v=>v.ref===srcObj.id&&!v.deleted):undefined;
   const dropPos=srcView
    ?{x:Math.round((srcView.position?.x||100)/8)*8,y:Math.round(((srcView.position?.y||100)+(srcView.size?.height||260)+72)/8)*8}
    :flow.screenToFlowPosition({x:sel.x+160,y:sel.y+120});
   const res=await mutate('object.create',{
    canvas_id:canvasId,
    title:sel.text.split('\n')[0].slice(0,110),
    content:sel.text,
    kind,
    class_id:srcObj?.primary_class||undefined,
    position:dropPos,
   });
   const createdObj=res?.changed?.find((e:Entity)=>e.entity==='object');
   const createdView=res?.changed?.find((e:Entity)=>e.entity==='presentation');
   if(createdObj){
    markBornObject(createdObj.id);
    if(srcObj){
     const relRes=await mutate('relation.create',{source:srcObj.id,target:createdObj.id,type:'leads_to',sourcePort:'bottom',targetPort:'top'});
     const rel=relRes?.changed?.find((e:Entity)=>e.entity==='relation');
     if(rel)markBornEdge(rel.id);
    }
   }
   window.getSelection()?.removeAllRanges();
   setSel(null);
   if(createdView)onCreatedView(createdView.id);
  }finally{
   setBusy(false);
  }
 };

 return <div
  className="cd-selection-extract-pill"
  style={{left:`${sel.x}px`,top:`${sel.y}px`}}
  onMouseDown={e=>{e.preventDefault();e.stopPropagation();}}
 >
  <span className="sep-label">↗ В блок:</span>
  <button type="button" disabled={busy} onClick={()=>void extractBlock('thought')}>Мысль</button>
  <button type="button" disabled={busy} onClick={()=>void extractBlock('fact')}>Факт</button>
  <button type="button" disabled={busy} onClick={()=>void extractBlock('task')}>Шаг</button>
  <button type="button" className="sep-close" onClick={()=>setSel(null)} aria-label="Скрыть"><X size={14}/></button>
 </div>;
}
