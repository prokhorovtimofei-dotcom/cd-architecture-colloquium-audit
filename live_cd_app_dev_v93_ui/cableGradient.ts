export type P={x:number;y:number};
// One compact, filled wedge for SVG and the GPU mesh. Its tip stops before
// the attachment dot; the shaft continues underneath both, so no seam opens.
// Bounded compensation keeps direction legible without a large far-zoom badge.
// 30.10: the accepted filled silhouette is retained, at twice its prior size.
export const CABLE_ARROW={length:28,halfWidth:11.5,clearance:2,zoomBoost:.65,maxScale:1.45};
export const CABLE_ARROW_POINTS=[[0,0],[-CABLE_ARROW.length,-CABLE_ARROW.halfWidth],[-CABLE_ARROW.length,CABLE_ARROW.halfWidth]] as const;
export const CABLE_ARROW_TRIANGLES=[0,1,2] as const;
export const CABLE_ARROW_PATH=`M0 0 L-${CABLE_ARROW.length} -${CABLE_ARROW.halfWidth} L-${CABLE_ARROW.length} ${CABLE_ARROW.halfWidth} Z`;
export function cableArrowScale(zoom:number){return Math.min(CABLE_ARROW.maxScale,Math.max(1,CABLE_ARROW.zoomBoost/(Number.isFinite(zoom)&&zoom>0?zoom:1)))}
/** Shared by the bent arrow profiles; called on route changes, not camera frames. */
export function cablePointFromEnd(points:P[],painted:ReturnType<typeof pathPieces>|undefined,distance:number){
 const exact=painted?.length?paintedArrowPoint(painted,distance):undefined;if(exact)return exact;
 for(let i=points.length-1;i>0;i--){const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(!length)continue;if(distance>length){distance-=length;continue}return {x:b.x-(b.x-a.x)*distance/length,y:b.y-(b.y-a.y)*distance/length,dx:(b.x-a.x)/length,dy:(b.y-a.y)/length}}
 return {...points[0],dx:1,dy:0};
}
const unit=(x:number,y:number)=>{const length=Math.hypot(x,y)||1;return {x:x/length,y:y/length}};
function endTangent(piece:ReturnType<typeof pathPieces>[number],end:boolean){
 const t=piece.d.match(/[MLQC]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)!,v=t.slice(4).map(Number),cmd=t[3];
 const control=end?(cmd==='L'?piece.a:{x:v[v.length-4],y:v[v.length-3]}):{x:v[0],y:v[1]};
 return end?unit(piece.b.x-control.x,piece.b.y-control.y):unit(control.x-piece.a.x,control.y-piece.a.y);
}
function segmentDistance(p:P,a:P,b:P){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function triangleDistance(p:P,vertices:P[]){
 const sides=vertices.map((a,i)=>{const b=vertices[(i+1)%3];return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)});
 if(sides.every(v=>v>=0)||sides.every(v=>v<=0))return 0;
 return Math.min(...vertices.map((a,i)=>segmentDistance(p,a,vertices[(i+1)%3])));
}
/** Direction glyphs use the actual polyline, including upward/leftward links. */
export function cableDirections(points:P[],labelBox?:{x:number;y:number;w:number;h:number},painted?:ReturnType<typeof pathPieces>,faces?:{sourceFace?:string;targetFace?:string}){
 const segments=points.slice(1).map((b,i)=>{const a=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);return {a,b,length}}).filter(s=>s.length>.01);
 const total=segments.reduce((sum,s)=>sum+s.length,0);if(!total)return [];
 const first=segments[0],last=segments.at(-1)!,source=first.a,target=last.b,attachmentScale=Math.min(1,total/90),sourceDisk=5.5*attachmentScale,targetDisk=2.2*attachmentScale;
 const pointAt=(distance:number)=>cablePointFromEnd(points,painted,distance);
 const sourceClearance=Math.min(CABLE_ARROW.clearance,total*.2);
 let clearance=sourceClearance,point=pointAt(clearance);
 // Bring arrow tip right up to the target card rim (~2px) instead of floating 16px away.
 for(let i=0;i<16&&(Math.hypot(target.x-point.x,target.y-point.y)<targetDisk||Math.hypot(source.x-point.x,source.y-point.y)<sourceDisk)&&clearance<total*.8;i++){clearance=Math.min(total*.8,clearance+Math.max(.25,Math.min(2,total*.025)));point=pointAt(clearance)}
 let maxScale=Math.min(CABLE_ARROW.maxScale,Math.max(0,(total-clearance-sourceClearance)/CABLE_ARROW.length));
 // A routed cable can run along a card boundary before leaving it. Its first
 // tangent is then not the attachment face normal; use the physical port.
 const normal=(face:string|undefined)=>({left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}}[String(face)]);
 const outgoing=normal(faces?.sourceFace),incoming=normal(faces?.targetFace),sourceTangent=painted?.length?endTangent(painted[0],false):unit(first.b.x-first.a.x,first.b.y-first.a.y),targetTangent=painted?.length?endTangent(painted.at(-1)!,true):unit(last.b.x-last.a.x,last.b.y-last.a.y),targetNormal=incoming?{x:-incoming.x,y:-incoming.y}:undefined;
 // A class frame can be entered from its interior. Its inward route reverses
 // the normal; a perpendicular boundary run still keeps the physical normal.
 const sourceDirection=outgoing&&outgoing.x*sourceTangent.x+outgoing.y*sourceTangent.y>-.5?outgoing:sourceTangent,targetDirection=targetNormal&&targetNormal.x*targetTangent.x+targetNormal.y*targetTangent.y>-.5?targetNormal:targetTangent;
 const offsets=CABLE_ARROW_POINTS.map(([forward,side])=>({x:point.dx*forward-point.dy*side,y:point.dy*forward+point.dx*side}));
 // The target face always stays clear. Both endpoint faces constrain a tight
 // corridor; remote source half-planes must not clip a legitimate return link.
 for(const offset of offsets){
  const targetProjection=offset.x*targetDirection.x+offset.y*targetDirection.y,targetRoom=(target.x-point.x)*targetDirection.x+(target.y-point.y)*targetDirection.y;
  if(targetProjection>0&&targetRoom>=0)maxScale=Math.min(maxScale,targetRoom/targetProjection);
  const sourceProjection=offset.x*sourceDirection.x+offset.y*sourceDirection.y,sourceRoom=(point.x-source.x)*sourceDirection.x+(point.y-source.y)*sourceDirection.y;
  if(total<90&&sourceDirection.x*targetDirection.x+sourceDirection.y*targetDirection.y>.95&&sourceProjection<0&&sourceRoom>=0)maxScale=Math.min(maxScale,sourceRoom/-sourceProjection);
 }
 const collides=(scale:number)=>{const triangle=offsets.map(offset=>({x:point.x+offset.x*scale,y:point.y+offset.y*scale}));return triangleDistance(source,triangle)<sourceDisk||triangleDistance(target,triangle)<targetDisk};
 if(maxScale>0&&collides(maxScale)){let low=0,high=maxScale;for(let i=0;i<16;i++){const mid=(low+high)/2;if(collides(mid))high=mid;else low=mid}maxScale=low}
 const end={...point,fraction:Math.max(0,1-clearance/total),maxScale,attachmentScale,shaftScale:Math.min(1,total/44),clearance,total,source,target,sourceDirection,targetDirection,kind:'end'};
 return [end];
}
// SVG linearGradient cannot follow bends. Split the SAME path at commands and
// assign each piece a continuous interval of cumulative arc length.
export function pathPieces(path:string){const tokens=path.match(/[MLQC]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)||[];let i=0,p:P={x:0,y:0};const pieces:{d:string;a:P;b:P;length:number;start:number;end:number}[]=[];const point=()=>({x:Number(tokens[i++]),y:Number(tokens[i++])});while(i<tokens.length){const cmd=tokens[i++].toUpperCase();if(cmd==='M'){p=point();continue}const a=p,controls=cmd==='L'?[point()]:cmd==='Q'?[point(),point()]:cmd==='C'?[point(),point(),point()]:[];if(!controls.length)break;const b=controls.at(-1)!;let prev=a,length=0;for(let k=1;k<=12;k++){const t=k/12,u=1-t;const q=cmd==='L'?{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}:cmd==='Q'?{x:u*u*a.x+2*u*t*controls[0].x+t*t*b.x,y:u*u*a.y+2*u*t*controls[0].y+t*t*b.y}:{x:u*u*u*a.x+3*u*u*t*controls[0].x+3*u*t*t*controls[1].x+t*t*t*b.x,y:u*u*u*a.y+3*u*u*t*controls[0].y+3*u*t*t*controls[1].y+t*t*t*b.y};length+=Math.hypot(q.x-prev.x,q.y-prev.y);prev=q}pieces.push({d:`M ${a.x} ${a.y} ${cmd} ${controls.map(q=>q.x+' '+q.y).join(' ')}`,a,b,length,start:0,end:0});p=b}const total=pieces.reduce((s,p)=>s+p.length,0)||1;let offset=0;return pieces.map(p=>({...p,start:offset/total,end:(offset+=p.length)/total}))}
/** Reuse the painted curve, not a straight chord between its endpoints. */
export function sampleCablePath(path:string,pieces=pathPieces(path)){
 const out:P[]=[];for(const p of pieces){const tokens=p.d.match(/[MLQC]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)!,cmd=tokens[3],v=tokens.slice(4).map(Number),a=p.a;
  if(!out.length)out.push(a);const steps=cmd==='L'?1:8;
  for(let i=1;i<=steps;i++){const t=i/steps,u=1-t;out.push(cmd==='L'?p.b:cmd==='Q'?{x:u*u*a.x+2*u*t*v[0]+t*t*v[2],y:u*u*a.y+2*u*t*v[1]+t*t*v[3]}:{x:u*u*u*a.x+3*u*u*t*v[0]+3*u*t*t*v[2]+t*t*t*v[4],y:u*u*u*a.y+3*u*u*t*v[1]+3*u*t*t*v[3]+t*t*t*v[5]})}
 }return out;
}
/** A bounded arc walk runs only when the route changes, never for a camera frame. */
function paintedArrowPoint(pieces:ReturnType<typeof pathPieces>,distance:number){
 for(let i=pieces.length-1;i>=0;i--){const piece=pieces[i];if(distance>piece.length){distance-=piece.length;continue}
  const tokens=piece.d.match(/[MLQC]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)!,cmd=tokens[3],v=tokens.slice(4).map(Number),a=piece.a;
  const at=(t:number)=>{const u=1-t;return cmd==='L'?{x:a.x+(piece.b.x-a.x)*t,y:a.y+(piece.b.y-a.y)*t}:cmd==='Q'?{x:u*u*a.x+2*u*t*v[0]+t*t*v[2],y:u*u*a.y+2*u*t*v[1]+t*t*v[3]}:{x:u*u*u*a.x+3*u*u*t*v[0]+3*u*t*t*v[2]+t*t*t*v[4],y:u*u*u*a.y+3*u*u*t*v[1]+3*u*t*t*v[3]+t*t*t*v[5]}};
  let t=1-distance/(piece.length||1);
  if(cmd!=='L'){let previous=piece.b,walked=0;for(let step=1;step<=32;step++){const nextT=1-step/32,next=at(nextT),length=Math.hypot(previous.x-next.x,previous.y-next.y);if(walked+length>=distance){t=nextT+(1-(distance-walked)/(length||1))/32;break}walked+=length;previous=next}}
  t=Math.max(0,Math.min(1,t));const p=at(t),u=1-t;
  const tangent=cmd==='L'?{x:piece.b.x-a.x,y:piece.b.y-a.y}:cmd==='Q'?{x:2*(u*(v[0]-a.x)+t*(v[2]-v[0])),y:2*(u*(v[1]-a.y)+t*(v[3]-v[1]))}:{x:3*(u*u*(v[0]-a.x)+2*u*t*(v[2]-v[0])+t*t*(v[4]-v[2])),y:3*(u*u*(v[1]-a.y)+2*u*t*(v[3]-v[1])+t*t*(v[5]-v[3]))};
  const length=Math.hypot(tangent.x,tangent.y);if(length>.0001)return {...p,dx:tangent.x/length,dy:tangent.y/length};
 }return undefined;
}
function hexToSrgb(hex:string):[number,number,number]{
 const v=hex.replace('#','').trim();
 if(/^[a-f\d]{3}$/i.test(v))return [0,1,2].map(i=>parseInt(v[i]+v[i],16)/255) as [number,number,number];
 if(!/^[a-f\d]{6}$/i.test(v))return [0.55,0.72,0.88];
 return [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255) as [number,number,number];
}
const toLin=(c:number)=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);
const fromLin=(c:number)=>{const v=Math.max(0,Math.min(1,c));return v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055;};
function srgbToOklab([r,g,b]:[number,number,number]):[number,number,number]{
 const lr=toLin(r),lg=toLin(g),lb=toLin(b);
 const l=Math.cbrt(0.4122214708*lr+0.5363325363*lg+0.0514459929*lb);
 const m=Math.cbrt(0.2119034982*lr+0.6806995451*lg+0.1073969566*lb);
 const s=Math.cbrt(0.0883024619*lr+0.2817188376*lg+0.6299787005*lb);
 return [
  0.2104542553*l+0.7936177850*m-0.0040720468*s,
  1.9779984951*l-2.4285922050*m+0.4505937099*s,
  0.0259040371*l+0.7827717662*m-0.8086757660*s,
 ];
}
function oklabToHsl([L,a,b]:[number,number,number]):string{
 const l_=L+0.3963377774*a+0.2158037573*b;
 const m_=L-0.1055613458*a-0.0638541728*b;
 const s_=L-0.0894841775*a-1.2914855480*b;
 const l=l_*l_*l_,m=m_*m_*m_,s=s_*s_*s_;
 const r=fromLin(+4.0767416621*l-3.3077115913*m+0.2309699292*s);
 const g=fromLin(-1.2684380046*l+2.6097574011*m-0.3413193965*s);
 const bl=fromLin(-0.0041960863*l-0.7034186147*m+1.7076147010*s);
 const max=Math.max(r,g,bl),min=Math.min(r,g,bl),d=max-min,lit=(max+min)/2;
 const hue=d?((max===r?(g-bl)/d:max===g?(bl-r)/d+2:(r-g)/d+4)*60+360)%360:0;
 const sat=d?d/(1-Math.abs(2*lit-1)):0;
 return `hsl(${hue.toFixed(1)} ${(sat*100).toFixed(1)}% ${(lit*100).toFixed(1)}%)`;
}
/** T8: Perceptual OKLab color anchored primarily to source block type (zero rainbow hue-wheel jumps). */
export function cableMix(a:string,b:string,t:number){
 const oa=srgbToOklab(hexToSrgb(a)),ob=srgbToOklab(hexToSrgb(b));
 const k=Math.max(0,Math.min(1,t))*0.28;
 return oklabToHsl([oa[0]+(ob[0]-oa[0])*k,oa[1]+(ob[1]-oa[1])*k,oa[2]+(ob[2]-oa[2])*k]);
}

export const relationGlyph=(type:unknown)=>({causes:'↗',supports:'✓',limits:'⊣',requires:'→',contradicts:'≠',related:'↔',implements:'◆'}[String(type)]||'→');
