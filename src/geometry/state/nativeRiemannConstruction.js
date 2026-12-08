import {buildSeededWaves3D,slowChainConstruction} from './seededRarefactionCurves.js'
import {selectedHugoniotCharacteristicMarkers} from './fibreCharacteristicMarkers.js'
import {decreasingForwardShockArcs} from './fibreGeometry.js'
import {waveState} from '../../math/manifold/waveState.js'
import {zFromZc} from '../../math/charts/zChart.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {interpolateCharacteristicSegment,stateCharacteristicDirection} from '../../math/rarefaction/stateIntegralCurves.js'
import {quadraticSonicPartners} from '../../math/solution/sonicPartners.js'
import {liftHugoniotSample} from '../../math/state/hugoniotWaveLift.js'
import {refineWaveIntersection} from '../../math/solution/waveIntersectionCorrector.js'
import {fastWave,middleBackwardArc,nonlocalShockRarefactionHits,sampledIntermediateIntersections} from './reflectedFastWave.js'

/**
 * Wave arcs on the manifold: slow arcs from P_s = H_forw(U_L) ∩ C_s (local
 * shocks, fan up to the inflection, composite, nonlocal shock) and fast arcs
 * from P_f = H_back(U_R) ∩ C_f, reflected by Y ↦ -Y. Either state may be
 * missing; its arcs are then empty.
 */
export function nativeWaveArcs(states,p,{tauMin=-Infinity,tauMax=Infinity,waves}={}){
  const {left,right}=states??{}
  const seeded=waves??buildSeededWaves3D({states,p,tauMin,tauMax,seedId:null})
  const markers=selectedHugoniotCharacteristicMarkers(states,p)
  const forwardSeed=markers.forward[0],backwardSeed=markers.backward[0]
  const slowArc=seeded.curves.find(curve=>curve.family==='slow'&&!curve.kind)
  const construction=slowChainConstruction(slowArc)
  const shocks=left&&forwardSeed?decreasingForwardShockArcs(left,forwardSeed,p):[]
  const slowArcs=[...shocks.map(points=>({kind:'local-shock',points,sourceState:left}))]
  let terminalNonlocal=null
  if(construction==='inflection'){
    for(const curve of seeded.curves){
      if(curve.family!=='slow'||curve.kind==='full'||curve.points.length<2)continue
      const kind=!curve.kind?'rarefaction':curve.kind==='nonlocal'?'nonlocal-shock':curve.kind
      slowArcs.push({kind,points:curve.points,sourceState:curve.sourceState})
      if(kind==='nonlocal-shock')terminalNonlocal=curve
    }
  }else{
    // The rising fan before the characteristic boundary is a slow wave too.
    if(slowArc?.points.length>1)slowArcs.push({kind:'rarefaction',points:slowArc.points})
  }
  if(construction==='sonic-shock'&&seeded.sonicGeometry){
    const {rarefaction,composite,nonlocalShock}=seeded.sonicGeometry
    if(rarefaction?.points.length>1)slowArcs.push({kind:'rarefaction',points:rarefaction.points})
    if(composite?.points.length>1)slowArcs.push({kind:'composite',points:composite.points})
    if(nonlocalShock?.points.length>1){
      slowArcs.push({kind:'nonlocal-shock',points:nonlocalShock.points,sourceState:nonlocalShock.sourceState})
      terminalNonlocal=nonlocalShock
    }
  }
  const fast=right&&backwardSeed?fastWave(right,backwardSeed,p,seeded.rightJunctions?.backwardMinus??[]):[]
  const reflectedArcs=fast.map(arc=>({...arc,sourceState:arc.kind==='local-shock'?right:arc.sourceState,
    points:arc.points.map(q=>({...q,Y:-(q.Y??0)}))}))
  return {construction,slowArcs,reflectedArcs,shocks,terminalNonlocal}
}

/**
 * Intrinsic two-wave construction on the wave manifold, without a target
 * intermediate state.
 *
 * Every point of M_int ∩ (fast wave)^† is kept, where M_int is the backward
 * saturation of the slow arcs of `nativeWaveArcs` (Chapter 20). Nothing
 * here reads a state-space Riemann candidate: a 2D solution is used only
 * afterwards, as a reference, by `matchNativeMiddle`.
 */
