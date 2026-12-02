import {useMemo,useState,type ReactNode,type RefObject} from 'react';
import {NewThoughtWindow,type Engine} from './NewThoughtWindow';
import {useNewThoughtEngine,type NewThoughtEngineOptions} from './newThoughtEngine';
import {plainDocument} from './StructuredEditor';
import type {SessionStore} from './thoughtSession';
import type {Boot} from './api';

export type NewThoughtContext=Pick<NewThoughtEngineOptions,'canvasId'|'boot'|'mutate'|'onApplied'>;
export function NewThoughtEditorSurface({store,context,onSave,ensureSource,onClose,onDocument,onVoice,attachmentTools,extras,error,busy,readOnly,dialogRef,areaRef,onPaste,onSelect,existing,fixedKind=false,continuationFrom}:{
 store:SessionStore;context?:NewThoughtContext;onSave:()=>Promise<void>;ensureSource:(text:string)=>Promise<string>;
 onClose:()=>void;onDocument:()=>void;onVoice:()=>void;attachmentTools:ReactNode;extras?:ReactNode;
 error:string;busy:boolean;readOnly:boolean;dialogRef:RefObject<HTMLElement|null>;areaRef:RefObject<HTMLTextAreaElement|null>;
 onPaste:(event:React.ClipboardEvent<HTMLTextAreaElement>)=>void;onSelect?:(event:React.SyntheticEvent<HTMLTextAreaElement>)=>void;existing:boolean;fixedKind?:boolean;continuationFrom?:string;
}){
 const [applying,setApplying]=useState(false);
 const [inputError,setInputError]=useState('');
 const fallback={token:'',build_id:'',entities:[],kinds:{},relations:{},levels:{},capacities:{},packs:{},ai_available:false,embeddings_available:false} as Boot;
 const binding=useNewThoughtEngine({store,canvasId:context?.canvasId||'',boot:context?.boot||fallback,
  mutate:context?.mutate||(async()=>{throw Error('Контекст холста недоступен. Сохраните мысль и откройте её на холсте.')}),
  onApplied:context?.onApplied||(()=>{}),ensureSource,onApplying:setApplying,
  onAppend:text=>{
   const current=store.ref.current,rich=current.results.richTextDocument;
   if(rich&&current.results.richTextPlain===current.content){
    const addition=text.slice(current.content.length);
    store.update({content:text,results:{...current.results,richTextDocument:{...rich,children:[...rich.children,...plainDocument(addition).children]},richTextPlain:text}});
   }else store.update({content:text});
  },
 });
 const engine=useMemo<Engine>(()=>({...binding.engine,cancel:binding.cancel}),[binding.engine,binding.cancel]);
 const available=useMemo<Engine>(()=>context?.canvasId?engine:{...engine,
  async split(){throw Error('Сначала сохраните мысль на холсте: контекст разбора ещё не создан.')},
  async develop(){throw Error('Сначала сохраните мысль на холсте: контекст помощника ещё не создан.')},
  async link(){throw Error('Сначала сохраните мысль на холсте: контекст поиска ещё не создан.')},
 },[engine,context?.canvasId]);
 return <NewThoughtWindow text={store.session.content} kind={store.session.kind} onText={text=>{try{store.update({content:text});setInputError('')}catch(e){setInputError((e as Error).message)}}} onKind={kind=>{if(fixedKind)return;binding.cancel();store.update({kind})}}
  kinds={context?.boot.kinds||{thought:'Мысль',idea:'Идея',question:'Вопрос',hypothesis:'Гипотеза',decision:'Решение',task:'Задача',fact:'Факт',goal:'Цель'}}
  engine={available} onSave={onSave} onClose={onClose} onVoice={onVoice} onDocument={onDocument} attachmentTools={attachmentTools} extras={extras}
  readOnly={readOnly} busy={busy||applying} externalError={inputError||error} dialogRef={dialogRef} textAreaRef={areaRef} onPaste={onPaste} onSelect={onSelect} existing={existing} fixedKind={fixedKind} continuationFrom={continuationFrom}/>;
}
