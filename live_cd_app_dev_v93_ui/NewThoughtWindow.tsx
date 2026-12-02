// NewThoughtWindow: окно «Новая мысль» для Cognitive Decomposer + Коллоквиум-декомпозитор с подключённым поиском (v5.0).
import {Fragment,useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Brain,Lightbulb,CircleHelp,FlaskConical,CheckCircle2,CheckSquare,FileCheck,Target,Boxes,Sparkles,Network,Cpu,Paperclip,Mic,ChevronRight,Check,FileText,Link2,Search,BookOpen,Globe} from 'lucide-react';
import './new-thought-window.css';
import {visualFor} from './KindVisuals';
import {request} from './api';

type SimilarHit={id:string;title:string;verbatimQuote:string;className:string;canvasId:string;canvasName:string;sameCanvas:boolean;createdAt:string;matchMode:string};

export type KindId='thought'|'idea'|'question'|'hypothesis'|'decision'|'task'|'fact'|'goal'|'problem'|'concept'|'evidence'|'conclusion';
export type ActionId='split'|'develop'|'link';
export type DevelopMode='ask'|'continue'|'justify';
export type DecompMode='colloquium'|'pure';
export type DetailLevel='L1'|'L2'|'L3';
export type SplitOptions={decompMode?:DecompMode;detailLevel?:DetailLevel;searchEnabled?:boolean};
export type CanvasMatchItem={id:string;revision?:number;title:string;className:string;matchMode:string;relationType:string;relationLabel:string;reason:string};
export type SearchGrounding={
 enabled?:boolean;
 query?:string;
 summary:string;
 canvasMatches?:CanvasMatchItem[];
 vaultSources?:{sourceId:string;author:string;year:string;title:string;summary:string;status?:string}[];
 webSources?:{provider:string;title:string;snippet:string;url:string}[];
};
export type ApplyExtra={className?:string;canvasLinks?:{targetId:string;type:string;label:string;reason:string}[]};
export type Card={id:string;kind:KindId;text:string;sub?:string;subTone?:'lead'|'support'|'contradict'|'alt'|'why';basis?:string;rawKindLabel?:string;relationType?:string;relationLabel?:string};
export type EngineResult={cards:Card[];note?:string;grounding?:SearchGrounding;suggestedClassName?:string};
/** Presentation contract. newThoughtEngine binds extract/assist and hybrid Colloquium search. */
export type Engine={
 cancel?:()=>void;
 split:(text:string,signal:AbortSignal,onStage:(stage:'normalizing'|'parsing'|'checking_relations')=>void,options?:SplitOptions)=>Promise<EngineResult>;
 develop:(text:string,mode:DevelopMode)=>Promise<EngineResult>;
 link:(text:string)=>Promise<EngineResult>;
 apply:(action:ActionId,picked:Card[],text:string,extra?:ApplyExtra)=>Promise<void>;
};

