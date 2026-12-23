/**
 * Geometry adapter for inverse images of a fixed state under pi_- and pi_+.
 * Mathematical fibre evaluation remains in src/math/state/fibers.js.
 */
import { zFromZc, zcFromZ } from '../../math/charts/zChart.js'
import { characteristicSpectrum } from '../../math/characteristic/spectrum.js'
import { waveState } from '../../math/manifold/waveState.js'
import { characteristicLifts, stateFiberPoint, stateFiberPointReciprocal } from '../../math/state/fibers.js'
import { fibreDenominatorPolynomial } from '../../math/state/fibreAnalysis.js'
import { cubicRealRoots } from '../../math/numerics/polynomialRoots.js'
import { jacobian } from '../../math/flux/quadraticFlux.js'
import { regularFibreInterval } from '../../math/solution/forwardLiuOnFiniteFibre.js'
import { boundedPolynomialRoots } from './forwardSonicIntersections.js'
import {trimShockAtLift} from './seededNonlocalShock.js'
import {piecesFromFrame} from './waveThroughInfinity.js'
import {frameAnglesFrom,rotatedFrame} from '../../math/charts/rotatedFrame.js'

const finite = Number.isFinite
const singularDirections=p=>cubicRealRoots(...fibreDenominatorPolynomial(p)).filter(finite)

function sampleFibrePieces(a,b,n,poles,evaluate,maxCoordinate){
  const pieces=[]
  let current=[]
  const flush=()=>{if(current.length>1)pieces.push(current);current=[]}
  let previous=a
  for(let i=0;i<n;i++){
    const x=a+(b-a)*i/(n-1)
    // A pole between samples splits the curve even when both samples are finite.
    if(i>0&&poles.some(pole=>pole>=previous&&pole<=x))flush()
    previous=x
    const q=evaluate(x)
    if(!q||![q.tau,q.Y,q.zc].every(finite)||Math.abs(q.tau)>maxCoordinate||Math.abs(q.Y)>maxCoordinate){
      flush()
      continue
    }
    current.push(q)
  }
  flush()
  return pieces
}

/** Sample the descending prefix in each direction from a finite lift. */
export function decreasingForwardShockArcs(U, seed, p) {
  return monotoneShockArcs(U,seed,p,"minus",-1)
}

/** Start of the native nonlocal shock, connected to the slow characteristic
 * on the regular fixed-left fibre. The sonic report supplies its Q index. */
export function forwardArcToNonlocalStart(U,seed,nonlocal,sonicPoints,p){
  const end=nonlocal?.points[0]
  if(!U||!seed||!end||!sonicPoints?.length||Math.abs(seed.zc-end.zc)<1e-8)return null
  const sonic=sonicPoints.find(q=>Math.hypot(q.tau-end.tau,q.Y-end.Y,q.zc-end.zc)<1e-7)
  if(!sonic||!regularFibreInterval(zFromZc(seed.zc),zFromZc(end.zc),p))return null
  const points=Array.from({length:257},(_,i)=>{
    const zc=i===256?end.zc:seed.zc+(end.zc-seed.zc)*i/256
    const q=stateFiberPoint(U,zFromZc(zc),p,'minus')
    if(q.kind!=='regular')return null
    const point=i===0?{...seed,Y:0}:i===256?end:{...q,zc}
    if(Math.hypot(q.tau-point.tau,q.Y-point.Y)>1e-8)return null
    return {...point,speed:waveState(point.tau,point.Y,zFromZc(zc),p).s}
  })
  if(points.some(q=>!finite(q?.speed)))return null
  return {index:sonic.index,points,maximumSpeed:Math.max(...points.map(q=>q.speed))}
}

export function localSlowShockToMiddle(U,seed,position,p){
  if(!position)return null
  for(const points of decreasingForwardShockArcs(U,seed,p)){
    const arc={points,sourceState:U}
    const trimmed=trimShockAtLift(arc,position,p)
    if(trimmed!==arc&&trimmed.points.length>1)return trimmed.points
  }
  return null
}

/** Coefficients, in increasing degree, of N'D−ND' for the shock speed
 * s(z)=N(z)/D(z) along the fibres of a fixed state U: it has the sign of s'. */
