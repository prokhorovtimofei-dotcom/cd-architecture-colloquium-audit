import {displayedCanvasViews,rawGroupDragPosition} from './classFrameProjection';
import {activeClassMemberCounts} from './workspaceData';
import {guardedWorkspaceNavigation} from './workspaceNavigation';
import {CanvasWelcome} from './CanvasWelcome';
import {CanvasPresentation} from './CanvasTour';
import {CanvasNavigator} from './CanvasNavigator';
import {useCanvasFragmentImport} from './CanvasFragmentImport';
import {activeCanvasProjection,isActiveCanvasEntity,retainLiveCanvasNodes,retainLiveSelection} from './canvasLifecycle';
import {cardReadingMode} from './cardReadingMode';
import {nextCardDisplayMode} from './cardDisplayMode';
import {useCardDisplayModes} from './useCardDisplayModes';
import {cardReadingWindow} from './cardReadingWindow';
import {canvasEdgeFocus,edgeFocusClass,canvasEdgeInteraction} from './canvasEdgeFocus';
import {MIN_CANVAS_ZOOM,MAX_CANVAS_ZOOM,shouldFrameOpenedCanvas} from './canvasCameraSettings';
import {CompactCardHeading,FittedCardTitle} from './CompactCardHeading';
import {DiagramExportButton,canvasExportGraph} from './DiagramExportButton';
import {CreationOverlay} from './CreationOverlay';
import {CardDocumentPreview} from './CardDocumentPreview';
import {cardHeadingSource} from './cardDocumentData';
import {ThoughtSearchChat} from './ThoughtSearchChat';
import {GuidedReview} from './GuidedReview';
import {MessageCircle} from 'lucide-react';
import {useDialogFocus} from './useDialogFocus';
import {clipboardImages,compactImage} from './clipboardImages';
import {upload,request} from './api';
import {ExportRegionPicker} from './ExportRegionPicker';
import {expandExportScope} from './diagramExportModel';
import {SpontaneousIdeas} from './SpontaneousIdeas';
import {CardAttachments,attachFiles,cardPreviewFor,materialsFor} from './CardAttachments';
import {ImageBlock,isImageBlock} from './ImageBlock';
import {useCanvasImageBlocks} from './useCanvasImageBlocks';
import {CanvasHistory} from './CanvasHistory';
import {RelationDialog} from './RelationDialog';
import {useSemanticReveal} from './useSemanticReveal';
import {useSmoothWheel} from './useSmoothWheel';
import {createCanvasActivityGate,createCanvasInteractionOwner} from './canvasActivity';
import {rightPanCamera,NAVIGATION_EXCLUDED,type Camera} from './canvasGestures';
import {displayedCardSize,CARD_MIN_SIZE} from './cardSize';
import {measureFittedCard} from './cardGeometry';
import {objectText} from './objectText';
import './card-sizing.css';
import {useCulledNodes} from './useCulledNodes';
import {BatchedEdges} from './BatchedEdges';
import {cableArrowScale} from './cableGradient';
import {useRoutedEdges} from './useRoutedEdges';
import {CanvasMetrics} from './CanvasMetrics';
import './canvas-performance.css';
import './canvas-motion.css';
import './canvas-clarity.css';
import {SectionLayoutDialog} from './SectionLayoutDialog';
import {CatalogIcon,DiagramMiniature} from './DocumentDiagrams';
import {CanvasDocumentPanel} from './CanvasDocumentPanel';
import {PaneChoice} from './PaneChoice';
import {NextStepGhost} from './NextStepGhost';
import {UniversalStructurerHeaderButton} from './UniversalStructurerModal';
import {Coordinator} from './Coordinator';
import {contextCamera,localContext,type Viewport} from './contextCamera';
import {learningEvent} from './learningEvents';
import {thoughtSequence} from './thoughtSequence';
import {GenerationStatus,type GenerationPhase} from './GenerationStatus';
import {requestDelete} from './DeleteDialog';
import {KnowledgeModel} from './KnowledgeModel';
import {createEdgeRouter} from './edgeRouting';
import {RichText} from './RichText';
import {MeaningComposer} from './MeaningComposer';
import {createPortal} from 'react-dom';
import {ZoomLabel} from './ZoomLabel';
import {ClassCard} from './ClassCard';
import {NodePorts} from './NodePorts';
import {canvasEndpointIndex,resolveCanvasConnection} from './canvasConnections';
import {canvasNodeMetadata,classSemanticMode,createNodePresentationCache,modelSemanticMode,summarizeLiftedPolarity,thoughtSemanticMode,translateClassMembers,translateModelMembers,type SemanticMode} from './canvasPresentation';

import {ThinkingPanel,thoughtActions} from './ThinkingPanel';
import {LearningDock} from './LearningDock';
import {memo,useEffect,useMemo,useState,useCallback,useRef,createContext,useContext,type CSSProperties} from 'react';
import {ReactFlow,ReactFlowProvider,Background,Controls,NodeResizer,applyNodeChanges,useReactFlow,MarkerType,ConnectionMode,SelectionMode,type Node,type Edge,type NodeProps} from '@xyflow/react';
import {Link2,Zap,MoreHorizontal,Settings2,Plus,ChevronDown,ChevronRight,Layers,ArrowRight,ArrowUpRight,Pin,ArrowLeft,Map as MapIcon,Maximize,Network,Sparkles,Play,X,FileText} from 'lucide-react';
import {Entity,Boot} from './api';
import {KindSelect,CreateClassEditor,CreateThoughtEditor,type SaveMode} from './Editor';
import {KindIcon,visualFor} from './KindVisuals';
import {ThoughtEdge,ActiveConnection} from './ThoughtEdge';
import {TreeAssistant} from './TreeAssistant';
import {QuietTip} from './QuietTip';
import {FolderInspectorFlyout} from './FolderInspectorFlyout';
import {SelectionToBlockFloatingBar,SmartBlockCycleOverlay,areSmartHintsEnabled,isRecentlyBornEdge,isRecentlyBornObject,markBornEdge,markBornObject,setSmartHintsEnabled} from './BlockCycleAndHints';
import {StageAndPlannerDock} from './StageAndPlannerDock';
import {AiSelectionAndPathsDock} from './AiPathsAndSelectionBar';

