import type {Node,Edge} from '@xyflow/react';
import {SpatialIndex} from './spatialIndex.ts';
type Point={x:number;y:number};export type Rect={x:number;y:number;w:number;h:number;id?:string};
const inside=(p:Point,r:Rect)=>p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h;
export function segmentHits(a:Point,b:Point,r:Rect){return a.x===b.x?a.x>r.x&&a.x<r.x+r.w&&Math.max(a.y,b.y)>r.y&&Math.min(a.y,b.y)<r.y+r.h:a.y>r.y&&a.y<r.y+r.h&&Math.max(a.x,b.x)>r.x&&Math.min(a.x,b.x)<r.x+r.w;}
const overlap=(a:Rect,b:Rect)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const pathClear=(p:Point[],obstacles:Rect[])=>p.slice(1).every((v,i)=>!obstacles.some(r=>segmentHits(p[i],v,r)));
// Parallel runs reserve separate lanes; perpendicular crossings are an explicit
// modest routing cost: a visible crossing is preferable to a huge detour.
export const ROUTE_LANE_SPACING=24,ROUTE_PORT_PITCH=84;
export const ROUTE_CROSSING_COST=48,ROUTE_BEND_COST=140;
/** Weighted length of parallel runs closer than the desired centre spacing.
 * Unlike a boolean penalty this still separates the long middle of a route
 * when a short endpoint corridor is physically narrower than the target gap. */
export function routeParallelCrowding(points:Point[],reserved:Point[][],spacing=ROUTE_LANE_SPACING){
 let score=0;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],vertical=a.x===b.x;if(a.x===b.x&&a.y===b.y)continue;
  for(const path of reserved)for(let j=1;j<path.length;j++){const c=path[j-1],d=path[j];if(vertical!==(c.x===d.x))continue;
   const distance=Math.abs(vertical?a.x-c.x:a.y-c.y);if(distance>=spacing)continue;
   const run=Math.min(Math.max(vertical?a.y:a.x,vertical?b.y:b.x),Math.max(vertical?c.y:c.x,vertical?d.y:d.x))-Math.max(Math.min(vertical?a.y:a.x,vertical?b.y:b.x),Math.min(vertical?c.y:c.x,vertical?d.y:d.x));
   if(run>2)score+=run*(spacing-distance)/spacing;
  }
 }return score;
}
const laneClear=(points:Point[],reserved:Point[][])=>routeParallelCrowding(points,reserved)<.001;
export function routeCrossings(points:Point[],reserved:Point[][],includeArrivals=false){let crossings=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],vertical=a.x===b.x;for(const path of reserved)for(let j=1;j<path.length;j++){const c=path[j-1],d=path[j];if(vertical===(c.x===d.x))continue;const x=vertical?a.x:c.x,y=vertical?c.y:a.y,t=vertical?(y-a.y)/(b.y-a.y):(x-a.x)/(b.x-a.x),reservedCoordinate=vertical?x:y,c0=vertical?c.x:c.y,c1=vertical?d.x:d.y;if(t>1e-8&&t<(includeArrivals?1+1e-8:1-1e-8)&&reservedCoordinate>Math.min(c0,c1)+.1&&reservedCoordinate<Math.max(c0,c1)-.1)crossings++}}return crossings}
function compact(points:Point[]){const out:Point[]=[];for(const p of points){if(out.length&&p.x===out.at(-1)!.x&&p.y===out.at(-1)!.y)continue;while(out.length>1&&((out.at(-2)!.x===out.at(-1)!.x&&out.at(-1)!.x===p.x)||(out.at(-2)!.y===out.at(-1)!.y&&out.at(-1)!.y===p.y)))out.pop();out.push(p)}return out;}
function roundedPath(points:Point[]){if(!points.length)return '';let path=`M ${points[0].x} ${points[0].y}`;for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1];const ab=Math.hypot(b.x-a.x,b.y-a.y),bc=Math.hypot(c.x-b.x,c.y-b.y),r=Math.min(64,ab/2,bc/2);if(!r)continue;const before={x:b.x+(a.x-b.x)*r/ab,y:b.y+(a.y-b.y)*r/ab},after={x:b.x+(c.x-b.x)*r/bc,y:b.y+(c.y-b.y)*r/bc};path+=` L ${before.x} ${before.y} Q ${b.x} ${b.y} ${after.x} ${after.y}`}const end=points.at(-1)!;return path+` L ${end.x} ${end.y}`;}
const contains=(r:Rect,p:Point)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
const inset=(r:Rect,p:number):Rect=>({...r,x:r.x+p,y:r.y+p,w:r.w-2*p,h:r.h-2*p});
function assignedPorts(boxes:Rect[],edges:Edge[],previous:Edge[]=[]){
 const byId=new Map(boxes.map(r=>[r.id,r])),old=new Map(previous.map(e=>[e.id,e])),ports=new Map<string,Point>(),groups=new Map<string,{key:string;box:Rect;side:string;towards:number}[]>();
 for(const edge of edges){const a=byId.get(edge.source),b=byId.get(edge.target);if(!a||!b)continue;const prior=old.get(edge.id)?.data?.route as any,upward=b.y+b.h/2<a.y+a.h/2;let side=edge.data?.edgeKind!=='TREE_EDGE'&&Math.abs(a.y-b.y)<Math.max(a.h,b.h),right=b.x>a.x;if(prior&&edge.data?.edgeKind!=='TREE_EDGE'){if(Math.abs(Math.abs(a.y-b.y)-Math.max(a.h,b.h))<80)side=['left','right'].includes(prior.sourceFace);if(Math.abs(b.x-a.x)<100)right=prior.sourceFace==='right'}
  for(const [key,box,other,face] of [[edge.id+':source',a,b,String(edge.data?.sourcePort||(side?(right?'right':'left'):upward?'top':'bottom'))],[edge.id+':target',b,a,String(edge.data?.targetPort||(side?(right?'left':'right'):upward?'bottom':'top'))]] as [string,Rect,Rect,string][]){const group=box.id+':'+face,list=groups.get(group)||[];list.push({key,box,side:face,towards:face==='top'||face==='bottom'?other.x+other.w/2:other.y+other.h/2});groups.set(group,list)}}
 for(const list of groups.values()){list.sort((a,b)=>a.towards-b.towards||a.key.localeCompare(b.key));list.forEach((p,i)=>{const horizontal=p.side==='top'||p.side==='bottom',extent=horizontal?p.box.w:p.box.h,span=Math.min(Math.max(0,extent-64),Math.max(0,list.length-1)*ROUTE_PORT_PITCH),offset=extent/2+(list.length===1?0:(i/(list.length-1)-.5)*span);ports.set(p.key,{x:p.box.x+(horizontal?offset:p.side==='right'?p.box.w:0),y:p.box.y+(horizontal?(p.side==='bottom'?p.box.h:0):offset)})})}return ports;
}
/** Shared presentation-only attachments for worker routes and cold previews. */
export function assignedEdgePorts(nodes:Node[],edges:Edge[],previous:Edge[]=[]){return assignedPorts(nodes.map(nodeRect),edges,previous)}
const portFace=(p:Point,r:Rect)=>p.x===r.x?'left':p.x===r.x+r.w?'right':p.y===r.y?'top':'bottom';
function portGroups(boxes:Rect[],edges:Edge[],ports:Map<string,Point>){
 const lookup=new Map(boxes.map(box=>[box.id,box])),groups=new Map<string,Point[]>();
 for(const edge of edges)for(const [id,end]of [[edge.source,'source'],[edge.target,'target']]){const box=lookup.get(id),point=ports.get(edge.id+':'+end);if(!box||!point)continue;const key=id+':'+portFace(point,box),list=groups.get(key)||[];list.push(point);groups.set(key,list)}return groups;
}
/** Reserve an escape ladder for later neighbouring ports before they are
 * routed. Otherwise the first short detour consumes the outside lane and a
 * later branch can only reuse its vertical stem or cross its horizontal run. */
