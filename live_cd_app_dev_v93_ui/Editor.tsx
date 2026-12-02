import {NewThoughtEditorSurface,type NewThoughtContext} from './NewThoughtEditorSurface';
import {useDictation} from './useDictation';
import {clipboardRichDocument,plainDocument,type RichNode} from './StructuredEditor';
import {useDialogFocus} from './useDialogFocus';
import {DocumentEditor,DocumentActions} from './DocumentEditor';
import {useThoughtSession,ThoughtContext} from './thoughtSession';
import {KindIcon} from './KindVisuals';
import {learningEvent} from './learningEvents';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowRight,ArrowUp,Layers3,X} from 'lucide-react';

export function KindSelect({value,onChange,kinds}:{value:string;onChange:(v:string)=>void;kinds:Record<string,string>}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[all,setAll]=useState(false);
 const entries=Object.entries(kinds).filter(([k,v])=>v.toLowerCase().includes(query.toLowerCase())&&(all||query||['thought','idea','question','task','hypothesis',value].includes(k)));
 return <div className="kind-picker nodrag nopan"><button className="badge" onClick={()=>setOpen(!open)} aria-expanded={open}><KindIcon kind={value} size={20}/><span>{kinds[value]}</span><span className="kind-chevron" aria-hidden="true">▾</span></button>{open&&<div className="type-menu"><input aria-label="Найти тип" placeholder="Найти тип…" value={query} onChange={e=>setQuery(e.target.value)}/>{entries.map(([k,v])=><button key={k} onClick={()=>{onChange(k);setOpen(false)}}><KindIcon kind={k} size={20}/>{v}</button>)}{!all&&!query&&<button onClick={()=>setAll(true)}>Все типы</button>}</div>}</div>
}

