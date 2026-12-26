import {annotatedConstructionRarefactions} from '../../math/solution/stateConstructionSampling.js'
import {stateShockBranches} from '../../math/solution/stateShockBranches.js'
import {stateConstructionSearch} from '../../math/solution/stateConstructionSearch.js'
import {classifyWaveChain} from '../../math/solution/waveChainClassification.js'
import {assessWaveChain} from '../../math/solution/waveChainAssessment.js'
import {selectRiemannSolutions} from '../../math/solution/admissibilityModel.js'
import {candidateStateGeometry} from './candidateStateGeometry.js'
import {riemannHugoniotCurves} from './riemannHugoniot.js'
import {rejectedKKChains,solveRiemannProblem} from './riemannProblemSolution.js'

export const NO_SOLUTION='none',MULTIPLE_SOLUTIONS='multiple',UNDECIDED='undecided'

const labelOf=(candidates,selection)=>{
  if(selection.status==='multiple')return MULTIPLE_SOLUTIONS
  if(selection.selected!=null){const chain=candidates[selection.selected];return chain.pattern??chain.kind}
  return selection.status==='undecided'?UNDECIDED:NO_SOLUTION
}

/**
 * The chain that solves one Riemann problem, as the search of Estados gives
 * it, or why there is not exactly one. Under Lax and Liu the numerical tests
 * decide most chains; the interval proofs, which take most of the time of a
 * search, are run only for the chains those tests leave inconclusive.
 */
export function solutionLabel(states,p,model){
  if(model!=='liu'&&model!=='lax'){
    const {candidates,selection}=solveRiemannProblem(states,p,{model})
    return labelOf(candidates,selection)
  }
  const branches=annotatedConstructionRarefactions(states,p)
  // A transitional shock violates Lax, so these criteria never select one.
  const {allProfiles}=stateConstructionSearch(states,branches,riemannHugoniotCurves(states,p),p,true,0,
    stateShockBranches(states,p),{transitional:false})
  const rejected=new Set(rejectedKKChains(allProfiles,p).map(item=>item.candidate))
  const candidates=allProfiles.filter(candidate=>!rejected.has(candidate))
  const assessments=candidates.map(candidate=>{
    // The internal shock of a composite is read along its arc.
    const geometry=candidate.kind==='composite-chain'?candidateStateGeometry(candidate,p):undefined
    const assess=validate=>assessWaveChain(classifyWaveChain(candidate,p,geometry,{validate}),model,{p})
    const numerical=assess(false)
    return numerical.status==='inconclusive'?assess(true):numerical
  })
  return labelOf(candidates,selectRiemannSolutions(candidates,assessments))
}