function staggerPortEscapes(points:Point[],a:Rect,b:Rect,groups:Map<string,Point[]>){
 if(points.length<4)return points;const next=points.map(p=>({...p}));let changed=false;
 for(const [box,reverse]of [[a,false],[b,true]] as [Rect,boolean][]){const ids=reverse?[next.length-1,next.length-2,next.length-3]:[0,1,2],p=next[ids[0]],turn=next[ids[1]],after=next[ids[2]],face=portFace(p,box),horizontal=face==='left'||face==='right';
  if(horizontal?(p.y!==turn.y||turn.x!==after.x):(p.x!==turn.x||turn.y!==after.y))continue;
  const along=horizontal?'y':'x',axis=horizontal?'x':'y',direction=Math.sign(after[along]-turn[along]);if(!direction)continue;
  const count=(groups.get(box.id+':'+face)||[]).filter(other=>(other[along]-p[along])*direction>.1).length,normal=face==='right'||face==='bottom'?1:-1;
  const desired=44+count*ROUTE_LANE_SPACING;if((turn[axis]-p[axis])*normal>=desired)continue;
  turn[axis]=after[axis]=p[axis]+normal*desired;changed=true;
 }return changed?compact(next):points;
}
/** No solver on the UI thread while a dense worker job is pending. Individual
 * face/slot attachments match the worker; final obstacle detours replace only
 * this provisional middle, never a shared centre-port trunk. */
export function initialEdgeRoutes(nodes:Node[],edges:Edge[]):Edge[]{
 const boxes=new Map(nodes.map(node=>[node.id,nodeRect(node)])),ports=assignedPorts([...boxes.values()],edges);
 const face=(p:Point,r:Rect)=>p.x===r.x?'left':p.x===r.x+r.w?'right':p.y===r.y?'top':'bottom';
 const exit=(p:Point,f:string,towards:Point)=>{const gap=f==='left'?p.x-towards.x:f==='right'?towards.x-p.x:f==='top'?p.y-towards.y:towards.y-p.y,length=gap>0?Math.min(44,Math.max(0,gap/2-2)):44;return{x:p.x+(f==='left'?-length:f==='right'?length:0),y:p.y+(f==='top'?-length:f==='bottom'?length:0)}};
 return edges.map(edge=>{const a=boxes.get(edge.source),b=boxes.get(edge.target),start=ports.get(edge.id+':source'),end=ports.get(edge.id+':target');if(!a||!b||!start||!end)return edge;
  const sourceFace=face(start,a),targetFace=face(end,b),out=exit(start,sourceFace,end),entry=exit(end,targetFace,start),horizontal=['left','right'].includes(sourceFace),mid=horizontal?(out.x+entry.x)/2:(out.y+entry.y)/2;
  const points=compact(horizontal?[start,out,{x:mid,y:out.y},{x:mid,y:entry.y},entry,end]:[start,out,{x:out.x,y:mid},{x:entry.x,y:mid},entry,end]);
  return {...edge,data:{...edge.data,route:{path:roundedPath(points),points,sourceFace,targetFace,preview:true}}};
 });
}
/** Face-normal tangents replace tiny right-angle steps on nearly aligned links.
 * The entire curve hull must be free; other routes keep obstacle-aware elbows. */
function flowingPath(points:Point[],sourceFace:string,targetFace:string,obstacles:Rect[],bounds?:Rect,reserved:Point[][]=[],tight=false){
 if(points.length<2)return roundedPath(points);
 const a=points[0],b=points.at(-1)!,dx=b.x-a.x,dy=b.y-a.y;
 const horizontal=(sourceFace==='right'&&targetFace==='left'&&dx>(tight?0:32))||(sourceFace==='left'&&targetFace==='right'&&dx< (tight?0:-32));
 const vertical=(sourceFace==='bottom'&&targetFace==='top'&&dy>(tight?0:32))||(sourceFace==='top'&&targetFace==='bottom'&&dy< (tight?0:-32));
 if(!(horizontal&&(tight||Math.abs(dy)<=Math.max(440,Math.abs(dx)*3.2))||vertical&&(tight||Math.abs(dx)<=Math.max(440,Math.abs(dy)*3.2))))return roundedPath(points);
 const hull={x:Math.min(a.x,b.x)-6,y:Math.min(a.y,b.y)-6,w:Math.abs(dx)+12,h:Math.abs(dy)+12};
 const midProbes=[0.25,0.5,0.75].map(t=>{
  const mt=1-t,cx1=horizontal?a.x+dx*.45:a.x,cy1=horizontal?a.y:a.y+dy*.45,cx2=horizontal?b.x-dx*.45:b.x,cy2=horizontal?b.y:b.y-dy*.45;
  const px=mt*mt*mt*a.x+3*mt*mt*t*cx1+3*mt*t*t*cx2+t*t*t*b.x,py=mt*mt*mt*a.y+3*mt*mt*t*cy1+3*mt*t*t*cy2+t*t*t*b.y;
  return {x:px-22,y:py-22,w:44,h:44};
 });
 const sameEnd=(p:Point,q:Point)=>Math.abs(p.x-q.x)<96&&Math.abs(p.y-q.y)<36;
 const foreignCrowded=reserved.some(path=>path.length>=2&&!sameEnd(path[0],a)&&!sameEnd(path.at(-1)!,b)&&midProbes.some(box=>path.slice(1).some((p,i)=>segmentHits(path[i],p,box))));
 if(obstacles.some(r=>overlap(hull,r))||foreignCrowded||bounds&&(!contains(bounds,a)||!contains(bounds,b)))return roundedPath(points);
 return horizontal?`M ${a.x} ${a.y} C ${a.x+dx*.45} ${a.y} ${b.x-dx*.45} ${b.y} ${b.x} ${b.y}`:`M ${a.x} ${a.y} C ${a.x} ${a.y+dy*.45} ${b.x} ${b.y-dy*.45} ${b.x} ${b.y}`;
}
const nodeRect=(n:Node):Rect=>({id:n.id,x:n.position.x,y:n.position.y,w:Number(n.style?.width||600),h:Number(n.style?.height||400)});
// CD 2.16's class label floats above the frame. The former 260px interior
// header would cover both rows of a compact class and make every exit illegal.
function classHeaderRect(node:Node|undefined,rect:Rect,_nodes:Node[]):Rect{
 // T8: Class header pill (.class-handle) floats ABOVE the top left of the frame (top: 22px; translateY(-100%)).
 // Never create an interior 260px solid block inside the class — top-entering cables enter cleanly into the gap between header pill and member cards without loops!
 const nameLen=String((node?.data.obj as any)?.name||'').length;
 const pillW=Math.min(Math.max(180,rect.w-44),Math.max(240,nameLen*16+160));
 return {id:rect.id,x:rect.x+20,y:rect.y-42,w:pillW,h:60};
}
function classChannelInset(rect:Rect,nodes:Node[]){
 const members=nodes.filter(n=>((n.data.obj as any)?.primary_class||(n.data.obj as any)?.classId)===rect.id).map(nodeRect);
 if(!members.length)return 30;
 const padding=Math.min(...members.flatMap(member=>[member.x-rect.x,rect.x+rect.w-member.x-member.w,rect.y+rect.h-member.y-member.h]));
 // 18px card inflation still fits inside the canonical 24px frame padding.
 return Math.min(30,Math.max(4,padding-20));
}
const curveHull=(a:Point,b:Point):Rect=>({x:Math.min(a.x,b.x)-8,y:Math.min(a.y,b.y)-8,w:Math.abs(a.x-b.x)+16,h:Math.abs(a.y-b.y)+16});
/** Shared by the dense worker and its immediate drag preview. Index once per
 * immutable node snapshot; each affected cable queries only its own corridor. */