export type SaveMode='manual'|'tree'|'meaning'|'coordinator'|'break';
export function CreateThoughtEditor({draftKey,kinds,initial='',existingId,extras,initialKind='thought',label='Новая мысль',continuationFrom,onSave,onClose,onCompress,renderAI,quick=false,newThoughtContext}:{newThoughtContext?:NewThoughtContext;quick?:boolean;initial?:string;existingId?:string;extras?:ReactNode;draftKey:string;kinds:Record<string,string>;initialKind?:string;label?:string;continuationFrom?:string;onSave:(text:string,kind:string,key:string,mode:SaveMode,existingId?:string,workflowJobId?:string,metadata?:Record<string,unknown>)=>Promise<void|{id:string}>;onCompress?:(id:string,selection?:{text:string;start:number})=>void;onClose:()=>void;renderAI?:(mode:SaveMode,id:string,text:string,back:()=>void,done:()=>void,onText:(text:string)=>void)=>ReactNode}){
 const dialog=useDialogFocus(()=>void close(),{managedMotion:true});
 useEffect(()=>{learningEvent('THOUGHT_OPENED',{existing:!!existingId,quick})},[]);
 const [compressionSelection,setCompressionSelection]=useState<{text:string;start:number}>();
 const [documentOpen,setDocumentOpen]=useState(false);
 const savedNode=useRef<string|undefined>(existingId);
 const sessionStore=useThoughtSession(draftKey,initial,initialKind);const {session,update:changeSession}=sessionStore;
 const [aiFlow,setAiFlow]=useState<{mode:SaveMode;id:string;text:string}|null>(null);
 const content=session.content,kind=session.kind;
 const [busy,setBusy]=useState<SaveMode|null>(null),[error,setError]=useState('');
 const area=useRef<HTMLTextAreaElement>(null),contentRef=useRef(content);contentRef.current=content;
 const update=(v:string,k=kind)=>{contentRef.current=v;try{changeSession({content:v,kind:k})}catch(e){setError((e as Error).message)}};
 const richPreview=session.results.richTextDocument&&session.results.richTextPlain===content;
 const pasteStructured=(event:React.ClipboardEvent<HTMLTextAreaElement>)=>{
  const html=event.clipboardData.getData('text/html'),plain=event.clipboardData.getData('text/plain');
  const imported=clipboardRichDocument(html,plain);
  const hasTable=(nodes:any[]):boolean=>nodes.some(n=>n.type==='table'||(n.children&&hasTable(n.children)));
  if(!hasTable(imported.children))return;event.preventDefault();
  const el=event.currentTarget,before=el.value.slice(0,el.selectionStart),after=el.value.slice(el.selectionEnd);
  const textOf=(nodes:RichNode[]):string=>nodes.map(n=>n.type==='text'?n.text||'':n.type==='br'?'\n':textOf(n.children||[])+(['p','h1','h2','h3','li','tr'].includes(n.type)?'\n':['td','th'].includes(n.type)?'\t':'')).join('');
  const pasted=plain&&plain!==html?plain:textOf(imported.children).trimEnd();
  const next=before+pasted+after,doc={version:1 as const,children:[...(before?plainDocument(before).children:[]),...imported.children,...(after?plainDocument(after).children:[])]};
  contentRef.current=next;changeSession({content:next,results:{...sessionStore.ref.current.results,richTextDocument:doc,richTextPlain:next}});setDocumentOpen(true);
 };
 const save=async(mode:SaveMode,openSavedDocument=false)=>{
  if(busy)return;
  setBusy(mode);setError('');
  try{
   await dictation.stop();
   const latest=contentRef.current;
   if(openSavedDocument&&!latest.trim()&&!savedNode.current){setDocumentOpen(true);return}
   if(!quick&&mode!=='manual'&&renderAI){changeSession({mode,state:mode==='meaning'?'A0':mode==='coordinator'?'C1':'S0'});setAiFlow({mode,id:existingId||'',text:latest});return}
   if(!latest.trim()&&!savedNode.current&&(mode!=='manual'||quick))return;
   const current=sessionStore.ref.current;
   const result=await onSave(latest,kind,current.draftId+':'+current.draftRevision,mode,savedNode.current,session.results.assist?.applied?session.results.assist.job.id:undefined,current.results.richTextPlain===latest&&current.results.richTextDocument?{richTextDocument:current.results.richTextDocument,richTextPlain:latest}:undefined);
   if(openSavedDocument&&!result?.id)throw Error('Сервер не подтвердил сохранение мысли.');
   if(result)savedNode.current=result.id;
   if(mode!=='manual'&&result&&renderAI){setAiFlow({mode,id:result.id,text:latest});return}
   await sessionStore.clear();
   onClose();
   if(openSavedDocument&&result){
    const detail={id:result.id,stage:'edit' as const};
    setTimeout(()=>window.dispatchEvent(new CustomEvent('cd:document-open',{detail})),250);
   }
  }catch(e){setError(String(e instanceof Error?e.message:e))}finally{setBusy(null)}
 };
 const openDocument=()=>save('manual',true);
 const compress=async(selection?:{text:string;start:number})=>{if(busy||!contentRef.current.trim()||!onCompress)return;setBusy('manual');setError('');try{await dictation.stop();await sessionStore.flush();const current=sessionStore.ref.current;const result=await onSave(current.content,current.kind,current.draftId+':'+current.draftRevision,'manual',savedNode.current,undefined,{richTextDocument:current.results.richTextDocument,richTextPlain:current.content});if(!result)throw new Error('Не удалось создать исходную мысль');savedNode.current=result.id;await sessionStore.clear();onClose();onCompress(result.id,selection)}catch(e){setError((e as Error).message)}finally{setBusy(null)}};
 const dictation=useDictation(fragment=>{const next=contentRef.current+(contentRef.current?' ':'')+fragment;update(next);requestAnimationFrame(()=>{if(document.activeElement===area.current)area.current?.setSelectionRange(next.length,next.length)})});
 const close=async()=>{await dictation.stop();onClose()};

 if(aiFlow&&renderAI)return <ThoughtContext.Provider value={sessionStore}><section ref={dialog} className="editor create-thought-v2 creation-flow" role="dialog" aria-modal="true" aria-label="Работа с мыслью">{renderAI(aiFlow.mode,aiFlow.id,aiFlow.text,()=>setAiFlow(null),()=>{localStorage.removeItem(draftKey);onClose()},text=>update(text))}</section></ThoughtContext.Provider>;
 const ensureNewThoughtSource=async(text:string)=>{
  const current=sessionStore.ref.current;
  const result=await onSave(text,current.kind,current.draftId+':'+current.draftRevision,'manual',savedNode.current,undefined,current.results.richTextPlain===text&&current.results.richTextDocument?{richTextDocument:current.results.richTextDocument,richTextPlain:text}:undefined);
  if(result)savedNode.current=result.id;
  if(!savedNode.current)throw Error('Сервер не подтвердил сохранение исходной мысли.');
  return savedNode.current;
 };
 return <ThoughtContext.Provider value={sessionStore}>
  <div className="ntw-owner" inert={documentOpen} aria-hidden={documentOpen||undefined}>
   <NewThoughtEditorSurface store={sessionStore} context={newThoughtContext} onSave={()=>save('manual')} ensureSource={ensureNewThoughtSource}
    onClose={()=>void close()} onDocument={()=>void openDocument()} onVoice={dictation.toggle} dialogRef={dialog} areaRef={area}
    onPaste={pasteStructured} onSelect={e=>{const el=e.currentTarget;setCompressionSelection(el.selectionStart===el.selectionEnd?undefined:{text:el.value.slice(el.selectionStart,el.selectionEnd),start:el.selectionStart})}} existing={!!existingId} busy={!!busy} readOnly={!!richPreview} fixedKind={quick} continuationFrom={continuationFrom}
    error={error||dictation.message||(dictation.listening?'Микрофон включён · '+dictation.seconds+' с':'')}
    attachmentTools={<DocumentActions store={sessionStore} onDocument={()=>void openDocument()}/>}
    extras={<>{richPreview&&<span>Таблица и оформление сохранены. Откройте «Документ» для правки.</span>}{compressionSelection?.text.trim()&&onCompress&&<button type="button" disabled={!!busy} onClick={()=>void compress(compressionSelection)}>Сжать выделенное</button>}{extras}</>}/>
  </div>
  {documentOpen&&<DocumentEditor store={sessionStore} onCompress={onCompress?compress:undefined} onClose={()=>setDocumentOpen(false)}/>}
 </ThoughtContext.Provider>;
}