export function nativeRiemannConstruction(states,p,options={}){
  const {left,right}=states??{}
  if(!left||!right)return {status:'missing-state',slowArcs:[],reflectedArcs:[],hits:[]}
  const {construction,slowArcs,reflectedArcs,shocks,terminalNonlocal}=nativeWaveArcs(states,p,options)
  const slowPoints=slowArcs.map(arc=>arc.points)
  const reflectedPoints=reflectedArcs.map(arc=>arc.points)
  const raw=[
    ...sampledIntermediateIntersections(slowPoints,reflectedPoints,p),
    ...shocks.flatMap(points=>nonlocalShockRarefactionHits({points,sourceState:left},reflectedArcs,p)
      .map(hit=>({...hit,slowIndex:slowArcs.findIndex(arc=>arc.points===points)}))),
    ...(terminalNonlocal?nonlocalShockRarefactionHits(terminalNonlocal,reflectedArcs,p)
      .map(hit=>({...hit,slowIndex:slowArcs.findIndex(arc=>arc.points===terminalNonlocal.points)})):[]),
  ]
  const hits=[]
  for(const sampled of raw){
    const hit=sampled.refined?sampled:
      refineNativeHit(sampled,slowArcs[sampled.slowIndex],reflectedArcs[sampled.fastIndex],p)??sampled
    if(hits.some(q=>Math.hypot(...q.middle.map((v,i)=>v-hit.middle[i]))<=1e-7*(1+Math.hypot(...hit.middle))))continue
    const slowKind=slowArcs[hit.slowIndex]?.kind??null
    const fastKind=reflectedArcs[hit.fastIndex]?.kind??null
    const connection=middleBackwardArc(hit,p)
    const coincident=hit.slowPosition&&
      Math.hypot(...hit.position.map((v,i)=>v-hit.slowPosition[i]))<=1e-7
    hits.push({...hit,slowKind,fastKind,pattern:nativePattern(slowKind,fastKind),
      connected:connection.length>1||Boolean(coincident),connection})
  }
  return {status:hits.length?'constructed':'no-intersection',construction,slowArcs,reflectedArcs,hits}
}

/**
 * Newton correction of a sampled hit on the exact arcs: a shock is evaluated
 * on its fixed-state fibre, a fan by the characteristic interpolant. Both
 * curves are compared in the common right projection π₊, so the corrected
 * point satisfies π₊(slow point) = π₊(reflected fast point) in W.
 */
export function refineNativeHit(hit,slowArc,fastArc,p){
  if(!slowArc||!fastArc)return null
  const slow=nativeArcEvaluator(slowArc,'slow',p),fast=nativeArcEvaluator(fastArc,'fast',p)
  if(!slow||!fast)return null
  const a={points:slowArc.points},b={points:fastArc.points}
  const evaluate=(curve,index)=>curve===a?slow(index):fast(index)
  const result=refineWaveIntersection(a,b,{aIndex:hit.slowSampleIndex,bIndex:hit.fastSampleIndex},evaluate,
    {maxIterations:24,junctionTolerance:1e-11})
  if(!result)return null
  return {...hit,middle:result.middle,position:result.B.position,slowPosition:result.A.position,
    slowSampleIndex:result.A.index,fastSampleIndex:result.B.index,refined:true,refinement:'native'}
}

function nativeArcEvaluator(arc,family,p){
  const points=arc.points,last=points.length-1
  const segment=index=>{
    const i=Math.max(0,Math.min(Math.floor(index),last-1))
    return [i,index-i]
  }
  const along=(i,t,key)=>points[i][key]+t*(points[i+1][key]-points[i][key])
  if(/shock/.test(arc.kind)&&arc.sourceState){
    // Slow shocks fix U₋ = U_L; reflected fast shocks fix U₋ = U_R after Y ↦ -Y.
    const side=family==='slow'?'minus':'plus'
    return index=>{
      const [i,t]=segment(index)
      const zc=along(i,t,'zc'),z=zFromZc(zc)
      const q=stateFiberPoint(arc.sourceState,z,p,side)
      if(q.kind!=='regular')return null
      const Y=family==='slow'?q.Y:-q.Y
      const state=waveState(q.tau,Y,z,p)
      return state.kind==='regular'?{point:state.Up,index,position:[q.tau,Y,zc]}:null
    }
  }
  if(arc.kind==='rarefaction'){
    const states=points.map(q=>waveState(q.tau,0,zFromZc(q.zc),p).Up)
    return index=>{
      const [i,t]=segment(index)
      const point=integralCurveOnSegment(states[i],states[i+1],t,p,family)
      return point?{point,index,position:[along(i,t,'tau'),0,along(i,t,'zc')]}:null
    }
  }
  if(arc.kind==='composite'&&points.every(q=>q.source)){
    // A composite point is the sonic partner of its generating fan state:
    // K₋ = Sat_{π₋}(R) ∩ S₋ for the slow wave, (K₊)^† for the fast one.
    const fan=points.map(q=>waveState(q.source.tau,0,zFromZc(q.source.zc),p).Up)
    const projected=points.map(q=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p).Up)
    const side=family==='slow'?'left':'right'
    return index=>{
      const [i,t]=segment(index)
      const sonic=interpolateCharacteristicSegment(fan[i],fan[i+1],t,p,family)
      if(!sonic)return null
      const reference=projected[i].map((v,j)=>v+t*(projected[i+1][j]-v))
      const distance=q=>Math.hypot(...q.point.map((v,j)=>v-reference[j]))
      const partner=quadraticSonicPartners(sonic,p,family,side).sort((a,b)=>distance(a)-distance(b))[0]
      if(!partner)return null
      const lift=liftHugoniotSample(sonic,partner.point,p)
      return lift.kind==='regular'?{point:partner.point,index,position:[lift.tau,lift.Y,lift.zc]}:null
    }
  }
  return null
}

