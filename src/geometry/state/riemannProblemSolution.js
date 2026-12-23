import {annotatedConstructionRarefactions} from '../../math/solution/stateConstructionSampling.js'
import {stateShockBranches} from '../../math/solution/stateShockBranches.js'
import {stateConstructionSearch} from '../../math/solution/stateConstructionSearch.js'
import {hugoniotComponentDetached} from '../../math/solution/forwardLiuOnFiniteFibre.js'
import {classifyWaveChain} from '../../math/solution/waveChainClassification.js'
import {assessWaveChain} from '../../math/solution/waveChainAssessment.js'
import {admissibilityModel,defaultAdmissibilityModel,selectRiemannSolutions} from '../../math/solution/admissibilityModel.js'
import {riemannProblemEntropy} from '../../math/entropy/problemEntropy.js'
import {candidateStateGeometry} from './candidateStateGeometry.js'
import {riemannHugoniotCurves} from './riemannHugoniot.js'
import {nativeRiemannConstruction,matchNativeMiddle} from './nativeRiemannConstruction.js'

/** SR chains whose fan speed decreases are incompatible under the chosen model. */
export function rejectedSRChains(profiles,p,modelId,entropy,classifications=srChainClassifications(profiles,p)){
  return [...classifications].flatMap(([candidate,classification])=>{
    const assessment=assessWaveChain(classification,modelId,{entropy,p})
    return assessment.status==='incompatible'?[{candidate,classification,assessment}]:[]
  })
}

export function srChainClassifications(profiles,p){
  return new Map(profiles.filter(candidate=>candidate.pattern==='SR')
    .map(candidate=>[candidate,classifyWaveChain(candidate,p,undefined,{validate:true})]))
}

/** KK chains with a shock on a detached Hugoniot component on both sides. */
export function rejectedKKChains(profiles,p){
  return profiles.flatMap(candidate=>{
    if(candidate.pattern!=='KK')return []
    const shocks=(candidate.segments??[]).flatMap((segment,index)=>
      segment.type==='shock'&&hugoniotComponentDetached(segment.from,segment.to,p)&&
        hugoniotComponentDetached(segment.to,segment.from,p)?[index+1]:[])
    return shocks.length?[{candidate,shocks}]:[]
  })
}

/**
 * State-space solution of one Riemann problem, the same pipeline as the
 * Estados workspace: construction search, the SR/KK rejections, per-chain
 * classification, assessment under the selected model and selection.
 */
export function solveRiemannProblem(states,p,{model=defaultAdmissibilityModel}={}){
  const modelId=admissibilityModel(model).id
  if(!states?.left||!states?.right)return {model:modelId,candidates:[],statuses:[],selection:null}
  const branches=annotatedConstructionRarefactions(states,p)
  const shockBranches=stateShockBranches(states,p)
  const {allProfiles:reconstructed}=stateConstructionSearch(states,branches,riemannHugoniotCurves(states,p),p,true,0,shockBranches)
  const problemEntropy=modelId==='entropy'?riemannProblemEntropy(states,reconstructed,p):null
  const entropy=problemEntropy?.status==='convex-on-box'?problemEntropy:null
  const sr=srChainClassifications(reconstructed,p)
  const rejected=new Set([...rejectedSRChains(reconstructed,p,modelId,entropy,sr),...rejectedKKChains(reconstructed,p)]
    .map(item=>item.candidate))
  const candidates=reconstructed.filter(candidate=>!rejected.has(candidate))
  const classifications=candidates.map(candidate=>sr.get(candidate)??classifyWaveChain(candidate,p,candidateStateGeometry(candidate,p)))
  const assessments=classifications.map(classification=>assessWaveChain(classification,modelId,{entropy,p}))
  const selection=selectRiemannSolutions(candidates,assessments)
  return {model:modelId,candidates,statuses:assessments.map(assessment=>assessment?.status??null),selection}
}

const middleOf=candidate=>candidate?.kind==='two-shock'||candidate?.kind==='transitional-chain'
  ?(candidate.states?.length===3?candidate.states[1]:null):candidate?.middle??null

/**
 * Pair each intrinsic hit with the state-space chains sharing its
 * intermediate state. Chains with more than two waves have no pair here.
 */
export function compareNativeWithCandidates(construction,candidates,{tolerance=1e-6}={}){
  const hits=(construction?.hits??[]).map(hit=>({...hit,candidates:[]}))
  const chains=(candidates??[]).map((candidate,index)=>{
    const middle=middleOf(candidate)
    if(!middle)return {index,pattern:candidate.pattern??candidate.kind,status:'not-two-wave'}
    const match=matchNativeMiddle({hits},middle,{tolerance})
    if(!match?.matched)return {index,pattern:candidate.pattern??candidate.kind,status:'unmatched',distance:match?.distance??null}
    match.hit.candidates.push(index)
    return {index,pattern:candidate.pattern??candidate.kind,status:'matched',hit:hits.indexOf(match.hit)}
  })
  return {hits,chains}
}

/** Intrinsic construction with arcs kept compact for transfer from a worker. */
export function nativeRiemannSummary(states,p){
  const construction=nativeRiemannConstruction(states,p)
  return {status:construction.status,construction:construction.construction,
    hits:construction.hits.map(({middle,position,slowPosition,pattern,slowKind,fastKind,slowStretch,fastStretch,connected,refined,ordered,speeds})=>
      ({middle,position,slowPosition,pattern,slowKind,fastKind,slowStretch,fastStretch,connected,refined:Boolean(refined),ordered,speeds}))}
}
