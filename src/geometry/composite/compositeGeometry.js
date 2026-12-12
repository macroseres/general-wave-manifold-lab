import {sonicData} from '../../math/sonic/sonic.js'
import {zFromZc,zcFromZ} from '../../math/charts/zChart.js'

function isReciprocal(Q){return Q?.chart==='reciprocal'||Q?.reciprocal===true}
function finiteCoordinates(Q){
  if(!Q)return null
  if(isReciprocal(Q)){
    if(!Number.isFinite(Q.Z)||Q.Z===0)return null
    const z=1/Q.Z,tau=Q.eta*Q.Z*Q.Z,Y=Q.Upsilon*Q.Z
    return [tau,Y,z].every(Number.isFinite)?{tau,Y,z}:null
  }
  return [Q.tau,Q.Y,Q.z].every(Number.isFinite)?{tau:Q.tau,Y:Q.Y,z:Q.z}:null
}
function zc(z){return (2/Math.PI)*Math.atan(z)}
export function compositeDisplayPoint(Q,{tauScale=1,YScale=1,zScale=1}={}){
  const q=finiteCoordinates(Q); if(!q)return null
  return {x:tauScale*q.tau,y:YScale*q.Y,z:zScale*zc(q.z),mathematical:q}
}
export function auditCompositeBranches(branches,{tauMin=-Infinity,tauMax=Infinity,YMin=-Infinity,YMax=Infinity}={}){
  const audit={points:0,insideWindow:0,outsideWindow:0,segments:0,crossChartSegments:0,maxDeltaTau:0,maxDeltaY:0,maxDeltaZc:0,worstSegment:null}
  for(const branch of branches??[]){
    let previous=null
    for(const point of branch.points??[]){
      const q=finiteCoordinates(point.Q)
      if(!q){previous=null;continue}
      audit.points++
      const inside=q.tau>=tauMin&&q.tau<=tauMax&&q.Y>=YMin&&q.Y<=YMax
      if(inside)audit.insideWindow++;else audit.outsideWindow++
      if(previous){
        const dt=Math.abs(q.tau-previous.q.tau),dy=Math.abs(q.Y-previous.q.Y),rawDz=Math.abs(zc(q.z)-zc(previous.q.z)),dz=Math.min(rawDz,2-rawDz)
        audit.segments++; if(isReciprocal(point.Q)!==isReciprocal(previous.point.Q))audit.crossChartSegments++
        audit.maxDeltaTau=Math.max(audit.maxDeltaTau,dt);audit.maxDeltaY=Math.max(audit.maxDeltaY,dy);audit.maxDeltaZc=Math.max(audit.maxDeltaZc,dz)
        const score=Math.max(dt/Math.max(1,tauMax-tauMin),dy/Math.max(1,YMax-YMin),dz/2)
        if(!audit.worstSegment||score>audit.worstSegment.score)audit.worstSegment={score,deltaTau:dt,deltaY:dy,deltaZc:dz,from:previous.q,to:q}
      }
      previous={q,point}
    }
  }
  return audit
}
function inside(q,w){return q.tau>=w.tauMin&&q.tau<=w.tauMax&&q.Y>=w.YMin&&q.Y<=w.YMax}
function clipSegment(a,b,w){
  let t0=0,t1=1
  const dx=b.tau-a.tau,dy=b.Y-a.Y
  const tests=[[-dx,a.tau-w.tauMin],[dx,w.tauMax-a.tau],[-dy,a.Y-w.YMin],[dy,w.YMax-a.Y]]
  for(const [p,q] of tests){
    if(p===0){if(q<0)return null;continue}
    const r=q/p
    if(p<0){if(r>t1)return null;if(r>t0)t0=r}
    else {if(r<t0)return null;if(r<t1)t1=r}
  }
  // Segments are drawn straight in zc, so the cut point is interpolated in zc.
  const za=zcFromZ(a.z),zb=zcFromZ(b.z)
  const lerp=t=>({tau:a.tau+dx*t,Y:a.Y+dy*t,z:zFromZc(za+(zb-za)*t)})
  return [lerp(t0),lerp(t1)]
}
export function compositeBranchGeometry(branch,scales={},window=null){
  const segments=[];let current=[]
  const push=()=>{if(current.length){segments.push(current);current=[]}}
  let prev=null
  for(const point of branch.points??[]){
    if(point.certificate&&!point.certificate.valid){push();prev=null;continue}
    const q=finiteCoordinates(point.Q)
    if(!q){push();prev=null;continue}
    if(!window){const display=compositeDisplayPoint(point.Q,scales);if(display)current.push({...display,source:point});prev={q,point};continue}
    if(prev){
      // z=+infinity and z=-infinity are one projective direction, but the
      // visual z-hat chart duplicates that point at opposite borders. Never
      // draw a straight chord across the interior of the plot.
      const rawZcJump=Math.abs(zc(q.z)-zc(prev.q.z))
      if(rawZcJump>1){
        const seam=[prev.point,point]
        if(current.length&&inside(prev.q,window))current.at(-1).seam=seam
        push()
        if(inside(q,window)){
          const display=compositeDisplayPoint(point.Q,scales);if(display)current.push({...display,source:point,seam})
        }
        prev={q,point};continue
      }
      const clipped=clipSegment(prev.q,q,window)
      if(clipped){
        const map=(c,source,clippedEnd)=>({x:(scales.tauScale??1)*c.tau,y:(scales.YScale??1)*c.Y,z:(scales.zScale??1)*zc(c.z),mathematical:c,source,
          ...(clippedEnd?{clipEdge:[prev.q,q]}:{})})
        // A common vertex outside the window cannot join the two clipped edges.
        if(!inside(prev.q,window))push()
        if(!current.length)current.push(map(clipped[0],prev.point,!inside(prev.q,window)))
        current.push(map(clipped[1],point,!inside(q,window)))
      }else push()
    }else if(inside(q,window)){
      const display=compositeDisplayPoint(point.Q,scales);if(display)current.push({...display,source:point})
    }
    prev={q,point}
  }
  push();return {branchId:branch.branchId,segments}
}
export function compositeGeometry(branches,scales={},window=null){return (branches??[]).map(branch=>compositeBranchGeometry(branch,scales,window))}

