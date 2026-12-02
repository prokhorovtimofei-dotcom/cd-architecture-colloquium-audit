import {createElement,memo,useMemo,type CSSProperties,type ReactNode} from 'react';
import type {Entity} from './api';
import type {RichNode} from './StructuredEditor';
import {RichText} from './RichText';
import {isSemanticRole,semanticTextRoles,validTextSize} from './editorTextStyle';
import {cardDocumentFor} from './cardDocumentData';

function render(node:RichNode,key:string):ReactNode{
 if(node.type==='text')return node.text;
 const allowed=new Set(['p','div','br','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','s','span','font','mark','ul','ol','li','blockquote','table','thead','tbody','tfoot','tr','td','th','pre','code']);
 if(!allowed.has(node.type))return null;
 const attrs=node.attrs||{},style:CSSProperties={};
 if(validTextSize(attrs.fontSize||''))style.fontSize=attrs.fontSize;
 if(attrs.fontWeight&&/^(bold|[6-9]00)$/.test(attrs.fontWeight))style.fontWeight=attrs.fontWeight as any;
 if(attrs.fontStyle==='italic')style.fontStyle='italic';
 if(isSemanticRole(attrs['data-semantic-role'])){
  const role=semanticTextRoles[attrs['data-semantic-role']],mode=attrs['data-semantic-mode'];
  if(mode==='marker'){style.backgroundColor=role.background;style.color='#f5f7fb'}
  if(mode==='text')style.color=role.ink;
  if(mode==='underline'){style.textDecorationLine='underline';style.textDecorationColor=role.ink;style.textDecorationStyle=role.line;style.textUnderlineOffset='4px'}
 }
 const tag=node.type==='font'?'span':node.type;
 return createElement(tag,{key,style,...(['td','th'].includes(tag)?{colSpan:Math.min(100,Math.max(1,+attrs.colspan||1)),rowSpan:Math.min(100,Math.max(1,+attrs.rowspan||1))}:{}),'data-semantic-role':attrs['data-semantic-role']},node.type==='br'?undefined:node.children?.map((child,i)=>render(child,key+'.'+i)));
}
export const CardDocumentPreview=memo(function CardDocumentPreview({entity,fallback,readingBudget}:{entity:Entity;fallback:string;readingBudget?:number}){
 const preview=useMemo(()=>cardDocumentFor(entity,readingBudget),[entity,readingBudget]);
 // Use clean non-duplicated fallback text unless the document contains rich tables or inline diagrams!
 if(!preview.tables.length&&!preview.diagrams.length)return <RichText text={fallback}/>;
 return <div className="card-rich-preview semantic-body" data-table-count={preview.tableCount}>
  {fallback.trim()&&<RichText text={fallback}/>}
  {preview.tables.map((table,i)=><section className="card-table-preview" key={i} aria-label={`Таблица ${i+1} · ${preview.rows[i]} строк`}><small>Таблица · {preview.rows[i]} строк</small><div className="card-table-scroll">{render(table,'t'+i)}</div></section>)}
  {preview.diagrams.map(d=><button key={d.id} className="nodrag nopan card-inline-diagram" onClick={()=>window.dispatchEvent(new CustomEvent('cd:document-open',{detail:entity.id}))}>Схема: {d.title} · {d.count} блоков</button>)}
 </div>;
});