export const KINDS:Record<KindId,{label:string;rgb:string;rgbBold:string;meaning:string;Icon:typeof Brain}>={
 thought:{label:'Мысль',rgb:'159,192,230',rgbBold:'170,190,215',meaning:'Наблюдение. Ещё ничего не решено.',Icon:Brain},
 idea:{label:'Идея',rgb:'240,196,99',rgbBold:'255,210,80',meaning:'Предложение: что можно сделать.',Icon:Lightbulb},
 question:{label:'Вопрос',rgb:'111,211,223',rgbBold:'80,215,240',meaning:'То, чего ты пока не знаешь.',Icon:CircleHelp},
 hypothesis:{label:'Гипотеза',rgb:'185,151,240',rgbBold:'190,140,255',meaning:'Предположение, которое проверим.',Icon:FlaskConical},
 decision:{label:'Решение',rgb:'127,216,196',rgbBold:'78,226,140',meaning:'Выбрал и можешь сказать почему.',Icon:CheckCircle2},
 task:{label:'Задача',rgb:'240,154,162',rgbBold:'255,90,100',meaning:'То, что нужно сделать руками.',Icon:CheckSquare},
 fact:{label:'Факт',rgb:'143,216,174',rgbBold:'90,150,255',meaning:'Проверено, есть источник.',Icon:FileCheck},
 goal:{label:'Цель',rgb:'230,194,122',rgbBold:'255,160,70',meaning:'Куда хочешь прийти.',Icon:Target},
 problem:{label:'Проблема',rgb:'244,132,148',rgbBold:'255,105,125',meaning:'Узкое место, противоречие или стена.',Icon:CircleHelp},
 concept:{label:'Сущность',rgb:'132,196,248',rgbBold:'100,185,255',meaning:'Объект системы и его обязательные свойства.',Icon:Boxes},
 evidence:{label:'Опора',rgb:'138,218,188',rgbBold:'95,225,175',meaning:'Источник, замер, код или эксперимент.',Icon:BookOpen},
 conclusion:{label:'Вывод',rgb:'152,222,170',rgbBold:'108,235,148',meaning:'Зафиксированный результат шага или синтеза.',Icon:CheckCircle2},
};
const ORDER:KindId[]=['thought','idea','question','hypothesis','decision','task','fact','goal'];
const ACTIONS:Record<ActionId,{label:string;rgb:string;Icon:typeof Boxes;cta:string;hint:string}>={
 split:{label:'Разбить на блоки',rgb:'120,170,255',Icon:Boxes,cta:'Разбить + Поиск',hint:'Разложу по методу Коллоквиума: выделю блоки, чёткие связи, обоснование и подключу поиск по холсту, базе знаний и вебу.'},
 develop:{label:'Развить мысль',rgb:'176,118,255',Icon:Sparkles,cta:'Развить',hint:''},
 link:{label:'Найти связи',rgb:'60,214,240',Icon:Network,cta:'Найти',hint:'Гибридный поиск по словам и смыслу на холсте и в базе знаний. Покажу тип связи и обоснование.'},
};
const DEV_MODES:[DevelopMode,string,string][]=[
 ['ask','Вопросами','Задам вопросы Коллоквиума на граничные условия. Ответ станет опорой под мыслью.'],
 ['continue','Продолжить','Предложу следующий конструктивный шаг по цепочке стена -> механизм -> проверка.'],
 ['justify','Обосновать','Подключу поиск по базе исследований, холсту и вебу, чтобы обосновать мысль и её границы.'],
];
const STAGES:[string,string][]=[
 ['normalizing','Поиск опор (холст · база · веб)'],
 ['parsing','Выделяю блоки Коллоквиума'],
 ['checking_relations','Строю связи и обоснования'],
];
const TONE:Record<NonNullable<Card['subTone']>,string>={lead:'230,194,122',support:'127,216,196',contradict:'255,140,140',alt:'196,160,255',why:'220,228,240'};

const DEMO_COLLOQUIUM_SAMPLE = `Главная цель: внедрить на стенде Cognitive Decomposer разбор мыслей по методу Коллоквиума с подключённым поиском и явным обоснованием каждой связи.
Проблема: когда человек вставляет длинную простыню из ИИ или голосовой поток из Time Planner, обычная нарезка плодит плоские карточки без причин и без проверки источников.
При условии что в запросе больше 4 взаимосвязанных смыслов, включается двухконтурный разбор: алгоритм сохраняет 100% дословной цитаты RAW, а поиск подтягивает связанные узлы холста и проверенные работы из базы знаний.
Архитектурное решение: каждый блок получает тип, явную стрелку причины или ограничения, раскрываемое обоснование на карточке и 4-слойный документ Коллоквиума внутри.
Проверка: протестировать живой ввод на стенде 8795, проверить видимость папки в Инспекторе папок и замерить читаемость связей без визуального шума.`;

export type Look={glow:'quiet'|'normal'|'rich';hover:'beam'|'flame';palette:'soft'|'bold';engineerBg:'glass'|'graphite'|'aurora';labels:'onest'|'unbounded'};
export const DEFAULT_LOOK:Look={glow:'quiet',hover:'beam',palette:'soft',engineerBg:'glass',labels:'unbounded'};

