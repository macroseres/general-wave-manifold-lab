import {buildSeededWaves3D,slowChainConstruction} from './seededRarefactionCurves.js'
import {selectedHugoniotCharacteristicMarkers} from './fibreCharacteristicMarkers.js'
import {decreasingForwardShockArcs,stateFibreCharacteristicIntersections} from './fibreGeometry.js'
import {waveState} from '../../math/manifold/waveState.js'
import {zFromZc} from '../../math/charts/zChart.js'
import {frameAngles,rotatedFrame} from '../../math/charts/rotatedFrame.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {interpolateCharacteristicSegment,stateCharacteristicDirection} from '../../math/rarefaction/stateIntegralCurves.js'
import {quadraticSonicPartners} from '../../math/solution/sonicPartners.js'
import {liftHugoniotSample} from '../../math/state/hugoniotWaveLift.js'
import {refineWaveIntersection} from '../../math/solution/waveIntersectionCorrector.js'
import {arcsFromMiddle} from './arcsFromMiddle.js'
import {piecesFromFrame} from './waveThroughInfinity.js'
import {fastWave,middleBackwardArc,nonlocalShockRarefactionHits,sampledIntermediateIntersections} from './reflectedFastWave.js'

/**
 * Wave arcs on the manifold: slow arcs from P_s = H_forw(U_L) ∩ C_s (local
 * shocks, fan up to the inflection, composite, nonlocal shock) and fast arcs
 * from P_f = H_back(U_R) ∩ C_f, reflected by Y ↦ -Y. Either state may be
 * missing; its arcs are then empty.
 */
function nativeWaveArcs(states,p,{tauMin=-Infinity,tauMax=Infinity,waves}={}){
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
      slowArcs.push({kind,points:curve.points,sourceState:curve.sourceState,status:curve.status})
      if(kind==='nonlocal-shock')terminalNonlocal=curve
    }
  }else{
    // The rising fan before the characteristic boundary is a slow wave too.
    for(const curve of seeded.curves)if(curve.family==='slow'&&(!curve.kind||curve.kind==='rarefaction')&&curve.points.length>1)
      slowArcs.push({kind:'rarefaction',points:curve.points})
  }
  if(construction==='sonic-shock'&&seeded.sonicGeometry&&shocks.some(points=>endsOnSlowSonic(points,seeded.seed,p))){
    const {rarefaction,composite,nonlocalShock}=seeded.sonicGeometry
    if(rarefaction?.points.length>1)slowArcs.push({kind:'rarefaction',points:rarefaction.points})
    if(composite?.points.length>1)slowArcs.push({kind:'composite',points:composite.points,status:composite.status})
    if(nonlocalShock?.points.length>1){
      slowArcs.push({kind:'nonlocal-shock',points:nonlocalShock.points,sourceState:nonlocalShock.sourceState})
      terminalNonlocal=nonlocalShock
    }
  }
  if(left&&forwardSeed)slowArcs.push(...arcsFromMiddle(left,p,'slow',slowArcs))
  const fast=right&&backwardSeed?fastWave(right,backwardSeed,p,seeded.rightJunctions?.backwardMinus??[]):[]
  if(fast.length)fast.push(...arcsFromMiddle(right,p,'fast',fast))
  const reflectedArcs=fast.map(arc=>({...arc,sourceState:arc.kind==='local-shock'?right:arc.sourceState,
    points:arc.points.map(q=>({...q,Y:-(q.Y??0)}))}))
  return {construction,slowArcs,reflectedArcs,shocks,terminalNonlocal}
}

/**
 * A fan continues a local shock only from the state where that shock stops with
 * s = λ_s(U₊). Another point of H^forw(U_L) ∩ S₊ is not reached by the slow wave.
 */
export function endsOnSlowSonic(points,sonic,p){
  const end=points.at(-1)
  if(!sonic||!end||Math.hypot(end.tau-sonic.tau,end.Y-sonic.Y,end.zc-sonic.zc)>1e-6*(1+Math.hypot(end.tau,end.Y)))return false
  const {Up,s}=waveState(end.tau,end.Y,zFromZc(end.zc),p)
  const slow=stateFibreCharacteristicIntersections(Up,p).find(q=>q.shared&&q.chart==='z'&&q.branch==='slow')
  return Boolean(slow)&&Math.abs(waveState(slow.tau,0,slow.z,p).s-s)<=1e-5*(1+Math.abs(s))
}

/**
 * Speeds of the two waves next to U_M: the end of the slow wave and the start
 * of the fast one. The hit solves the Riemann problem only when they increase.
 */
