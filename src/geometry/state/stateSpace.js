/** Geometry-only adapter for the (u,v) state plane. */
export function stateSpaceGeometry(projection, {padding=.16,minSpan=.12,curves=[],extraPoints=[]}={}) {
  const curvePoints=curves.flatMap(c=>c.points??[])
  const points=[...(projection?[projection.minus,projection.plus,projection.mean]:[]),...curvePoints,...extraPoints]
  if(!points.length)return null
  if(points.some(q=>!Number.isFinite(q.u)||!Number.isFinite(q.v)))return null
  // Plain loop: spreading a large curve sample into Math.min/max overflows the call stack.
  let uLo=Infinity,uHi=-Infinity,vLo=Infinity,vHi=-Infinity
  for(const q of points){if(q.u<uLo)uLo=q.u;if(q.u>uHi)uHi=q.u;if(q.v<vLo)vLo=q.v;if(q.v>vHi)vHi=q.v}
  const uMid=(uLo+uHi)/2,vMid=(vLo+vHi)/2
  const uSpan=Math.max(minSpan,uHi-uLo),vSpan=Math.max(minSpan,vHi-vLo)
  const span=Math.max(uSpan,vSpan),half=span*(1+2*Math.max(0,padding))/2
  return {uMin:uMid-half,uMax:uMid+half,vMin:vMid-half,vMax:vMid+half,projection,curves,anchorPoints:extraPoints}
}
export function statePointToUnit(point,geometry){return{x:(point.u-geometry.uMin)/(geometry.uMax-geometry.uMin),y:(point.v-geometry.vMin)/(geometry.vMax-geometry.vMin)}}

/** Clip a state-space polyline to an axis-aligned viewport without changing the
 * mathematical curve. Returns visible polyline pieces in state coordinates. */
export function clipStatePolyline(points,window){
  const {uMin,uMax,vMin,vMax}=window
  const code=p=>(p.u<uMin?1:0)|(p.u>uMax?2:0)|(p.v<vMin?4:0)|(p.v>vMax?8:0)
  const clipSegment=(a0,b0)=>{
    let a={...a0},b={...b0},ca=code(a),cb=code(b)
    for(let guard=0;guard<8;guard++){
      if(!(ca|cb))return [a,b]
      if(ca&cb)return null
      const c=ca||cb,du=b.u-a.u,dv=b.v-a.v
      let u,v
      if(c&8){if(Math.abs(dv)<1e-15)return null;u=a.u+du*(vMax-a.v)/dv;v=vMax}
      else if(c&4){if(Math.abs(dv)<1e-15)return null;u=a.u+du*(vMin-a.v)/dv;v=vMin}
      else if(c&2){if(Math.abs(du)<1e-15)return null;v=a.v+dv*(uMax-a.u)/du;u=uMax}
      else {if(Math.abs(du)<1e-15)return null;v=a.v+dv*(uMin-a.u)/du;u=uMin}
      // The new point lies on the window edge: keep the outside sample's labels,
      // interpolate its numeric attributes (tau, zc, …) and drop its event,
      // which belongs to the sample outside the window.
      const t=Math.abs(du)>=Math.abs(dv)?(u-a.u)/du:(v-a.v)/dv
      const q={...((c===ca)?a:b),u,v}
      delete q.event
      for(const key of Object.keys(q))
        if(key!=='u'&&key!=='v'&&typeof a[key]==='number'&&typeof b[key]==='number')q[key]=a[key]+t*(b[key]-a[key])
      if(c===ca){a=q;ca=code(a)}else{b=q;cb=code(b)}
    }
    return null
  }
  const out=[];let current=[]
  const flush=()=>{if(current.length>1)out.push(current);current=[]}
  // A sample that is not a finite point (NaN, ±∞) breaks the curve: no
  // comparison with it is true, so it would otherwise pass as inside.
  const finite=q=>Number.isFinite(q?.u)&&Number.isFinite(q?.v)
  for(let i=1;i<points.length;i++){
    if(!finite(points[i-1])||!finite(points[i])){flush();continue}
    const seg=clipSegment(points[i-1],points[i])
    if(!seg){flush();continue}
    const [a,b]=seg,last=current[current.length-1]
    if(!last||Math.hypot(last.u-a.u,last.v-a.v)>1e-9){flush();current=[a,b]}else current.push(b)
  }
  flush();return out
}
