import {directShockDiagnostic} from '../../math/solution/directShockDiagnostic.js'
import {traceSeededForwardHugoniot} from '../../math/solution/seededForwardHugoniot.js'
import {attachForwardSonicEndpoint} from '../../math/solution/seededContactEndpoint.js'
import {candidateSegments} from '../../math/solution/candidateSegments.js'
import {stateCharacteristicDirection} from '../../math/rarefaction/stateIntegralCurves.js'

// candidateSegments is a pure data adapter; it lives in the math layer so that
// math modules do not import from geometry. Re-exported for existing callers.
export {candidateSegments}

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

/** Drawing path of a fan: between consecutive validated samples, a cubic
 * Hermite arc whose end tangents are the characteristic directions there, so
 * the drawn curve is tangent to the field at every sample and has no corners.
 * The samples themselves are unchanged and stay on the path.
 */
export function rarefactionDrawingPath(states,p,family,pieces=12){
  if(!Array.isArray(states)||states.length<2||!states.every(valid))return states
  const path=[[...states[0]]]
  for(let i=1;i<states.length;i++){
    const a=states[i-1],b=states[i],length=distance(a,b)
    const chord=[(b[0]-a[0])/length,(b[1]-a[1])/length]
    const tangent=U=>stateCharacteristicDirection(U,p,family,chord)?.direction
    const ta=length>0&&tangent(a),tb=length>0&&tangent(b)
    if(ta&&tb)for(let k=1;k<pieces;k++){
      const t=k/pieces,t2=t*t,t3=t2*t
      const h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2
      path.push([0,1].map(j=>h00*a[j]+h10*length*ta[j]+h01*b[j]+h11*length*tb[j]))
    }
    path.push([...b])
  }
  return path
}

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
    path:segment.type==='rarefaction'&&segment.states?rarefactionDrawingPath(segment.states,p,segment.family):null,
    rh:segment.type==='rarefaction'?null:directShockDiagnostic(segment.from,segment.to,p)}))
  const points=segments.flatMap(s=>s.type==='shock'?s.arc.points.length?s.arc.points:[s.from,s.to]:s.states??[s.from,s.to]).filter(valid)
  const junctions=candidate?.blocks?.filter(b=>b.type==='K').map(b=>b.sonicJunction)??[]
  // The constant solution has nothing to draw and nothing missing.
  // The constant solution is one state, which the wave group draws.
  const constant=candidate?.kind==='single-wave'&&!segments.length&&valid(candidate.left)?[...candidate.left]:null
  return {segments,points,junctions,constant,
    complete:(segments.length>0||candidate?.kind==='single-wave')&&segments.every(s=>s.type!=='shock'||s.arc.points.length>1)}
}