function shockSpeedSlope(U,p){
  const [[A,B],[C,D]]=jacobian(U,p)
  const numerator=[B*p.b02-D*p.a02,A*p.b02+B*p.b11-C*p.a02-D*p.a11,
    A*p.b11+B*p.b20-C*p.a11-D*p.a20,A*p.b20-C*p.a20]
  const denominator=[-p.a02,p.b02-p.a11,p.b11-p.a20,p.b20]
  const slope=[0,0,0,0,0]
  numerator.forEach((n,i)=>denominator.forEach((d,j)=>{
    if(i!==j)slope[i+j-1]+=(i-j)*n*d
  }))
  return slope
}
const evaluatePolynomial=(coefficients,z)=>coefficients.reduceRight((sum,a)=>sum*z+a,0)

/** Extend the displayed SS shock along its descending forward fibre. */
export function extendSlowShock(U,seed,chainEndpoint,p){
  if(!chainEndpoint||!seed)return null
  const direction=Math.sign(chainEndpoint[2]-seed.zc)
  const points=decreasingForwardShockArcs(U,seed,p).find(arc=>Math.sign(arc[1].zc-seed.zc)===direction)
  if(!points)return null

  const slope=shockSpeedSlope(U,p),slopeAt=z=>evaluatePolynomial(slope,z)
  const roots=[...boundedPolynomialRoots(slope),
    ...boundedPolynomialRoots([...slope].reverse()).filter(Z=>Z!==0).map(Z=>1/Z)]
    .filter(Number.isFinite).sort((a,b)=>direction*(a-b))
  const startZ=zFromZc(seed.zc)
  const z=roots.find(root=>{
    if(direction*(root-startZ)<=0||!regularFibreInterval(startZ,root,p))return false
    const h=1e-6*(1+Math.abs(root))
    return slopeAt(root-h)<0&&slopeAt(root+h)>0
  })
  if(z===undefined)
    return direction*(points.at(-1).zc-chainEndpoint[2])>0?{points,minimum:null}:null
  const zc=zcFromZ(z),q=stateFiberPoint(U,z,p,'minus')
  if(q.kind!=='regular'||direction*(zc-chainEndpoint[2])<=0)return null
  const minimum={...q,zc,s:waveState(q.tau,q.Y,z,p).s}
  // The arc may already end on the minimum: keep only the samples before it.
  const prefix=points.filter(point=>direction*(point.zc-zc)<-1e-9)
  const last=prefix.at(-1)
  if(!last||Math.abs(last.zc-zc)>.002||!(minimum.s<last.s))return null
  return {points:[...prefix,minimum],minimum}
}

/** Trim only the descending branch that actually contains the sonic point. */
export function trimForwardShockAtSonicPoint(arcs,point) {
  if (!point) return null
  for (const arc of arcs) {
    const direction=Math.sign(arc.at(-1).zc-arc[0].zc)
    if (direction*(point.zc-arc[0].zc)<=0 || direction*(point.zc-arc.at(-1).zc)>1e-9) continue
    const prefix=arc.filter(sample=>direction*(point.zc-sample.zc)>1e-9)
    return [...prefix,point]
  }
  return null
}

/** End a sampled arc on the extremum of the speed, the sonic point, which lies
 * between its last but one sample and the first rejected one, at `beyond`. */
function endAtSpeedExtremum(points,beyond,slope,U,p,side,ascent){
  if(points.length<2)return
  const from=points.at(-2)
  const rises=zc=>ascent*evaluatePolynomial(slope,zFromZc(zc))>0
  let lo=from.zc,hi=beyond
  if(!rises(lo)||rises(hi))return
  for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(rises(mid))lo=mid;else hi=mid}
  const zc=(lo+hi)/2,end=stateFiberPoint(U,zFromZc(zc),p,side)
  if(end.kind!=='regular')return
  // Replace the last sample when it lies beyond the extremum or almost on it.
  const last=points.at(-1),direction=Math.sign(beyond-from.zc)
  if(direction*(zc-last.zc)<Math.abs(last.zc-from.zc)/4)points.pop()
  points.push({...end,zc,s:waveState(end.tau,end.Y,end.z,p).s})
}