const flowContexts=new WeakMap<Node[],{cards:SpatialIndex<Rect>;frames:SpatialIndex<Rect>;headers:SpatialIndex<Rect>}>();
function flowContext(nodes:Node[]){
 const cached=flowContexts.get(nodes);if(cached)return cached;
 const context={cards:new SpatialIndex<Rect>(),frames:new SpatialIndex<Rect>(),headers:new SpatialIndex<Rect>()};
 for(const n of nodes){const r=nodeRect(n);if(n.type==='class'){context.frames.insert(r,r);const header=classHeaderRect(n,r,nodes);context.headers.insert(header,header)}else if(n.type!=='knowledge_model')context.cards.insert(r,inset(r,-18))}
 flowContexts.set(nodes,context);return context;
}
function clearFlowPath(nodes:Node[],points:Point[],source:string,target:string,sourceFace:string,targetFace:string,reserved:Point[][]=[],tight=false){
 if(points.length<2)return roundedPath(points);
 const a=points[0],b=points.at(-1)!,hull=curveHull(a,b),context=flowContext(nodes),frames=context.frames.query(hull);
 // A frame is not a solid obstacle for its own children. The complete convex
 // curve stays inside their common frame and outside every other class/header.
 const common=frames.filter(r=>contains(inset(r,30),a)&&contains(inset(r,30),b)).sort((a,b)=>a.w*a.h-b.w*b.h)[0];
 const obstacles=[...context.cards.query(hull).filter(r=>r.id!==source&&r.id!==target).map(r=>inset(r,tight?-2:-18)),...context.headers.query(hull),...frames.filter(r=>r!==common)];
 return flowingPath(points,sourceFace,targetFace,obstacles,common?inset(common,30):undefined,reserved,tight);
}
/** Normal 18px safety inflation can close a real 20–24px port corridor. Only
 * opposing, almost aligned faces get this bounded physical-space fallback. */