type Context={boot:Pick<Boot,'kinds'|'entities'>;edit:(e:Entity)=>void;mutate:(op:string,p:any,key?:string)=>Promise<any>;capture:(cls?:string,pos?:{x:number;y:number})=>void;think:(ids:string[],op:string)=>void;grow:(id:string,height:number,width?:number)=>void;building:boolean};
const Ctx=createContext<Context>(null!);
function trimWordBudget(s:string,max:number){
 if(s.length<=max)return s;
 const cut=s.slice(0,max),sp=cut.lastIndexOf(' ');
 return (sp>=Math.floor(max*.62)?cut.slice(0,sp):cut).trim();
}
function extractHFacade(e:Entity,fallback:string){
 const raw=(typeof e.summary==='string'&&e.summary.trim()&&e.summary.trim()!==String(e.title||'').trim()&&e.summary.trim()!==String(e.content||'').trim()?e.summary:fallback).trim();
 if(!raw)return {claim:'',code:'',fullClaim:'',fullCode:''};
 const lines=raw.split('\n').map(s=>s.trim()).filter(Boolean);
 if(lines.length>=2&&lines[1].startsWith('`')){
  const fullClaim=lines[0],fullCode=lines[1].replace(/^`+|`+$/g,'');
  return {claim:trimWordBudget(fullClaim,72),code:fullCode.slice(0,38),fullClaim,fullCode};
 }
 const codeIdx=lines.findIndex((l,i)=>i>0&&/^[ƒ`]|(::|->|softmax|expf?\(|∑|∇|Δθ|struct |class |namespace |constexpr |O\(|P\(|E\[)/i.test(l));
 const fullCode=codeIdx>=0?lines[codeIdx].replace(/^`+|`+$/g,''):'';
 const fullClaim=(lines.filter((_,i)=>i!==codeIdx).join(' ')||lines[0]||'').trim();
 return {claim:trimWordBudget(fullClaim,72),code:fullCode.slice(0,38),fullClaim,fullCode};
}
function cardBodyFallback(title:string,shown:string):string{
 const raw=shown.trim();
 if(!raw)return '';
 const cleanTitle=String(title||'').trim();
 const nl=raw.indexOf('\n');
 if(nl>=0){
  const first=raw.slice(0,nl).replace(/^#+\s*/,'').trim();
  if(cleanTitle&&first.toLocaleLowerCase()===cleanTitle.toLocaleLowerCase()){
   return raw.slice(nl+1).trimStart();
  }
  return raw;
 }
 if(cleanTitle&&raw.toLocaleLowerCase()===cleanTitle.toLocaleLowerCase())return '';
 if(cleanTitle&&raw.toLocaleLowerCase().startsWith(cleanTitle.toLocaleLowerCase())&&raw.length>cleanTitle.length+2){
  return raw.slice(cleanTitle.length).replace(/^[\s—–\-:;,.]+/,'').trimStart()||raw;
 }
 return raw;
}
function useStableEntities(items:Entity[]){const cache=useRef<Entity[]>([]);if(cache.current.length!==items.length||items.some((e,i)=>e!==cache.current[i]))cache.current=items;return cache.current}
function ThoughtNodeView({data,selected,width,height}:NodeProps){
 const mode=data.readingExpanded?'full':data.semanticMode;
 const [textSelection,setTextSelection]=useState(false);
 const {boot,edit,mutate,think}=useContext(Ctx);
 const e=data.obj as Entity,v=data.view as Entity;
 const [editingTitle,setEditingTitle]=useState(false);
 const [titleDraft,setTitleDraft]=useState(String(e.title||''));
 const titleInputRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(!editingTitle)setTitleDraft(String(e.title||''))},[e.title,editingTitle]);
 useEffect(()=>{if(editingTitle){titleInputRef.current?.focus({preventScroll:true});titleInputRef.current?.select()}},[editingTitle]);
 const commitTitle=async()=>{
  const next=titleDraft.trim();
  setEditingTitle(false);
  if(!next||next===String(e.title||'').trim())return;
  await mutate('object.update',{id:e.id,version:e.version,title:next}).catch(()=>{});
 };
 const savedSize=displayedCardSize(v.size,!!v.manual_size),compactSize={width:width??savedSize.width,height:height??savedSize.height},compactHeaderHeight=Math.min(140,compactSize.height*.36);
 const reveal=useSemanticReveal(String(mode));
 const manualKey=(data.manualCompact?'c':'')+(data.readingExpanded?'r':'');
 const prevManual=useRef(manualKey);
 const [fold,setFold]=useState<''|' cd-reading-open'|' cd-reading-close'>('');
 useEffect(()=>{
  const before=prevManual.current;prevManual.current=manualKey;
  if(before===manualKey)return;
  const opened=manualKey.includes('r')&&!before.includes('r'),closed=manualKey.includes('c')&&!before.includes('c');
  if(!opened&&!closed)return;
  setFold(opened?' cd-reading-open':' cd-reading-close');
  const t=window.setTimeout(()=>setFold(''),520);
  return()=>window.clearTimeout(t);
 },[manualKey]);
 const [details,setDetails]=useState(!!v.detail_open);
 const visual=visualFor(e.kind);
 const copy=useRef<HTMLDivElement>(null);
 const [expanded,setExpanded]=useState(!!v.content_expanded);
 const body=objectText(e);
 const readingWindow=useMemo(()=>cardReadingWindow(body,compactSize.width,compactSize.height),[body,compactSize.width,compactSize.height]);
 const long=body.length>3200;
 const shown=long&&!expanded?body.slice(0,3200)+'…':body;
 const preview=useMemo(()=>cardPreviewFor(e),[e]);
 const bodyBelowTitle=useMemo(()=>cardBodyFallback(String(e.title||''),shown),[e.title,shown]);
 const hFacade=useMemo(()=>extractHFacade(e,preview.text||body),[e,preview.text,body]);
 const materials=materialsFor(boot.entities,e.id);
 const mediaOnly=!body.trim()&&(preview.images.length>0||materials.some(m=>m.mime?.startsWith('image/')));
 // If title was saved as a 1-2 char accidental stub (e.g. "а") while content has a real line, prefer readable heading unless user edits it
 const displayHeading=useMemo(()=>{
  const t=String(e.title||'').trim();
  if(t.length<=2){
   const firstGood=body.split('\n').map(s=>s.replace(/^#+\s*/,'').trim()).find(s=>s.length>2);
   if(firstGood)return firstGood.slice(0,140);
  }
  return t||'Мысль';
 },[e.title,body]);

 if(isImageBlock(e))return <ImageBlock entity={e} view={v} selected={selected} mutate={mutate}/>;

 // Unified single <article> across all zoom modes (overview / compact-full / full) so text NEVER unmounts or blinks on zoom!
 return <article onDragOver={ev=>{if(ev.dataTransfer.types.includes('Files'))ev.preventDefault()}} onDrop={ev=>{if(ev.dataTransfer.files.length){ev.preventDefault();ev.stopPropagation();void attachFiles(Array.from(ev.dataTransfer.files),v.canvas_id,e.id).catch(err=>window.dispatchEvent(new CustomEvent('cd:attachment-error',{detail:err.message})))}}} ref={reveal} style={{'--thought-accent':visual.color,'--thought-secondary':visual.secondary,'--card-heading-font':'20px'} as CSSProperties} className={'thought-node'+fold+' semantic-'+String(mode||'full')+(mediaOnly?' media-only':'')+((v.manual_size||data.resizing)&&compactSize.height<300?' size-tight':'')+' hierarchy-'+String(data.hierarchy||'child')+' kind-'+e.kind+' '+(e.kind==='task'?'task-node ':'')+(e.execution==='completed'?'is-cycle-completed ':'')+(selected?'is-selected ':'')+(data.aiSelected?'ai-selected ':'')+(data.aiBusy?'ai-processing':'')+(data.manualCompact?' manual-compact':'')+(data.readingExpanded?' is-reading-expanded':'')+(e.metadata?.coordinator216?.state==='PARKED'?' is-deferred':'')} data-tutorial-id="node" data-object-id={e.id} data-class-id={e.primary_class||undefined}><NodePorts/><NodeResizer isVisible={selected} minWidth={CARD_MIN_SIZE.width} minHeight={CARD_MIN_SIZE.height} maxWidth={10000} maxHeight={10000} onResizeEnd={async(_,r)=>{await mutate('presentation.update',{id:v.id,version:v.version,manual_size:true,size:{width:r.width,height:r.height},position:{x:r.x,y:r.y}})}}/><ZoomLabel entity={e} kind={boot.kinds[e.kind]}/>{Boolean(data.manualCompact)&&<div className="manual-compact-label"><CompactCardHeading label={cardHeadingSource(e)} kind={e.kind} width={compactSize.width} height={compactSize.height}/></div>}<div className="node-top"><span className="type-rail" aria-hidden="true"/><span className="node-emblem">{e.metadata?.diagramIcon?<CatalogIcon name={e.metadata.diagramIcon}/>:<KindIcon kind={e.kind} size={24}/>}</span>{editingTitle?(
  <input
   ref={titleInputRef}
   className="card-inline-title-input nodrag nopan"
   aria-label="Заголовок блока"
   maxLength={300}
   value={titleDraft}
   onChange={ev=>setTitleDraft(ev.target.value)}
   onPointerDown={ev=>ev.stopPropagation()}
   onClick={ev=>ev.stopPropagation()}
   onDoubleClick={ev=>ev.stopPropagation()}
   onBlur={()=>void commitTitle()}
   onKeyDown={ev=>{
    ev.stopPropagation();
    if(ev.key==='Enter'){ev.preventDefault();void commitTitle();}
    if(ev.key==='Escape'){ev.preventDefault();setTitleDraft(String(e.title||''));setEditingTitle(false);}
   }}
  />
 ):(
  <h3
   className="card-editable-heading"
   title={selected?'Нажмите, чтобы изменить заголовок':displayHeading}
   onClick={ev=>{
    if(selected&&mode!=='overview'){
     ev.stopPropagation();
     setTitleDraft(displayHeading);
     setEditingTitle(true);
    }
   }}
  >
   {displayHeading}
  </h3>
 )}<KindSelect value={e.kind} kinds={boot.kinds} onChange={kind=>mutate('object.update',{id:e.id,version:e.version,kind})}/>{selected&&mode!=='overview'&&<button type="button" className="card-quick-edit-btn nodrag nopan" title="Открыть в окне мысли для правки" onClick={ev=>{ev.stopPropagation();window.dispatchEvent(new CustomEvent('cd:open-edit-thought',{detail:{objectId:e.id,initialContent:body||String(e.title||''),initialKind:e.kind}}))}}>Править</button>}</div>{(hFacade.claim||hFacade.code)&&<div className="card-h-facade">{hFacade.claim&&<p className="card-h-claim" title={hFacade.fullClaim||hFacade.claim}>{hFacade.claim}</p>}{hFacade.code&&<code className="card-h-sig" title={hFacade.fullCode||hFacade.code}>{hFacade.code}</code>}</div>}{Boolean(bodyBelowTitle.trim()||e.metadata?.richTextDocument?.children?.length||e.rationale)&&<div ref={copy} className={'thought-copy nopan'+(textSelection?' nodrag text-selecting':'')+(mode!=='full'?' is-clamped-soft':'')} onPointerDown={ev=>{if(textSelection)ev.stopPropagation()}}>{long&&mode==='full'&&<button className="nodrag expand-card" onClick={async()=>{const next=!expanded;setExpanded(next);await mutate('presentation.update',{id:v.id,version:v.version,content_expanded:next,...(!next?{size:{...v.size,height:420}}:{})})}}>{expanded?'Свернуть подробности':'Раскрыть полностью'}</button>}<div className="full-explanation"><CardDocumentPreview entity={e} fallback={bodyBelowTitle} readingBudget={mode==='full'?readingWindow.budget:undefined}/></div>{e.rationale&&<><button className="nodrag" onClick={async()=>{const next=!details;setDetails(next);await mutate('presentation.update',{id:v.id,version:v.version,detail_open:next,...(!next?{size:{...v.size,height:420}}:{})})}}>{details?'Свернуть обоснование':'Раскрыть обоснование'}</button>{details&&<p className="rationale">{e.rationale}</p>}</>}</div>}<aside className="action-rail nodrag nopan"><KindSelect value={e.kind} kinds={boot.kinds} onChange={kind=>mutate('object.update',{id:e.id,version:e.version,kind})}/>{thoughtActions.slice(0,3).map(([op,label])=><button data-tutorial-id={op} key={op} onClick={()=>think([e.id],op)}>{label}</button>)}<button onClick={()=>mutate('presentation.update',{id:v.id,version:v.version,collapsed:!v.collapsed})}>{v.collapsed?'Раскрыть ветвь':'Свернуть ветвь'}</button>{<button data-tutorial-id="continue" onClick={()=>think([e.id],'continue')}>Продолжить мысль</button>}<button onClick={()=>window.dispatchEvent(new CustomEvent('cd:compression-open',{detail:e.id}))}>Сжать и связать</button><button onClick={()=>edit(e)}>Ещё</button><button data-tutorial-id="delete" data-object-id={e.id} onClick={()=>requestDelete(e.id)}>Удалить…</button><button data-tutorial-id="pin" onClick={()=>mutate('presentation.update',{id:v.id,version:v.version,manual_pin:!v.manual_pin})}>{v.manual_pin?'Открепить':'Закрепить'}</button></aside>{e.metadata?.diagrams?.length>0&&(()=>{const diagram=boot.entities.find(d=>d.id===e.metadata.diagrams[0]);return diagram?<DiagramMiniature diagram={diagram} onOpen={()=>window.dispatchEvent(new CustomEvent('cd:diagram-navigate',{detail:diagram.canvas_id}))}/>:<button className="diagram-card-link nodrag nopan" onClick={()=>window.dispatchEvent(new CustomEvent('cd:document-open',{detail:e.id}))}><Network/>Схемы внутри · {e.metadata.diagrams.length}</button>})()}<CardAttachments entity={e} canvasId={v.canvas_id} materials={materials} canvasMode={mode==='full'?'full':'compact-full'} inlineImages={preview.images}/></article>}
const ThoughtNode=memo(ThoughtNodeView,(a,b)=>a.selected===b.selected&&a.width===b.width&&a.height===b.height&&['obj','view','batched','semanticMode','manualCompact','freezeGeometry','readingExpanded','resizing','aiSelected','aiBusy','hierarchy'].every(k=>a.data[k]===b.data[k]));
function MaterialNode({data}:NodeProps){const e=data.obj as Entity;const url=`/api/materials/${e.id}`;return <article className="material-node"><NodePorts/>{e.mime.startsWith('image')?<img src={url} alt={e.name}/>:e.mime.startsWith('audio')?<audio controls src={url}/>:e.mime.startsWith('video')?<video controls src={url}/>:<a href={url} target="_blank" rel="noreferrer">Открыть текст</a>}<footer>{e.name}</footer></article>}
const edgeTypes={thoughtCable:ThoughtEdge};
const nodeTypes={thought:ThoughtNode,class:ClassCard,knowledge_model:KnowledgeModel,material:MaterialNode};
export function Canvas(props:{boot:Boot;canvas:Entity;mutate:Context['mutate'];edit:Context['edit'];focusId?:string;onFocusDone:()=>void;onAssistant:()=>void;onNavigate:(path:string)=>void}){return <ReactFlowProvider><Board {...props}/></ReactFlowProvider>}
function Board({boot,canvas,mutate:latestMutate,edit:latestEdit,focusId,onFocusDone,onAssistant,onNavigate}:Parameters<typeof Canvas>[0]){
 // Parent saves refresh callbacks as well as the camera. Cards need current
 // handlers without subscribing their content to every camera-only response.
 const callbacks=useRef({mutate:latestMutate,edit:latestEdit});callbacks.current={mutate:latestMutate,edit:latestEdit};
 const mutate=useCallback<Context['mutate']>((...args)=>callbacks.current.mutate(...args),[]),edit=useCallback<Context['edit']>(e=>callbacks.current.edit(e),[]);
 useEffect(()=>{const create=(event:Event)=>{setClassMembers((event as CustomEvent).detail.ids);setNaming('class');setName('')};window.addEventListener('cd:coordinator-create-class',create);return()=>window.removeEventListener('cd:coordinator-create-class',create)},[]);
 const [mobHints,setMobHints]=useState(()=>localStorage.getItem('cd:mob-hints')==='true');useEffect(()=>{const update=()=>setMobHints(localStorage.getItem('cd:mob-hints')==='true');window.addEventListener('cd:mob-hints',update);return()=>window.removeEventListener('cd:mob-hints',update)},[]);
 const [historyIds,setHistoryIds]=useState<string[]>([]);
 const presentationActive=useRef(false),[presentationPins,setPresentationPins]=useState<string[]>([]);
 const setPresentationActive=useCallback((active:boolean)=>{presentationActive.current=active},[]);
 const [exportSelecting,setExportSelecting]=useState(false);const closeExportSelection=useCallback(()=>setExportSelecting(false),[]);
 useEffect(()=>setExportSelecting(false),[canvas.id]);
 const exportGraph=async(ids:string[])=>{const fresh=await request(`/api/bootstrap?scope=canvas&canvas_id=${encodeURIComponent(canvas.id)}`) as Boot;const current=fresh.entities.find(e=>e.id===canvas.id);return canvasExportGraph(fresh.entities,canvas.id,current?.name||current?.title||canvas.name||'Карта мыслей',ids)};
 const clickSelection=useRef<string[]>([]);const [documentStage,setDocumentStage]=useState<'read'|'edit'>('read');const paneCreateTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>{clearTimeout(paneCreateTimer.current)},[]);
 const [documentId,setDocumentId]=useState<string|null>(()=>new URLSearchParams(location.search).get('document')),[replay,setReplay]=useState(false);
 const documentRef=useRef(documentId),documentOpenRun=useRef(0);documentRef.current=documentId;
 const [documentNavigationError,setDocumentNavigationError]=useState('');
 const openDocument=useCallback((id:string,stage?:'read'|'edit',after?:()=>void)=>{const run=++documentOpenRun.current;return guardedWorkspaceNavigation(()=>{if(run!==documentOpenRun.current)return;if(stage)setDocumentStage(stage);after?.();documentRef.current=id;setDocumentId(id);setDocumentNavigationError('')}).catch(error=>{if(run===documentOpenRun.current)setDocumentNavigationError((error as Error).message);return false})},[]);
 useEffect(()=>()=>{documentOpenRun.current++},[]);
 const compactTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),replayTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>{const initial=new URLSearchParams(location.search).get('document');if(initial)void openDocument(initial,'read');setReplay(false);return()=>{clearTimeout(compactTimer.current);clearTimeout(replayTimer.current)}},[canvas.id]);
 useEffect(()=>{const open=(ev:Event)=>onNavigate('/app/canvas/'+(ev as CustomEvent<string>).detail);window.addEventListener('cd:diagram-navigate',open);return()=>window.removeEventListener('cd:diagram-navigate',open)},[onNavigate]);
 const [compressionSelection,setCompressionSelection]=useState<{text:string;start:number}>();
 const [compressionId,setCompressionId]=useState<string|null>(null);
 useEffect(()=>{const open=(ev:Event)=>{void openDocument((ev as CustomEvent<string>).detail,'edit',()=>{setCompressionSelection(undefined);setCompressionId((ev as CustomEvent<string>).detail)})};window.addEventListener('cd:compression-open',open);return()=>window.removeEventListener('cd:compression-open',open)},[]);
 useEffect(()=>{
  const open=(ev:Event)=>{
   const {detail}=ev as CustomEvent<string|{id:string;stage:'edit'}>;
   if(typeof detail==='string')void openDocument(detail);
   else void openDocument(detail.id,detail.stage);
  };
  window.addEventListener('cd:document-open',open);
  return()=>window.removeEventListener('cd:document-open',open);
 },[openDocument]);
 const [replaySpeed,setReplaySpeed]=useState(1);
 const replayStructure=()=>{clearTimeout(replayTimer.current);setReplay(true);replayTimer.current=setTimeout(()=>setReplay(false),(nodes.length*80+600)/replaySpeed)};

 const [coordinator,setCoordinator]=useState(false);
 const [coordinatorSelecting,setCoordinatorSelecting]=useState(false);
 const [coordinatorSeed,setCoordinatorSeed]=useState<string[]>([]),[recentSplit,setRecentSplit]=useState<string[]>([]),[startCoordSelection,setStartCoordSelection]=useState(false);
 const [coordinatorPicked,setCoordinatorPicked]=useState<string[]>([]);
 useEffect(()=>{const f=(e:Event)=>setCoordinatorPicked((e as CustomEvent).detail);window.addEventListener("cd:coordinator-selection-preview",f);return()=>window.removeEventListener("cd:coordinator-selection-preview",f)},[]);
 useEffect(()=>{const f=(e:Event)=>setCoordinatorSelecting(!!(e as CustomEvent).detail);window.addEventListener('cd:coordinator-selection-mode',f);return()=>window.removeEventListener('cd:coordinator-selection-mode',f)},[]);
 const [meaning,setMeaning]=useState(false),[aiIds,setAiIds]=useState<string[]>([]),[aiBusy,setAiBusy]=useState(false),[contextIds,setContextIds]=useState<string[]>([]),[lessonEvent,setLessonEvent]=useState('');
 const [searchChat,setSearchChat]=useState(false),[guidedOpen,setGuidedOpen]=useState(false),[guidedHelp,setGuidedHelp]=useState<string|null>(null);const [classMembers,setClassMembers]=useState<string[]>([]);const [placement,setPlacement]=useState<{node:Node;target:string|null}|null>(null);const [placementBusy,setPlacementBusy]=useState(false);const [placementError,setPlacementError]=useState('');
 const placementRef=useDialogFocus(()=>{if(!placementBusy)setPlacement(null)});
 const [thinking,setThinking]=useState<{ids:string[];op:string}|null>(null);const [depthLimit,setDepthLimit]=useState(100),[showCross,setShowCross]=useState(true),[thoughtScale,setThoughtScale]=useState<1|2|3|4>(3),[modelClasses,setModelClasses]=useState<string[]>([]);const flow=useReactFlow();const imageBlocks=useCanvasImageBlocks({canvasId:canvas.id,mutate,screenToFlowPosition:flow.screenToFlowPosition,entities:boot.entities});const fragmentImport=useCanvasFragmentImport({canvas,screenToFlowPosition:flow.screenToFlowPosition,onImported:changed=>{const imported=changed.filter(e=>e.entity==='presentation'&&!e.deleted);if(!imported.length)return;const ids=imported.map(e=>e.id);setSelected(ids);setNodes(ns=>ns.map(n=>n.selected===ids.includes(n.id)?n:{...n,selected:ids.includes(n.id)}));const x=Math.min(...imported.map(v=>v.position.x)),y=Math.min(...imported.map(v=>v.position.y)),right=Math.max(...imported.map(v=>v.position.x+v.size.width)),bottom=Math.max(...imported.map(v=>v.position.y+v.size.height));requestAnimationFrame(()=>void flow.fitBounds({x,y,width:right-x,height:bottom-y},{padding:.12,duration:reduced()?0:220}))}});const lastMeaningful=useRef<{position:{x:number;y:number};class_id?:string}|null>(null);const [treeOpen,setTreeOpen]=useState(false);const [classTree,setClassTree]=useState(false);const [nodes,setNodes]=useState<Node[]>([]),[selected,setSelected]=useState<string[]>([]),[structure,setStructure]=useState(''),[captureState,setCapture]=useState<{class_id?:string;position:{x:number;y:number};initialKind?:string;continuationFrom?:string;linkFrom?:{sourceId:string;relType:string;relLabel:string;cardWidth?:number};editObjectId?:string;initialContent?:string}|null>(null),[emptyChoice,setEmptyChoice]=useState(false),[naming,setNaming]=useState<'class'|'model'|'structure'|null>(null),[name,setName]=useState(''),[menu,setMenu]=useState<{x:number;y:number;position:{x:number;y:number};entityId?:string}|null>(null),[pendingLink,setPendingLink]=useState<{source:string;target:string;sourcePort?:string;targetPort?:string}|null>(null),[onlyMain,setOnlyMain]=useState(false);
 useEffect(()=>{const onScaleKey=(ev:KeyboardEvent)=>{if(!ev.altKey||(ev.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return;if(['1','2','3','4'].includes(ev.key)){ev.preventDefault();setThoughtScale(Number(ev.key) as 1|2|3|4)}else if(ev.key==='0'){ev.preventDefault();setThoughtScale(3)}};window.addEventListener('keydown',onScaleKey);return()=>window.removeEventListener('keydown',onScaleKey)},[]);
 const [advanced,setAdvanced]=useState(()=>localStorage.getItem('cd:advanced')==='true');
 useEffect(()=>{const reveal=(ev:Event)=>{const id=(ev as CustomEvent).detail;if(id==='deep')setAdvanced(true);requestAnimationFrame(()=>{const el=boardRef.current?.querySelector<HTMLElement>(`[data-tutorial-id="${id}"]`);if(el)for(let p=el.parentElement;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)p.open=true})};window.addEventListener('cd:learning-reveal',reveal);return()=>window.removeEventListener('cd:learning-reveal',reveal)},[]);
 const [overviewMode,setOverviewMode]=useState(false),[contextAnchor,setContextAnchor]=useState<string|null>(null);const navHistory=useRef<{camera:Viewport;anchor:string|null;overview:boolean}[]>([]);
 const hoverEdges=useRef<Element[]>([]);const highlightNode=(id?:string)=>{if(id&&document.documentElement.dataset.canvasInteracting==='true')return;window.dispatchEvent(new CustomEvent('cd:edge-focus',{detail:id}));hoverEdges.current.forEach(e=>e.classList.remove("hover-context"));hoverEdges.current=[];if(id){const incident=edges.filter(e=>e.source===id||e.target===id).slice(0,24);for(const edge of incident){const el=boardRef.current?.querySelector(`[data-id="${CSS.escape(edge.id)}"].react-flow__edge`);if(el){el.classList.add("hover-context");hoverEdges.current.push(el)}}}};useEffect(()=>()=>{hoverEdges.current=[]},[canvas.id]);const [buildRevealed,setBuildRevealed]=useState(new Set<string>()),[buildEdges,setBuildEdges]=useState(new Set<string>()),[buildActive,setBuildActive]=useState<string|null>(null),[buildCapsule,setBuildCapsule]=useState(false);
 const [generation,setGeneration]=useState<GenerationPhase>('idle');const generationRef=useRef<GenerationPhase>('idle'),generationBefore=useRef(new Set<string>()),generationIds=useRef(new Set<string>()),generationRun=useRef(0),generationTimers=useRef(new Set<ReturnType<typeof setTimeout>>());
 const stage=(phase:GenerationPhase)=>{generationRef.current=phase;setGeneration(phase)};
 useEffect(()=>{generationRun.current++;generationRef.current='idle';setGeneration('idle');return()=>{generationRun.current++;generationTimers.current.forEach(clearTimeout);generationTimers.current.clear()}},[canvas.id]);
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches||boot.entities.some(e=>e.entity==='settings'&&e.motion===false);
 const generationWait=(ms:number)=>new Promise<void>(resolve=>{const timer=setTimeout(()=>{generationTimers.current.delete(timer);resolve()},ms);generationTimers.current.add(timer)});
 const currentEntities=useRef(boot.entities);currentEntities.current=boot.entities;
 const frameContext=async(anchor?:string,source=currentEntities.current,remember=true,focusIds?:string[])=>{const projection=activeCanvasProjection(source,canvas.id),all=projection.entities,vs=displayedCanvasViews(projection.views,projection.byId),refs=new Set(vs.map(v=>v.ref));const requestedAnchor=anchor||selectedObjects[0]||contextAnchor||undefined,actualAnchor=all.some(e=>e.id===requestedAnchor)?requestedAnchor:undefined;const ids=focusIds?.length?focusIds:!anchor&&selectedObjects.length>1?selectedObjects:localContext([...all.filter(e=>refs.has(e.id)),...vs],actualAnchor);const commonClass=all.find(e=>e.id===actualAnchor&&e.entity==='class')||all.find(e=>e.entity==='class'&&ids.length>0&&ids.every(id=>all.find(o=>o.id===id)?.primary_class===e.id));if(commonClass&&all.filter(e=>e.entity==='object'&&e.primary_class===commonClass.id).length<=8&&!ids.includes(commonClass.id))ids.push(commonClass.id);const rect=boardRef.current?.getBoundingClientRect();if(!rect||!ids.length)return;const camera=contextCamera(vs,ids,rect.width,rect.height,Math.max(boardRef.current?.querySelector('.view-bar')?.getBoundingClientRect().bottom||rect.top+138,boardRef.current?.querySelector('.canvas-recovery-controls')?.getBoundingClientRect().bottom||0)-rect.top+12,78,focusIds?.length ? .08 : .4);if(!camera)return;if(remember)navHistory.current.push({camera:flow.getViewport(),anchor:contextAnchor,overview:overviewMode});setOverviewMode(false);setContextAnchor(actualAnchor||ids[0]);await flow.setViewport(camera,{duration:reduced()?0:480});learningEvent('CONTEXT_FOCUSED',{ids,anchor:anchor||ids[0]})};
 const focusResult=async(result:Entity[],_duration:number)=>{const source=[...currentEntities.current.filter(e=>!result.some(r=>r.id===e.id)),...result],candidates=source.filter(e=>e.entity==='object'&&(result.some(r=>r.id===e.id||r.ref===e.id))),root=candidates.find(e=>!candidates.some(p=>p.id===e.parentId))||candidates[0];if(root)await frameContext(root.id,source,false)};
 const backContext=()=>{const previous=navHistory.current.pop();if(previous){setContextAnchor(previous.anchor);setOverviewMode(previous.overview);void flow.setViewport(previous.camera,{duration:reduced()?0:380});learningEvent('CONTEXT_BACK')}};
 const showWorld=()=>{navHistory.current.push({camera:flow.getViewport(),anchor:contextAnchor,overview:overviewMode});setOverviewMode(true);void flow.fitView({padding:{top:'210px',bottom:'110px',left:'56px',right:'56px'},duration:reduced()?0:400});learningEvent('OVERVIEW')};
 const onGenerationStage=(phase:'analyzing'|'preview'|'waiting'|'saving'|'error')=>{if(phase==='error'||phase==='preview'){stage('idle');generationIds.current.clear();setTreeOpen(true);return}if(generationRef.current==='idle'){generationBefore.current=new Set(boot.entities.map(e=>e.id));generationRun.current++;}if(phase==='saving'){setBuildRevealed(new Set());setBuildEdges(new Set());setBuildActive(null);setBuildCapsule(false)}stage(phase)};
 const onTreeApplied=async(changed:Entity[])=>{
  setTreeOpen(false);setStructure('');setOnlyMain(false);setDepthLimit(100);
  const run=++generationRun.current,created=changed.filter(e=>e.entity==='object'||e.entity==='relation'||e.entity==='presentation');
  generationIds.current=new Set(created.map(e=>e.id));
  // The result is already complete. A finite shared reveal must not add 1.6s
  // per edge (40+ seconds on an ordinary result) before the user can read it.
  setBuildRevealed(new Set(created.filter(e=>e.entity==='object').map(e=>e.id)));
  setBuildEdges(new Set(created.filter(e=>e.entity==='relation').map(e=>e.id)));
  setBuildActive(null);stage('layout');
  const source=[...currentEntities.current.filter(e=>!changed.some(r=>r.id===e.id)),...changed];
  const ids=created.filter(e=>e.entity==='object').map(e=>e.id);
  if(changed.some(e=>e.entity==='run'&&e.operation==='workflow:extract'))setRecentSplit(ids);
  if(ids.length)await frameContext(ids[0],source,false,ids);
  await generationWait(reduced()?0:280);
  if(run===generationRun.current){stage('idle');generationIds.current.clear()}
 };

 const growth=useRef(new Map<string,{height:number;width?:number}>()),growthTimer=useRef<ReturnType<typeof setTimeout>|null>(null);const grow=useCallback((id:string,height:number,width?:number)=>{growth.current.set(id,{height,width});if(growthTimer.current)clearTimeout(growthTimer.current);growthTimer.current=setTimeout(()=>{const measurements=[...growth.current].map(([id,size])=>({id,...size}));growth.current.clear();void mutate('layout.grow',{canvas_id:canvas.id,measurements}).catch(()=>{})},350)},[canvas.id,mutate]);useEffect(()=>()=>{if(growthTimer.current)clearTimeout(growthTimer.current);growth.current.clear()},[canvas.id]);
 useEffect(()=>{const key=(ev:KeyboardEvent)=>{const target=ev.target as HTMLElement;if(!['Delete','Backspace'].includes(ev.key)||target.closest('input,textarea,select,[contenteditable=true],[role=alertdialog],.detail-panel')||document.querySelector('[role=alertdialog]'))return;const node=nodes.find(n=>n.id===selected[0]);if(selected.length===1&&node&&['thought','class','knowledge_model'].includes(node.type||'')){ev.preventDefault();requestDelete((node.data.obj as Entity).id)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[selected,nodes]);
 const cameraRef=useRef(canvas),cameraTimer=useRef<ReturnType<typeof setTimeout>|null>(null),cameraQueue=useRef(Promise.resolve()),flushCamera=useRef<(()=>void)|null>(null);if(canvas.id!==cameraRef.current.id||canvas.version>=cameraRef.current.version)cameraRef.current=canvas;
 const saveCamera=(camera:{x:number;y:number;zoom:number})=>{if(presentationActive.current)return;if(cameraTimer.current)clearTimeout(cameraTimer.current);const id=canvas.id;const flush=()=>{if(cameraTimer.current)clearTimeout(cameraTimer.current);cameraTimer.current=null;flushCamera.current=null;cameraQueue.current=cameraQueue.current.catch(()=>{}).then(async()=>{const latest=cameraRef.current;if(latest.id!==id)return;const old=latest.camera;if(Math.abs(camera.x-old.x)<1&&Math.abs(camera.y-old.y)<1&&Math.abs(camera.zoom-old.zoom)<.001)return;const r=await mutate('camera.update',{id,version:latest.version,camera});const updated=r.changed.find((e:Entity)=>e.id===id);if(updated)cameraRef.current=updated}).catch(()=>{})};flushCamera.current=flush;cameraTimer.current=setTimeout(flush,250)};
 useEffect(()=>{const flush=()=>flushCamera.current?.();window.addEventListener('cd:flush',flush);return()=>{window.removeEventListener('cd:flush',flush);flush()}},[]);
 const classCreatePosition=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{if(naming!=='class')classCreatePosition.current=null},[naming]);
 const memberCounts=useMemo(()=>activeClassMemberCounts(boot.entities),[boot.entities]);
 const activeGraph=useMemo(()=>activeCanvasProjection(boot.entities,canvas.id),[boot.entities,canvas.id]),entities=activeGraph.byId;
 const views=useStableEntities(activeGraph.views);const graphEntities=useStableEntities(activeGraph.entities.filter(e=>['object','class','knowledge_model','material','structure'].includes(e.entity)));const relations=useStableEntities(activeGraph.relations);const viewByRef=useMemo(()=>new Map(views.map(v=>[v.ref,v])),[views]);
 const displayViews=useMemo(()=>displayedCanvasViews(views,entities),[views,graphEntities]);
 const displayById=useMemo(()=>new Map(displayViews.map(v=>[v.id,v])),[displayViews]);
 const {compactIds,readingIds,modeFor:displayModeFor,save:saveDisplayMode}=useCardDisplayModes(views,mutate);
 useEffect(()=>{setSelected(previous=>{const next=retainLiveSelection(previous,views);if(next.length===previous.length)return previous;sessionStorage.setItem('cd:selection:'+canvas.id,JSON.stringify(next));return next})},[canvas.id,views]);
 const hasCanvasObjects=views.some(v=>v.canvas_id===canvas.id&&entities[v.ref]?.entity==='object');
 useEffect(()=>{if(!contextAnchor)return;const entity=entities[contextAnchor],view=views.find(v=>v.ref===contextAnchor);if(!entity||!view)return;if(entity.entity==='object')lastMeaningful.current={position:{x:view.position.x+view.size.width+70,y:view.position.y+60},class_id:entity.primary_class};else if(entity.entity==='class')lastMeaningful.current={position:{x:view.position.x+80,y:view.position.y+300},class_id:entity.id}},[contextAnchor,views,entities]);
 const structures=activeGraph.entities.filter(e=>e.entity==='structure'&&e.canvas_id===canvas.id);
 const selectedObjects=selected.map(id=>views.find(v=>v.id===id)?.ref).filter(id=>entities[id]?.entity==='object') as string[];
 const selectedClasses=selected.map(id=>views.find(v=>v.id===id)?.ref).filter(id=>entities[id]?.entity==='class') as string[];
 const hasModels=views.some(v=>entities[v.ref]?.entity==='knowledge_model');
 const [hintsOn,setHintsOn]=useState(areSmartHintsEnabled);
 useEffect(()=>{const sync=()=>setHintsOn(areSmartHintsEnabled());window.addEventListener('cd:smart-hints-changed',sync);return()=>window.removeEventListener('cd:smart-hints-changed',sync)},[]);
 const capture=useCallback((class_id?:string,pos?:{x:number;y:number})=>{
  const objects=views.filter(v=>entities[v.ref]?.entity==='object'&&entities[v.ref]?.lifecycle==='active');
  const center=flow.screenToFlowPosition({x:window.innerWidth*.52,y:window.innerHeight*.46});
  const initial=pos||center;
  const containingClass=pos?displayViews.filter(v=>entities[v.ref]?.entity==='class'&&!v.collapsed&&pos.x>=v.position.x&&pos.x<=v.position.x+v.size.width&&pos.y>=v.position.y+12&&pos.y<=v.position.y+v.size.height).sort((a,b)=>a.size.width*a.size.height-b.size.width*b.size.height)[0]?.ref:undefined;
  const effectiveClass=class_id??containingClass;
  let position={x:Math.round(initial.x),y:Math.round(initial.y)};
  const occupied=(p:{x:number;y:number})=>objects.some(v=>p.x<v.position.x+v.size.width+28&&p.x+460+28>v.position.x&&p.y<v.position.y+v.size.height+28&&p.y+220+28>v.position.y);
  if(!pos&&occupied(position)){
   for(let ring=1;ring<=objects.length+1;ring++){
    const candidates=[{x:position.x,y:position.y+ring*280},{x:position.x+ring*520,y:position.y},{x:position.x-ring*520,y:position.y},{x:position.x,y:position.y-ring*280}];
    const free=candidates.find(p=>!occupied(p));
    if(free){position=free;break;}
   }
  }
  lastMeaningful.current={position,class_id:effectiveClass};
  setCapture({class_id:effectiveClass,position,initialKind:'thought'});
 },[views,displayViews,entities,flow]);
 useEffect(()=>{
  const onLinked=(ev:Event)=>{
   const d=(ev as CustomEvent<{class_id?:string;position:{x:number;y:number};initialKind?:string;continuationFrom?:string;linkFrom?:{sourceId:string;relType:string;relLabel:string;cardWidth?:number}}>).detail;
   if(d?.position)setCapture(d);
  };
  const onEditThought=(ev:Event)=>{
   const d=(ev as CustomEvent<{objectId:string;initialContent:string;initialKind:string}>).detail;
   if(d?.objectId)setCapture({position:{x:0,y:0},editObjectId:d.objectId,initialContent:d.initialContent,initialKind:d.initialKind});
  };
  window.addEventListener('cd:open-capture-linked',onLinked);
  window.addEventListener('cd:open-edit-thought',onEditThought);
  return()=>{
   window.removeEventListener('cd:open-capture-linked',onLinked);
   window.removeEventListener('cd:open-edit-thought',onEditThought);
  };
 },[]);
 useEffect(()=>{try{setSelected(retainLiveSelection(JSON.parse(sessionStorage.getItem('cd:selection:'+canvas.id)||'[]'),views))}catch{setSelected([])}setStructure('');setCapture(null);setOnlyMain(false);setThoughtScale(3);flow.setViewport(canvas.camera);setEmptyChoice(false&&!views.some(v=>entities[v.ref]?.entity==='object'))},[canvas.id]);
 useEffect(()=>{const selectedSet=new Set(selected);setNodes(views.filter(v=>{const e=entities[v.ref];if(!e)return false;if(e.lifecycle&&e.lifecycle!=='active')return false;if(thoughtScale===1){if(hasModels)return e.entity==='knowledge_model'||(e.entity==='class'&&!e.modelId);return e.entity==='class'||(e.entity==='object'&&!e.primary_class&&!e.parentId)}if(thoughtScale===2&&e.entity==='object'&&(e.primary_class||e.parentId))return false;if(e.entity==='object'){let depth=0,parent=e.parentId;const seen=new Set();while(parent&&entities[parent]&&!seen.has(parent)){seen.add(parent);depth++;const ancestor=viewByRef.get(parent);if(ancestor?.collapsed&&!historyIds.includes(e.id))return false;parent=entities[parent].parentId;}if(depth>depthLimit)return false;if(onlyMain&&e.level!=='L1')return false;if(structure&&!entities[structure]?.members.includes(e.id))return false;const cls=viewByRef.get(e.primary_class);if(cls?.collapsed&&!historyIds.includes(e.id))return false;}return true}).sort((a,b)=>(entities[a.ref].entity==='knowledge_model'?-2:entities[a.ref].entity==='class'?-1:1)-(entities[b.ref].entity==='knowledge_model'?-2:entities[b.ref].entity==='class'?-1:1)).map(v=>{const e=entities[v.ref],visible=displayById.get(v.id)||v;return {id:v.id,className:e.entity==='object'&&e.primary_class&&!e.metadata?.treeBackbone?'member-card':'',type:e.entity==='object'?'thought':e.entity,position:visible.position,data:{obj:e,view:v},selected:selectedSet.has(v.id),dragHandle:e.entity==='knowledge_model'?'.model-handle':e.entity==='class'?'.class-handle':undefined,zIndex:e.entity==='knowledge_model'?-2:e.entity==='class'?-1:1,style:{width:visible.size.width,height:e.entity==='class'&&v.collapsed?220:visible.size.height},ariaLabel:e.entity==='knowledge_model'?`Модель: ${e.name}`:e.entity==='class'?`Класс: ${e.name}`:`${boot.kinds[e.kind]||'Материал'}: ${e.title||e.name}`}}))},[views,displayById,graphEntities,structure,onlyMain,depthLimit,historyIds,thoughtScale,hasModels]);
 useEffect(()=>{if(!focusId)return;const view=views.find(v=>v.ref===focusId);if(view){const e=entities[focusId],cls=views.find(v=>v.ref===e?.primary_class);if(cls?.collapsed)mutate('presentation.update',{id:cls.id,version:cls.version,collapsed:false});setStructure('');setOnlyMain(false);setThoughtScale(s=>s<3?3:s);setSelected([view.id]);flow.setCenter(view.position.x+150,view.position.y+100,{zoom:1,duration:200})}onFocusDone()},[focusId]);
 const connectionRefs=useMemo(()=>canvasEndpointIndex(views,entities),[views,graphEntities]);
 const nodeById=useMemo(()=>new Map(nodes.map(n=>[n.id,n])),[nodes]);const nodeByObject=useMemo(()=>new Map(nodes.map(n=>[(n.data.obj as Entity).id,n])),[nodes]);
 const rawEdges:Edge[]=useMemo(()=>{
   if(thoughtScale<3){
    const lift=(entityId:string):Node|undefined=>{const direct=nodeByObject.get(entityId);if(direct)return direct;const e=entities[entityId];if(!e)return undefined;const cid=e.entity==='object'?e.primary_class:e.entity==='class'?e.id:undefined;if(cid){const cn=nodeByObject.get(cid);if(cn)return cn;const mid=entities[cid]?.modelId;if(mid)return nodeByObject.get(mid)}return e.modelId?nodeByObject.get(e.modelId):undefined};
    const grouped=new Map<string,{a:Node;b:Node;types:string[];label:string;type:string}>();
    for(const r of relations){
     const a=lift(r.source),b=lift(r.target);
     if(!a||!b||a.id===b.id)continue;
     const key=a.id+'|'+b.id,t=String(r.type||'related'),lbl=typeof r.label==='string'&&r.label.trim()?r.label:(boot.relations[t]||'Связь'),prev=grouped.get(key);
     if(prev)prev.types.push(t);else grouped.set(key,{a,b,types:[t],label:lbl,type:t});
    }
    return [...grouped.entries()].map(([key,g])=>{const pol=summarizeLiftedPolarity(g.types,g.label);return {id:'lifted:'+key,className:'backbone-edge lifted-container-edge'+(pol.hasConflict?' lifted-conflict-edge':''),source:g.a.id,target:g.b.id,label:pol.label,type:'thoughtCable',data:{edgeKind:'TREE_EDGE',secondary:false,relationType:pol.hasConflict?'contradicts':g.type,polaritySummary:pol,sourceWidth:Number(g.a.style?.width||600),targetWidth:Number(g.b.style?.width||600),sourceColor:pol.hasConflict?'#ff4d6d':'#79c6e9',targetColor:pol.hasConflict?'#ff758f':'#a6caff'},interactionWidth:40,markerEnd:{type:MarkerType.ArrowClosed,color:pol.hasConflict?'#ff6b86':'#bed7ff'},style:{stroke:pol.hasConflict?'#ff4d6d':'#8cc8f8',strokeWidth:pol.hasConflict?3.6:3},labelStyle:{fill:pol.hasConflict?'#ffd9e1':'#e6effa',fontSize:13},labelBgStyle:{fill:pol.hasConflict?'#280b13':'#101216'}}});
   }
  const seenNodePairs=new Set<string>();
  return relations.flatMap(r=>{const a=nodeByObject.get(r.source),b=nodeByObject.get(r.target);if(!a||!b||a.id===b.id)return [];const pairKey=a.id+'|'+b.id;if(seenNodePairs.has(pairKey))return [];const isBackbone=(a?.data.view as Entity)?.layout_parent===r.target||(b?.data.view as Entity)?.layout_parent===r.source;const edgeKind=(isBackbone?'TREE_EDGE':undefined)||r.edgeKind||(r.type==='contains'||r.type==='part_of'||r.type==='next_step'?'TREE_EDGE':'CROSS_LINK');if(!(showCross||edgeKind==='TREE_EDGE'))return [];seenNodePairs.add(pairKey);return [{id:r.id,className:(edgeKind==='TREE_EDGE'?'backbone-edge':'cross-edge')+(Date.now()-Date.parse(r.created_at)<6000?' edge-created':''),source:a.id,target:b.id,label:typeof r.label==='string'&&r.label.trim()?r.label:boot.relations[r.type],type:'thoughtCable',data:{edgeKind,secondary:edgeKind==='TREE_EDGE'&&!!(a.data.obj as Entity).parentId,relationType:r.type,sourcePort:r.sourcePort,targetPort:r.targetPort,confidence:r.confidence,sourceWidth:Number(a.style?.width||600),targetWidth:Number(b.style?.width||600),sourceColor:visualFor((a.data.obj as Entity).kind).color,targetColor:visualFor((b.data.obj as Entity).kind).color},interactionWidth:48,markerEnd:{type:MarkerType.ArrowClosed,color:'#bed7ff'},style:{stroke:'#a6caff',strokeWidth:3},labelStyle:{fill:'#d5dbe5',fontSize:13},labelBgStyle:{fill:'#101216'}}]});
 },[relations,nodes,showCross,thoughtScale,nodeByObject,entities,boot.relations]);
 const [attachmentError,setAttachmentError]=useState('');useEffect(()=>{const handler=(e:Event)=>setAttachmentError(String((e as CustomEvent).detail));window.addEventListener('cd:attachment-error',handler);return()=>window.removeEventListener('cd:attachment-error',handler)},[]);
 const startupFocus=useRef(0);const fitOpened=useRef('');useEffect(()=>{if(nodes.length&&fitOpened.current!==canvas.id){fitOpened.current=canvas.id;navHistory.current=[];const target=new URLSearchParams(location.search).get('focus');if(target&&boot.entities.some(e=>e.entity==='presentation'&&e.canvas_id===canvas.id&&e.ref===target)){requestAnimationFrame(()=>void frameContext(target,boot.entities,false,[target]));setHistoryIds([target]);}}},[canvas.id,nodes.length]);
 useEffect(()=>{const handler=(event:Event)=>{const id=(event as CustomEvent).detail?.id;const candidate=id||selectedObjects[0]||(nodes.find(n=>n.type==='thought')?.data.obj as Entity)?.id;if(candidate)void frameContext(String(candidate),boot.entities,true,(event as CustomEvent).detail?.ids);};window.addEventListener('cd:learning-focus',handler);return()=>window.removeEventListener('cd:learning-focus',handler)},[nodes,selectedObjects.join()]);
 useEffect(()=>{const handler=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('[data-learning-active],.detail-panel,[role=alertdialog],.tree-backdrop,.thinking-panel')&&!(event.target as HTMLElement).closest('input,textarea,select'))backContext()};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[contextAnchor,overviewMode]);
 const [zoom,setZoom]=useState(canvas.camera.zoom);
 const edges=useRoutedEdges(nodes,rawEdges,canvas.id);const [gpuFailed,setGpuFailed]=useState(false);const batched=nodes.length>80&&!gpuFailed&&!replay&&generation==='idle';
 const [focusedEdgeId,setFocusedEdgeId]=useState<string|null>(null);
 const focusEdge=useCallback((id:string|null)=>setFocusedEdgeId(id),[]);
 const edgeFocus=useMemo(()=>canvasEdgeFocus(rawEdges,focusedEdgeId),[rawEdges,focusedEdgeId]);
 const relationLookup=useRef(entities);relationLookup.current=entities;
 const openEdge=useCallback((id:string)=>{const relation=relationLookup.current[id];if(relation?.entity==='relation')edit(relation)},[edit]);
 const edgeInteraction=useMemo(()=>canvasEdgeInteraction(focusEdge,openEdge),[focusEdge,openEdge]);
 const selectEdge=useCallback((id:string)=>{focusEdge(id);boardRef.current?.focus({preventScroll:true})},[focusEdge]);
 useEffect(()=>focusEdge(null),[canvas.id,focusEdge]);
 useEffect(()=>{if(focusedEdgeId&&!edgeFocus)focusEdge(null)},[focusedEdgeId,edgeFocus,focusEdge]);
 const selectedSet=useMemo(()=>new Set(selected),[selected]);
 const flowIds=useMemo(()=>new Set(edges.filter(e=>selectedSet.has(e.source)||selectedSet.has(e.target)).slice(0,24).map(e=>e.id)),[edges,selectedSet]);
 const [paneChoice,setPaneChoice]=useState<{x:number;y:number;position:{x:number;y:number}}|null>(null);
 const [folderFlyoutOpen,setFolderFlyoutOpen]=useState(false);
 const [lassoMode,setLassoMode]=useState(false);
 const folderAnchorRect=useMemo(()=>{
  if(!selected.length||documentId)return null;
  const picked=selected.map(id=>views.find(v=>v.id===id)).filter(Boolean) as Entity[];
  if(!picked.length)return null;
  const minX=Math.min(...picked.map(v=>v.position?.x||0)),minY=Math.min(...picked.map(v=>v.position?.y||0));
  const maxX=Math.max(...picked.map(v=>(v.position?.x||0)+(v.size?.width||420))),maxY=Math.max(...picked.map(v=>(v.position?.y||0)+(v.size?.height||220)));
  try{
   const tl=flow.flowToScreenPosition({x:minX,y:minY}),br=flow.flowToScreenPosition({x:maxX,y:maxY});
   return {x:tl.x,y:tl.y,right:br.x,bottom:br.y};
  }catch{return null}
 },[selected,views,zoom,documentId,flow]);
 const saveGroup=async(description='')=>{if(!name.trim())return;const result=await mutate(naming==='class'?'class.create':'structure.create',naming==='class'?{canvas_id:canvas.id,name,members:classMembers,position:classCreatePosition.current??menu?.position??{x:35,y:200}}:{canvas_id:canvas.id,title:name,members:selectedObjects});if(naming==='class'&&description){const cls=result.changed.find((e:Entity)=>e.entity==='class');if(cls)await mutate('class.update',{id:cls.id,version:cls.version,context:{purpose:description}})}setNaming(null);setName('');setMenu(null)};
 const rightPanActivity=useRef<ReturnType<typeof createCanvasInteractionOwner>|null>(null);
 const rightStart=useRef<{x:number;y:number;id?:string;camera:Camera;pending?:Camera;pointerId:number;target:HTMLDivElement}|null>(null),panFrame=useRef(0),suppress=useRef(false),dragStart=useRef<Node[]|null>(null),dragBaseline=useRef(new Map<string,Node>()),dragCancelled=useRef(false);
 const flushRightPan=()=>{cancelAnimationFrame(panFrame.current);panFrame.current=0;const gesture=rightStart.current;if(gesture?.pending)void flow.setViewport(gesture.pending)};
 const cancelRightPan=()=>{cancelAnimationFrame(panFrame.current);panFrame.current=0;const gesture=rightStart.current;rightStart.current=null;rightPanActivity.current?.stop();interactionActivity.current?.stop();boardRef.current?.removeAttribute('data-right-panning');if(gesture?.target.hasPointerCapture(gesture.pointerId))gesture.target.releasePointerCapture(gesture.pointerId)};
 useEffect(()=>()=>{cancelAnimationFrame(panFrame.current);const gesture=rightStart.current;rightStart.current=null;rightPanActivity.current?.stop();boardRef.current?.removeAttribute('data-right-panning');if(gesture?.target.hasPointerCapture(gesture.pointerId))gesture.target.releasePointerCapture(gesture.pointerId)},[canvas.id]);
 const fitCardToContent=async(id:string)=>{const entity=entities[id],view=viewByRef.get(id),card=boardRef.current?.querySelector<HTMLElement>(`[data-object-id="${CSS.escape(id)}"]`);if(!entity||!view||!card||isImageBlock(entity))return;const size=measureFittedCard(card,entity,view,materialsFor(boot.entities,id));setMenu(null);const mode=displayModeFor(view),saved=await saveDisplayMode(view,mode==='heading'?'auto':mode);if(saved)await mutate('presentation.update',{id:view.id,version:saved.version,manual_size:true,size});};
 const closeMeaning=()=>{setMeaning(false);setAiIds([]);setAiBusy(false);setContextIds([])};
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){closeMeaning();setDrop(undefined);cancelRightPan();if(dragStart.current){dragCancelled.current=true;setNodes(dragStart.current);}}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
 useEffect(()=>{closeMeaning()},[canvas.id]);
 useEffect(()=>{const paste=(event:ClipboardEvent)=>{
 const target=event.target as HTMLElement;
 if(target?.closest('input,textarea,[contenteditable="true"],[role="dialog"]')||document.querySelector('[role="dialog"]'))return;
 const files=event.clipboardData?clipboardImages(event.clipboardData):[];if(!files.length)return;event.preventDefault();
 void(async()=>{try{const picked=nodes.filter(n=>n.selected&&n.type==='thought');if(picked.length===1&&!isImageBlock(picked[0].data.obj as Entity)){for(const file of files)await attachFiles([await compactImage(file)],canvas.id,(picked[0].data.obj as Entity).id)}else await imageBlocks.fromClipboard(files,flow.screenToFlowPosition({x:window.innerWidth*.55,y:window.innerHeight*.4}))}catch(error){window.dispatchEvent(new CustomEvent('cd:attachment-error',{detail:(error as Error).message}))}})();
 };window.addEventListener('paste',paste);return()=>window.removeEventListener('paste',paste)},[canvas.id,nodes]);
 const persistDrag=async (moved:Node[])=>{
 if(dragCancelled.current){if(dragStart.current)setNodes(dragStart.current);setDrop(undefined);return;}const before=dragStart.current;dragStart.current=null;
 if(moved.length===1&&moved[0].type==='thought'){const n=moved[0],o=n.data.obj as Entity,target=targetFor(n);if((target||null)!==(o.primary_class||null)){if(before)setNodes(before);setPlacement({node:n,target});setPlacementError('');setDrop(undefined);return}}
 const classes=new Set(moved.filter(n=>n.type==='class').map(n=>((n.data as any).obj as Entity).id));
 for(const n of moved){const v=n.data.view as Entity,o=(n.data as any).obj as Entity;
 if(n.type==='thought')lastMeaningful.current={position:{x:n.position.x+Number(n.style?.width||v.size.width)+70,y:n.position.y+60},class_id:o.primary_class};
 if(n.type==='thought'&&classes.has(o.primary_class))continue;
 if(n.type==='class'||n.type==='knowledge_model'){const start=before?.find(item=>item.id===n.id)?.position||v.position;await mutate('presentation.move_group',{id:v.id,version:v.version,position:rawGroupDragPosition(v.position,start,n.position)});}
 else if(n.type==='thought'&&moved.length===1)await mutate('presentation.update',{id:v.id,version:v.version,position:n.position});
 else await mutate('presentation.update',{id:v.id,version:v.version,position:n.position});
 }if(drop)setLessonEvent('classes');setDrop(undefined);
 };
 useEffect(()=>{const open=()=>capture(),group=()=>{setClassMembers([]);setNaming('class');setName('')};window.addEventListener('cd:open-capture',open);window.addEventListener('cd:open-class',group);return()=>{window.removeEventListener('cd:open-capture',open);window.removeEventListener('cd:open-class',group)}},[capture]);
 const interactionActivity=useRef<ReturnType<typeof createCanvasActivityGate>|null>(null);const interacting=()=>{if(!rightStart.current&&!smoothWheel.current)interactionActivity.current?.touch()};useEffect(()=>{const activity=createCanvasActivityGate(document.documentElement);interactionActivity.current=activity;return()=>{activity.dispose();if(interactionActivity.current===activity)interactionActivity.current=null}},[canvas.id]);
 const [drop,setDrop]=useState<string|null|undefined>(undefined); useEffect(()=>{const haze=document.querySelector<HTMLElement>(".ambient-viewport");if(haze)haze.style.opacity=String(1-Math.min(1,Math.max(0,zoom-.15)/1.85)*.18)},[zoom]);
 const targetFor=(n:Node)=>{const candidates=displayViews.filter(v=>entities[v.ref]?.entity==='class'&&!v.collapsed&&n.position.x+Number(n.style?.width||600)/2>=v.position.x&&n.position.x+Number(n.style?.width||600)/2<=v.position.x+v.size.width&&n.position.y+Number(n.style?.height||400)/2>=v.position.y&&n.position.y+Number(n.style?.height||400)/2<=v.position.y+v.size.height);candidates.sort((a,b)=>a.size.width*a.size.height-b.size.width*b.size.height||a.id.localeCompare(b.id));return candidates[0]?.ref??null;};
 const selectionChanged=useCallback(({nodes:ns}:{nodes:Node[]})=>{const ids=ns.map(n=>n.id);sessionStorage.setItem('cd:selection:'+canvas.id,JSON.stringify(ids));learningEvent('NODE_SELECTED',{ids:ns.filter(n=>n.type==='thought').map(n=>(n.data.obj as Entity).id),count:ns.filter(n=>n.type==='thought').length});setSelected(previous=>previous.length===ids.length&&previous.every((id,i)=>id===ids[i])?previous:ids)},[canvas.id]);
 useEffect(()=>{if(views.some(v=>entities[v.ref]?.entity==='class'&&(v.size.width>1800||v.size.height>1000)))setLessonEvent('resize')},[views]);
 const processingIds=aiBusy&&contextIds.length?contextIds:aiIds;
 const processingSet=useMemo(()=>new Set(processingIds),[processingIds]),coordinatorPickedSet=useMemo(()=>new Set(coordinatorPicked),[coordinatorPicked]),aiSet=useMemo(()=>new Set(aiIds),[aiIds]);
 const think=useCallback((ids:string[],op:string)=>{if(op==='ask'){setMeaning(true);setAiIds(ids);setLessonEvent('ai-selection')}else setThinking({ids,op})},[]);
 useEffect(()=>{
  const onCardThink=(ev:Event)=>{const d=(ev as CustomEvent<{id:string;op:string}>).detail;if(d?.id)think([d.id],d.op||'continue')};
  const onFindLinks=(ev:Event)=>{const id=(ev as CustomEvent<{id:string}>).detail?.id;if(id){setCoordinatorSeed([id]);setStartCoordSelection(false);setCoordinator(true)}};
  window.addEventListener('cd:card-think',onCardThink);
  window.addEventListener('cd:find-links-for',onFindLinks);
  return()=>{window.removeEventListener('cd:card-think',onCardThink);window.removeEventListener('cd:find-links-for',onFindLinks)};
 },[think]);
 const smooth=(a:number,b:number)=>{const t=Math.max(0,Math.min(1,(zoom-a)/(b-a)));return t*t*(3-2*t)};
 // T7: Sidebar / panel open & close never mutates camera viewport transform.
 const full=1,overview=0;const boardRef=useRef<HTMLDivElement>(null);
 const detailModes=useRef(new Map<string,SemanticMode>());
 const semanticModes=useMemo(()=>{const previous=detailModes.current,next=new Map(nodes.map(n=>{const old=previous.get(n.id)||'full',width=Number(n.style?.width||600),height=Number(n.style?.height||400);const mode:SemanticMode=n.type==='knowledge_model'?modelSemanticMode(width,height,zoom,(n.data.obj as Entity).classIds?.length||0,old):n.type==='class'?classSemanticMode(width,height,zoom,old):thoughtSemanticMode(width,zoom,old);return [n.id,mode] as const}));return next.size===previous.size&&[...next].every(([id,mode])=>previous.get(id)===mode)?previous:next},[nodes,zoom]);
 // Speculative renders must not mutate the hysteresis state used next time.
 useEffect(()=>{detailModes.current=semanticModes},[semanticModes]);
 const presentationCache=useRef(createNodePresentationCache());
 useEffect(()=>{const live=new Set(nodes.map(n=>n.id));presentationCache.current.retain(live);for(const id of detailModes.current.keys())if(!live.has(id))detailModes.current.delete(id)},[nodes]);
 const graphLookup=useMemo(()=>Object.fromEntries(graphEntities.map(e=>[e.id,e])),[graphEntities]);
 const metadata=useMemo(()=>canvasNodeMetadata(nodes,graphLookup,relations),[nodes,graphLookup,relations]);
 const captureCallback=useRef(capture);captureCallback.current=capture;const stableCapture=useCallback<Context['capture']>((...args)=>captureCallback.current(...args),[]);
 const nodeActions=useMemo(()=>({mutate,capture:stableCapture,edit}),[mutate,stableCapture,edit]);
 const cardEntities=useStableEntities(activeGraph.entities.filter(e=>e.entity==='material'||e.entity==='diagram'));
 const cardBoot=useMemo(()=>({kinds:boot.kinds,entities:cardEntities}),[boot.kinds,cardEntities]);


 useEffect(()=>{const board=boardRef.current,header=board?.querySelector('.canvas-top');if(!board||!header)return;const update=()=>{const bottom=header.getBoundingClientRect().bottom-board.getBoundingClientRect().top;board.style.setProperty('--header-bottom',`${bottom+5}px`);board.style.setProperty('--controls-top',`${bottom+34}px`);board.style.setProperty('--toolbar-floor',`${bottom+34+(board.querySelector('.view-bar')?.getBoundingClientRect().height||44)+12}px`)};const observer=new ResizeObserver(update);observer.observe(header);const controls=board.querySelector('.view-bar');if(controls)observer.observe(controls);update();return()=>observer.disconnect()},[canvas.id]);
 const phases=['idle','waiting','saving','focus','containers','roots','branches','children','pipes','cross','layout','done'];const rank=phases.indexOf(generation);
 const visibleDuringBuild=(n:Node)=>{if(generation==='idle'||generationBefore.current.has(n.id))return true;if(rank<4)return false;if(n.type==='class'||n.type==='knowledge_model')return true;return rank>=9||buildRevealed.has((n.data.obj as Entity).id)};
 // Hidden endpoints remain mounted so an incoming pipe can arrive before its target is revealed.
 const liveNodes=useMemo(()=>retainLiveCanvasNodes(nodes,views),[nodes,views]);
 const replayOrder=useMemo(()=>new Map(liveNodes.map((node,index)=>[node.id,index])),[liveNodes]);
 const visibleNodes=useCulledNodes(liveNodes,true,presentationPins);const historySet=useMemo(()=>new Set(historyIds),[historyIds]);const visibleIds=useMemo(()=>new Set(liveNodes.map(n=>n.id)),[liveNodes]);
 const contextValue=useMemo(()=>({boot:cardBoot,edit,mutate,capture:stableCapture,think,grow,building:!!documentId||!['idle','layout','done'].includes(generation)}),[cardBoot,edit,mutate,stableCapture,think,grow,documentId,generation]);
 const renderQuality=document.documentElement.dataset.renderQuality;
 const renderEdges=useMemo(()=>edges.filter(edge=>visibleIds.has(edge.source)&&visibleIds.has(edge.target)&&(generation==='idle'||generationBefore.current.has(edge.id)||buildEdges.has(edge.id)||rank>=9)).map(edge=>({...edge,ariaLabel:`Связь: ${edge.label||'между блоками'}. Пробел — выделить, Enter — настройки.`,data:{...edge.data,focusTone:edgeFocus?(edge.id===edgeFocus.edgeId?'focused':'muted'):undefined,onFocusEdge:selectEdge,onEditEdge:openEdge,arrowScale:cableArrowScale(zoom),simple:zoom<.22,cheap:zoom<.55||renderQuality==='performance'||nodes.length>80&&renderQuality!=='quality',showIcon:false,showLabel:(thoughtScale<3?zoom>=.18:zoom>.58)&&(batched||nodes.length<200),buildActive:buildActive===edge.id,hideCapsule:buildActive===edge.id&&!buildCapsule},className:(edge.className||'')+(isRecentlyBornEdge(edge.id)?' cd-edge-born-200':'')+edgeFocusClass(edgeFocus,edge.id,'edge')+((edge.data?.route as any)?.longCross?' long-cross-edge':'')+(edge.data?.secondary?' secondary-pipe':'')+(flowIds.has(edge.id)?' flow-context':'')+(buildActive===edge.id?' flow-building':'')+(generationIds.current.has(edge.id)&&generation!=='idle'?' live-pipe':'')+(aiBusy&&[edge.source,edge.target].some(id=>processingSet.has((nodeById.get(id)?.data.obj as Entity)?.id))?' ai-pipe-processing':'' )})),[edges,nodeById,visibleIds,generation,buildEdges,rank,zoom,thoughtScale,batched,nodes.length,selectedSet,selected.length,flowIds,buildActive,buildCapsule,aiBusy,processingSet,renderQuality,edgeFocus,selectEdge,openEdge]);
 const navigatorBoxes=useMemo(()=>displayViews.flatMap(v=>{const obj=graphLookup[v.ref];if(!obj||!['object','class','knowledge_model'].includes(obj.entity))return [];const size=v.size;return [{id:v.id,x:v.position.x,y:v.position.y,width:size.width,height:size.height,color:obj.entity==='object'?visualFor(obj.kind).color:'#7797b6',container:obj.entity!=='object'}]}),[displayViews,graphLookup]);
 const classBlockCountsObj=useMemo(()=>Object.fromEntries(memberCounts),[memberCounts]);
 const presentedNodes=visibleNodes.map(n=>{const obj=n.data.obj as Entity,mode=n.type==='knowledge_model'&&thoughtScale===1?'overview':n.type==='thought'?cardReadingMode(semanticModes.get(n.id)||'full',compactIds.has(n.id),readingIds.has(n.id)):semanticModes.get(n.id)||'full';return presentationCache.current.decorate(n,{
  style:{'--replay-order':replayOrder.get(n.id)??0,'--entry-delay':`${n.type==='class'||n.type==='knowledge_model'?0:Math.min(1200,200+(obj.parentId?400:0))}ms`},
  className:(n.className||'')+(n.type==='thought'&&isRecentlyBornObject(obj.id)?' cd-born-420':'')+edgeFocusClass(edgeFocus,n.id,'node')+(historySet.has(obj.id)?historyIds.at(-1)===obj.id?' history-current':' history-trail':'')+(coordinatorSelecting&&n.type==='thought'?(coordinatorPickedSet.has(obj.id)?' coordinator-picked':' coordinator-unpicked'):'')+(generationIds.current.has(n.id)&&generation!=='idle'&&visibleDuringBuild(n)?' live-entry':'')+(!visibleDuringBuild(n)?' build-pending':'')+' semantic-'+mode,
   data:{memberCount:memberCounts.get(obj.id)||0,batched,freezeGeometry:!!canvas.section_layout||historyIds.length>0,manualCompact:compactIds.has(n.id),readingExpanded:readingIds.has(n.id),resizing:n.resizing,semanticMode:mode,classLod:thoughtScale===2?'near':zoom<.18?'far':zoom<.65?'mid':'near',modelConnections:metadata.connections.get(n.id)||metadata.noConnections,modelClasses:n.type==='knowledge_model'?graphEntities.filter(c=>c.entity==='class'&&(c.modelId===obj.id||(obj.classIds||[]).includes(c.id))):undefined,classBlockCounts:n.type==='knowledge_model'?classBlockCountsObj:undefined,hierarchy:metadata.hierarchy.get(n.id)||'child',actions:nodeActions,labelTop:metadata.labelTop.has(n.id),dropTarget:drop===obj.id,aiSelected:coordinatorPickedSet.has(obj.id)||aiSet.has(obj.id),aiBusy:aiBusy&&processingSet.has(obj.id)}
 })});
 const smoothWheel=useSmoothWheel(boardRef,flow,canvas.id,camera=>{if(presentationActive.current){setZoom(camera.zoom);return}setZoom(camera.zoom);learningEvent('ZOOM',{zoom:camera.zoom});window.dispatchEvent(new Event('cd:viewport'));saveCamera(camera)});
 const focusHistory=(id:string)=>{const v=views.find(v=>v.ref===id);const rect=boardRef.current?.getBoundingClientRect();if(!v||!rect)return;setOverviewMode(false);setOnlyMain(false);setDepthLimit(100);setStructure('');setThoughtScale(s=>s<3?3:s);const mobile=rect.width<650,left=mobile?20:480,width=Math.max(200,rect.width-left-30),height=mobile?Math.max(150,rect.height*.35):Math.max(200,rect.height-180),z=Math.max(.08,Math.min(1,width/(v.size.width+90),height/(v.size.height+90)));void flow.setViewport({x:left+width/2-(v.position.x+v.size.width/2)*z,y:(mobile?90+height/2:rect.height/2)-(v.position.y+v.size.height/2)*z,zoom:z},{duration:reduced()?0:300})};
 return <Ctx.Provider value={contextValue}><div ref={boardRef} tabIndex={0} aria-label="Холст мыслей" data-thought-scale={'L'+(thoughtScale===4&&zoom<.18?3:thoughtScale)} onKeyDownCapture={event=>{const target=event.target as HTMLElement;if(target.closest('input,textarea,select,[contenteditable=true]'))return;const edge=target.closest('.react-flow__edge')?.getAttribute('data-id')||target.closest<HTMLElement>('[data-relation-id]')?.dataset.relationId;if(edge||target===event.currentTarget)edgeInteraction.key(event,edge||focusedEdgeId)}} style={{'--replay-speed':replaySpeed,'--canvas-zoom':zoom,'--full-opacity':full,'--overview-opacity':overview,'--detail-blur':`${(1-full)*1.2}px`,'--summary-opacity':1-overview} as CSSProperties} className={"board "+(overviewMode?"world-overview ":"working-view ")+(boot.entities.some(e=>e.entity==='settings'&&e.motion===false)?'motion-off ':'')+(zoom<.3?"distant-view ":"")+(nodes.length>40?'large-graph ':'')+(processingIds.length>=20?'ai-group ':'')+(meaning?'meaning-mode':'')+(replay?' structure-replay':'')+(documentId?' has-document':'')} onWheelCapture={()=>{if(presentationActive.current)window.dispatchEvent(new Event('cd:presentation-interrupt'));startupFocus.current=0}} onDragOverCapture={fragmentImport.onDragOverCapture} onDropCapture={fragmentImport.onDropCapture} onDragOver={ev=>{imageBlocks.onDragOver(ev);if(!ev.defaultPrevented&&ev.dataTransfer.types.includes('text/plain'))ev.preventDefault()}} onDrop={ev=>{imageBlocks.onDrop(ev);if(!ev.defaultPrevented&&!ev.dataTransfer.files.length){const txt=ev.dataTransfer.getData('text/plain')?.trim();if(txt&&txt.length>=2&&!txt.startsWith('{"format":"cognitive-decomposer')){ev.preventDefault();const p=flow.screenToFlowPosition({x:ev.clientX,y:ev.clientY});void mutate('object.create',{canvas_id:canvas.id,title:txt.split('\n')[0].slice(0,110),content:txt,kind:'thought',position:{x:Math.round(p.x/8)*8,y:Math.round(p.y/8)*8}}).then(r=>{const cv=r?.changed?.find((x:Entity)=>x.entity==='presentation');if(cv){setSelected([cv.id]);setNodes(ns=>ns.map(node=>({...node,selected:node.id===cv.id})))}}).catch(()=>{})}}}} onContextMenu={e=>{if((e.target as Element).closest(NAVIGATION_EXCLUDED))return;e.preventDefault();if(suppress.current)e.stopPropagation()}} onPointerDownCapture={e=>{if((e.target as HTMLElement).closest(NAVIGATION_EXCLUDED))return;if(presentationActive.current)window.dispatchEvent(new Event('cd:presentation-interrupt'));startupFocus.current=0;clickSelection.current=[...selected];
 const target=e.target as HTMLElement;const container=target.closest('.class-node,.knowledge-model');const world=flow.screenToFlowPosition({x:e.clientX,y:e.clientY});if(e.button===0){const thought=target.closest<HTMLElement>('[data-object-id]');const obj=thought&&entities[thought.dataset.objectId||''];const view=obj&&views.find(v=>v.ref===obj.id);lastMeaningful.current=view?{position:{x:view.position.x+view.size.width+70,y:view.position.y+60},class_id:obj.primary_class}:target.classList.contains('react-flow__pane')?{position:{x:world.x+60,y:world.y+60}}:lastMeaningful.current}
 if(e.button!==2)return;window.dispatchEvent(new Event('cd:camera-interrupt'));e.preventDefault();e.stopPropagation();
 const node=(e.target as HTMLElement).closest('.react-flow__node');rightStart.current={x:e.clientX,y:e.clientY,id:node?.getAttribute('data-id')||undefined,camera:flow.getViewport(),pointerId:e.pointerId,target:e.currentTarget};suppress.current=false;e.currentTarget.setPointerCapture(e.pointerId);
 }} onPointerMoveCapture={e=>{const s=rightStart.current;if(!s||e.pointerId!==s.pointerId)return;const camera=rightPanCamera(s,e.clientX,e.clientY,suppress.current);if(camera){if(!suppress.current){e.currentTarget.dataset.rightPanning='true';(rightPanActivity.current??=createCanvasInteractionOwner(document.documentElement)).start()}suppress.current=true;s.pending=camera;setMenu(null);e.preventDefault();e.stopPropagation();interacting();if(!panFrame.current)panFrame.current=requestAnimationFrame(()=>{panFrame.current=0;const next=rightStart.current?.pending;if(next)void flow.setViewport(next)});}}} onPointerUpCapture={e=>{const s=rightStart.current;if(!s||e.pointerId!==s.pointerId)return;flushRightPan();cancelRightPan();e.preventDefault();e.stopPropagation();if(suppress.current){saveCamera(s.pending||flow.getViewport());learningEvent('CONTAINER_PANNED');return;}const n=nodes.find(n=>n.id===s.id);if(coordinatorSelecting){if(e.button===2&&n)window.dispatchEvent(new CustomEvent('cd:coordinator-select-node',{detail:{id:(n.data.obj as Entity).id}}));return;}if(!n&&!coordinatorSelecting){setMenu({x:Math.max(8,Math.min(e.clientX,window.innerWidth-240)),y:Math.max(8,Math.min(e.clientY,window.innerHeight-250)),position:flow.screenToFlowPosition({x:e.clientX,y:e.clientY})});return;}if(n&&['thought','class','knowledge_model'].includes(n.type||'')){if(meaning&&!aiBusy){const id=((n.data as any).obj as Entity).id;setAiIds(ids=>{const next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];learningEvent('AI_SELECTED',{count:next.length,ids:next});return next});setLessonEvent('ai-selection')}else if(!meaning){setSelected([n.id]);setNodes(ns=>ns.map(v=>({...v,selected:v.id===n.id})));setMenu({x:Math.max(8,Math.min(e.clientX,window.innerWidth-240)),y:Math.max(8,Math.min(e.clientY,window.innerHeight-300)),position:flow.screenToFlowPosition({x:e.clientX,y:e.clientY}),entityId:(n.data.obj as Entity).id})}}}} onLostPointerCapture={e=>{if(rightStart.current?.pointerId===e.pointerId)cancelRightPan()}} onPointerCancel={()=>{cancelRightPan();setDrop(undefined);if(dragStart.current){dragCancelled.current=true;setNodes(dragStart.current);dragStart.current=null}}}>

 {new URLSearchParams(location.search).get('canvasMetrics')==='measure'?<CanvasMetrics key={'metrics:'+canvas.id} hidden/>:(import.meta as any).env?.DEV&&new URLSearchParams(location.search).has('canvasMetrics')&&<CanvasMetrics key={'metrics:'+canvas.id}/>}<ReactFlow connectionMode={ConnectionMode.Loose} nodes={presentedNodes} edges={batched?[]:renderEdges} onNodeMouseEnter={(_,node)=>highlightNode(node.id)} onNodeMouseLeave={()=>highlightNode()} nodeTypes={nodeTypes} edgeTypes={edgeTypes} connectionRadius={24} connectionLineComponent={ActiveConnection} autoPanOnNodeFocus={false} autoPanOnNodeDrag={false} autoPanOnConnect={false} isValidConnection={c=>!!resolveCanvasConnection(c,connectionRefs)} onNodesChange={changes=>setNodes(ns=>applyNodeChanges(dragCancelled.current?changes.filter(c=>c.type!=='position'):changes,ns))} onSelectionChange={selectionChanged} nodesDraggable={!coordinatorSelecting} onNodeClick={(event,n)=>{if(typeof compactTimer!=='undefined')clearTimeout(compactTimer.current);focusEdge(null);if(coordinatorSelecting){window.dispatchEvent(new CustomEvent('cd:coordinator-select-node',{detail:{id:((n.data as any).obj as Entity).id}}));return;}const previous=clickSelection.current;const next=event.shiftKey?(previous.includes(n.id)?previous.filter(id=>id!==n.id):[...previous,n.id]):[n.id];setSelected(next);setNodes(ns=>ns.map(node=>node.selected===next.includes(node.id)?node:{...node,selected:next.includes(node.id)}));if(n.type==='thought'&&typeof learningEvent==='function'){const ids=next.map(id=>views.find(v=>v.id===id)?.ref).filter(id=>entities[id]?.entity==='object');learningEvent('NODE_SELECTED',{ids,count:ids.length})}}} onNodeDoubleClick={(event,n)=>{clearTimeout(compactTimer.current);if(coordinatorSelecting||event.shiftKey||(event.target as Element)?.closest?.('button,a,input,select,textarea,[contenteditable=true],.react-flow__handle,.class-handle,.text-selecting'))return;if(n.type==='thought'){const oid=((n.data as any).obj as Entity).id;if(typeof openDocument==='function')void openDocument(oid,'read');else setDocumentId(oid)}else if(n.type==='class'){event.stopPropagation();const clsId=((n.data as any).obj as Entity).id;const pos=flow.screenToFlowPosition({x:event.clientX,y:event.clientY});capture(clsId,pos);}}} onNodeDragStart={()=>{clearTimeout(compactTimer.current);dragStart.current=nodes.map(n=>({...n,position:{...n.position}}));dragBaseline.current=new Map(dragStart.current.map(n=>[n.id,n]));dragCancelled.current=false}} onNodeDrag={(_ev,n)=>{interacting();if(dragCancelled.current)return;if(n.type==='knowledge_model'&&dragStart.current){const base=dragBaseline.current.get(n.id);if(base){const id=((n.data as any).obj as Entity).id,dx=n.position.x-base.position.x,dy=n.position.y-base.position.y;setNodes(current=>translateModelMembers(current,dragBaseline.current,id,dx,dy))}}if(n.type==='class'&&dragStart.current){const base=dragBaseline.current.get(n.id);if(base){const id=((n.data as any).obj as Entity).id,dx=n.position.x-base.position.x,dy=n.position.y-base.position.y;setNodes(current=>translateClassMembers(current,dragBaseline.current,id,dx,dy))}}if(n.type==='thought'){const candidate=targetFor(n);const nextDrop=candidate===((n.data as any).obj as Entity).primary_class?undefined:candidate;setDrop(prev=>prev===nextDrop?prev:nextDrop)}}} onNodeDragStop={(_,n,ns)=>{void persistDrag(ns.length?ns:[n])}} onSelectionDragStop={(_,ns)=>{void persistDrag(ns)}} onConnect={c=>{const link=resolveCanvasConnection(c,connectionRefs);if(link){setPendingLink(link);learningEvent('UI_CLICK',{id:'manual-link'})}}} onEdgeClick={(_,e)=>selectEdge(e.id)} onEdgeDoubleClick={(_,e)=>edgeInteraction.doubleClick(e.id)} onPaneClick={e=>{if(typeof compactTimer!=='undefined')clearTimeout(compactTimer.current);edgeInteraction.clear();setMenu(null);if(e?.detail===3&&!coordinatorSelecting){clearTimeout(paneCreateTimer.current);classCreatePosition.current=flow.screenToFlowPosition({x:e.clientX,y:e.clientY});setClassMembers([]);setNaming('class');setName('')}}} onPaneContextMenu={e=>{e.preventDefault();if(!coordinatorSelecting&&!suppress.current)setMenu({x:Math.min(e.clientX,window.innerWidth-220),y:Math.min(e.clientY,window.innerHeight-150),position:flow.screenToFlowPosition({x:e.clientX,y:e.clientY})})}} onDoubleClick={e=>{if((e.target as HTMLElement).classList.contains('react-flow__pane')){clearTimeout(paneCreateTimer.current);const position=flow.screenToFlowPosition({x:e.clientX,y:e.clientY});capture(undefined,position);}}} onMove={()=>{interacting()}} onMoveEnd={(_,camera)=>{if(presentationActive.current||smoothWheel.current||rightStart.current)return;setZoom(camera.zoom);if(camera.zoom<.5)setLessonEvent("zoom");learningEvent('ZOOM',{zoom:camera.zoom});window.dispatchEvent(new Event('cd:viewport'));if(!rightStart.current&&(Math.abs(camera.x-canvas.camera.x)>1||Math.abs(camera.y-canvas.camera.y)>1||Math.abs(camera.zoom-canvas.camera.zoom)>.01))saveCamera(camera)}} defaultViewport={canvas.camera} minZoom={MIN_CANVAS_ZOOM} maxZoom={MAX_CANVAS_ZOOM} zoomOnScroll={false} zoomOnPinch={false} zoomOnDoubleClick={false} panOnDrag={lassoMode?[1,2]:[0,1]} selectionOnDrag={lassoMode} selectionKeyCode="Shift" selectionMode={SelectionMode.Partial} multiSelectionKeyCode="Shift" deleteKeyCode={null} onlyRenderVisibleElements={false} elevateNodesOnSelect={false} proOptions={{hideAttribution:true}}><>{batched&&<BatchedEdges edges={renderEdges} onEdgeClick={selectEdge} onEdgeDoubleClick={edgeInteraction.doubleClick} onUnavailable={()=>setGpuFailed(true)}/>}</><Background color="#22262e" gap={24} size={1}/><SmartBlockCycleOverlay views={views} entities={entities} selected={selected} canvasId={canvas.id} paused={!!documentId||!!captureState||!!naming||!!paneChoice} mutate={mutate} onThinkAction={think} onSelectView={vid=>{setSelected([vid]);setNodes(ns=>ns.map(node=>({...node,selected:node.id===vid})))}}/>{mobHints&&<NextStepGhost views={views} entities={entities} selected={selected} canvasId={canvas.id} mutate={mutate} paused={!!documentId||!!captureState||!!naming||!!paneChoice}/>}<CanvasNavigator boxes={navigatorBoxes}/>{exportSelecting&&<ExportRegionPicker onClose={closeExportSelection} boxes={displayViews.filter(v=>['object','class','knowledge_model','material'].includes(entities[v.ref]?.entity)).map(v=>({id:v.ref,x:v.position.x,y:v.position.y,width:v.size?.width||520,height:v.size?.height||300,container:['class','knowledge_model'].includes(entities[v.ref]?.entity)}))} expand={ids=>{const graph=ids.length?canvasExportGraph(boot.entities,canvas.id,'',ids):null;return {ids:[...expandExportScope(boot.entities,ids)],count:graph?.nodes.length||0,edges:graph?.edges.length||0}}} graph={exportGraph}/>}</ReactFlow>
 <AiSelectionAndPathsDock canvasId={canvas.id} views={views} entities={entities} selectedViewIds={selected} lassoMode={lassoMode} onToggleLasso={()=>setLassoMode(v=>!v)} onSelectViewIds={vids=>{setSelected(vids);setNodes(ns=>ns.map(node=>({...node,selected:vids.includes(node.id)})))}}/>
 <SelectionToBlockFloatingBar canvasId={canvas.id} views={views} entities={entities} mutate={mutate} onCreatedView={vid=>{setSelected([vid]);setNodes(ns=>ns.map(node=>({...node,selected:node.id===vid})))}}/>
 <>{attachmentError&&<div className="attachment-error" role="alert">{attachmentError}<button onClick={()=>setAttachmentError('')}>Закрыть</button></div>}</>
 <span className="canvas-focus-status" role="status">{edgeFocus?'Выделена связь и два соединённых блока. Enter — настройки связи. Нажмите пустое место, чтобы снять выделение.':''}</span>
 <CanvasHistory key={"history:"+canvas.id} canvasId={canvas.id} onFocus={focusHistory} onContinue={id=>void openDocument(id)} onHighlight={ids=>setHistoryIds(old=>old.join('|')===ids.join('|')?old:ids)}/>
 <FolderInspectorFlyout entities={activeGraph.entities} views={views} selectedViewIds={selected} open={folderFlyoutOpen&&!documentId} anchorRect={folderAnchorRect} onToggleOpen={()=>{if(!folderFlyoutOpen&&documentId){setDocumentStage('read');setDocumentId(null)}setFolderFlyoutOpen(v=>!v)}} onClose={()=>setFolderFlyoutOpen(false)} onOpenDocument={id=>{setFolderFlyoutOpen(false);void openDocument(id,'read')}} onFocusEntity={id=>focusHistory(id)} onCreateThought={clsId=>capture(clsId,lastMeaningful.current?.position)} onCreateClass={()=>{setClassMembers([]);setNaming('class');setName('')}}/>

 {searchChat&&<ThoughtSearchChat canvasId={canvas.id} onClose={()=>setSearchChat(false)} onOpen={(id,targetCanvas)=>{setSearchChat(false);if(targetCanvas&&targetCanvas!==canvas.id)onNavigate('/app/canvas/'+targetCanvas+'?document='+id);else void openDocument(id)}}/>}
 {guidedHelp&&<div className="guided-ai-overlay"><ThinkingPanel initialText={guidedHelp} ids={[]} operation="ask" canvasId={canvas.id} boot={boot} mutate={mutate} onClose={()=>setGuidedHelp(null)} onBack={()=>setGuidedHelp(null)}/></div>}
 {guidedOpen&&<GuidedReview canvasId={canvas.id} entities={boot.entities} mutate={mutate} onClose={()=>setGuidedOpen(false)} onOpen={id=>{setGuidedOpen(false);void openDocument(id)}} onAI={setGuidedHelp}/>}
 <CanvasPresentation key={'presentation:'+canvas.id} canvasId={canvas.id} nodes={liveNodes} edges={edges} surface={boardRef} disabled={exportSelecting||coordinatorSelecting||!!documentId||!!captureState||!!naming||!!pendingLink} focusedEdgeId={focusedEdgeId} onActiveChange={setPresentationActive} onPinsChange={setPresentationPins} onFocusEdge={focusEdge} onCameraSettled={camera=>setZoom(camera.zoom)}/>
 <output className="canvas-zoom-status" aria-label="Масштаб холста">{zoom<.05?(zoom*100).toLocaleString('ru-RU',{maximumFractionDigits:1}):Math.round(zoom*100)}%</output>
 <div className="cd-thought-scale-bar nodrag nopan nowheel" role="region" aria-label="Ползунок слоёв и масштаба мысли">
  <span className="cd-scale-title">Слои</span>
  <div className="cd-scale-stops" role="radiogroup" aria-label="Уровень абстракции холста">
   {([[1,'1','Модели','namespace / подсистемы (Alt+1)'],[2,'2','Классы','class + инварианты и связи (Alt+2)'],[3,'3','Узлы','каноническая 3-слойная схема (Alt+3)'],[4,'4','.h-Суть','суть и формула/код прямо на карточках (Alt+4)']] as const).map(([lvl,num,lbl,hint])=>(
    <button key={lvl} type="button" role="radio" aria-checked={thoughtScale===lvl} title={hint} className={'cd-scale-step'+(thoughtScale===lvl?' is-active':'')} onClick={()=>setThoughtScale(lvl)}><kbd>{num}</kbd><span>{lbl}</span></button>
   ))}
  </div>
  <input type="range" min={1} max={4} step={1} value={thoughtScale} aria-label="Ползунок масштаба мысли от 1 Модели до 4 .h-Суть" onChange={ev=>setThoughtScale(Number(ev.target.value) as 1|2|3|4)} onDoubleClick={()=>setThoughtScale(3)}/>
  {thoughtScale!==3&&<button type="button" className="cd-scale-reset" title="Вернуть канонический вид 3 · Узлы (Alt+0)" onClick={()=>setThoughtScale(3)}>↺ 3</button>}
 </div>
 {(selectedObjects.length>1||selectedClasses.length>=1)&&<div className="canvas-recovery-controls" role="toolbar" aria-label="Выделенные блоки">{selectedObjects.length>1&&<button data-tutorial-id="group-class" onClick={()=>{setClassMembers([...selectedObjects]);setNaming('class');setName('');setMenu(null)}}>Собрать в класс · {selectedObjects.length}</button>}{selectedClasses.length>=1&&<button onClick={()=>{setModelClasses([...selectedClasses]);setNaming('model');setName('');setMenu(null)}}>Собрать в модель · {selectedClasses.length}</button>}</div>}
 {placement&&<div className="canvas-placement-backdrop"><section ref={placementRef} role="dialog" aria-modal="true" aria-label="Подтверждение переноса" className="canvas-placement-dialog" onKeyDown={e=>{if(e.key==='Escape'&&!placementBusy)setPlacement(null)}}><h2>{placement.target?'Перенести блок в другой класс?':'Убрать блок из класса?'}</h2><p>{placement.target?`Новый класс: ${entities[placement.target]?.name}.`:'Блок останется на холсте без класса.'} Связи сохранятся.</p>{placementError&&<p role="alert">{placementError}</p>}<div><button autoFocus disabled={placementBusy} onClick={()=>setPlacement(null)}>Отмена</button><button disabled={placementBusy} className="primary" onClick={async()=>{setPlacementBusy(true);setPlacementError('');try{const n=placement.node,o=n.data.obj as Entity,v=n.data.view as Entity;await mutate('object.place',{view_id:v.id,view_version:v.version,id:o.id,version:o.version,position:n.position,class_id:placement.target});setPlacement(null)}catch(error){setPlacementError((error as Error).message)}finally{setPlacementBusy(false)}}}>{placementBusy?'Переносим…':'Перенести'}</button></div></section></div>}
 {document.getElementById('canvas-header-actions')&&createPortal(<><button type="button" className={'cd-hints-header-toggle'+(hintsOn?' is-on':'')} aria-pressed={hintsOn} title="Показывать карточку «Продолжить мысль» при выборе блока и после паузы" onClick={()=>setSmartHintsEnabled(!hintsOn)}><Sparkles size={15}/><span>Подсказки: {hintsOn?'ВКЛ':'ВЫКЛ'}</span></button><UniversalStructurerHeaderButton/><StageAndPlannerDock currentCanvasId={canvas.id} onJumpToNode={(nid,cid)=>{if(cid&&cid!==canvas.id)onNavigate(`/app/canvas/${cid}?focus=${nid}`);else focusHistory(nid)}}/><DiagramExportButton onImport={fragmentImport.openPicker} graph={()=>exportGraph(selected.map(id=>views.find(v=>v.id===id)?.ref).filter(Boolean))} onSelectRegion={()=>{setMenu(null);setExportSelecting(true)}}/><button hidden className="canvas-search-chat" aria-label="Поиск мыслей" title="Найти мысль по словам или смыслу" aria-expanded={searchChat} onClick={()=>setSearchChat(true)}><MessageCircle aria-hidden="true"/></button><button className="workspace-coordinator-button" aria-label="Координатор" aria-expanded={coordinator} title={recentSplit.length?'Распределить блоки, включая результат разбора':'Выбрать и распределить блоки'} onClick={()=>{setCoordinatorSeed(selected.map(id=>views.find(v=>v.id===id)?.ref).filter(Boolean));setStartCoordSelection(true);setCoordinator(true)}}><span className="cd-action-icon" aria-hidden="true"><Network/></span><span className="workspace-coordinator-label">Координатор</span></button></>,document.getElementById('canvas-header-actions')!)}
 {coordinator&&<Coordinator fresh startSelecting={startCoordSelection} boot={boot} canvas={canvas} selection={coordinatorSeed.length?coordinatorSeed:selected.map(id=>views.find(v=>v.id===id)?.ref).filter(Boolean)} mutate={mutate} onClose={()=>setCoordinator(false)}/>}
 {false&&emptyChoice&&!hasCanvasObjects&&!captureState&&!naming&&<section className="empty-create-choice" aria-label="Начало работы"><div className="cd-choice-logo">CD</div><h2 className="cd-luminous-heading">Что вы хотите создать?</h2><p>Выберите первый шаг для сборки структуры</p><div><button className="class-choice" onClick={()=>{setEmptyChoice(false);setClassMembers([]);setNaming('class');setName('')}}><Layers size={38}/><span><strong>Создать класс</strong><small>Большой контейнер<br/>для организации мыслей</small></span><ArrowRight size={19}/></button><button onClick={()=>{setEmptyChoice(false);capture()}}><Plus size={38}/><span><strong>Создать мысль</strong><small>Начать с одной идеи<br/>или заметки</small></span><ArrowRight size={19}/></button></div><footer><Network size={17}/> Позже можно связать, расширить и разложить всё с помощью AI.</footer></section>}
 {classTree&&<SectionLayoutDialog entities={boot.entities} canvasId={canvas.id} mutate={mutate} onClose={()=>setClassTree(false)} onApplied={()=>{setTimeout(()=>void flow.fitView({padding:.16,duration:220}),200)}}/>}
 {paneChoice&&<PaneChoice at={paneChoice} selected={selectedObjects.length} onThought={()=>{const at=paneChoice;setPaneChoice(null);capture(undefined,at.position)}} onClass={()=>{const at=paneChoice;setPaneChoice(null);setClassMembers([...selectedObjects]);setMenu({x:at.x,y:at.y,position:at.position} as any);setNaming('class');setName('')}} onClose={()=>setPaneChoice(null)}/>}
 {documentId&&boot.entities.find(e=>e.id===documentId&&isActiveCanvasEntity(e))&&<CanvasDocumentPanel initialStage={documentStage} initialCompressionSelection={compressionSelection} onCompressionStarted={()=>{setCompressionId(null);setCompressionSelection(undefined)}} autoCompress={compressionId===documentId} key={documentId} entity={boot.entities.find(e=>e.id===documentId)!} entities={boot.entities} selectionIds={selectedObjects} canvasId={canvas.id} mutate={mutate} onNavigate={onNavigate} onOpen={id=>void openDocument(id)} onClose={()=>{documentOpenRun.current++;documentRef.current=null;setCompressionId(null);setDocumentStage('read');setDocumentId(null)}} renderAI={(mode,text,back)=>mode==='tree'?<TreeAssistant embedded initialText={text} open onClose={back} boot={boot} canvasId={canvas.id} mutate={mutate} onStage={()=>{}} onApplied={async changed=>{back();await onTreeApplied(changed)}}/>:mode==='coordinator'?<Coordinator embedded initialText={text} boot={boot} canvas={canvas} selection={[documentId,...selectedObjects.filter(id=>id!==documentId)]} mutate={mutate} onClose={back} onApplied={async changed=>{back();await onTreeApplied(changed)}}/>:<ThinkingPanel initialText={text} ids={[documentId]} operation="ask" canvasId={canvas.id} boot={boot} mutate={mutate} onClose={back} onBack={back}/>}/>}
 {fragmentImport.ui}
 <CreationOverlay viewport open={!!captureState} onBackdrop={()=>setCapture(null)}>{captureState&&<CreateThoughtEditor newThoughtContext={{boot,canvasId:canvas.id,mutate,onApplied:onTreeApplied}} key={canvas.id+':'+(captureState.editObjectId||captureState.linkFrom?.sourceId||'new')+':'+(captureState.initialKind||'thought')} draftKey={captureState.editObjectId?`cd:edit:${captureState.editObjectId}`:`cd:draft:${canvas.id}:${captureState.class_id||'free'}:${captureState.linkFrom?.sourceId||'root'}:${captureState.initialKind||'thought'}`} existingId={captureState.editObjectId} initial={captureState.initialContent||''} initialKind={captureState.initialKind||'thought'} continuationFrom={captureState.continuationFrom} kinds={boot.kinds} label={captureState.editObjectId?'Редактировать мысль':'Новая мысль'} renderAI={(mode,id,text,back,done,onText)=>mode==='tree'?<TreeAssistant embedded onText={onText} onBack={back} initialText={text} open onClose={back} boot={boot} canvasId={canvas.id} mutate={mutate} onStage={()=>{}} onApplied={async changed=>{done();await onTreeApplied(changed)}}/>:mode==='coordinator'?<Coordinator embedded onApplied={async changed=>{done();await onTreeApplied(changed)}} onText={onText} initialText={text} boot={boot} canvas={canvas} selection={id?[id]:[]} mutate={mutate} onClose={back}/>:<ThinkingPanel onText={onText} initialText={text} onBack={back} ids={id?[id]:[]} operation={mode==='break'?'decompose':'ask'} canvasId={canvas.id} boot={boot} mutate={mutate} onClose={back}/>} onCompress={(id,selection)=>{void openDocument(id,'edit',()=>{setCompressionSelection(selection);setCompressionId(id)})}} onClose={()=>setCapture(null)} onSave={async(content,kind,key,_mode:SaveMode,existingId?:string,workflowJobId?:string,metadata?:Record<string,unknown>)=>{const lines=content.trim().split('\n').map(l=>l.trim()).filter(Boolean);const rawFirst=(lines[0]||content.trim()).replace(/^#+\s*/,'');let conciseTitle=rawFirst.slice(0,140);if(lines.length===1&&rawFirst.length>58){const cut=rawFirst.slice(0,56),sp=cut.lastIndexOf(' ');conciseTitle=(sp>=24?cut.slice(0,sp):cut).trim();}if(existingId){const existing=currentEntities.current.find(e=>e.id===existingId);if(!existing)throw new Error('Исходная мысль не найдена. Обновите данные холста.');if(existing.content!==content||existing.kind!==kind||metadata)await mutate('object.update',{id:existingId,version:existing.version, ...(existingId===captureState.editObjectId?{}:{title:conciseTitle}),content,kind,...(metadata?{metadata:{...existing.metadata,...metadata}}:{})},key);return {id:existingId}}const result=await mutate('object.create',{canvas_id:canvas.id,title:conciseTitle,content,kind,class_id:captureState.class_id,position:captureState.position,...(metadata?{metadata}:{}),...(workflowJobId?{workflow_job_id:workflowJobId}:{})},key);setEmptyChoice(false);setOnlyMain(false);setStructure('');const created=result.changed.find((e:Entity)=>e.entity==='presentation'),object=result.changed.find((e:Entity)=>e.entity==='object');if(created&&object){markBornObject(object.id);if(captureState.linkFrom){const link=captureState.linkFrom;const estLines=Math.max(2,Math.min(6,Math.ceil(content.trim().length/46)+lines.length-1));await mutate('presentation.update',{id:created.id,version:created.version,manual_size:false,size:{width:link.cardWidth||500,height:Math.max(210,148+estLines*26)}}).catch(()=>{});const relRes=await mutate('relation.create',{source:link.sourceId,target:object.id,type:link.relType,sourcePort:'bottom',targetPort:'top',label:link.relLabel}).catch(()=>mutate('relation.create',{source:link.sourceId,target:object.id,type:'leads_to'}));const rel=relRes?.changed?.find((x:Entity)=>x.entity==='relation');if(rel)markBornEdge(rel.id);}setSelected([created.id]);setNodes(ns=>ns.map(node=>({...node,selected:node.id===created.id})));lastMeaningful.current={position:{x:created.position.x+created.size.width+70,y:created.position.y+60},class_id:object.primary_class};if(!captureState.linkFrom){const screen=flow.flowToScreenPosition({x:created.position.x+created.size.width/2,y:created.position.y+created.size.height/2}),rect=boardRef.current?.getBoundingClientRect();if(rect&&(screen.x<rect.left+90||screen.x>rect.right-90||screen.y<rect.top+160||screen.y>rect.bottom-110))flow.setCenter(created.position.x+created.size.width/2,created.position.y+created.size.height/2,{zoom:flow.getZoom(),duration:420});}return {id:object.id}}}}/>}</CreationOverlay>
 <CreationOverlay open={naming==='class'} onBackdrop={()=>setNaming(null)} editorClass="class-editor-wrap">{naming==='class'&&<CreateClassEditor initialName={name} memberCount={classMembers.length} onClose={()=>setNaming(null)} onSave={async nextName=>{setName(nextName);await mutate('class.create',{canvas_id:canvas.id,name:nextName,members:classMembers,position:classCreatePosition.current??menu?.position??{x:35,y:200}});setMenu(null)}}/>}</CreationOverlay>
 <CreationOverlay open={naming==='model'} onBackdrop={()=>setNaming(null)} editorClass="class-editor-wrap">{naming==='model'&&<CreateClassEditor initialName={name} memberCount={modelClasses.length} onClose={()=>setNaming(null)} onSave={async nextName=>{setName(nextName);await mutate('knowledge_model.create',{canvas_id:canvas.id,name:nextName,classes:modelClasses,position:menu?.position??{x:60,y:160}});setNaming(null);setMenu(null)}}/>}</CreationOverlay>
 {naming==='structure'&&<div className="inline-form"><span>Структура:</span><input autoFocus aria-label="Имя группы" placeholder="Название структуры" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')saveGroup();if(e.key==='Escape')setNaming(null)}}/><button data-tutorial-id="group-save" className="primary" onClick={()=>void saveGroup()}>Создать</button><button onClick={()=>setNaming(null)}>Отмена</button></div>}
 {pendingLink&&<RelationDialog boot={boot} link={pendingLink} mutate={mutate} onClose={()=>setPendingLink(null)}/>}

 {menu&&<div className="context-menu cd-canvas-menu" role="menu" aria-label="Меню холста" style={{left:menu.x,top:menu.y}}>{menu.entityId&&<><span className="cd-menu-cap">Выбранный элемент</span><button role="menuitem" onClick={()=>{const en=entities[menu.entityId!];if(en?.entity==='object')void openDocument(en.id,'read');else edit(en);setMenu(null)}}><FileText size={17}/><span>Открыть документ</span></button>{entities[menu.entityId]?.entity==='object'&&<button role="menuitem" onClick={()=>{const oid=menu.entityId!;const targetView=views.find(v=>v.ref===oid);if(targetView){setSelected([targetView.id]);setNodes(ns=>ns.map(node=>({...node,selected:node.id===targetView.id})));}window.dispatchEvent(new CustomEvent('cd:open-continue-card',{detail:{objectId:oid}}));setMenu(null);}}><ArrowRight size={17}/><span>Продолжить мысль</span></button>}{entities[menu.entityId]?.entity==='object'&&!isImageBlock(entities[menu.entityId])&&<button role="menuitem" onClick={()=>void fitCardToContent(menu.entityId!).catch(()=>{})}><Maximize size={17}/><span>По размеру текста</span></button>}<button role="menuitem" className="cd-menu-danger" onClick={()=>{requestDelete(menu.entityId!);setMenu(null)}}><X size={17}/><span>Удалить…</span><kbd>Del</kbd></button><hr className="cd-menu-sep"/></>}<span className="cd-menu-cap">Создать на холсте</span><button role="menuitem" className="cd-menu-thought" onClick={()=>{capture(undefined,menu.position);setMenu(null)}}><Plus size={18}/><span>Добавить мысль</span><kbd>2× клик</kbd></button><button role="menuitem" className="cd-menu-class" data-tutorial-id="create-class" onClick={()=>{setClassMembers([]);setNaming('class');setName('')}}><Layers size={18}/><span>Создать класс</span><kbd>К</kbd></button><button role="menuitem" className="cd-menu-model" onClick={()=>{setModelClasses([...selectedClasses]);setNaming('model');setName('')}}><Network size={18}/><span>Создать модель</span><kbd>М</kbd></button></div>}

 <TreeAssistant key={'tree:'+canvas.id} open={treeOpen} onClose={()=>setTreeOpen(false)} boot={boot} canvasId={canvas.id} mutate={mutate} onStage={onGenerationStage} onApplied={onTreeApplied}/>
 {thinking&&<ThinkingPanel key={thinking.ids.join()+thinking.op} ids={thinking.ids} operation={thinking.op} boot={boot} canvasId={canvas.id} mutate={mutate} onClose={()=>setThinking(null)}/>}
 {meaning&&aiIds.length>0&&<MeaningComposer key={aiIds.join()} ids={aiIds} canvasId={canvas.id} mutate={mutate} onClose={closeMeaning} onBusy={setAiBusy} onContext={setContextIds} onResult={()=>setLessonEvent('result')}/>}
 <GenerationStatus phase={generation}/>
 {documentNavigationError&&<div className="global-error" role="alert">{documentNavigationError}<button type="button" onClick={()=>setDocumentNavigationError('')}>Закрыть</button></div>}<CanvasWelcome key={canvas.id} canvasId={canvas.id} count={views.filter(v=>entities[v.ref]?.entity==='object').length} documentOpen={!!documentId}/>
 <QuietTip key={'tip:'+canvas.id} boot={boot} canvasId={canvas.id} onHelp={onAssistant}/>
 {drop!==undefined&&<div className="drop-hint">{drop?`Добавить в класс: ${entities[drop]?.name}`:"Убрать из класса"} · после отпускания потребуется подтверждение</div>}<div className="canvas-hint">Тяни карточку — переместить · Тяни фон — сдвинуть холст · ПКМ — выбрать · AI по смыслам — контекст · Двойной клик — мысль · Трос: нижняя точка → верхняя</div>
 </div></Ctx.Provider>
}