function speedsAtMiddle(hit,p){
  const speed=position=>position?waveState(position[0],position[1],zFromZc(position[2]),p).s:NaN
  const speeds=[speed(hit.slowPosition),speed(hit.position)]
  return {speeds,ordered:speeds.every(Number.isFinite)&&speeds[0]<=speeds[1]+1e-6*(1+Math.abs(speeds[1]))}
}

/**
 * Intrinsic two-wave construction on the wave manifold, without a target
 * intermediate state.
 *
 * Every point of M_int ∩ (fast wave)^† is kept, where M_int is the backward
 * saturation of the slow arcs of `nativeWaveArcs` (Chapter 20). A hit whose
 * speeds decrease is kept with `ordered` false, after the ordered ones. Nothing
 * here reads a state-space Riemann candidate: a 2D solution is used only
 * afterwards, as a reference, by `matchNativeMiddle`.
 */
export function nativeRiemannConstruction(states,p,options={}){
  const {left,right}=states??{}
  if(!left||!right)return {status:'missing-state',slowArcs:[],reflectedArcs:[],hits:[]}
  const own=constructionInFrame(states,p,options)
  // With b20=0 the direction z=∞ is a pole of every fibre and its line in the
  // state plane is invariant: no wave crosses it.
  if(!p.b20||!cutAtInfinity(own))return own
  const hits=[...own.hits]
  for(const angle of frameAngles){
    const frame=rotatedFrame(p,angle)
    const turned=constructionInFrame({left:frame.stateTo(left),right:frame.stateTo(right)},frame.p)
    for(const hit of turned.hits){
      const back=hitFromFrame(hit,frame,p)
      if(back&&!hits.some(q=>sameMiddle(q,back,1e-5)))hits.push(back)
    }
    if(!cutAtInfinity(turned))break
  }
  return {...own,status:hits.length?'constructed':'no-intersection',hits:orderedFirst(hits)}
}

// z=∞ is a direction of the state plane, not the end of a wave: an arc cut
// there is followed in a rotated plane, where that direction is interior.
const cutAtInfinity=({slowArcs,reflectedArcs})=>[...slowArcs,...reflectedArcs].some(arc=>!/^middle/.test(arc.kind)&&(
  Math.abs(arc.points.at(-1).zc)>.995||arc.status==='continuation-stopped'))
const sameMiddle=(a,b,tolerance=1e-7)=>Math.hypot(...a.middle.map((v,i)=>v-b.middle[i]))<=tolerance*(1+Math.hypot(...b.middle))
const orderedFirst=hits=>hits.sort((a,b)=>Number(b.ordered)-Number(a.ordered))

/** A hit found in a rotated frame, in the coordinates of the given flux. Its
 * sample indices refer to the arcs of that frame and are dropped. */
function hitFromFrame({slowIndex:_a,fastIndex:_b,slowSampleIndex:_c,fastSampleIndex:_d,rarefactionZc:_e,...hit},frame,p){
  const move=q=>{const r=q&&frame.from({tau:q[0],Y:q[1],zc:q[2]});return r?[r.tau,r.Y,r.zc]:null}
  const position=move(hit.position),slowPosition=move(hit.slowPosition)
  if(!position||!slowPosition)return null
  const stretch=pieces=>pieces?.flatMap(points=>piecesFromFrame(points,frame))??null
  const back={...hit,middle:frame.stateFrom(hit.middle),position,slowPosition,
    slowStretch:stretch(hit.slowStretch),fastStretch:stretch(hit.fastStretch)}
  // The connection starts and ends elsewhere in this chart: it is built again.
  const connection=middleBackwardArc(back,p)
  const coincident=Math.hypot(...position.map((v,i)=>v-slowPosition[i]))<=1e-7
  return {...back,connection,connected:connection.length>1||coincident}
}

function constructionInFrame(states,p,options={}){
  const {left}=states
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
    if(hits.some(q=>sameMiddle(q,hit)))continue
    const slowKind=slowArcs[hit.slowIndex]?.kind??null
    const fastKind=reflectedArcs[hit.fastIndex]?.kind??null
    // An arc read from U_M completes the solution; where the speeds decrease it
    // would only add crossings of no wave.
    if([slowKind,fastKind].some(kind=>/^middle/.test(kind))&&!(hit.refined&&speedsAtMiddle(hit,p).ordered))continue
    const connection=middleBackwardArc(hit,p)
    const coincident=hit.slowPosition&&
      Math.hypot(...hit.position.map((v,i)=>v-hit.slowPosition[i]))<=1e-7
    hits.push({...hit,...speedsAtMiddle(hit,p),slowKind,fastKind,
      slowStretch:stretchOf(slowArcs[hit.slowIndex]),fastStretch:stretchOf(reflectedArcs[hit.fastIndex]),pattern:nativePattern(slowKind,fastKind),
      connected:connection.length>1||Boolean(coincident),connection})
  }
  orderedFirst(hits)
  return {status:hits.length?'constructed':'no-intersection',construction,slowArcs,reflectedArcs,hits}
}