function tightPortPath(nodes:Node[],start:Point,end:Point,source:string,target:string,sourceFace:string,targetFace:string,reserved:Point[][]=[]){
 const dx=end.x-start.x,dy=end.y-start.y;
 const horizontal=sourceFace==='right'&&targetFace==='left'&&dx>0||sourceFace==='left'&&targetFace==='right'&&dx<0;
 const vertical=sourceFace==='bottom'&&targetFace==='top'&&dy>0||sourceFace==='top'&&targetFace==='bottom'&&dy<0;
 const gap=horizontal?Math.abs(dx):vertical?Math.abs(dy):0,cross=horizontal?Math.abs(dy):Math.abs(dx);
 if(gap<16||gap>84||cross>140)return undefined;
 const points=compact(horizontal?[start,{x:(start.x+end.x)/2,y:start.y},{x:(start.x+end.x)/2,y:end.y},end]:[start,{x:start.x,y:(start.y+end.y)/2},{x:end.x,y:(start.y+end.y)/2},end]);
 const path=clearFlowPath(nodes,points,source,target,sourceFace,targetFace,reserved,true);
 return path.includes(' C ')?{points,path}:undefined;
}
function findPath(start:Point,end:Point,obstacles:Rect[],lane:number,bounds?:Rect,reserved:Point[][]=[]):Point[]{
 if(bounds&&(!contains(bounds,start)||!contains(bounds,end)))return [];
 const offset=48;
 // Padding can leave a narrow but valid corridor between two cards. Include
 // its centre instead of sampling only farther outside their inflated bounds.
 const gapCentres=(values:number[])=>{const sorted=[...new Set(values)].sort((a,b)=>a-b);return sorted.slice(1).flatMap((v,i)=>v-sorted[i]>2&&v-sorted[i]<=offset*2?[ (v+sorted[i])/2 ]:[])};
 const laneXs:number[]=[],laneYs:number[]=[];for(const path of reserved.slice(-32))for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];if(a.x===b.x)laneXs.push(a.x-ROUTE_LANE_SPACING,a.x+ROUTE_LANE_SPACING);else if(a.y===b.y)laneYs.push(a.y-ROUTE_LANE_SPACING,a.y+ROUTE_LANE_SPACING)};
 const xs=[...new Set([start.x,end.x,...laneXs,...(bounds?[bounds.x,bounds.x+bounds.w]:[]),...obstacles.flatMap(r=>[r.x-offset,r.x+r.w+offset]),...gapCentres(obstacles.flatMap(r=>[r.x,r.x+r.w]))])].filter(x=>!bounds||x>=bounds.x&&x<=bounds.x+bounds.w).sort((a,b)=>a-b);
 const ys=[...new Set([start.y,end.y,(start.y+end.y)/2,...laneYs,...(bounds?[bounds.y,bounds.y+bounds.h]:[]),...obstacles.flatMap(r=>[r.y-offset,r.y+r.h+offset]),...gapCentres(obstacles.flatMap(r=>[r.y,r.y+r.h]))])].filter(y=>!bounds||y>=bounds.y&&y<=bounds.y+bounds.h).sort((a,b)=>a-b);
 const candidates:Point[][]=[];
 // A centred bend leaves an exit corridor for adjacent, ordered ports.
 for(const y of [...ys].sort((a,b)=>Math.abs(a-(start.y+end.y)/2)-Math.abs(b-(start.y+end.y)/2)))candidates.push([start,{x:start.x,y},{x:end.x,y},end]);
 for(const x of [...xs].sort((a,b)=>Math.abs(a-(start.x+end.x)/2)-Math.abs(b-(start.x+end.x)/2)))candidates.push([start,{x,y:start.y},{x,y:end.y},end]);
 const cost=(p:Point[])=>p.slice(1).reduce((sum,v,i)=>sum+Math.abs(v.x-p[i].x)+Math.abs(v.y-p[i].y),0)+Math.max(0,compact(p).length-2)*ROUTE_BEND_COST+((p[1]?.x===start.x&&p[1]?.y===start.y)||(p.at(-2)?.x===end.x&&p.at(-2)?.y===end.y)?200:0);
 for(const path of reserved)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];for(const shift of [-ROUTE_LANE_SPACING,ROUTE_LANE_SPACING]){if(a.y===b.y){const y=a.y+shift;if(!bounds||y>=bounds.y&&y<=bounds.y+bounds.h)candidates.push([start,{x:start.x,y},{x:end.x,y},end])}if(a.x===b.x){const x=a.x+shift;if(!bounds||x>=bounds.x&&x<=bounds.x+bounds.w)candidates.push([start,{x,y:start.y},{x,y:end.y},end])}}}
 const valid=candidates.filter(p=>pathClear(p,obstacles)).map(p=>({p,crossings:routeCrossings(p,reserved),crowded:routeParallelCrowding(p,reserved),cost:cost(p)})).sort((a,b)=>(a.cost+a.crossings*ROUTE_CROSSING_COST+a.crowded*100)-(b.cost+b.crossings*ROUTE_CROSSING_COST+b.crowded*100));if(valid[0]?.crowded===0)return compact(valid[0].p);
 // Directional rectilinear A* (x, y, axis) with explicit 90-degree turn penalty ROUTE_BEND_COST.
 const w=xs.length,sx=xs.indexOf(start.x),sy=ys.indexOf(start.y),tx=xs.indexOf(end.x),ty=ys.indexOf(end.y);
 const stateId=(x:number,y:number,axis:number)=>(y*w+x)*2+axis;
 const distances=new Map<number,number>(),previous=new Map<number,number>(),open=new Set<number>();
 for(const ax of [0,1]){const s0=stateId(sx,sy,ax);distances.set(s0,0);open.add(s0)}
 let visits=0;
 while(open.size&&visits++<6144){let current=-1,best=Infinity;for(const s of open){const cell=Math.floor(s/2),cx=cell%w,cy=Math.floor(cell/w);const score=distances.get(s)!+Math.abs(xs[cx]-end.x)+Math.abs(ys[cy]-end.y);if(score<best){best=score;current=s}}
  const curCell=Math.floor(current/2),x=curCell%w,y=Math.floor(curCell/w),axis=current%2;
  if(x===tx&&y===ty){const path=[end];let cur=current;while(Math.floor(cur/2)!==sy*w+sx){cur=previous.get(cur)!;const cc=Math.floor(cur/2);path.push({x:xs[cc%w],y:ys[Math.floor(cc/w)]})}path.push(start);const result=compact(path.reverse()),crossings=routeCrossings(result,reserved);if(!valid.length||cost(result)+crossings*ROUTE_CROSSING_COST+routeParallelCrowding(result,reserved)*100<valid[0].cost+valid[0].crossings*ROUTE_CROSSING_COST+valid[0].crowded*100)return result;return compact(valid[0].p)}
  open.delete(current);const a={x:xs[x],y:ys[y]};
  for(const [nx,ny,nAxis] of [[x-1,y,0],[x+1,y,0],[x,y-1,1],[x,y+1,1]]){if(nx<0||ny<0||nx>=w||ny>=ys.length)continue;const b={x:xs[nx],y:ys[ny]},next=stateId(nx,ny,nAxis);if(obstacles.some(r=>inside(b,r)||segmentHits(a,b,r)))continue;const turnCost=nAxis===axis?0:ROUTE_BEND_COST;const d=distances.get(current)!+Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+turnCost+routeCrossings([a,b],reserved,true)*ROUTE_CROSSING_COST+routeParallelCrowding([a,b],reserved)*100;if(d<(distances.get(next)??Infinity)){distances.set(next,d);previous.set(next,current);open.add(next)}}
 }
 return valid.length?compact(valid[0].p):[]; // Retain unavoidable crossings, never invent a line through a card.
}
export function routeEdges(nodes:Node[],edges:Edge[],previous:Edge[]=[]):Edge[]{
 const classBoxes=nodes.filter(n=>n.type==='class').map(n=>({id:String((n.data.obj as any)?.id),x:n.position.x,y:n.position.y,w:Number(n.style?.width||600),h:Number(n.style?.height||400)}));
 const classBounds=new Map(classBoxes.map(rect=>[rect.id,inset(rect,classChannelInset(rect,nodes))]));
 const channel=(rect:Rect)=>classBounds.get(rect.id!)||inset(rect,30);
 const classFor=(id:string)=>{const obj=nodes.find(n=>n.id===id)?.data.obj as any;return classBoxes.find(r=>r.id===(obj?.primary_class||obj?.classId))};
 const boxes:Rect[]=nodes.filter(n=>!['class','knowledge_model'].includes(n.type||'')||edges.some(e=>e.source===n.id||e.target===n.id)).map(n=>({id:n.id,x:n.position.x,y:n.position.y,w:Number(n.style?.width||600),h:Number(n.style?.height||400)}));
 // Ports are a presentation concern only: endpoint IDs and relation semantics stay unchanged.
 const headers=classBoxes.map(r=>classHeaderRect(nodes.find(n=>n.type==='class'&&(n.data.obj as any)?.id===r.id),r,nodes));
 const gatesFor=(r:Rect,local:Point,towards:Point)=>{
  const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
  const hdr=headers.find(h=>h.id===r.id);
  const safeTopX=(x:number)=>{
   if(!hdr)return x;
   if(x>=hdr.x-10&&x<=hdr.x+hdr.w+10){
    const rightCandidate=hdr.x+hdr.w+24;
    if(rightCandidate<=r.x+r.w-36)return rightCandidate;
   }
   return x;
  };
  const xs=[...new Set([safeTopX(clamp(local.x,r.x+48,r.x+r.w-48)),safeTopX(clamp(towards.x,r.x+48,r.x+r.w-48))])];
  const ys=[...new Set([clamp(local.y,r.y+64,r.y+r.h-48),clamp(towards.y,r.y+64,r.y+r.h-48)])];
  const list=[
   ...xs.flatMap(x=>[{x,y:r.y,dx:0,dy:-1,side:'top'},{x,y:r.y+r.h,dx:0,dy:1,side:'bottom'}]),
   ...ys.flatMap(y=>[{x:r.x,y,dx:-1,dy:0,side:'left'},{x:r.x+r.w,y,dx:1,dy:0,side:'right'}]),
  ];
  return list.sort((a,b)=>(Math.hypot(a.x-local.x,a.y-local.y)+Math.hypot(a.x-towards.x,a.y-towards.y)*.45)-(Math.hypot(b.x-local.x,b.y-local.y)+Math.hypot(b.x-towards.x,b.y-towards.y)*.45));
 };
 const ports=assignedPorts(boxes,edges,previous),escapes=portGroups(boxes,edges,ports),nodeTypes=new Map(nodes.map(n=>[n.id,n.type])),solidBoxes=boxes.filter(r=>!['class','knowledge_model'].includes(nodeTypes.get(r.id!)||''));
 const boxesById=new Map(boxes.map(box=>[box.id,box])),edgeOrder=new Map(edges.map((edge,i)=>[edge.id,i]));
 const edgeDistance=(edge:Edge)=>{const a=boxesById.get(edge.source),b=boxesById.get(edge.target);return a&&b?Math.abs(a.x+a.w/2-b.x-b.w/2)+Math.abs(a.y+a.h/2-b.y-b.h/2):0};
 const labels:Rect[]=[],routed:Point[][]=[];return [...edges].sort((a,b)=>Number(b.data?.edgeKind==='TREE_EDGE')-Number(a.data?.edgeKind==='TREE_EDGE')||edgeDistance(a)-edgeDistance(b)||a.id.localeCompare(b.id)).map((edge,index)=>{
  const a=boxes.find(r=>r.id===edge.source),b=boxes.find(r=>r.id===edge.target);if(!a||!b)return edge;
  const tree=edge.data?.edgeKind==='TREE_EDGE',start=ports.get(edge.id+':source')!,end=ports.get(edge.id+':target')!;const face=(p:Point,r:Rect)=>p.x===r.x?'left':p.x===r.x+r.w?'right':p.y===r.y?'top':'bottom';const outside=(p:Point,r:Rect,towards:Point)=>{const f=face(p,r),gap=f==='left'?p.x-towards.x:f==='right'?towards.x-p.x:f==='top'?p.y-towards.y:towards.y-p.y;let length=gap>40?Math.min(44,gap/2-2):44;const frame=classFor(r.id!);if(frame){const area=channel(frame),available=f==='left'?p.x-area.x:f==='right'?area.x+area.w-p.x:f==='top'?p.y-area.y:area.y+area.h-p.y;if(available>=18)length=Math.min(length,available)}return{x:p.x+(f==='left'?-length:f==='right'?length:0),y:p.y+(f==='top'?-length:f==='bottom'?length:0)}};const sourceInward=['class','knowledge_model'].includes(nodeTypes.get(edge.source)||'')&&contains(a,end),targetInward=['class','knowledge_model'].includes(nodeTypes.get(edge.target)||'')&&contains(b,start),frameChannel=sourceInward?a:targetInward?b:undefined,inward=(p:Point,r:Rect,towards:Point,yes:boolean)=>{const q=outside(p,r,towards);return yes?{x:p.x*2-q.x,y:p.y*2-q.y}:q};const out=inward(start,a,end,sourceInward),entry=inward(end,b,start,targetInward);
  const obstacles=boxes.filter(r=>{const n=nodes.find(n=>n.id===r.id);return r!==frameChannel&&(n?.type!=='class'&&n?.type!=='knowledge_model'||r.id===edge.source||r.id===edge.target)}).map(r=>({...r,x:r.x-18,y:r.y-18,w:r.w+36,h:r.h+36})).concat(headers.filter(r=>!frameChannel||!((r.x===frameChannel.x+22&&r.y===frameChannel.y-29)||(r.x===frameChannel.x+24&&r.y===frameChannel.y+12))),labels.map(r=>({...r,x:r.x-12,y:r.y-12,w:r.w+24,h:r.h+24})));
  const semanticSourceClass=classFor(edge.source),semanticTargetClass=classFor(edge.target);
  // An unassigned photo can physically straddle a class frame. Its inward port
  // is still inside that frame: forcing an "outside" route then makes the
  // entire class an obstacle containing the start. Use the common geometric
  // channel for routing only; never infer or change semantic membership.
  const sharedChannel=(!semanticSourceClass||!semanticTargetClass)?classBoxes.filter(r=>contains(inset(r,30),start)&&contains(inset(r,30),end)).sort((a,b)=>a.w*a.h-b.w*b.h)[0]:undefined;
  const sourceClass=semanticSourceClass||sharedChannel,targetClass=semanticTargetClass||sharedChannel,internal=!!frameChannel||!!sourceClass&&sourceClass.id===targetClass?.id;
  // Overlapping endpoint envelopes are transparent shared routing space, not
  // two solid rectangles trapping each other's exits. Cards, headers and every
  // unrelated class remain obstacles; semantic membership is never inferred.
  const overlapping=!!sourceClass&&!!targetClass&&sourceClass.id!==targetClass.id&&overlap(sourceClass,targetClass);
  const union=overlapping?{x:Math.min(sourceClass!.x,targetClass!.x),y:Math.min(sourceClass!.y,targetClass!.y),w:Math.max(sourceClass!.x+sourceClass!.w,targetClass!.x+targetClass!.w)-Math.min(sourceClass!.x,targetClass!.x),h:Math.max(sourceClass!.y+sourceClass!.h,targetClass!.y+targetClass!.h)-Math.min(sourceClass!.y,targetClass!.y)}:undefined;
  const bounds=internal?channel(frameChannel||sourceClass!):union?inset(union,4):undefined;
  // Siblings keep their own exits and lanes too. Sharing a parent is not a
  // permission to weave another child route through its sibling.
  const occupiedRoutes=routed;
  const signature=JSON.stringify(["sugiyama-bezier-v3",a,b,sourceClass,targetClass,internal?null:classBoxes,edge.data,edge.label]);
  const cached=previous.find(e=>e.id===edge.id)?.data?.route as any;
  if(cached?.signature===signature&&JSON.stringify(cached.points[0])===JSON.stringify(start)&&JSON.stringify(cached.points.at(-1))===JSON.stringify(end)&&!cached.blocked&&pathClear(cached.points.slice(1,-1),obstacles)&&laneClear(cached.points.slice(1,-1),occupiedRoutes)&&routeCrossings(cached.points,occupiedRoutes)<=(cached.crossingCount||0)&&(!cached.labelBox||!boxes.concat(headers,labels).some(r=>overlap(cached.labelBox,r)))){
   if(cached.labelBox)labels.push(cached.labelBox);routed.push(cached.points);return {...edge,data:{...edge.data,route:cached},label:tree&&(!edge.data?.relationType||['contains','part_of'].includes(String(edge.data.relationType)))?undefined:edge.label};
  }
  let middle:Point[]=[],gates:{x:number;y:number;side:string;classId?:string}[]=[];
  if(internal||overlapping)middle=findPath(out,entry,overlapping?[...obstacles,...classBoxes.filter(r=>r.id!==sourceClass?.id&&r.id!==targetClass?.id).map(r=>inset(r,-20))]:obstacles,index,bounds,occupiedRoutes);
  else if(sourceClass||targetClass){
   const sourceGates=sourceClass?gatesFor(sourceClass,out,entry):[null],targetGates=targetClass?gatesFor(targetClass,entry,out):[null];let best=Infinity;
   for(const sg of sourceGates)for(const tg of targetGates){
    const si=sg?{x:sg.x-sg.dx*classChannelInset(sourceClass!,nodes),y:sg.y-sg.dy*classChannelInset(sourceClass!,nodes)}:out,so=sg?{x:sg.x+sg.dx*44,y:sg.y+sg.dy*44}:out;
    const ti=tg?{x:tg.x-tg.dx*classChannelInset(targetClass!,nodes),y:tg.y-tg.dy*classChannelInset(targetClass!,nodes)}:entry,to=tg?{x:tg.x+tg.dx*44,y:tg.y+tg.dy*44}:entry;
    const first=sg?findPath(out,si,obstacles,index,channel(sourceClass!),occupiedRoutes):[out];if(!first.length)continue;
    const last=tg?findPath(ti,entry,obstacles,index,channel(targetClass!),occupiedRoutes):[entry];if(!last.length)continue;
    if(!pathClear([si,so],obstacles)||!pathClear([to,ti],obstacles))continue;
    const outer=findPath(so,to,[...obstacles,...classBoxes.map(r=>inset(r,-20))],index,undefined,occupiedRoutes);if(!outer.length)continue;
    const internalLen=first.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-first[i].x,p.y-first[i].y),0)+last.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-last[i].x,p.y-last[i].y),0);
    const candidate=compact([...first,so,...outer,to,...last]),cost=candidate.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-candidate[i].x,p.y-candidate[i].y),0)+candidate.length*44+internalLen*.35;
    if(cost<best){best=cost;middle=candidate;gates=[...(sg?[{x:sg.x,y:sg.y,side:sg.side,classId:sourceClass?.id}]:[]),...(tg?[{x:tg.x,y:tg.y,side:tg.side,classId:targetClass?.id}]:[])]}
   }
  }else middle=findPath(out,entry,[...obstacles,...classBoxes.map(r=>inset(r,-20))],index,undefined,occupiedRoutes);
  let points=middle.length&&(!bounds||[start,end].every((p,i)=>(i===0?sourceInward:targetInward)||contains(bounds,p)))?compact([start,...middle,end]):[];
  const staggered=staggerPortEscapes(points,a,b,escapes);
  if(staggered!==points&&pathClear(staggered,solidBoxes.map(r=>inset(r,1)))&&pathClear(staggered.slice(1,-1),obstacles)&&(!bounds||staggered.every(p=>contains(bounds,p)))&&routeCrossings(staggered,occupiedRoutes)<=routeCrossings(points,occupiedRoutes)&&routeParallelCrowding(staggered,occupiedRoutes)<=routeParallelCrowding(points,occupiedRoutes))points=staggered;
  const tight=!points.length?tightPortPath(nodes,start,end,edge.source,edge.target,face(start,a),face(end,b),occupiedRoutes):undefined;
  if(tight)points=tight.points;
  let labelAt:Point|undefined,labelBox:Rect|undefined;
  if(points.length&&(!tree||!!edge.data?.relationType&&!['contains','part_of'].includes(String(edge.data.relationType)))){const width=edge.data?.edgeKind==='AI_SUPPORT'?220:Math.min(360,Math.max(160,String(edge.label||'').length*14+70)),height=58;
   const segments=points.slice(1).map((p,i)=>({a:points[i],b:p,length:Math.abs(p.x-points[i].x)+Math.abs(p.y-points[i].y)})).sort((a,b)=>b.length-a.length);
   outer:for(const seg of segments)for(const t of [.5,.4,.6,.25,.75]){const center={x:seg.a.x+(seg.b.x-seg.a.x)*t,y:seg.a.y+(seg.b.y-seg.a.y)*t},rect={x:center.x-width/2,y:center.y-height/2,w:width,h:height};const corners=[{x:rect.x,y:rect.y},{x:rect.x+width,y:rect.y+height}];if(bounds&&!corners.every(p=>contains(bounds,p)))continue;if(classBoxes.some(r=>overlap(rect,r)&&!corners.every(p=>contains(inset(r,24),p))))continue;if(!boxes.concat(headers,labels).some(r=>overlap(rect,r))&&!routed.some(p=>p.slice(1).some((v,i)=>segmentHits(p[i],v,rect)))){labelAt=center;labelBox=rect;labels.push(rect);break outer}}
  }
  const distSpan=Math.hypot(end.x-start.x,end.y-start.y),tooManyBends=points.length>4||!points.length,longCross=(!internal&&!tree&&distSpan>900)||tooManyBends;
  const arcPath=()=>{const sFace=face(start,a),tFace=face(end,b),pull=Math.min(260,Math.max(64,distSpan*0.32));const c1={x:start.x+(sFace==='left'?-pull:sFace==='right'?pull:0),y:start.y+(sFace==='top'?-pull:sFace==='bottom'?pull:0)},c2={x:end.x+(tFace==='left'?-pull:tFace==='right'?pull:0),y:end.y+(tFace==='top'?-pull:tFace==='bottom'?pull:0)};return `M ${start.x} ${start.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${end.x} ${end.y}`};
  const path=longCross?arcPath():(tight?.path||flowingPath(points,face(start,a),face(end,b),[...boxes.filter(r=>r.id!==edge.source&&r.id!==edge.target),...headers],bounds,occupiedRoutes)),crossingCount=longCross?0:routeCrossings(points,occupiedRoutes),parallelCrowding=longCross?0:routeParallelCrowding(points,occupiedRoutes);if(!longCross)routed.push(points);return {...edge,data:{...edge.data,route:{points:longCross?[start,end]:points,path,sourceFace:face(start,a),targetFace:face(end,b),labelAt:longCross?{x:(start.x+end.x)/2,y:(start.y+end.y)/2}:labelAt,labelBox:longCross?undefined:labelBox,signature,gates,internalClassId:internal?sourceClass?.id:undefined,blocked:false,needsSpace:parallelCrowding>.001,crossingCount,tightCorridor:!!tight,longCross:!internal&&!tree&&distSpan>900}},label:tree&&(!edge.data?.relationType||['contains','part_of'].includes(String(edge.data.relationType)))?undefined:edge.label};
 }).sort((a,b)=>edgeOrder.get(a.id)!-edgeOrder.get(b.id)!);
}

