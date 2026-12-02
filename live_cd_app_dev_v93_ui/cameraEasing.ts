/** Smooth frame-rate-independent exponential zoom damping without abrupt tail snap. */
export function wheelZoomStep(current:number,target:number,elapsedMs:number){
 const dt=Math.max(1,Math.min(64,Number.isFinite(elapsedMs)?elapsedMs:16));
 const next=current+(target-current)*(1-Math.exp(-dt/82));
 return Math.abs(next-target)<.00025?target:next;
}
