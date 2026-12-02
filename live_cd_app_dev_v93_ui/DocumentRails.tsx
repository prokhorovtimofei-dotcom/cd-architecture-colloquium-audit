import {useMemo,useState,type CSSProperties,type ReactNode} from 'react';
import {Network,Lightbulb,ListChecks,Sparkles,Boxes,Workflow,ChevronLeft,ChevronRight,ChevronDown,Layers,PenLine,Maximize2,Plus} from 'lucide-react';
import type {Entity} from './api';
import type {RichDocument,RichNode} from './StructuredEditor';
import {KindIcon,visualFor,kindLabels} from './KindVisuals';
import {relationLabels} from './diagramExportContract';
import {documentBlocks,nodeText} from './document216Logic';
import {tableHTML} from './editorTables';
import './document-chapter.css';

/** «6 · Документ мысли» from Claude Design, moved into the product (21.11.2026). */

const textOf=(n:RichNode):string=>n.type==='text'?n.text||'':(n.children||[]).map(textOf).join('');
export function headingsOf(doc:RichDocument|undefined,text:string){
 const out:{level:number;text:string}[]=[];
 const walk=(nodes:RichNode[])=>{for(const n of nodes){const m=/^h([1-3])$/.exec(n.type);if(m){const t=textOf(n).trim();if(t)out.push({level:+m[1],text:t.slice(0,80)})}else if(n.children)walk(n.children)}};
 if(doc?.children)walk(doc.children);
 if(!out.length)for(const line of text.split('\n')){const m=/^(#{1,3})\s+(.+)/.exec(line);if(m)out.push({level:m[1].length,text:m[2].trim().slice(0,80)})}
 return out.slice(0,24);
}
export function firstSense(text:string){return text.split('\n').map(s=>s.replace(/^#+\s*/,'').trim()).find(s=>s.length>12)?.slice(0,180)||''}

function jump(label:string){
 const root=document.querySelector('.doc-chapter .workspace-writing');if(!root)return;
 const el=[...root.querySelectorAll('h1,h2,h3')].find(h=>h.textContent?.trim().startsWith(label.slice(0,40)));
 el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}

const rgb=(hex:string)=>{const h=hex.replace('#','');const v=h.length===3?h.split('').map(c=>c+c).join(''):h;return [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)).join(',')};

export function Handle({side,open,onClick,label}:{side:'left'|'right';open:boolean;onClick:()=>void;label:string}){
 return <button type="button" className={'doc-handle doc-handle-'+side} aria-expanded={open} aria-label={label} title={label} onClick={onClick}>
  <span className="doc-handle-bar" aria-hidden="true"/>{side==='left'?(open?<ChevronLeft size={13}/>:<ChevronRight size={13}/>):(open?<ChevronRight size={13}/>:<ChevronLeft size={13}/>)}
 </button>;
}

export function LeftRail({entity,entities,doc,text,compact,notesOpen,onNotes,onOpen}:{entity:Entity;entities:Entity[];doc?:RichDocument;text:string;compact:boolean;notesOpen:boolean;onNotes:()=>void;onOpen:(id:string)=>void}){
 const heads=useMemo(()=>headingsOf(doc,text),[doc,text]);
 const links=useMemo(()=>entities.filter(r=>r.entity==='relation'&&!r.deleted&&(r.source===entity.id||r.target===entity.id)).map(r=>{const other=entities.find(o=>o.id===(r.source===entity.id?r.target:r.source));return other&&!other.deleted?{r,other,out:r.source===entity.id}:null}).filter(Boolean).slice(0,12) as {r:Entity;other:Entity;out:boolean}[],[entities,entity.id]);
 if(compact)return <nav className="doc-rail doc-rail-left is-compact" aria-label="Содержание и связи">
  <span className="doc-rail-count" title={`Разделов: ${heads.length}`}>{heads.length}</span>
  {links.slice(0,6).map(({other})=><button key={other.id} type="button" className="doc-rail-dot" style={{'--c':rgb(visualFor(other.kind).color)} as CSSProperties} title={other.title} aria-label={'Открыть: '+other.title} onClick={()=>onOpen(other.id)}><KindIcon kind={other.kind} size={15}/></button>)}
 </nav>;
 return <nav className="doc-rail doc-rail-left" aria-label="Содержание и связи">
  <div className="doc-rail-section">
   <div className="doc-rail-head"><h4>Содержание</h4>{heads.length>0&&<span className="doc-rail-badge">{heads.length}</span>}</div>
   {heads.length?<ol className="doc-toc">{heads.map((h,i)=><li key={i} data-level={h.level}><button type="button" onClick={()=>jump(h.text)}><i aria-hidden="true"/><span>{h.text}</span></button></li>)}</ol>:<p className="doc-rail-empty">Пока без разделов — добавь «+ Раздел» или заголовок H2</p>}
  </div>
  <div className="doc-rail-section">
   <div className="doc-rail-head"><h4>Связи на холсте</h4>{links.length>0&&<span className="doc-rail-badge">{links.length}</span>}</div>
   {links.length?<div className="doc-links-list">{links.map(({r,other,out})=><button key={r.id} type="button" className="doc-link" style={{'--c':rgb(visualFor(other.kind).color)} as CSSProperties} onClick={()=>onOpen(other.id)}>
    <span className="doc-lens"><KindIcon kind={other.kind} size={14}/></span>
    <span className="doc-link-text"><span className="doc-link-title">{other.title||kindLabels[other.kind]}</span><small>{out?'':'← '}{relationLabels[r.type]||r.type}{out?' →':''}</small></span>
   </button>)}</div>:<p className="doc-rail-empty">Связей пока нет</p>}
  </div>
  <button type="button" className="doc-ghost doc-notes-trigger" aria-expanded={notesOpen} aria-controls="document-nearby-ideas" onClick={onNotes}><Lightbulb size={15}/><span>Идеи рядом и заметки</span></button>
 </nav>;
}

const MODES=[
 ['Оригинал','0% потерь: каждый раздел становится блоком без сокращения исходного текста.'],
 ['Конспект','Сжатие сути: разделы собираются в тезисы, а полный RAW остаётся в документе.'],
 ['Схема','Структурный граф: разделы получают свой тип узла и направленные связи.']
] as const;

export type DocumentRailTab='analysis'|'blocks'|'templates'|'journal';
export function RightRail({text,doc,tab='analysis',onTab,notes=[],editor,templates=[],onBuild,onAssistant,onBlocks,onCoordinator,children}:{text:string;doc?:RichDocument;tab?:DocumentRailTab;onTab?:(tab:DocumentRailTab)=>void;notes?:{id:string;origin:string;text:string;quote?:string;hidden?:boolean}[];editor?:React.RefObject<import('./StructuredEditor').StructuredEditorHandle|null>;templates?:{id:string;name:string;document:RichDocument}[];onBuild:(mode:number)=>void;onGuided?:()=>void;onAssistant:()=>void;onBlocks:()=>void;onCoordinator:()=>void;children?:ReactNode}){
 const [mode,setMode]=useState(2),[ownTab,setOwnTab]=useState<DocumentRailTab>('analysis');
 const rawSelected=onTab?tab:ownTab;
 const selected:DocumentRailTab=rawSelected==='blocks'?'analysis':rawSelected;
 const blocks=documentBlocks(doc);
 const tabs:[DocumentRailTab,string][]=[['analysis','Схема'],['templates','Шаблоны'],['journal','Журнал']];
 return <aside className="doc-rail doc-rail-right" aria-label="Инструменты документа">
  <div className="doc-rail-tabs is-three" role="tablist" aria-label="Разделы панели">{tabs.map(([id,label])=><button key={id} type="button" role="tab" id={'doc-tab-'+id} aria-selected={selected===id} aria-controls={'doc-tabpanel-'+id} onClick={()=>onTab?onTab(id):setOwnTab(id)}>{label}</button>)}</div>
  <section className="doc-rail-panel" role="tabpanel" id={'doc-tabpanel-'+selected} aria-labelledby={'doc-tab-'+selected}>
  {selected==='analysis'&&<>
  <div className="doc-scheme-card">
   <div className="doc-rail-head"><h4>Схема документа</h4></div>
   <div className="doc-seg" role="radiogroup" aria-label="Режим схемы">{MODES.map(([name],k)=><button key={name} type="button" role="radio" aria-checked={mode===k} className={mode===k?'on':''} onClick={()=>setMode(k)}>{name}</button>)}</div>
   <p className="doc-mode-hint">{MODES[mode][1]}</p>
   <button type="button" className="doc-unified-btn is-primary" disabled={!text.trim()} onClick={()=>onBuild(mode)}><Network size={15}/><span>Построить схему</span></button>
  </div>
  <div className="doc-rail-section">
   <div className="doc-rail-head"><h4>Действия с текстом</h4>{blocks.length>0&&<span className="doc-rail-badge">{blocks.length}</span>}</div>
   <div className="doc-more-list">
    <button type="button" className="doc-unified-btn" onClick={onBlocks}><Boxes size={15}/><span>Разложить в блоки на холст</span></button>
    <button type="button" className="doc-unified-btn" onClick={onAssistant}><Sparkles size={15}/><span>AI Помощник по тексту</span></button>
    <button type="button" className="doc-unified-btn" onClick={onCoordinator}><Workflow size={15}/><span>Координатор связей</span></button>
   </div>
  </div>
  {children}
  </>}
  {selected==='templates'&&<>
   <div className="doc-rail-head"><h4>Разделы документа</h4></div>
   {editor&&<SectionTemplates editor={editor}/>}
   {templates.length>0&&<>
    <div className="doc-rail-head"><h4>Сохранённые шаблоны</h4></div>
    <div className="doc-more-list">{templates.map(t=><button type="button" className="doc-unified-btn" key={t.id} onMouseDown={e=>{e.preventDefault();editor?.current?.bookmark()}} onClick={()=>editor?.current?.insertSection(t.document)}><span>{t.name}</span></button>)}</div>
   </>}
  </>}
  {selected==='journal'&&<>
   <div className="doc-rail-head"><h4>Журнал разбора</h4></div>
   {notes.filter(n=>!n.hidden).map(n=><article key={n.id} className="doc-journal-note"><small>{n.origin==='AI'?'От ИИ':n.origin==='RULE'?'Правило':'Моя заметка'}</small>{n.quote&&<blockquote>{n.quote}</blockquote>}<p>{n.text}</p></article>)}
   {!notes.some(n=>!n.hidden)&&<p className="doc-rail-empty">Заметок и ответов ИИ по этому документу пока нет.</p>}
   <button type="button" className="doc-unified-btn" onClick={onAssistant}><Sparkles size={15}/><span>Спросить ИИ по документу</span></button>
  </>}
  </section>
 </aside>;
}

export function ChapterHead({title,entity,entities,onTitleChange}:{title:string;entity:Entity;entities:Entity[];onTitleChange?:(next:string)=>void}){
 const cls=entity.primary_class?entities.find(c=>c.id===entity.primary_class):undefined;
 return <header className="doc-chapter-head">
  {onTitleChange?(
   <textarea
    rows={Math.max(1,Math.ceil((title||'').length/42))}
    className="doc-chapter-title-input"
    aria-label="Заголовок мысли"
    placeholder="Название мысли…"
    maxLength={300}
    value={title}
    onChange={e=>onTitleChange(e.target.value)}
    onKeyDown={e=>{
     if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}
    }}
   />
  ):(
   <h1>{title}</h1>
  )}
  {cls&&<div className="doc-class-tag"><Layers size={15} aria-hidden="true"/><span><small>Класс</small><b>{cls.name}</b></span></div>}
 </header>;
}

/** Section templates under the sheet: one tap inserts a titled section (Doc 6 «Добавить блок»). */
const SECTIONS:[string,string,string,string][]=[
 ['Суть','255 200 90','<h2>Суть</h2><p>Одна фраза: что я хочу сказать.</p>','Одна фраза главного'],
 ['Почему','120 220 160','<h2>Почему</h2><p>Причина или основание.</p>','Основание'],
 ['Что сделать','255 110 150','<h2>Что сделать</h2><ul><li>Первый шаг</li></ul>','Список дел'],
 ['Вопрос','90 215 230','<h2>Вопрос</h2><p>Что неясно и как проверить?</p>','Неясность'],
 ['Факт с источником','150 230 190','<h2>Факт</h2><p>Утверждение. Источник: …</p>','С источником'],
 ['Таблица','200 215 240','','3×3'],
];
export function SectionTemplates({editor}:{editor:React.RefObject<import('./StructuredEditor').StructuredEditorHandle|null>}){
 const [error,setError]=useState('');
 return <div className="doc-templates" role="group" aria-label="Добавить раздел">
  <span className="doc-templates-label">Добавить раздел</span>
  <div className="doc-templates-row">{SECTIONS.map(([name,c,html,hint])=><button key={name} type="button" className="cd-front" style={{'--c':c} as CSSProperties} onMouseDown={e=>{e.preventDefault();editor.current?.bookmark()}} onClick={()=>{if(editor.current?.insertSection(html||tableHTML(3,3)))setError('');else setError('Раздел не вставлен. Открой документ для редактирования и повтори.')}}><span className="cd-front-text"><b>{name}</b><small>{hint}</small></span></button>)}</div>
  {error&&<p role="alert">{error}</p>}
 </div>;
}

/** Bar under the title (21.11): where to write, add a section, open the full document. */
export function ReadHint({stage,onEdit,editor,locked}:{stage:'read'|'edit';onEdit:()=>void;editor:React.RefObject<import('./StructuredEditor').StructuredEditorHandle|null>;locked?:boolean}){
 const writeHere=()=>{const ed=editor.current;if(!ed)return;ed.focus();const el=document.querySelector('.doc-chapter .doc-sheet [contenteditable]') as HTMLElement|null;if(el){const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const sel=getSelection();sel?.removeAllRanges();sel?.addRange(r);el.scrollIntoView({block:'nearest'})}};
 return <div className={'doc-read-hint'+(stage==='edit'?' doc-edit-actions':'')} key={stage}>
  <div className="doc-read-actions">
   {stage==='read'&&<button type="button" className="cd-front" style={{'--c':'120 220 160'} as CSSProperties} disabled={locked} onMouseDown={e=>e.preventDefault()} onClick={writeHere}><PenLine size={16} aria-hidden="true"/><span className="cd-front-text"><b>Писать здесь</b></span></button>}
   {stage==='edit'&&!locked&&<SectionMenu editor={editor}/>}
   {stage==='read'&&<button type="button" className="cd-front doc-open-full" style={{'--c':'255 200 90'} as CSSProperties} onClick={onEdit}><Maximize2 size={16} aria-hidden="true"/><span className="cd-front-text"><b>Развернуть</b></span></button>}
  </div>
 </div>;
}

function SectionMenu({editor}:{editor:React.RefObject<import('./StructuredEditor').StructuredEditorHandle|null>}){
 const [open,setOpen]=useState(false),[error,setError]=useState('');
 return <div className="doc-section-menu">
  <button type="button" className="cd-front toolbar-labeled-btn" style={{'--c':'159 192 255'} as CSSProperties} aria-label="Добавить раздел" aria-expanded={open} onMouseDown={e=>{e.preventDefault();editor.current?.bookmark()}} onClick={()=>setOpen(!open)}><Plus size={15} aria-hidden="true"/><span className="cd-front-text">Раздел</span></button>
  {open&&<div className="doc-section-pop" role="menu" aria-label="Добавить раздел">{SECTIONS.map(([name,c,html,hint])=><button key={name} type="button" role="menuitem" style={{'--c':c} as CSSProperties} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(editor.current?.insertSection(html||tableHTML(3,3))){setOpen(false);setError('')}else setError('Раздел не вставлен. Открой документ для редактирования и повтори.')}}><i aria-hidden="true"/><span><b>{name}</b><small>{hint}</small></span></button>)}{error&&<p role="alert">{error}</p>}</div>}
 </div>;
}