export function CreateClassEditor({initialName='',memberCount=0,onSave,onClose}:{initialName?:string;memberCount?:number;onSave:(name:string)=>Promise<void>;onClose:()=>void}){
 const classDialog=useDialogFocus(onClose);
 useEffect(()=>{learningEvent("CLASS_EDITOR_OPENED")},[]);
 const [name,setName]=useState(initialName),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const save=async()=>{if(!name.trim()||busy)return;setBusy(true);setError('');try{await onSave(name.trim());onClose()}catch(e){setError(String(e instanceof Error?e.message:e))}finally{setBusy(false)}};
 return <section ref={classDialog} className="editor create-thought-v2 create-class-v2 reference-ui" role="dialog" aria-modal="true" aria-label="Новый класс" onKeyDown={e=>{if(e.key==='Escape')onClose();if(e.key==='Enter'){e.preventDefault();void save()}}}>
  <header className="create-head reveal-1"><div className="create-heading"><span className="create-heading-icon class-icon"><Layers3 size={28}/></span><div><h2>Создать класс</h2></div></div><button className="icon" aria-label="Закрыть окно нового класса" onClick={onClose}><X size={24}/></button></header>
  <div className="class-fields reveal-2"><p>{memberCount?`В новый класс будут перенесены выбранные блоки: ${memberCount}.`:'Пустой класс. Существующие блоки останутся на своих местах.'}</p><input autoFocus aria-label="Название класса" placeholder="Название класса" value={name} onChange={e=>setName(e.target.value)} maxLength={120}/></div>
  {error&&<div role="alert" className="create-error">{error}</div>}
  <footer className="class-actions reveal-4"><button data-tutorial-id="group-save" className="primary create-primary" disabled={!name.trim()||busy} onClick={()=>void save()}>{busy?'Создаём…':'Создать класс'} <ArrowRight size={18}/></button></footer>
 </section>
}

export function Editor({draftKey,kinds,initial='',initialKind='thought',label='Редактор мысли',onSave,onClose}:{draftKey:string;kinds:Record<string,string>;initial?:string;initialKind?:string;label?:string;onSave:(text:string,kind:string,key:string)=>Promise<void>;onClose:()=>void}){
 const saved=(()=>{try{return JSON.parse(localStorage.getItem(draftKey)||'null')}catch{return null}})();
 const [content,setContent]=useState<string>(saved?.content??initial),[kind,setKind]=useState(saved?.kind??initialKind),[key,setKey]=useState<string>(saved?.key??crypto.randomUUID()),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const update=(v:string,k=kind)=>{setContent(v);setKind(k);const next=crypto.randomUUID();setKey(next);if(v.trim())localStorage.setItem(draftKey,JSON.stringify({content:v,kind:k,key:next}));else localStorage.removeItem(draftKey)};
 const save=async()=>{if(!content.trim()||busy)return;setBusy(true);setError('');try{await onSave(content,kind,key);localStorage.removeItem(draftKey);onClose()}catch(e){setError(String(e instanceof Error?e.message:e))}finally{setBusy(false)}};
 return <section className="editor" aria-label="Редактор мысли"><div className="editor-top"><span>{label}</span><KindSelect value={kind} onChange={k=>update(content,k)} kinds={kinds}/><button className="icon" aria-label="Закрыть редактор" onClick={onClose}><X size={16}/></button></div><div className="rich-edit-tools" aria-label="Форматирование">{[['Жирный','**текст**'],['Курсив','*текст*'],['Список','\n- пункт'],['Нумерация','\n1. пункт'],['Цитата','\n> цитата']].map(([label,mark])=><button key={label} type="button" onClick={()=>setContent(v=>v+mark)}>{label}</button>)}</div><textarea autoFocus aria-label="Текст мысли" value={content} onChange={e=>update(e.target.value)} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();void save()}if(e.key==='Escape')onClose()}}/><div className="editor-bottom"><span className="muted">{content?'Черновик на этом устройстве':'Ctrl + Enter — сохранить'}</span><button className="primary" disabled={busy||!content.trim()} onClick={()=>void save()}>Сохранить <ArrowUp size={16}/></button></div>{error&&<div role="alert" className="error">{error}</div>}</section>
}
