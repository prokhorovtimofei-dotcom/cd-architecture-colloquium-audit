import {CABLE_ARROW,cableMix,cablePointFromEnd,type P,pathPieces} from './cableGradient.ts';
type Marker={x:number;y:number;dx:number;dy:number;fraction:number;maxScale:number;clearance:number;total:number;attachmentScale:number;source:P;target:P;sourceDirection:P;targetDirection:P};
type Sample=P&{cross:number;fraction:number};
export const CABLE_VERTEX_STRIDE=17;
export const ARROW_PROFILE_SCALES=[1,1.25,1.5] as const;
export const ARROW_STATIONS=4;
export const ARROW_GLOW_SCALE=1.2;
const cache=new WeakMap<Marker,ReturnType<typeof buildProfiles>>();
const xml=(v:unknown)=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const cross=(a:P,b:P,p:P)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function triangleDistance(p:P,a:P,b:P,c:P){
 const signs=[cross(a,b,p),cross(b,c,p),cross(c,a,p)];
 if(Math.abs(cross(a,b,c))>1e-9&&(signs.every(s=>s>=0)||signs.every(s=>s<=0)))return 0;
 return Math.min(...[[a,b],[b,c],[c,a]].map(([x,y])=>{const dx=y.x-x.x,dy=y.y-x.y,t=Math.min(1,Math.max(0,((p.x-x.x)*dx+(p.y-x.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-x.x-t*dx,p.y-x.y-t*dy)}));
}
function convexHull(points:P[]){
 const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),lower:P[]=[],upper:P[]=[];
 for(const p of sorted){while(lower.length>1&&cross(lower.at(-2)!,lower.at(-1)!,p)<=0)lower.pop();lower.push(p)}
 for(const p of sorted.reverse()){while(upper.length>1&&cross(upper.at(-2)!,upper.at(-1)!,p)<=0)upper.pop();upper.push(p)}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
function hullDistance(p:P,points:P[]){
 const hull=convexHull(points);
 if(hull.length<3)return triangleDistance(p,hull[0]||points[0],hull[1]||hull[0]||points[0],hull[0]||points[0]);
 let distance=Infinity;for(let i=1;i<hull.length-1;i++)distance=Math.min(distance,triangleDistance(p,hull[0],hull[i],hull[i+1]));return distance;
}
const triangles=(pose:Sample[][])=>pose.slice(0,-1).flatMap((row,i)=>[0,1].flatMap(j=>[[row[j],pose[i+1][j],pose[i+1][j+1]],[row[j],pose[i+1][j+1],row[j+1]]]));
function buildProfiles(marker:Marker,points:P[],painted:ReturnType<typeof pathPieces>,scales:readonly number[]=ARROW_PROFILE_SCALES){
 const build=(scale:number)=>{
  const sections:Sample[][]=[];
  for(let i=0;i<ARROW_STATIONS;i++){
   const u=i/(ARROW_STATIONS-1),distance=marker.clearance+CABLE_ARROW.length*scale*u,p=i?cablePointFromEnd(points,painted,distance):marker;
   const halfWidth=CABLE_ARROW.halfWidth*scale*u;
   sections.push([-1,0,1].map(cross=>({x:p.x-p.dy*halfWidth*cross,y:p.y+p.dx*halfWidth*cross,cross,fraction:Math.max(0,1-distance/marker.total)})));
  }
  return sections;
 };
 const {source,target,sourceDirection:sd,targetDirection:td}=marker,gap=(target.x-source.x)*sd.x+(target.y-source.y)*sd.y;
 const tight=gap>0&&gap<90&&sd.x*td.x+sd.y*td.y>.95;
 const safe=(limit:number)=>{
  const poses=scales.map(scale=>build(Math.min(scale,limit))),sourceDisk=5.5*marker.attachmentScale,targetDisk=2.2*marker.attachmentScale;
  if(!poses.every(pose=>pose.every(row=>row.every(p=>(!tight||(p.x-source.x)*sd.x+(p.y-source.y)*sd.y>=0)&&(target.x-p.x)*td.x+(target.y-p.y)*td.y>=0))))return false;
  const pieces=poses.map(triangles);
  for(let i=0;i<pieces.length;i++)for(let j=0;j<pieces[i].length;j++){
   const vertices=pieces[i][j];
   // The hull contains the whole triangle at every interpolated camera pose,
   // not only its end vertices. This bounded test runs only on route changes.
   const swept=i?vertices.concat(pieces[i-1][j]):vertices;
   if(hullDistance(source,swept)<sourceDisk||hullDistance(target,swept)<targetDisk)return false;
  }
  return true;
 };
 let limit=Math.min(marker.maxScale,Math.max(...scales));
 if(!safe(limit)){let low=0,high=limit;for(let i=0;i<16;i++){const middle=(low+high)/2;if(safe(middle))low=middle;else high=middle}limit=low}
 return scales.map(requested=>build(Math.min(requested,limit)));
}
export function cableRGB(css:string){const[h,sPercent,lPercent]=css.match(/[\d.]+/g)!.map(Number),s=sPercent/100,l=lPercent/100,a=s*Math.min(l,1-l);return [0,8,4].map(n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))})}
const rgb=(value:number[])=>`rgb(${value.map(v=>Math.max(0,Math.min(255,v*255))).join(',')})`;
const coreRGB=(value:number[])=>rgb(value.map(v=>Math.min(1,v*1.35)));
/** Three bounded poses follow the painted curve. Zoom interpolates poses only;
 * it never scales a rigid triangle's tail away from the cable or reroutes it. */
