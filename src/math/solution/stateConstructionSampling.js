import {riemannMonotoneRarefactions} from '../rarefaction/monotoneBranches.js'
import {genuineNonlinearityEvents} from '../rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../rarefaction/sonicContactDiagnostic.js'

// Half the previous trace step; preserve the search extent and its finite budget.
// This improves local junction reconstruction without changing acceptance criteria.
export const stateConstructionSampling={step:.02,maxSteps:640,maxLength:12}

/** The sampling above, rescaled when the data are much smaller than unit size.
 * Scaling U by c maps a quadratic flux to another quadratic flux with the
 * same speeds, so the construction must not depend on c. Between 0.1 and 10
 * the fixed sampling is kept (the tuned examples live there). Below, step and
 * length are those of a unit-size problem scaled down (step = 2% of the size),
 * with the same step budget. Large problems keep the fixed sampling: scaling
 * it up shifts the current-flux examples with large coefficients.
 */
export function scaledConstructionSampling(states){
  const points=[states?.left,states?.right].filter(q=>Array.isArray(q)&&q.every(Number.isFinite))
  const size=Math.max(0,...points.map(q=>Math.hypot(...q)),
    points.length===2?Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]):0)
  const factor=!(size>0)?1:size<.1?size:1
  return factor===1?stateConstructionSampling:{...stateConstructionSampling,
    step:stateConstructionSampling.step*factor,maxLength:stateConstructionSampling.maxLength*factor,factor}
}
export const constructionRarefactionBranches=(states,p)=>riemannMonotoneRarefactions(states,p,scaledConstructionSampling(states))

export const annotatedConstructionRarefactions = (states, p) => constructionRarefactionBranches(states, p)
  .map(branch => annotateGenuineNonlinearityContact(
    refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch, p), p), p))