const cssVars=(v:Record<string,string|number>)=>v as unknown as CSSProperties;
const plural=(n:number,f:[string,string,string])=>n%10===1&&n%100!==11?f[0]:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?f[1]:f[2];

function Spread({text}:{text:string}){
 const words=text.split(' ');
 return <span className="ntw-lbl" aria-label={text}>{words.map((word,i)=>{
  const chars=Array.from(word),mid=(chars.length-1)/2;
  return <Fragment key={i}>{i>0?' ':null}<span className="ntw-word" aria-hidden="true">{chars.map((char,index)=><span key={index} className="ntw-ch" style={cssVars({'--k':(index-mid).toFixed(1)})}>{char}</span>)}</span></Fragment>;
 })}</span>;
}
function Words({text}:{text:string}){
 return <span key={text}>{text.split(' ').filter(Boolean).map((w,i)=><span key={i} className="ntw-wd" style={cssVars({'--d':i*0.045+'s'})}>{w} </span>)}</span>;
}
function Beam({rgb,on,className='',style,children,...rest}:{rgb:string;on?:boolean;className?:string;style?:CSSProperties;children:ReactNode}&React.ButtonHTMLAttributes<HTMLButtonElement>){
 return <button type="button" {...rest} className={'ntw-beam '+(on?'is-on ':'')+className} style={{...cssVars({'--c':rgb}),...style}}><span className="ntw-halo" aria-hidden="true"/><span className="ntw-ring" aria-hidden="true"/>{children}</button>;
}

