import {characteristicSpeeds} from '../../math/solution/finiteVolumeReference.js'
import {evaluateSelfSimilarCandidate} from '../../math/solution/riemannSelfSimilarCandidate.js'
import {candidatePhysicalGeometry,candidateWaveSpeeds} from './riemannCandidatePhysical.js'
import {candidateJumpTraces} from './similarityCursor.js'

/**
 * Characteristic paths dx/dt=λ_k(U(x/t)) of a self-similar Riemann solution,
 * in the (x,t) plane (the space-time diagrams reproduced in Plohr, §6).
 *
 * The solution is split at every shock, contact and fan edge into ξ-intervals.
 * In a constant state a path is a straight line; inside a fan of the other
 * family it is the curve t·dξ/dt=λ_k(U(ξ))−ξ, integrated in ξ; inside a fan
 * of its own family it is a ray from the origin. At a jump the path ends when
 * the speeds on both sides point into it (compressive for this family) and
 * otherwise crosses it with a change of slope. Where both sides point away
 * (non-Lax for this family) paths start on the jump itself.
 */
const FAN_STEPS=32
const MAX_EVENTS=64

function intervalsOf(candidate){
  const waves=candidateWaveSpeeds(candidate)
  if(!waves)return null
  const jumps=candidateJumpTraces(candidate)
  const all=[...jumps.map(j=>j.speed),...waves.fans.flat()].sort((a,b)=>a-b)
  const scale=Math.max(1,...all.map(Math.abs))
  const breaks=all.filter((s,i)=>!i||s-all[i-1]>1e-12*scale)
  const intervals=Array.from({length:breaks.length+1},(_,i)=>{
    const lo=i?breaks[i-1]:-Infinity,hi=i<breaks.length?breaks[i]:Infinity
    const mid=Number.isFinite(lo)&&Number.isFinite(hi)?(lo+hi)/2:Number.isFinite(hi)?hi-1:Number.isFinite(lo)?lo+1:0
    const fan=waves.fans.some(([a,b])=>mid>a&&mid<b)
    return {lo,hi,fan,mid,U:fan?null:evaluateSelfSimilarCandidate(candidate,mid)}
  })
  const jumpAt=s=>jumps.find(j=>Math.abs(j.speed-s)<=1e-12*scale)??null
  return {breaks,intervals,jumps,jumpAt,fans:waves.fans}
}

/** State inside interval I next to its edge ξ=edge. */
function edgeState(candidate,I,edge){
  if(!I.fan)return I.U
  const nudge=1e-9*Math.max(1,Math.abs(I.hi-I.lo))
  return evaluateSelfSimilarCandidate(candidate,edge===I.lo?I.lo+nudge:I.hi-nudge)
}

function speed(U,p,k){
  const speeds=U?characteristicSpeeds(U,p):null
  return speeds?speeds[k]:null
}

/** Family (0 slow, 1 fast) of the fan filling interval I: the speed equal to ξ there. */
function fanFamily(candidate,I,p){
  const speeds=characteristicSpeeds(evaluateSelfSimilarCandidate(candidate,I.mid),p)
  if(!speeds)return null
  return Math.abs(speeds[0]-I.mid)<=Math.abs(speeds[1]-I.mid)?0:1
}