export function monotoneShockArcs(U, seed, p, side, speedSign) {
  const arcs = shockArcsInChart(U, seed, p, side, speedSign)
  // With b20≠0 the fibre is regular at z=∞: an arc that reaches it goes on
  // from the other end of the chart, as another piece.
  if (!p.b20) return arcs
  return arcs.flatMap(points => {
    const end = points.at(-1), limit = shockChartLimit(seed) - 0.0011
    if (Math.abs(end.zc) < limit) return [points]
    for (const angle of frameAnglesFrom(seed.zc)) {
      const frame = rotatedFrame(p, angle), turned = frame.to({tau:seed.tau, Y:0, zc:seed.zc})
      if (!turned) continue
      const whole = shockArcsInChart(frame.stateTo(U), {...turned, Y:0}, frame.p, side, speedSign)
        .map(arc => piecesFromFrame(arc, frame))
        .find(pieces => pieces[0]?.length > 1 && (pieces[0][1].zc - seed.zc) * (end.zc - seed.zc) > 0)
      const beyond = whole?.slice(1).filter(piece => piece.length > 1).map(piece => piece.map(({tau, Y, zc, s}) => {
        const q = stateFiberPoint(U, zFromZc(zc), p, side)
        return q.kind === 'regular' ? {...q, zc, s} : {tau, Y, zc, s}
      }))
      if (beyond?.length) return [points, ...beyond]
    }
    return [points]
  })
}

// Near z=∞ (|zc|=1) the jump grows like a power of 1/(1-|zc|): the step
// shrinks with that distance, and a seed close to it gets a limit closer still.
const shockChartLimit = seed => Math.max(0.999, 1 - (1 - Math.abs(seed.zc)) / 30)

function shockArcsInChart(U, seed, p, side, speedSign) {
  if (!seed) return []
  const start = stateFiberPoint(U, zFromZc(seed.zc), p, side)
  if (start.kind !== 'regular') return []
  const {s} = waveState(seed.tau, 0, start.z, p)
  if (!finite(s)) return []
  const limit = shockChartLimit(seed)
  const slope = shockSpeedSlope(U, p)
  // The same shrinking step approaches a pole of the fibre, where the shock
  // leaves to infinity: a seed next to a pole still gets its arc.
  const poles = singularDirections(p).map(zcFromZ)
  return [-1, 1].flatMap(direction => {
    const ahead = poles.filter(pole => direction * (pole - seed.zc) > 0)
    // Close to the inflection the first step can jump over an extremum of the
    // speed: the speed must already move the right way next to the seed.
    if (!(speedSign * direction * evaluatePolynomial(slope, zFromZc(seed.zc + direction * 1e-7)) > 0)) return []
    const points = [{...start, tau:seed.tau, Y:0, zc:seed.zc, s}]
    let regular = 0, zc = seed.zc
    for (let i = 1; i <= 4000; i++) {
      const toPole = Math.min(...ahead.map(pole => Math.abs(pole - zc)))
      const margin = 0.1 * Math.min(1 - Math.abs(zc), toPole)
      zc = margin < 0.001 || regular < 0 ? zc + direction * Math.min(margin, 0.001)
        : seed.zc + direction * ++regular * 0.001
      if (margin < 0.001) regular = -1
      if (Math.abs(zc) >= limit) break
      // Close to the pole the arc is already far away: enough once it is drawn and searched.
      if (margin < 0.001 && toPole < 0.01 && Math.max(Math.abs(points.at(-1).tau), Math.abs(points.at(-1).Y)) > 1e3) break
      const z = zFromZc(zc)
      const next = stateFiberPoint(U, z, p, side)
      const previous = points.at(-1)
      if (next.kind !== 'regular' || next.denominator * previous.denominator <= 0 ||
          Math.max(Math.abs(next.tau), Math.abs(next.Y)) > 1e6) break
      const {s} = waveState(next.tau, next.Y, z, p)
      if (!finite(s)) break
      if (!(speedSign*(s-previous.s)>0)) {
        endAtSpeedExtremum(points, zc, slope, U, p, side, speedSign * direction)
        break
      }
      points.push({...next, zc, s})
    }
    return points.length > 1 ? [points] : []
  })
}