/** Per-canvas routing memory. Drag only stretches existing endpoint stubs;
 * the obstacle solver runs after release and retains unaffected clear paths. */
// Bounded candidates plus spatial lookups: large graphs retain separate ordered
// ports and lanes without sending the visibility-grid solver to the UI thread.
function denseRoutes(nodes:Node[],edges:Edge[]){
 // A small local component should not lose obstacle-aware detours merely
 // because hundreds of unrelated cards exist elsewhere on the canvas.
 // This is one bounded small-router pass, not an unbounded global search.
 if(edges.length<=24&&edges.length){
  const endpoints=new Set(edges.flatMap(e=>[e.source,e.target])),connected=nodes.filter(n=>endpoints.has(n.id));
  if(connected.length){const x=Math.min(...connected.map(n=>n.position.x))-512,y=Math.min(...connected.map(n=>n.position.y))-512,right=Math.max(...connected.map(n=>n.position.x+Number(n.style?.width||600)))+512,bottom=Math.max(...connected.map(n=>n.position.y+Number(n.style?.height||400)))+512,region={x,y,w:right-x,h:bottom-y};
   const local=nodes.filter(n=>n.type==='class'||endpoints.has(n.id)||overlap(region,{...n.position,w:Number(n.style?.width||600),h:Number(n.style?.height||400)}));
   if(local.length<=48)return routeEdges(local,edges);
  }
 }
 const rects:Rect[]=nodes.map(n=>({id:n.id,x:n.position.x,y:n.position.y,w:Number(n.style?.width||600),h:Number(n.style?.height||400)})),boxes=new Map(rects.map(r=>[r.id,r])),ports=assignedPorts(rects,edges),escapes=portGroups(rects,edges,ports),obstacles=new SpatialIndex<Rect>(),lanes=new SpatialIndex<Point[]>(),routed=new Map<string,Edge>();
 for(const n of nodes)if(n.type!=='class'&&n.type!=='knowledge_model')obstacles.insert(boxes.get(n.id)!,inset(boxes.get(n.id)!,-18));
 const area=(p:Point[],padding=0):Rect=>{const xs=p.map(q=>q.x),ys=p.map(q=>q.y),x=Math.min(...xs),y=Math.min(...ys);return{x:x-padding,y:y-padding,w:Math.max(...xs)-x+padding*2,h:Math.max(...ys)-y+padding*2}};
 const face=(p:Point,r:Rect)=>p.x===r.x?'left':p.x===r.x+r.w?'right':p.y===r.y?'top':'bottom',stub=(p:Point,f:string)=>({x:p.x+(f==='left'?-44:f==='right'?44:0),y:p.y+(f==='top'?-44:f==='bottom'?44:0)});
 const distance=(e:Edge)=>{const a=boxes.get(e.source),b=boxes.get(e.target);return a&&b?Math.abs(a.x-b.x)+Math.abs(a.y-b.y):0};
 const ordered=[...edges].sort((a,b)=>Number(b.data?.edgeKind==='TREE_EDGE')-Number(a.data?.edgeKind==='TREE_EDGE')||distance(a)-distance(b)||a.id.localeCompare(b.id));
 for(const e of ordered){const a=boxes.get(e.source),b=boxes.get(e.target);if(!a||!b){routed.set(e.id,e);continue}
  const start=ports.get(e.id+':source')!,end=ports.get(e.id+':target')!,sourceFace=face(start,a),targetFace=face(end,b),out=stub(start,sourceFace),entry=stub(end,targetFace),corridor=area([out,entry],160),near=obstacles.query(corridor),reserved=lanes.query(corridor);
  const xs=new Set([out.x,entry.x,(out.x+entry.x)/2]),ys=new Set([out.y,entry.y,(out.y+entry.y)/2]);
  // Nearby rectangle boundaries are enough to find ordinary open channels. A
  // fixed cap prevents an adversarial dense graph multiplying candidates.
  for(const r of near.sort((a,b)=>Math.abs(a.x-out.x)+Math.abs(a.y-out.y)-Math.abs(b.x-out.x)-Math.abs(b.y-out.y)).slice(0,24)){xs.add(r.x-52);xs.add(r.x+r.w+52);ys.add(r.y-52);ys.add(r.y+r.h+52)}
  for(const path of reserved.slice(0,24))for(let i=1;i<path.length;i++){const p=path[i-1],q=path[i];if(p.y===q.y){ys.add(p.y-ROUTE_LANE_SPACING);ys.add(p.y+ROUTE_LANE_SPACING)}else if(p.x===q.x){xs.add(p.x-ROUTE_LANE_SPACING);xs.add(p.x+ROUTE_LANE_SPACING)}}
  const candidates:Point[][]=[];
  for(const y of [...ys].sort((a,b)=>Math.abs(a-(out.y+entry.y)/2)-Math.abs(b-(out.y+entry.y)/2)).slice(0,60))candidates.push(compact([start,out,{x:out.x,y},{x:entry.x,y},entry,end]));
  for(const x of [...xs].sort((a,b)=>Math.abs(a-(out.x+entry.x)/2)-Math.abs(b-(out.x+entry.x)/2)).slice(0,60))candidates.push(compact([start,out,{x,y:out.y},{x,y:entry.y},entry,end]));
  let best:Point[]=[],score=Infinity,bestCrossings=0,nodeHits=0;
  for(const p of candidates){let hits=0;for(let i=1;i<p.length;i++){const segment=area([p[i-1],p[i]],19);for(const r of obstacles.query(segment)){const box=r.id===e.source||r.id===e.target?r:inset(r,-18);if(segmentHits(p[i-1],p[i],box))hits++}}
   const occupied=lanes.query(area(p,ROUTE_LANE_SPACING)),crossings=routeCrossings(p,occupied),crowded=routeParallelCrowding(p,occupied),length=p.slice(1).reduce((sum,q,i)=>sum+Math.abs(q.x-p[i].x)+Math.abs(q.y-p[i].y),0),cost=hits*1e9+crossings*ROUTE_CROSSING_COST+crowded*100+length+p.length*50;
   if(cost<score){score=cost;best=p;bestCrossings=crossings;nodeHits=hits}
  }
  // A valid relation remains present even when fixed geometry has no clear
  // channel. needsSpace exposes that limit instead of silently deleting it.
  const tight=tightPortPath(nodes,start,end,e.source,e.target,sourceFace,targetFace,reserved);
  if(tight){best=tight.points;bestCrossings=routeCrossings(best,reserved)}
  const staggered=staggerPortEscapes(best,a,b,escapes);
  if(staggered!==best&&staggered.slice(1).every((q,i)=>obstacles.query(area([staggered[i],q],19)).every(r=>!segmentHits(staggered[i],q,inset(r,r.id===e.source||r.id===e.target?1:-18))))&&routeCrossings(staggered,reserved)<=bestCrossings&&routeParallelCrowding(staggered,reserved)<=routeParallelCrowding(best,reserved)){best=staggered;bestCrossings=routeCrossings(best,reserved);nodeHits=0}
  if(best.length)lanes.insert(best,area(best,30));
  const path=tight?.path||clearFlowPath(nodes,best,e.source,e.target,sourceFace,targetFace,reserved);
  routed.set(e.id,{...e,data:{...e.data,route:{path,points:tight?.points||best,sourceFace,targetFace,crossingCount:bestCrossings,needsSpace:nodeHits>0&&!tight||routeParallelCrowding(best,reserved)>.001,blocked:false,tightCorridor:!!tight}},label:e.data?.edgeKind==='TREE_EDGE'&&(!e.data?.relationType||['contains','part_of'].includes(String(e.data.relationType)))?undefined:e.label});
 }
 return edges.map(e=>routed.get(e.id)||e);
}
export function createEdgeRouter(){
 let stableNodes:Node[]=[],stableEdges:Edge[]=[],stableSignature='';
 return (nodes:Node[],edges:Edge[]):Edge[]=>{
  const signature=routingInputSignature(nodes,edges),moving=nodes.some(n=>n.dragging||n.resizing);
  if(!moving&&signature===stableSignature){const cached=new Map(stableEdges.map(e=>[e.id,e]));return edges.map(e=>{const old=cached.get(e.id);return old?{...e,label:old.label,data:{...e.data,route:old.data?.route}}:e})}
  if(nodes.length>80){
   if(moving&&stableEdges.length){
    const oldNodes=new Map(stableNodes.map(n=>[n.id,n])),currentNodes=new Map(nodes.map(n=>[n.id,n])),oldEdges=new Map(stableEdges.map(e=>[e.id,e]));let initial:Map<string,Edge>|undefined;
    return edges.map(edge=>{const old=oldEdges.get(edge.id),beforeA=oldNodes.get(edge.source),beforeB=oldNodes.get(edge.target),a=currentNodes.get(edge.source),b=currentNodes.get(edge.target);if(!a||!b)return edge;
     if(old?.data?.route&&beforeA&&beforeB){const stamp=(n:Node)=>[n.position.x,n.position.y,n.style?.width,n.style?.height].join(',');const oldStamp=stamp(beforeA)+'|'+stamp(beforeB);if(oldStamp===stamp(a)+'|'+stamp(b))return old;
      const route=retargetRoute(old.data.route,oldStamp,a,b,nodes);if(route)return {...edge,data:{...edge.data,route}};
     }
     if(!initial)initial=new Map(initialEdgeRoutes(nodes,edges).map(e=>[e.id,e]));return initial.get(edge.id)||edge;
    });
   }
   stableEdges=denseRoutes(nodes,edges);stableNodes=nodes.map(n=>({...n,position:{...n.position}}));stableSignature=signature;return stableEdges;
  }
  if(nodes.some(n=>n.dragging||n.resizing)&&stableEdges.length){
   const rect=(n:Node):Rect=>({x:n.position.x,y:n.position.y,w:Number(n.style?.width||600),h:Number(n.style?.height||400)});
   return edges.map(edge=>{const old=stableEdges.find(e=>e.id===edge.id),route=old?.data?.route as any;if(!route?.points?.length)return edge;
    let points:Point[]=route.points.map((p:Point)=>({...p}));if(points.length===2){const mid={x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2};points.splice(1,0,{...mid},{...mid})}let changed=false;
    for(const [id,first] of [[edge.source,true],[edge.target,false]] as [string,boolean][]){const before=stableNodes.find(n=>n.id===id),after=nodes.find(n=>n.id===id);if(!before||!after)continue;const a=rect(before),b=rect(after);if(JSON.stringify(a)===JSON.stringify(b))continue;changed=true;const idx=first?0:points.length-1,adj=first?1:idx-1,p=points[idx],oldPoint={...p};p.x=b.x+(p.x-a.x)*b.w/a.w;p.y=b.y+(p.y-a.y)*b.h/a.h;if(points[adj].x===oldPoint.x)points[adj].x=p.x;else points[adj].y=p.y;}

    // Unattached paths keep their cached geometry throughout pointer movement.
    // Obstacle reconciliation is deferred until release.
    if(!changed)return old!;
    const cls=nodes.find(n=>n.type==='class'&&(n.data.obj as any)?.id===route.internalClassId),bounds=cls?inset(rect(cls),30):undefined;
    const obstacles=nodes.filter(n=>n.type!=='class'&&n.type!=='knowledge_model').map(n=>inset(rect(n),-18));
    const gateInvalid=(route.gates||[]).some((g:any)=>{const c=nodes.find(n=>n.type==='class'&&(n.data.obj as any)?.id===g.classId);if(!c)return true;const r=rect(c);return g.side==='left'?g.x!==r.x:g.side==='right'?g.x!==r.x+r.w:g.side==='top'?g.y!==r.y:g.y!==r.y+r.h});
    const start=points[0],end=points.at(-1)!;
    const stub=(p:Point,face:string)=>({x:p.x+(face==='left'?-44:face==='right'?44:0),y:p.y+(face==='top'?-44:face==='bottom'?44:0)});
    const out=stub(start,route.sourceFace),entry=stub(end,route.targetFace);
    const anchored=compact([start,out,...points.slice(1,-1),entry,end]);
    const actualBoxes=nodes.filter(n=>n.type!=='class'&&n.type!=='knowledge_model').map(n=>inset(rect(n),1));
    const valid=(path:Point[])=>pathClear(path,actualBoxes)&&pathClear(path.slice(1,-1),obstacles)&&(!bounds||path.every(p=>contains(bounds,p)));
    if(!valid(anchored)||!valid(points)){
     // Bounded preview candidates only; no global visibility-grid solver while dragging.
     const candidates:Point[][]=[];
     const nearby=obstacles.filter(r=>r.x<Math.max(out.x,entry.x)+800&&r.x+r.w>Math.min(out.x,entry.x)-800&&r.y<Math.max(out.y,entry.y)+800&&r.y+r.h>Math.min(out.y,entry.y)-800);
     const ys=[(out.y+entry.y)/2,out.y,entry.y,...nearby.flatMap(r=>[r.y-32,r.y+r.h+32])];
     const xs=[(out.x+entry.x)/2,out.x,entry.x,...nearby.flatMap(r=>[r.x-32,r.x+r.w+32])];
     for(const y of ys)candidates.push(compact([start,out,{x:out.x,y},{x:entry.x,y},entry,end]));
     for(const x of xs)candidates.push(compact([start,out,{x,y:out.y},{x,y:entry.y},entry,end]));
     const clear=candidates.filter(valid).sort((a,b)=>a.length-b.length||a.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-a[i].x,p.y-a[i].y),0)-b.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-b[i].x,p.y-b[i].y),0));
     if(clear.length)points=clear[0];
    }
    const blocked=gateInvalid||!!bounds&&!points.every(p=>contains(bounds,p))||!pathClear(points.slice(1,-1),obstacles);
    const tight=route.tightCorridor?tightPortPath(nodes,start,end,edge.source,edge.target,route.sourceFace,route.targetFace):undefined;
    return {...edge,data:{...edge.data,route:{...route,points,path:tight?.path||flowingPath(points,route.sourceFace,route.targetFace,nodes.filter(n=>n.id!==edge.source&&n.id!==edge.target&&n.type==='thought').map(rect),bounds),labelAt:changed?undefined:route.labelAt,blocked:false,preview:true,needsSpace:blocked&&!tight,tightCorridor:!!tight}}};
   });
  }
  stableEdges=routeEdges(nodes,edges,stableEdges);stableNodes=nodes.map(n=>({...n,position:{...n.position},style:{...n.style}}));stableSignature=signature;return stableEdges;
 };
}

