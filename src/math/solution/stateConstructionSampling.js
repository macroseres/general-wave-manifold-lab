import {riemannMonotoneRarefactions} from '../rarefaction/monotoneBranches.js'
import {genuineNonlinearityEvents} from '../rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../rarefaction/sonicContactDiagnostic.js'

// Half the previous trace step; preserve the search extent and its finite budget.
// This improves local junction reconstruction without changing acceptance criteria.
export const stateConstructionSampling={step:.02,maxSteps:640,maxLength:12}

/** Length unit of a Riemann problem, from the size of its data (the largest
 * of |U_L|, |U_R| and |U_R−U_L|). Scaling U by c maps a quadratic flux to
 * another quadratic flux with the same speeds, so lengths that the
 * construction uses (sampling step, branch length, state tolerances) are
 * measured in this unit: the size itself below 0.1, and 1 above.
 * Large data keep the unit 1. Their waves are not long in general: the
 * current-flux examples with |B₂| up to 2000 have data of size up to 3500
 * and short waves, because the coefficients are large too. The size of the
 * data alone does not give the length of the waves there.
 */
export function constructionLengthScale(states){
  const points=[states?.left,states?.right].filter(q=>Array.isArray(q)&&q.every(Number.isFinite))
  const size=Math.max(0,...points.map(q=>Math.hypot(...q)),
    points.length===2?Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]):0)
  return size>0&&size<.1?size:1
}

/** The sampling above in the length unit of the problem: step and branch
 * length are multiplied by constructionLengthScale, with the same step
 * budget, so data much smaller than unit size are sampled like data of
 * size between 0.1 and 10.
 */
export function scaledConstructionSampling(states){
  const factor=constructionLengthScale(states)
  return factor===1?stateConstructionSampling:{...stateConstructionSampling,
    step:stateConstructionSampling.step*factor,maxLength:stateConstructionSampling.maxLength*factor,factor}
}
export const constructionRarefactionBranches=(states,p)=>riemannMonotoneRarefactions(states,p,scaledConstructionSampling(states))

export const annotatedConstructionRarefactions = (states, p) => constructionRarefactionBranches(states, p)
  .map(branch => annotateGenuineNonlinearityContact(
    refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch, p), p), p))