/** Convert a regular reciprocal-chart fibre point back to canonical display
 * coordinates.  This is a chart transition, not a second definition of the
 * fibre.  Z=0 is intentionally not assigned a finite zc: the visual
 * compactification has two boundary representatives while the reciprocal
 * chart is regular across Z=0. */
export function reciprocalFibrePointToDisplay(q) {
  if(q?.kind!=='regular'||!finite(q.Z)||q.Z===0) return null
  const z=1/q.Z
  return {tau:q.eta*q.Z*q.Z,Y:q.Upsilon*q.Z,z,zc:zcFromZ(z),Z:q.Z,eta:q.eta,Upsilon:q.Upsilon,side:q.side,chart:'Z'}
}

/** Sample the global fibre in the reciprocal chart near projective infinity.
 * The returned negative/positive pieces are deliberately separate in the
 * (tau,Y,zc) renderer.  Mathematically they are continued through Z=0 in
 * (eta,Upsilon,Z); drawing a chord from zc=-1 to +1 would be false geometry. */
export function stateFibreReciprocalGeometry(U,p,side,{n=401,ZLimit=.35,ZGap=1e-4,maxCoordinate=1e6}={}){
  if(!U||!finite(U[0])||!finite(U[1]))return {negative:[],positive:[],atInfinity:null}
  const poles=singularDirections(p).filter(z=>z!==0).map(z=>1/z)
  const sample=(a,b)=>sampleFibrePieces(a,b,n,poles,
    Z=>reciprocalFibrePointToDisplay(stateFiberPointReciprocal(U,Z,p,side)),maxCoordinate)
  const atInfinity=stateFiberPointReciprocal(U,0,p,side)
  return {negative:sample(-ZLimit,-ZGap),positive:sample(ZGap,ZLimit),atInfinity}
}

export function stateFibreGeometry(U, p, {
  n=1201,zcLimit=.995,maxCoordinate=1e6,reciprocalOptions,
}={}) {
  if(!U || !finite(U[0]) || !finite(U[1])) return {minus:[],plus:[],lifts:[]}
  const poles=singularDirections(p).map(zcFromZ)
  const sampleSide=side=>sampleFibrePieces(-zcLimit,zcLimit,n,poles,zc=>{
    const z=zFromZc(zc),q=stateFiberPoint(U,z,p,side)
    return q.kind==='regular'?{tau:q.tau,Y:q.Y,zc,z,side}:null
  },maxCoordinate)
  const lifts=stateFibreCharacteristicIntersections(U,p)
  // The reciprocal chart starts where the finite one stops (|zc| = zcLimit), so
  // no stretch of the fibre is sampled, drawn or picked twice.
  const recip=reciprocalOptions??{ZLimit:1/zFromZc(zcLimit)}
  const reciprocal={minus:stateFibreReciprocalGeometry(U,p,'minus',recip),plus:stateFibreReciprocalGeometry(U,p,'plus',recip)}
  return {minus:sampleSide('minus'),plus:sampleSide('plus'),reciprocal,lifts}
}

/** Exact characteristic intersections shared by the forward/backward fibres.
 * No display-window approximation is used here. */
export function stateFibreCharacteristicIntersections(U,p){
  if(!U||!finite(U[0])||!finite(U[1]))return []
  return characteristicLifts(U,p).map((lift,index)=>{
    if(lift.kind==='infinity')return {...lift,index,chart:'Z',shared:true}
    const minus=stateFiberPoint(U,lift.z,p,'minus'),plus=stateFiberPoint(U,lift.z,p,'plus')
    if(minus.kind!=='regular'||plus.kind!=='regular')return {...lift,index,chart:'z',shared:false}
    const spectrum=characteristicSpectrum(minus.tau,lift.z,p)
    return {...lift,index,chart:'z',tau:minus.tau,zc:zcFromZ(lift.z),branch:spectrum.branch,
      minusY:minus.Y,plusY:plus.Y,shared:Math.abs(minus.Y)<1e-8&&Math.abs(plus.Y)<1e-8&&Math.abs(minus.tau-plus.tau)<1e-10}
  })
}