// At a fixed compactified direction the sonic equation is affine in (tau,Y).
export function tessellateSonicPath(path,p,window,side){
  const {tauMin,tauMax,YMin,YMax}=window
  const tauSpan=Number.isFinite(tauMax-tauMin)?tauMax-tauMin:1
  const ySpan=Number.isFinite(YMax-YMin)?YMax-YMin:1
  const bounds=[[tauMin,tauMax],[YMin,YMax]]
  const tolerance=1e-4
  const factor=side==='minus'?-2:2
  const project=({x,y,z,...metadata},onBoundary=false,allowOutside=false)=>{
    const rawZ=zFromZc(z)
    const data=sonicData(x,rawZ,p)
    const shifted=sonicData(x+tauSpan,rawZ,p)
    if(data.kind!=='regular'||shifted.kind!=='regular')return null
    const residual=y*data.detM+factor*data.K
    const normal=[factor*(shifted.K-data.K),ySpan*data.detM]
    const scale=Math.hypot(...normal)
    if(!Number.isFinite(scale)||scale===0)return residual===0?{x,y,z,...metadata}:null
    if(onBoundary){
      const xy=[x,y]
      for(let axis=0;axis<2;axis++){
        if(bounds[axis].some(edge=>Math.abs(xy[axis]-edge)<1e-9))normal[axis]=0
      }
    }
    const [a,b]=normal.map(value=>value/scale)
    const norm=a*a+b*b
    if(!norm)return Math.abs(residual)/scale<1e-10?{x,y,z,...metadata}:null
    const correction=residual/scale/norm
    const next={x:x-correction*a*tauSpan,y:y-correction*b*ySpan,z,...metadata}
    if(![next.x,next.y].every(Number.isFinite))return null
    if(!allowOutside&&(next.x<tauMin-1e-9||next.x>tauMax+1e-9||
      next.y<YMin-1e-9||next.y>YMax+1e-9))return null
    return next
  }
  const boundaryPoint=sample=>{
    const [a,b]=sample.clipEdge
    const aInside=inside(a,window),bInside=inside(b,window)
    if(aInside===bInside)return project(sample,true)
    let inner=aInside?0:1,outer=aInside?1:0
    const firstZ=zc(a.z),lastZ=zc(b.z)
    let boundary=null
    for(let i=0;i<42;i++){
      const t=(inner+outer)/2
      const point=project({x:a.tau+t*(b.tau-a.tau),y:a.Y+t*(b.Y-a.Y),z:firstZ+t*(lastZ-firstZ)},false,true)
      if(!point)return project(sample,true)
      if(inside({tau:point.x,Y:point.y},window)){inner=t;boundary=point}
      else outer=t
    }
    return boundary??project(sample,true)
  }
  const output=[]
  let current=[]
  const flush=()=>{if(current.length>1)output.push(current);current=[]}
  const append=(a,b,depth=0)=>{
    const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2}
    const refined=project(midpoint)
    if(!refined){flush();return}
    const error=Math.hypot((refined.x-midpoint.x)/tauSpan,(refined.y-midpoint.y)/ySpan)
    if(error>tolerance){
      if(depth===7){flush();return}
      append(a,refined,depth+1)
      append(refined,b,depth+1)
      return
    }
    if(!current.length)current.push(a)
    current.push(b)
  }
  let previous=null
  for(const sample of path){
    const point=sample.clipEdge?boundaryPoint(sample):sample.generator?sample:project(sample,true)
    if(previous&&point)append(previous,point)
    else flush()
    previous=point
  }
  flush()
  return output
}