export function cableArrowProfiles(marker:Marker,points:P[],painted:ReturnType<typeof pathPieces>){
 let value=cache.get(marker);if(!value){value=buildProfiles(marker,points,painted);cache.set(marker,value)}return value;
}
export function cableArrowPose(marker:Marker,points:P[],painted:ReturnType<typeof pathPieces>,requested:number){
 if(requested<1)return buildProfiles(marker,points,painted,[requested])[0];
 const profiles=cableArrowProfiles(marker,points,painted),scale=Math.min(1.5,Math.max(1,requested)),index=scale<=1.25?0:1,t=(scale-ARROW_PROFILE_SCALES[index])*4;
 return profiles[index].map((section,i)=>section.map((p,j)=>({x:lerp(p.x,profiles[index+1][i][j].x,t),y:lerp(p.y,profiles[index+1][i][j].y,t),cross:p.cross,fraction:lerp(p.fraction,profiles[index+1][i][j].fraction,t)})));
}
export function cableArrowTriangles(marker:Marker,points:P[],painted:ReturnType<typeof pathPieces>){
 const profiles=cableArrowProfiles(marker,points,painted),out:{poses:Sample[];cross:number;along:number}[]=[];
 for(let i=0;i<ARROW_STATIONS-1;i++)for(let j=0;j<2;j++)for(const [row,column]of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]])out.push({poses:profiles.map(p=>{const v=p[row][column],c=p[row][1];return {...v,x:c.x+(v.x-c.x)*ARROW_GLOW_SCALE,y:c.y+(v.y-c.y)*ARROW_GLOW_SCALE}}),cross:row===0?0:profiles[0][row][column].cross*ARROW_GLOW_SCALE,along:row/(ARROW_STATIONS-1)});
 return out;
}
export function cableArrowSVG(marker:Marker,points:P[],painted:ReturnType<typeof pathPieces>,scale:number,a:string,b:string,id:string,cssClass:string,coreWidth=4){
 const pose=cableArrowPose(marker,points,painted,scale),angle=Math.atan2(marker.dy,marker.dx),local=(p:P)=>({x:(p.x-marker.x)*marker.dx+(p.y-marker.y)*marker.dy,y:-(p.x-marker.x)*marker.dy+(p.y-marker.y)*marker.dx});
 const sections=pose.map(row=>row.map(local)),boundary=[sections[0][1],...sections.slice(1).map(s=>s[0]),...sections.slice(1).reverse().map(s=>s[2])],d='M'+boundary.map(p=>`${p.x} ${p.y}`).join(' L')+' Z',centre='M'+sections.map(s=>`${s[1].x} ${s[1].y}`).join(' L');
 const profiles=scale<1?[pose,pose,pose]:cableArrowProfiles(marker,points,painted),index=scale<=1.25?0:1,t=scale<1?0:(Math.min(1.5,scale)-ARROW_PROFILE_SCALES[index])*4;
 const color=(row:number)=>{const x=cableRGB(cableMix(a,b,profiles[index][row][1].fraction)),y=cableRGB(cableMix(a,b,profiles[index+1][row][1].fraction));return x.map((v,j)=>lerp(v,y[j],t))};
 const tipColour=color(0),tailColour=color(pose.length-1),base=rgb(tipColour),tail=local(pose.at(-1)![1]),gid=xml(id),fill=gid+'-colour',core=gid+'-core',clip=gid+'-clip',shade=gid+'-shade',width=Math.max(.01,...sections.flatMap(row=>row.map(p=>Math.abs(p.y))));
 // No blur/filter and no animated paint: the centre light shares the same
 // curved axis as the shaft. The outline is the accepted 32x28 filled wedge.
 return `<defs><linearGradient id="${fill}" gradientUnits="userSpaceOnUse" x1="${tail.x}" y1="${tail.y}" x2="0" y2="0"><stop stop-color="${rgb(tailColour)}"/><stop offset="1" stop-color="${base}"/></linearGradient><linearGradient id="${core}" gradientUnits="userSpaceOnUse" x1="${tail.x}" y1="${tail.y}" x2="0" y2="0"><stop stop-color="${coreRGB(tailColour)}"/><stop offset="1" stop-color="${coreRGB(tipColour)}"/></linearGradient><linearGradient id="${shade}" gradientUnits="userSpaceOnUse" x1="0" y1="${-width}" x2="0" y2="${width}"><stop stop-color="#06111d" stop-opacity=".24"/><stop offset=".42" stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white" stop-opacity=".16"/><stop offset=".58" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#06111d" stop-opacity=".24"/></linearGradient><clipPath id="${clip}"><path d="${d}"/></clipPath></defs><g transform="translate(${marker.x},${marker.y}) rotate(${angle*180/Math.PI})" pointer-events="none" data-cable-arrow-material="tube" data-arrow-tip="${marker.x},${marker.y}" data-arrow-tangent="${marker.dx},${marker.dy}"><path data-arrow-glow="outer" d="${d}" fill="none" stroke="url(#${fill})" stroke-width="4" stroke-linejoin="round" opacity=".09"/><path data-arrow-glow="inner" d="${d}" fill="none" stroke="url(#${fill})" stroke-width="1.8" stroke-linejoin="round" opacity=".16"/><path class="${xml(cssClass)}" d="${d}" fill="url(#${fill})" stroke="none"/><path d="${d}" fill="url(#${shade})" stroke="none"/><path d="${centre}" fill="none" stroke="url(#${core})" stroke-width="${Math.max(.3,coreWidth*Math.min(scale,marker.maxScale))}" stroke-linecap="round" clip-path="url(#${clip})" opacity=".82"/></g>`;
}