/**
 * Point of the integral curve through `a` whose projection on the chord
 * a→b is the fraction t. RK4 with steps of |b-a|/64 replaces the cubic
 * interpolant, whose error is of the order of the sampling.
 */
export function integralCurveOnSegment(a,b,t,p,family,{steps=64}={}){
  if(t===0)return a
  const chord=b.map((v,i)=>v-a[i]),length=Math.hypot(...chord)
  if(!(length>0))return a
  const unit=chord.map(v=>v/length),target=t*length,h=length/steps
  const direction=(U,reference)=>stateCharacteristicDirection(U,p,family,reference)?.direction
  let U=a,reference=unit,s=0
  for(let k=0;k<4*steps;k++){
    const k1=direction(U,reference);if(!k1)return null
    const k2=direction(U.map((x,i)=>x+h/2*k1[i]),k1);if(!k2)return null
    const k3=direction(U.map((x,i)=>x+h/2*k2[i]),k2);if(!k3)return null
    const k4=direction(U.map((x,i)=>x+h*k3[i]),k3);if(!k4)return null
    const next=U.map((x,i)=>x+h*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6)
    const sNext=next.reduce((sum,x,i)=>sum+(x-a[i])*unit[i],0)
    if(!(sNext>s))return interpolateCharacteristicSegment(a,b,t,p,family)
    if(sNext>=target){
      const fraction=(target-s)/(sNext-s)
      return U.map((x,i)=>x+fraction*(next[i]-x))
    }
    U=next;s=sNext;reference=k4
  }
  return null
}

const letter={'local-shock':'S','nonlocal-shock':'S',rarefaction:'R',composite:'K'}

/** Two-letter pattern read from the arcs carrying the hit, slow first. */
export function nativePattern(slowKind,fastKind){
  const a=letter[slowKind],b=letter[fastKind]
  return a&&b?a+b:null
}

/** Compare the intrinsic hits with a reference intermediate state. */
export function matchNativeMiddle(construction,middle,{tolerance=1e-6}={}){
  if(!middle?.every(Number.isFinite))return null
  const scale=tolerance*(1+Math.hypot(...middle))
  const distance=hit=>Math.hypot(...hit.middle.map((v,i)=>v-middle[i]))
  const sorted=[...construction.hits].sort((a,b)=>distance(a)-distance(b))
  const best=sorted[0]
  return {matched:Boolean(best&&distance(best)<=scale),distance:best?distance(best):Infinity,hit:best??null}
}

/**
 * Scene description of one intrinsic hit: the pattern read from the arcs that
 * carry it and its intermediate state, in the shape the 3D wave drawing reads.
 * It comes from the manifold construction only; no state-space chain enters.
 */
export function nativeSceneCandidate(states,hit){
  const {left,right}=states??{}
  const ok=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
  if(!hit?.pattern||!ok(left)||!ok(right)||!ok(hit.middle))return null
  return {kind:hit.pattern==='SS'?'two-shock':'two-wave',pattern:hit.pattern,status:'native-construction',
    left,right,middle:hit.middle,states:[left,hit.middle,right],
    native:{position:hit.position,slowPosition:hit.slowPosition,slowKind:hit.slowKind,fastKind:hit.fastKind,
      connected:Boolean(hit.connected),refined:Boolean(hit.refined)}}
}
