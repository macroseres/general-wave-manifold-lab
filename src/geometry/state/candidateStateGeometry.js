import {directShockDiagnostic} from '../../math/solution/directShockDiagnostic.js'
import {traceSeededForwardHugoniot} from '../../math/solution/seededForwardHugoniot.js'
import {attachForwardSonicEndpoint} from '../../math/solution/seededContactEndpoint.js'
import {candidateSegments} from '../../math/solution/candidateSegments.js'

// candidateSegments is a pure data adapter; it lives in the math layer so that
// math modules do not import from geometry. Re-exported for existing callers.
export {candidateSegments}

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

/** Independent state-space shock layer. No projected manifold curve is used.
 * Endpoint exchange reuses RH geometry only, never reverses an entropy test.
 */
export function stateShockArc(segment,p,{reverse:requiredReverse}={}){
  if(!valid(segment?.from)||!valid(segment?.to))return {status:'invalid-endpoints',points:[]}
  const rh=directShockDiagnostic(segment.from,segment.to,p)
  if(!rh.rankineHugoniot)return {status:'rh-unverified',points:[],rh}
  // A smaller prediction step can stay on the component through high curvature.
  const directions=requiredReverse===undefined?[false,true]:[requiredReverse]
  for(const refinement of [1,2])for(const reverse of directions){
    const fixed=reverse?segment.to:segment.from,target=reverse?segment.from:segment.to
    const scale=1+Math.max(Math.hypot(...fixed),Math.hypot(...target))
    const amplitude=distance(fixed,target)/scale
    const step=Math.min(.01,amplitude/12)/refinement
    const traced=traceSeededForwardHugoniot(fixed,target,p,{family:segment.family,step,
      seedRadius:Math.min(.001,amplitude/40),targetTolerance:step*1.5,minStep:Math.min(1e-5,step/100),maxSteps:1200})
    if(!traced.arc)continue
    const attached=attachForwardSonicEndpoint(fixed,traced.arc,target,p,{maxGap:step*2,maxTransverse:step*.5})
    if(!attached.arc)continue
    const points=reverse?[...attached.arc].reverse():attached.arc
    return {status:'numerically-connected',points,rh,reverse,family:segment.family,
      qualification:'Continuação RH amostrada; sem certificação global de ramo, Liu ou entropia.'}
  }
  return {status:'continuation-inconclusive',points:[],rh}
}

export function candidateStateGeometry(candidate,p){
  const segments=candidateSegments(candidate).map((segment,index)=>({...segment,index,
    arc:segment.type==='shock'?segment.arc??stateShockArc(segment,p,{reverse:candidate.kind==='two-shock'&&index===1?true:undefined}):null,
    rh:segment.type==='rarefaction'?null:directShockDiagnostic(segment.from,segment.to,p)}))
  const points=segments.flatMap(s=>s.type==='shock'?s.arc.points.length?s.arc.points:[s.from,s.to]:s.states??[s.from,s.to]).filter(valid)
  const junctions=candidate?.blocks?.filter(b=>b.type==='K').map(b=>b.sonicJunction)??[]
  // The constant solution has nothing to draw and nothing missing.
  // The constant solution is one state, which the wave group draws.
  const constant=candidate?.kind==='single-wave'&&!segments.length&&valid(candidate.left)?[...candidate.left]:null
  return {segments,points,junctions,constant,
    complete:(segments.length>0||candidate?.kind==='single-wave')&&segments.every(s=>s.type!=='shock'||s.arc.points.length>1)}
}