/** Follow one path from (x,t) in interval `index` until tMax, a compressive jump or a non-real speed. */
function tracePath(candidate,structure,p,k,{x,t,index},tMax){
  const {intervals,jumpAt}=structure
  const points=[[x,t]]
  let idx=index
  for(let event=0;event<MAX_EVENTS;event++){
    const I=intervals[idx]
    let step
    if(!I.fan){
      const c=speed(I.U,p,k)
      if(c===null)return {points,end:'elliptic'}
      const xi=t>0?x/t:Math.sign(x)*Infinity
      const dir=c>xi?1:c<xi?-1:0
      const edge=dir>0?I.hi:I.lo
      const reaches=dir!==0&&Number.isFinite(edge)&&(dir>0?c>edge:c<edge)
      const tau=reaches?(x-c*t)/(edge-c):Infinity
      if(!(tau<tMax)){points.push([x+c*(tMax-t),tMax]);return {points,end:'tmax'}}
      x=edge*tau;t=tau;points.push([x,t]);step=dir
    }else{
      // A path that reaches the edge of its own family's fan runs along that edge ray.
      if(fanFamily(candidate,I,p)===k){points.push([x/t*tMax,tMax]);return {points,end:'tmax'}}
      const xi0=x/t
      // x/t lands on the edge only up to round-off ((0.1·3)/3 ≠ 0.1): take the nearer edge.
      const atLo=Math.abs(xi0-I.lo)<=Math.abs(xi0-I.hi)
      const g=xi=>{const c=speed(evaluateSelfSimilarCandidate(candidate,xi),p,k);return c===null?null:c-xi}
      const g0=g(atLo?I.lo+1e-9*(I.hi-I.lo):I.hi-1e-9*(I.hi-I.lo))
      if(g0===null)return {points,end:'elliptic'}
      const dir=Math.sign(g0)
      const edge=dir>0?I.hi:I.lo
      if(dir===0||(dir>0)!==atLo)return {points,end:'own-fan'}
      // ln t grows by ∫dξ/g along the fan; Simpson on each of FAN_STEPS sub-intervals.
      let logT=Math.log(t),previous=xi0
      for(let i=1;i<=FAN_STEPS;i++){
        const next=xi0+(edge-xi0)*i/FAN_STEPS
        const a=g(previous),m=g((previous+next)/2),b=g(next)
        if([a,m,b].some(v=>v===null||v*dir<=0))return {points,end:'elliptic'}
        const nextLogT=logT+(next-previous)/6*(1/a+4/m+1/b)
        if(nextLogT>=Math.log(tMax)){
          const s=(Math.log(tMax)-logT)/(nextLogT-logT)
          const xiEnd=previous+s*(next-previous)
          points.push([xiEnd*tMax,tMax]);return {points,end:'tmax'}
        }
        logT=nextLogT;previous=next
        t=Math.exp(logT);x=next*t;points.push([x,t])
      }
      step=dir
    }
    const next=idx+step
    if(next<0||next>=intervals.length)return {points,end:'tmax'}
    const edge=step>0?I.hi:I.lo
    if(jumpAt(edge)){
      const far=speed(edgeState(candidate,intervals[next],edge),p,k)
      if(far===null)return {points,end:'elliptic'}
      // A sonic side (λ=σ) also holds the path on the jump.
      const tolerance=1e-7*Math.max(1,Math.abs(edge))
      if(step>0?far<=edge+tolerance:far>=edge-tolerance)return {points,end:'absorbed'}
    }
    idx=next
  }
  return {points,end:'events'}
}

/**
 * Characteristic paths of family k (0 slow, 1 fast) up to time tMax: feet
 * spaced evenly on t=0, rays of the family's own fans, and paths that start
 * on jumps which are non-Lax for this family.
 */
export function characteristicPaths(candidate,p,k,{tMax=1,count=24,rayCount=9}={}){
  const structure=candidate?intervalsOf(candidate):null
  const geometry=candidate?candidatePhysicalGeometry(candidate,{tMax}):null
  if(!structure||!geometry||![0,1].includes(k))return null
  const {intervals,jumps,fans}=structure
  const h=(geometry.xMax-geometry.xMin)/count
  const reach=Math.max(...intervals.filter(I=>!I.fan).map(I=>Math.abs(speed(I.U,p,k)??0)))*tMax
  const paths=[]
  const first=Math.floor((geometry.xMin-reach)/h),last=Math.ceil((geometry.xMax+reach)/h)
  for(let j=first;j<=last;j++){
    const x0=(j+.5)*h
    paths.push({kind:'axis',...tracePath(candidate,structure,p,k,{x:x0,t:0,index:x0<0?0:intervals.length-1},tMax)})
  }
  for(const I of intervals)if(I.fan&&fanFamily(candidate,I,p)===k)
    for(let i=0;i<rayCount;i++){
      const xi=I.lo+(I.hi-I.lo)*i/(rayCount-1)
      paths.push({kind:'fan',points:[[0,0],[xi*tMax,tMax]],end:'tmax'})
    }
  for(const jump of jumps){
    const index=intervals.findIndex(I=>I.hi===jump.speed)
    if(index<0)continue
    const cl=speed(jump.left,p,k),cr=speed(jump.right,p,k)
    if(cl===null||cr===null||!(cl<jump.speed&&cr>jump.speed))continue
    for(let i=1;i<=Math.ceil(count/3);i++){
      const t=tMax*i/(Math.ceil(count/3)+1),x=jump.speed*t
      paths.push({kind:'jump',...tracePath(candidate,structure,p,k,{x,t,index},tMax)})
      paths.push({kind:'jump',...tracePath(candidate,structure,p,k,{x,t,index:index+1},tMax)})
    }
  }
  // Feet beyond the window are seeded so slanted paths enter it; keep only those that do.
  const crossesWindow=(a,b)=>Math.min(a[0],b[0])<=geometry.xMax&&Math.max(a[0],b[0])>=geometry.xMin
  const visible=paths.filter(q=>q.points.some((point,i)=>i&&crossesWindow(q.points[i-1],point)))
  return {family:k,tMax,xMin:geometry.xMin,xMax:geometry.xMax,paths:visible,fans}
}
