import {nativeRiemannConstruction} from '../../src/geometry/state/nativeRiemannConstruction.js'
import {compareNativeWithCandidates,solveRiemannProblem} from '../../src/geometry/state/riemannProblemSolution.js'
import {waveState} from '../../src/math/manifold/waveState.js'
import {jacobian} from '../../src/math/flux/quadraticFlux.js'
import {zFromZc} from '../../src/math/charts/zChart.js'

function speeds(U,p){
  const [[a,b],[c,d]]=jacobian(U,p),half=(a+d)/2,discriminant=((a-d)/2)**2+b*c
  return discriminant<0?null:[half-Math.sqrt(discriminant),half+Math.sqrt(discriminant)]
}
const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))/(1+Math.hypot(...b))

/**
 * Solve one Riemann problem on the wave manifold and in the state plane, and
 * list where either solution breaks the equations or the two disagree. Null
 * when a state lies in the elliptic region.
 */
export function riemannProblems(states,p){
  const {left,right}=states
  if(!speeds(left,p)||!speeds(right,p))return null
  const problems=[],add=(rule,detail={})=>problems.push({rule,...detail})
  const {hits}=nativeRiemannConstruction(states,p)
  const {candidates,statuses,selection}=solveRiemannProblem(states,p)
  const comparison=compareNativeWithCandidates({hits},candidates)
  for(const [index,hit] of hits.entries()){
    const detail={pattern:hit.pattern,middle:hit.middle}
    const slow=hit.slowPosition&&waveState(hit.slowPosition[0],hit.slowPosition[1],zFromZc(hit.slowPosition[2]),p)
    const fast=waveState(hit.position[0],hit.position[1],zFromZc(hit.position[2]),p)
    if(!slow||gap(slow.Up,hit.middle)>1e-5)add('U_M is not on the slow wave',detail)
    if(gap(fast.Up,hit.middle)>1e-5)add('U_M is not on the fast wave',detail)
    if(/shock/.test(hit.slowKind)&&slow&&gap(slow.Um,left)>1e-5)add('the slow shock does not start at U_L',detail)
    if(/shock/.test(hit.fastKind)&&gap(fast.Um,right)>1e-5)add('the fast shock does not end at U_R',detail)
    if(!hit.refined)add('U_M is only sampled, not refined',detail)
    const own=speeds(hit.middle,p)
    if(!own){add('U_M is in the elliptic region',detail);continue}
    const first=hit.slowKind==='rarefaction'?own[0]:slow?.s,second=hit.fastKind==='rarefaction'?own[1]:fast.s
    const ordered=first<=second+1e-5*(1+Math.abs(second))
    if(ordered!==hit.ordered)add('the order of the speeds is reported wrongly',detail)
    if(ordered&&!comparison.hits[index].candidates.length)add('Variedade solution missing in Estados',detail)
  }
  for(const {index,status} of comparison.chains)if(status==='unmatched'&&statuses[index]==='validated')
    add('Estados solution missing in Variedade',{pattern:candidates[index].pattern,middle:candidates[index].middle??candidates[index].states?.[1]})
  if(statuses.filter(status=>status==='validated').length>1)add('more than one validated solution')
  if(hits.some((hit,i)=>i&&hit.ordered&&!hits[i-1].ordered))add('a hit that is not a solution comes first')
  return {problems,hits,candidates,selection:selection?.status??null}
}