/** Geometry and routing intent only. Camera, selection, card text and colour do
 * not change a route and must not enqueue another worker job. */
export function routingInputSignature(nodes:Node[],edges:Edge[]){return JSON.stringify([nodes.map(n=>[n.id,n.type,n.position.x,n.position.y,n.style?.width,n.style?.height,(n.data.obj as any)?.primary_class,(n.data.obj as any)?.classId]),edges.map(e=>[e.id,e.source,e.target,e.label,e.data?.edgeKind,e.data?.relationType,e.data?.sourcePort,e.data?.targetPort])])}

/** While a worker route is pending, move only the existing endpoint stubs.
 * Replacing the whole cable with a shared centre-port zigzag makes it jump. */
export function retargetRoute(route:any,oldStamp:string,a:Node,b:Node,nodes?:Node[]){
 if(!route?.points?.length)return undefined;
 const points:Point[]=route.points.map((p:Point)=>({...p}));if(points.length===2){const mid={x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2};points.splice(1,0,{...mid},{...mid})}
 const old=oldStamp.split('|').map(s=>s.split(',').map(Number));
 for(const [node,values,first]of [[a,old[0],true],[b,old[1],false]]as [Node,number[],boolean][]){if(!values)continue;const [x,y,width,height]=values,w=width||600,h=height||400,newW=Number(node.style?.width||600),newH=Number(node.style?.height||400),i=first?0:points.length-1,j=first?1:i-1,p=points[i],before={...p};p.x=node.position.x+(p.x-x)*newW/w;p.y=node.position.y+(p.y-y)*newH/h;if(points[j].x===before.x)points[j].x=p.x;else points[j].y=p.y}
 // Preserve an already approved free curve during drag. A new obstacle or a
 // class boundary falls back to the frozen elbows; never run the route solver.
 const path=nodes&&String(route.path).includes(' C ')?(route.tightCorridor?tightPortPath(nodes,points[0],points.at(-1)!,a.id,b.id,route.sourceFace,route.targetFace)?.path:undefined)||clearFlowPath(nodes,points,a.id,b.id,route.sourceFace,route.targetFace):roundedPath(points);
 return {...route,points,path,labelAt:undefined,labelBox:undefined,preview:true};
}