export function NewThoughtWindow({text,kind,onText,onKind,engine,onSave,onClose,onVoice,onDocument,kinds,attachmentTools,readOnly=false,busy=false,externalError='',dialogRef,textAreaRef,onPaste,onSelect,extras,existing=false,fixedKind=false,continuationFrom,look=DEFAULT_LOOK,engineerName='Инженер мысли · Коллоквиум'}:{
 text:string;kind:string;onText:(text:string)=>void;onKind:(kind:string)=>void;engine:Engine;
 onSave:()=>Promise<void>;onClose:()=>void;onVoice:()=>void;onDocument:()=>void;kinds:Record<string,string>;
 attachmentTools?:ReactNode;extras?:ReactNode;readOnly?:boolean;busy?:boolean;externalError?:string;existing?:boolean;fixedKind?:boolean;continuationFrom?:string;
 dialogRef?:React.RefObject<HTMLElement|null>;textAreaRef?:React.RefObject<HTMLTextAreaElement|null>;onPaste?:(event:React.ClipboardEvent<HTMLTextAreaElement>)=>void;onSelect?:(event:React.SyntheticEvent<HTMLTextAreaElement>)=>void;look?:Look;engineerName?:string}){
 const [typesOpen,setTypesOpen]=useState(false),[narrowTab,setNarrowTab]=useState<'write'|'engineer'>('write'),[similarHits,setSimilarHits]=useState<SimilarHit[]>([]),[similarHidden,setSimilarHidden]=useState(false),[allTypes,setAllTypes]=useState(false),[query,setQuery]=useState(''),[notice,setNotice]=useState('');
 const setText=onText,setKind=onKind;
 const [action,setAction]=useState<ActionId|'attach'|null>(null),[mode,setMode]=useState<DevelopMode>('justify');
 const [decompMode,setDecompMode]=useState<DecompMode>('colloquium'),[detailLevel,setDetailLevel]=useState<DetailLevel>('L2'),[searchEnabled,setSearchEnabled]=useState(true);
 const [classTitle,setClassTitle]=useState(''),[pickedCanvasLinks,setPickedCanvasLinks]=useState<Record<string,boolean>>({});
 const [phase,setPhase]=useState<'idle'|'busy'|'result'>('idle'),[stage,setStage]=useState(0),[result,setResult]=useState<EngineResult|null>(null),[picked,setPicked]=useState<Record<string,boolean>>({});
 const [error,setError]=useState(''),[saving,setSaving]=useState(false);
 const fallbackArea=useRef<HTMLTextAreaElement>(null),area=textAreaRef||fallbackArea,abort=useRef<AbortController|null>(null);
 const rgbOf=(k:KindId)=>look.palette==='bold'?KINDS[k].rgbBold:KINDS[k].rgb;
 const hex=visualFor(kind).color;const fallbackRgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',');
 const cur=KINDS[kind as KindId]||{...KINDS.thought,label:kinds[kind]||kind,rgb:fallbackRgb,meaning:'Тип из реестра Cognitive Decomposer.',Icon:visualFor(kind).Icon},curRgb=kind in KINDS?rgbOf(kind as KindId):fallbackRgb,written=text.trim().length>0;

 useEffect(()=>{area.current?.focus()},[]);
 useEffect(()=>()=>abort.current?.abort(),[]);

 const generation=useRef(0);
 const reset=()=>{generation.current++;abort.current?.abort();engine.cancel?.();setPhase('idle');setResult(null);setPicked({});setPickedCanvasLinks({});setError('')};
 const choose=(a:ActionId|'attach')=>{reset();setAction(cur=>{const next=cur===a?null:a;if(next){setTypesOpen(false);setNarrowTab('engineer')}else setNarrowTab('write');return next})};
 useEffect(()=>{
  const q=text.trim();
  if(existing||similarHidden||q.length<24||(typeof localStorage!=='undefined'&&localStorage.getItem('cd:similarityHint')==='0')){setSimilarHits([]);return}
  let cancelled=false;
  const cid=(typeof location!=='undefined'?location.pathname.match(/\/canvas\/([^/?#]+)/)?.[1]:'')||'';
  const timer=setTimeout(()=>{
   void request('/api/memory/similar-check',{text:q,canvas_id:cid,limit:2}).then((res:any)=>{
    if(!cancelled&&Array.isArray(res?.items))setSimilarHits(res.items);
   }).catch(()=>{if(!cancelled)setSimilarHits([])});
  },700);
  return()=>{cancelled=true;clearTimeout(timer)};
 },[text,existing,similarHidden]);
 const load=async(p:Promise<EngineResult>)=>{
  const seq=++generation.current;setPhase('busy');setError('');
  try{
   const r=await p;if(seq!==generation.current)return;
   setResult(r);
   setPicked(Object.fromEntries(r.cards.map(c=>[c.id,true])));
   setClassTitle(r.suggestedClassName||'');
   const topCanvas=(r.grounding?.canvasMatches||[]).slice(0,2);
   setPickedCanvasLinks(Object.fromEntries(topCanvas.map(m=>[m.id,true])));
   setPhase('result');
  }catch(e){
   if(seq===generation.current&&(e as Error).name!=='AbortError'){setError((e as Error).message);setPhase('idle')}
  }
 };
 const run=()=>{
  if(busy||!written||action==='attach'||!action)return;
  if(phase==='busy'){reset();return}
  if(phase==='result'){
   const chosen=(result?.cards||[]).filter(c=>picked[c.id]);
   const canvasLinks=(result?.grounding?.canvasMatches||[]).filter(m=>pickedCanvasLinks[m.id]).map(m=>({
    targetId:m.id,
    type:m.relationType||'supports',
    label:m.relationLabel||'Поддерживает',
    reason:m.reason,
   }));
   void engine.apply(action,chosen,text,{className:classTitle.trim()||undefined,canvasLinks}).then(()=>{reset();setAction(null);onClose()}).catch(e=>setError((e as Error).message));
   return;
  }
  if(action==='split'){
   abort.current=new AbortController();setStage(0);
   void load(engine.split(text,abort.current.signal,s=>setStage(Math.max(0,STAGES.findIndex(x=>x[0]===s))),{decompMode,detailLevel,searchEnabled}));
  }
  if(action==='develop')void load(engine.develop(text,mode));
  if(action==='link')void load(engine.link(text));
 };

 const save=async()=>{if(saving||busy)return;setSaving(true);setError('');try{await onSave()}catch(e){setError((e as Error).message)}finally{setSaving(false)}};
 const onKey=(e:React.KeyboardEvent)=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();void save()}if(e.key==='Escape'){e.stopPropagation();onClose()}};

 const nSel=Object.values(picked).filter(Boolean).length;
 const nLinks=Object.values(pickedCanvasLinks).filter(Boolean).length;
 const a=action&&action!=='attach'?ACTIONS[action]:null,aRgb=action==='attach'?'150,200,255':a?.rgb||'150,190,255';
 const hint=action==='attach'?'Файл станет частью мысли. Мысль можно открыть как документ.':!written?'Напиши мысль или вставь боевой пример ниже — разложу по блокам со связями, обоснованием и поиском.':phase==='busy'?'Ищу опоры и собираю блоки Коллоквиума…':phase==='result'&&action==='split'?`Выделено ${result?.cards.length} ${plural(result?.cards.length||0,['блок','блока','блоков'])} с обоснованием связей. Проверь перед созданием:`:action==='develop'?DEV_MODES.find(m=>m[0]===mode)![2]:a?.hint||'';
 const cta=action==='attach'?'Выбрать файл':phase==='busy'?'Остановить':phase==='result'?(action==='split'?`Создать ${nSel} ${plural(nSel,['блок','блока','блоков'])}${nLinks?` + ${nLinks} связ.`:''}`:action==='link'?`Связать ${nSel}`:`Добавить ${nSel}`):a?.cta||'';
 const rootClass=['ntw',action?'ntw-has-colloq':'',action?`ntw-narrow-${narrowTab}`:'',!typesOpen?'ntw-no-right':'',`ntw-glow-${look.glow}`,look.hover==='flame'?'ntw-flame':'',`ntw-eng-${look.engineerBg}`,`ntw-labels-${look.labels}`].join(' ');

 return <div ref={dialogRef as React.RefObject<HTMLDivElement|null>} className={rootClass} role="dialog" aria-modal="true" aria-label={existing?'Мысль':'Новая мысль'} onKeyDown={onKey}>
  {action&&<aside className="ntw-wing ntw-wing-left" style={cssVars({'--c':aRgb})} aria-label={action==='attach'?'Вложения':engineerName}>
   <div className="ntw-eng-panel">{action&&<div className="ntw-narrow-tabs" role="tablist" aria-label="Переключение режима на узком экране"><button type="button" role="tab" aria-selected={narrowTab==='write'} className={narrowTab==='write'?'is-active':''} onClick={()=>setNarrowTab('write')}>Текст мысли</button><button type="button" role="tab" aria-selected={narrowTab==='engineer'} className={narrowTab==='engineer'?'is-active':''} onClick={()=>setNarrowTab('engineer')}>Инженер · Разбор</button></div>}
    <div className="ntw-badge"><span><Cpu size={15}/></span>{action==='attach'?'Вложения':engineerName}</div>
    <h3 className="ntw-eng-title"><span className="ntw-lens-lg">{action==='attach'?<Paperclip size={22}/>:a&&<a.Icon size={22}/>}</span>{action==='attach'?'Документ к мысли':a?.label}</h3>
    <p className="ntw-hint"><Words text={hint}/></p>

    {action==='split'&&!written&&<button type="button" className="ntw-demo-btn" onClick={()=>{setText(DEMO_COLLOQUIUM_SAMPLE)}}><Sparkles size={15}/><span>Вставить пример из Коллоквиума для теста</span></button>}

    {action==='split'&&written&&<div className="ntw-colloq-bar" aria-label="Настройки Коллоквиум-декомпозиции">
     <div className="ntw-modes">
      <button type="button" className={'ntw-mode'+(decompMode==='colloquium'?' is-on':'')} onClick={()=>{reset();setDecompMode('colloquium')}}>✦ Коллоквиум + ИИ</button>
      <button type="button" className={'ntw-mode'+(decompMode==='pure'?' is-on':'')} onClick={()=>{reset();setDecompMode('pure')}}>✂ 0% Нарезка</button>
     </div>
     {decompMode==='colloquium'&&<div className="ntw-modes">
      {([['L1','L1 Скелет'],['L2','L2 Рабочий'],['L3','L3 Микроскоп']] as [DetailLevel,string][]).map(([lvl,lbl])=><button key={lvl} type="button" className={'ntw-mode'+(detailLevel===lvl?' is-on':'')} onClick={()=>{reset();setDetailLevel(lvl)}}>{lbl}</button>)}
     </div>}
     <button type="button" className={'ntw-search-toggle'+(searchEnabled?' is-on':'')} aria-pressed={searchEnabled} onClick={()=>{reset();setSearchEnabled(s=>!s)}}>
      <Search size={14}/><span>{searchEnabled?'Поиск подключён: Холст + База ОС + Веб':'Поиск выключен (только исходник)'}</span>
     </button>
    </div>}

    {action==='develop'&&written&&<div className="ntw-modes">{DEV_MODES.map(([id,label])=><button key={id} type="button" className={'ntw-mode'+(mode===id?' is-on':'')} onClick={()=>{reset();setMode(id)}}>{label}</button>)}</div>}

    <div className="ntw-list ntw-colloq-scroll">
     {phase==='busy'&&STAGES.map(([id,label],i)=><div key={id} className={'ntw-stage'+(i<=stage?' is-live':'')} style={cssVars({'--d':i*0.5+'s'})}><span className="ntw-spinner"/>{label}</div>)}

     {phase==='result'&&result?.grounding&&<div className="ntw-grounding-box" aria-label="Результаты подключённого поиска">
      <div className="ntw-grounding-head"><Search size={15}/><strong>{result.grounding.summary}</strong></div>
      {(result.grounding.vaultSources||[]).slice(0,2).map(vs=><div key={vs.sourceId} className="ntw-grounding-item"><BookOpen size={13}/><span><strong>{vs.sourceId} · {vs.author} ({vs.year}):</strong> {vs.summary}</span></div>)}
      {(result.grounding.webSources||[]).slice(0,1).map((ws,idx)=><div key={idx} className="ntw-grounding-item is-web"><Globe size={13}/><span><strong>{ws.provider} [проверить]: {ws.title}</strong> — {ws.snippet}</span></div>)}
     </div>}

     {phase==='result'&&action==='split'&&<label className="ntw-class-field">
      <span>Папка / Класс на холсте</span>
      <input type="text" value={classTitle} onChange={e=>setClassTitle(e.target.value)} maxLength={120} placeholder="Название нового класса (папки)…"/>
     </label>}

     {phase==='result'&&result?.cards.map((c,i)=>{const K=KINDS[c.kind],r=rgbOf(c.kind),on=picked[c.id];return <button key={c.id} type="button" aria-pressed={on} className={'ntw-mini'+(action==='split'?' is-pop':'')+(on?'':' is-out')} style={cssVars({'--c':r,'--d':i*0.10+'s'})} onClick={()=>setPicked(p=>({...p,[c.id]:!p[c.id]}))}>
       <span className="ntw-lens"><K.Icon size={20}/></span>
       <span className="ntw-mini-text">
        {c.rawKindLabel&&<span className="ntw-raw-kind">{c.rawKindLabel}</span>}
        <span>{c.text}</span>
        {c.sub&&<span className="ntw-sub" style={{color:`rgb(${TONE[c.subTone||'why']})`}}>{c.sub}</span>}
        {c.basis&&<span className="ntw-basis">Обоснование: {c.basis}</span>}
       </span>
       <span className={'ntw-tick'+(on?' is-on':'')}>{on&&<Check size={16} strokeWidth={3}/>}</span></button>})}

     {phase==='result'&&action==='split'&&(result?.grounding?.canvasMatches?.length||0)>0&&<div className="ntw-canvas-links">
      <div className="ntw-canvas-links-title"><Link2 size={14}/><span>Связать с найденными блоками на холсте:</span></div>
      {(result?.grounding?.canvasMatches||[]).slice(0,3).map(m=>{
       const on=!!pickedCanvasLinks[m.id];
       return <button key={m.id} type="button" aria-pressed={on} className={'ntw-canvas-link-chip'+(on?' is-on':'')} onClick={()=>setPickedCanvasLinks(p=>({...p,[m.id]:!p[m.id]}))}>
        <span className="ntw-cl-rel">{m.relationLabel}</span>
        <span className="ntw-cl-txt">{m.title} <em>({m.matchMode})</em></span>
       </button>;
      })}
     </div>}

     {phase==='result'&&result?.note&&<div className="ntw-note"><Link2 size={18}/><span>{result.note}</span></div>}
     {((!written&&action!=='attach')||(written&&action==='split'&&phase==='idle'))&&(['goal','decision','idea'] as KindId[]).map(k=>{const K=KINDS[k];return <div key={k} className="ntw-slot" style={cssVars({'--c':rgbOf(k)})}><span className="ntw-lens is-dim"><K.Icon size={20}/></span><span className="ntw-slot-line"/></div>})}
     {action==='attach'&&<><div className="ntw-real-attachments">{attachmentTools}</div><button type="button" className="ntw-mini" style={cssVars({'--c':'159,192,230'})} onClick={onDocument}><span className="ntw-lens"><FileText size={20}/></span><span className="ntw-mini-text"><span>Открыть мысль как документ</span></span></button></>}
     {error&&<p role="alert" className="ntw-error">{error}</p>}
    </div>
    <div className="ntw-eng-actions">
     <Beam rgb={aRgb} on className="ntw-cta" disabled={busy||action==='attach'||(!written&&phase!=='busy')||(phase==='result'&&!nSel)} onClick={run}><Spread text={cta}/></Beam>
     <button type="button" className="ntw-text-btn" onClick={()=>{reset();setAction(null)}}>Не надо</button>
    </div>
   </div>
  </aside>}

  {typesOpen&&<aside className="ntw-wing ntw-wing-right" style={cssVars({'--c':curRgb})} aria-label="Тип мысли">
   <div className="ntw-type-panel">
    <h3 className="ntw-type-title">Что это?</h3>
    {allTypes&&!fixedKind&&<input className="ntw-type-search" aria-label="Найти тип" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти тип…"/>}<div className="ntw-type-grid" role="radiogroup" aria-label="Тип мысли">{(fixedKind?[kind]:allTypes?Object.keys(kinds).filter(k=>kinds[k].toLowerCase().includes(query.toLowerCase())):ORDER).map(k=>{const V=visualFor(k),K=KINDS[k as KindId]||{label:kinds[k],Icon:V.Icon};return <Beam key={k} rgb={k in KINDS?rgbOf(k as KindId):[1,3,5].map(i=>parseInt(V.color.slice(i,i+2),16)).join(',')} on={k===kind} className="ntw-type" role="radio" disabled={fixedKind} aria-checked={k===kind} aria-pressed={k===kind} onClick={()=>{if(!fixedKind){reset();setKind(k)}}}><span className="ntw-lens"><K.Icon size={20}/></span><Spread text={K.label}/></Beam>})}</div>
    <div className="ntw-meaning"><span className="ntw-lens-lg"><cur.Icon size={22}/></span><span><Words text={cur.meaning}/></span></div>
    {!fixedKind&&<div className="ntw-type-more" style={{gridTemplateColumns:'1fr'}}><Beam rgb="196,160,255" onClick={()=>setAllTypes(v=>!v)}><Spread text={allTypes?'Основные 8 типов':'Все типы'}/></Beam></div>}
   </div>
  </aside>}

  <section className="ntw-main">
   <div className="ntw-main-glow" aria-hidden="true"/>
   {!typesOpen&&<button type="button" className="ntw-tab" style={cssVars({'--c':curRgb})} aria-label="Открыть выбор типа" onClick={()=>setTypesOpen(true)}><cur.Icon size={20}/></button>}
   <div className="ntw-card">{action&&<div className="ntw-narrow-tabs" role="tablist" aria-label="Переключение режима на узком экране"><button type="button" role="tab" aria-selected={narrowTab==='write'} className={narrowTab==='write'?'is-active':''} onClick={()=>setNarrowTab('write')}>Текст мысли</button><button type="button" role="tab" aria-selected={narrowTab==='engineer'} className={narrowTab==='engineer'?'is-active':''} onClick={()=>setNarrowTab('engineer')}>Инженер · Разбор{result?.cards?.length?` (${result.cards.length})`:""}</button></div>}
    <header className="ntw-head">
     <span className="ntw-title">{existing?'Редактировать': kind==='question'||kind==='fact'||kind==='conclusion'?'Новый':kind==='decision'?'Новое':'Новая'}</span>
     <button type="button" className="ntw-kind" style={cssVars({'--c':curRgb})} aria-expanded={typesOpen} aria-label="Сменить тип" onClick={()=>setTypesOpen(o=>!o)}>
      <cur.Icon size={22}/><span>{cur.label.toLowerCase()}</span><span className="ntw-chev" style={{transform:typesOpen?'rotate(180deg)':undefined}}><ChevronRight size={20} strokeWidth={2.4}/></span>
     </button>
    <button type="button" className="ntw-close" aria-label="Закрыть окно новой мысли" onClick={onClose}>×</button></header>
    {continuationFrom&&<div className="ntw-continuation-pill"><span>↳ Продолжение цепочки:</span> <strong>{continuationFrom}</strong></div>}
    <div className="ntw-field">
     <label htmlFor="ntw-text" className="ntw-sr">Текст мысли</label>
     <textarea id="ntw-text" data-tutorial-id="thought-input" aria-label="Текст мысли" ref={area} readOnly={readOnly||busy} value={text} placeholder="Запиши мысль, вопрос или фрагмент для разбора…" onPaste={onPaste} onSelect={onSelect} onChange={e=>{setText(e.target.value);if(phase!=='idle')reset()}}/>
     <div className="ntw-field-tools"><button type="button" className="ntw-ico" aria-label="Прикрепить файл" onClick={()=>choose('attach')}><Paperclip size={18}/></button><button type="button" className="ntw-ico" aria-label="Голосом" onClick={onVoice}><Mic size={18}/></button></div>
    </div>
    {similarHits.length>0&&!similarHidden&&<div className="ntw-rag-banner" role="status" aria-live="polite">
     <div className="ntw-rag-head">
      <Search size={14}/>
      <strong>Похожая мысль уже есть в базе ({similarHits[0].matchMode}{similarHits[0].createdAt?` · ${similarHits[0].createdAt}`:''})</strong>
      <span className="ntw-rag-folder">{similarHits[0].className}</span>
     </div>
     <blockquote className="ntw-rag-quote">«{similarHits[0].verbatimQuote}»</blockquote>
     <div className="ntw-rag-actions">
      {similarHits[0].canvasId&&<button type="button" onClick={()=>{onClose();location.assign(`/app/canvas/${similarHits[0].canvasId}?focus=${similarHits[0].id}`)}}>Открыть узел</button>}
      <button type="button" onClick={()=>choose('link')}>Связать с ней</button>
      <button type="button" className="is-muted" onClick={()=>setSimilarHidden(true)}>Скрыть</button>
     </div>
    </div>}
    <footer className="ntw-foot">
     {(Object.keys(ACTIONS) as ActionId[]).map(id=>{const A=ACTIONS[id];return <Beam key={id} rgb={A.rgb} on={action===id} className="ntw-act" aria-pressed={action===id} onClick={()=>choose(id)}><span className="ntw-lens-sm"><A.Icon size={18}/></span><Spread text={A.label}/></Beam>})}
     <Beam rgb="255,190,120" className="ntw-save" data-tutorial-id="thought-save" title="Ctrl + Enter" disabled={busy||saving||(fixedKind&&!written)} onClick={()=>void save()}><Spread text={saving?'Сохраняем…':'Сохранить'}/></Beam>
    </footer>
    <div className="ntw-secondary"><button type="button" onClick={onDocument}>Документ</button>{extras}</div>
    {(externalError||notice)&&<p role="alert" className="ntw-error">{externalError||notice}</p>}
   </div>
  </section>
 </div>;
}
