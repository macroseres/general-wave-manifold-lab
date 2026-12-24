import {referenceRiemannSolution} from './finiteVolumeReference.js'
import {viscousReferenceSolution} from './viscousReference.js'
import {evaluateSelfSimilarCandidate} from './riemannSelfSimilarCandidate.js'
import {candidateSegments} from './candidateSegments.js'

/**
 * Numerical references for the physical workspace.
 *
 * - viscous: U_t + F(U)_x = eps U_xx (B = I), resolved central scheme. Its
 *   eps -> 0 limit is the solution the viscous-profile criterion selects.
 * - rusanov: MUSCL/Rusanov finite volumes. Its limit follows the scheme's own
 *   numerical viscosity, which need not be B = I.
 *
 * Both profiles are sampled at t=1, so the cell centres are xi=x/t.
 */

const MAX_POINTS=2400

function thin(profile){
  const n=profile.xi.length,stride=Math.max(1,Math.ceil(n/MAX_POINTS))
  const xi=[],u=[],v=[]
  for(let i=0;i<n;i+=stride){xi.push(profile.xi[i]);u.push(profile.u[i]);v.push(profile.v[i])}
  if((n-1)%stride){xi.push(profile.xi[n-1]);u.push(profile.u[n-1]);v.push(profile.v[n-1])}
  return {xi,u,v}
}

const plain=U=>U.map(Number)

export function computePhysicalReference({kind,left,right,p,epsilon=null},{onProgress,shouldStop}={}){
  const result=kind==='viscous'?viscousReferenceSolution(left,right,p,{epsilon,onProgress,shouldStop}):
    kind==='rusanov'?referenceRiemannSolution(left,right,p):{status:'invalid-input',reason:'unknown reference'}
  if(result.status!=='computed')return {kind,status:result.status,reason:result.reason??null,ellipticCells:result.ellipticCells??0,left,right}
  const profile=thin(result.profile)
  return {kind,status:'computed',left:plain(left),right:plain(right),pattern:result.pattern,
    states:result.states.map(plain),
    waves:result.waves.map(w=>({letter:w.letter,type:w.type,family:w.family,lax:w.lax,jumpSpeed:w.jumpSpeed,speedRange:w.speedRange})),
    hyperbolicityLoss:result.hyperbolicityLoss??null,
    epsilon:result.epsilon??null,resolved:result.resolved??null,
    cells:result.profile.xi.length,dx:result.profile.dx,halfWidth:result.profile.halfWidth,
    resolution:result.resolution??null,profile}
}

/**
 * Mean distance between a reference profile and a self-similar candidate,
 * relative to |U_R-U_L|, over the xi window of the reference. Both carry
 * jumps, so the distance shrinks like the layer width, not pointwise.
 */
export function referenceDistance(reference,candidate){
  if(reference?.status!=='computed'||candidate?.status!=='sampled-candidate')return null
  const {xi,u,v}=reference.profile
  const scale=Math.max(Math.hypot(reference.right[0]-reference.left[0],reference.right[1]-reference.left[1]),1e-12)
  let total=0,count=0,max=0
  for(let i=0;i<xi.length;i++){
    const U=evaluateSelfSimilarCandidate(candidate,xi[i])
    if(!U?.every(Number.isFinite))continue
    const d=Math.hypot(U[0]-u[i],U[1]-v[i])/scale
    total+=d;count++;max=Math.max(max,d)
  }
  return count?{mean:total/count,max,samples:count}:null
}

/**
 * Largest distance, relative to |U_R-U_L|, from an interior plateau of the
 * reference to the nearest constant state of the candidate. Next to
 * a fan a plateau of the viscous profile is off by an amount that shrinks
 * with eps (below 1% in the examples measured); otherwise it settles on the
 * intermediate state. So this is the measure that tells apart chains whose
 * profiles differ less than the layer width.
 */
export function plateauMismatch(reference,candidate){
  if(reference?.status!=='computed'||candidate?.status!=='sampled-candidate')return null
  const plateaus=reference.states.slice(1,-1)
  if(!plateaus.length)return null
  const segments=candidateSegments(candidate)
  const constants=segments.length?segments.slice(0,-1).map(segment=>segment.to):(candidate.states??[candidate.middle]).slice(1,-1)
  // A single wave has no interior constant: a reference plateau is then
  // measured against the data states, so both ranking keys stay comparable.
  const valid=(candidate.kind==='single-wave'?[candidate.left,candidate.right]:constants).filter(U=>U?.every(Number.isFinite))
  if(!valid.length)return null
  const scale=Math.max(Math.hypot(reference.right[0]-reference.left[0],reference.right[1]-reference.left[1]),1e-12)
  return Math.max(...plateaus.map(P=>Math.min(...valid.map(C=>Math.hypot(P[0]-C[0],P[1]-C[1])/scale))))
}

/**
 * Candidate closest to the reference: smallest plateau mismatch, then the
 * smallest mean profile distance. `margin` is runner-up over best.
 */
export function nearestCandidate(reference,candidates){
  const rows=candidates.map((candidate,index)=>({index,plateau:plateauMismatch(reference,candidate),
    profile:referenceDistance(reference,candidate)?.mean??null}))
  const key=row=>row.plateau??row.profile??Infinity
  const ranked=rows.filter(row=>Number.isFinite(key(row))).sort((a,b)=>key(a)-key(b))
  const best=ranked[0]??null
  return {index:best?.index??-1,rows,margin:ranked.length>1?key(ranked[1])/Math.max(key(best),1e-15):null}
}