/**
 * Crossings of the reflected fast wave with the slow arcs that follow a sonic
 * shock: the nonlocal fan, composite and shock. Only refined hits with
 * increasing speeds are kept; `slowIndex` refers to `sonicArcs`.
 */
export function sonicContinuationHits(sonicArcs,reflectedArcs,p){
  return sampledIntermediateIntersections(sonicArcs.map(arc=>arc.points),reflectedArcs.map(arc=>arc.points),p)
    .map(hit=>hit.refined?hit:refineNativeHit(hit,sonicArcs[hit.slowIndex],reflectedArcs[hit.fastIndex],p))
    .filter(hit=>hit&&speedsAtMiddle(hit,p).ordered)
    .map(hit=>({...hit,slowBranch:sonicArcs[hit.slowIndex].kind}))
}

/** Hits whose wave speeds increase through U_M come first: only they solve the problem. */
export const orderedHitsFirst=(hits,p)=>hits.map(hit=>({hit,ordered:speedsAtMiddle(hit,p).ordered}))
  .sort((a,b)=>Number(b.ordered)-Number(a.ordered)).map(({hit})=>hit)

/** The arc of a hit read from U_M, for the scene: no other arc leads to it. */
const stretchOf=arc=>/^middle/.test(arc?.kind)?[arc.points.map(({tau,Y,zc})=>({tau,Y:Y??0,zc}))]:null

const neighbouringCells=[-3,-2,-1,0,1,2,3].flatMap(i=>[-3,-2,-1,0,1,2,3].map(j=>[i,j]))
  .sort((a,b)=>Math.abs(a[0])+Math.abs(a[1])-Math.abs(b[0])-Math.abs(b[1]))

/**
 * Newton correction of a sampled hit on the exact arcs: a shock is evaluated
 * on its fixed-state fibre, a fan by the characteristic interpolant. Both
 * curves are compared in the common right projection π₊, so the corrected
 * point satisfies π₊(slow point) = π₊(reflected fast point) in W.
 */
function refineNativeHit(hit,slowArc,fastArc,p){
  if(!slowArc||!fastArc)return null
  const slow=nativeArcEvaluator(slowArc,'slow',p),fast=nativeArcEvaluator(fastArc,'fast',p)
  if(!slow||!fast)return null
  const a={points:slowArc.points},b={points:fastArc.points}
  const evaluate=(curve,index)=>curve===a?slow(index):fast(index)
  const refine=(aIndex,bIndex)=>refineWaveIntersection(a,b,{aIndex,bIndex},evaluate,{maxIterations:24,junctionTolerance:1e-11})
  let result=refine(hit.slowSampleIndex,hit.fastSampleIndex)
  // The corrector stays in the cell where the chords cross. Between coarse
  // samples the exact arcs may cross in a neighbouring one.
  if(!result)for(const [i,j] of neighbouringCells){
    const aIndex=Math.floor(hit.slowSampleIndex)+i+.5,bIndex=Math.floor(hit.fastSampleIndex)+j+.5
    if(aIndex<0||bIndex<0||aIndex>a.points.length-1||bIndex>b.points.length-1)continue
    result=refine(aIndex,bIndex)
    if(result)break
  }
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
      if(!point)return null
      // The characteristic lift of the state itself; the chord between two
      // samples is only its approximation.
      const lift=stateFibreCharacteristicIntersections(point,p).find(q=>q.shared&&q.chart==='z'&&q.branch===family)
      return {point,index,position:lift?[lift.tau,0,lift.zc]:[along(i,t,'tau'),0,along(i,t,'zc')]}
    }
  }
  if(/composite/.test(arc.kind)&&points.every(q=>q.source)){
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

const letter={'local-shock':'S','nonlocal-shock':'S','middle-shock':'S','middle-composite':'K',rarefaction:'R',composite:'K'}

/** Two-letter pattern read from the arcs carrying the hit, slow first. */
function nativePattern(slowKind,fastKind){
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
      slowStretch:hit.slowStretch??null,fastStretch:hit.fastStretch??null,
      connected:Boolean(hit.connected),refined:Boolean(hit.refined)}}
}
