import {riemannMonotoneRarefactions} from '../rarefaction/monotoneBranches.js'
import {genuineNonlinearityEvents} from '../rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../rarefaction/sonicContactDiagnostic.js'

// Half the previous trace step; preserve the search extent and its finite budget.
// This improves local junction reconstruction without changing acceptance criteria.
export const stateConstructionSampling={step:.02,maxSteps:640,maxLength:12}
export const constructionRarefactionBranches=(states,p)=>riemannMonotoneRarefactions(states,p,stateConstructionSampling)

export const annotatedConstructionRarefactions = (states, p) => constructionRarefactionBranches(states, p)
  .map(branch => annotateGenuineNonlinearityContact(
    refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch, p), p), p))
