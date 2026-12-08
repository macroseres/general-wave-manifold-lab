import {candidateContactTraces,candidateShockTraces} from './riemannCandidatePhysical.js'
import {evaluateSelfSimilarCandidate} from '../../math/solution/riemannSelfSimilarCandidate.js'

/** Shocks and contacts of a chain, ordered by speed. */
export function candidateJumpTraces(candidate){
  return candidate?[...candidateShockTraces(candidate),...candidateContactTraces(candidate)].sort((a,b)=>a.speed-b.speed):[]
}

/**
 * State of a self-similar chain at ξ=x/t (Plohr, §6). Within `toleranceXi` of a
 * shock or contact the cursor snaps to it and reports both of its states.
 */
export function similarityStateAtXi(candidate,xi,toleranceXi=0,traces=candidateJumpTraces(candidate)){
  if(!candidate||!Number.isFinite(xi))return null
  let nearest=null
  let distance=Math.max(0,toleranceXi)
  for(const trace of traces){
    const gap=Math.abs(trace.speed-xi)
    if(gap<=distance){nearest=trace;distance=gap}
  }
  if(nearest){
    const coincident=traces.filter(trace=>trace.speed===nearest.speed)
    return {xi:nearest.speed,jump:true,left:coincident[0].left,right:coincident.at(-1).right}
  }
  const state=evaluateSelfSimilarCandidate(candidate,xi)
  return state?.every(Number.isFinite)?{xi,state}:null
}
