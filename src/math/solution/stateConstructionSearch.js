import {searchTwoShockCandidates} from './twoShockCandidates.js'
import {assessTwoShockCandidates} from './riemannWaveChains.js'
import {searchMixedWaveCandidates} from './mixedWaveChains.js'
import {assessMixedChainsWithLiu,assessTwoShockChainsWithLiu} from './mixedChainLiu.js'
import {twoShockSelfSimilarCandidate,mixedSelfSimilarCandidate} from './riemannSelfSimilarCandidate.js'
import {physicalChainEvidence} from './physicalChainEvidence.js'
import {candidateProvenance} from './riemannCandidateProvenance.js'
import {searchRarefactionPairs} from './rarefactionPairCandidates.js'
import {extendedToExtremum} from '../rarefaction/monotoneBranches.js'
import {searchContactChains} from './contactChainCandidates.js'
import {searchCompositeBlockChains} from './compositeBlockChainCandidates.js'
import {stateShockBranches} from './stateShockBranches.js'
import {groupRiemannCandidates} from './riemannCandidateGroups.js'
import {searchTransitionalChains} from '../viscous/transitionalChains.js'
import {searchSingleWaveCandidates} from './singleWaveCandidates.js'

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const pending=()=>({candidates:[],report:{status:'not-requested',complete:false}})

/** UI orchestration only: reuse the existing bounded constructors and evidence.
 * Keep failures local to each search; never upgrade numerical tests to entropy.
 */
export function stateConstructionSearch(states,branches,hugoniot,p,requested,revision=0,availableStateBranches=null,{transitional=true}={}){
  const reports=[]
  let stateBranches=null
  if(requested&&valid(states?.left)&&valid(states?.right)){
    try{
      stateBranches=availableStateBranches??stateShockBranches(states,p)
      hugoniot={left:[...(hugoniot?.left??[]),...stateBranches.curves.left],right:[...(hugoniot?.right??[]),...stateBranches.curves.right]}
    }catch(error){reports.push({patterns:'Continuação RH',status:'numerical-failure',count:0,reason:error.message})}
  }
  const run=(patterns,fn)=>{
    let result=pending()
    if(requested){
      if(!valid(states?.left)||!valid(states?.right))result={candidates:[],report:{status:'invalid-input',complete:false}}
      else try{result=fn()}catch(error){result={candidates:[],report:{status:'numerical-failure',complete:false,reason:error.message}}}
    }
    reports.push({patterns,...result.report,count:result.candidates.length})
    return result
  }
  // The two-shock search stops at its candidate limit. Examine the verified
  // shock branches first: when both fibre Hugoniot loci share a component
  // (for example u-v=10 in a decoupled flux), its many spurious crossings
  // would otherwise exhaust the limit before the admissible middle is reached.
  const ssHugoniot=stateBranches?{left:[...stateBranches.curves.left,...hugoniot.left.filter(q=>!stateBranches.curves.left.includes(q))],
    right:[...stateBranches.curves.right,...hugoniot.right.filter(q=>!stateBranches.curves.right.includes(q))]}:hugoniot
  const ss=run('SS',()=>searchTwoShockCandidates(states.left,states.right,ssHugoniot.left,ssHugoniot.right,p,{exact:true}))
  const shockCandidates=assessTwoShockChainsWithLiu(assessTwoShockCandidates(states?.left,states?.right,ss.candidates,p),states?.left,states?.right,p)
  const mixed=run('RS, SR',()=>searchMixedWaveCandidates(states,branches,hugoniot,p))
  const mixedCandidates=mixed.candidates
  const mixedLiuCandidates=assessMixedChainsWithLiu(mixedCandidates,states,p)
  const profileCandidates={twoShock:[],mixed:[]}
  // Profile reconstruction is part of its group's search, including numerical failures.
  for(const [key,sources] of [['twoShock',shockCandidates],['mixed',mixedLiuCandidates]]){
    const report=reports.find(r=>r.patterns===(key==='twoShock'?'SS':'RS, SR'))
    report.profileAssessments=[]
    for(const [index,source] of sources.entries()){
      const assessment={index,middle:source.middle,refinement:source.refinement?.status,
        chain:source.chainEvidence?.status,family:source.familyEvidence?.status??source.evidence?.status,
        firstShock:source.familyEvidence?.first?.status,secondShock:source.familyEvidence?.second?.status,
        speedGap:source.familyEvidence?.speedGap,fan:source.fanArc?.status}
      report.profileAssessments.push(assessment)
      if(key==='twoShock'&&!(source.refinement?.status==='refined-candidate'&&source.familyEvidence.status==='ordered-lax-endpoint-candidate')){
        assessment.profileStatus=source.refinement?.status!=='refined-candidate'?'unrefined-middle':source.familyEvidence.status
        continue
      }
      try{
        const profile=key==='twoShock'?twoShockSelfSimilarCandidate(states.left,source.middle,states.right,p):mixedSelfSimilarCandidate(states.left,states.right,source,branches,p)
        assessment.profileStatus=profile.status
        if(profile.status==='sampled-candidate')profileCandidates[key].push({...profile,
          pattern:profile.kind==='two-shock'?'SS':profile.kind==='rarefaction-shock'?'RS':'SR',
          evidence:physicalChainEvidence(profile,source),provenance:candidateProvenance(profile,source)})
        else (report.profileRejections??=[]).push(profile.status)
      }catch(error){assessment.profileStatus='numerical-failure';(report.profileRejections??=[]).push(error.message)}
    }
    if(key==='mixed'){
      const groups=groupRiemannCandidates(profileCandidates.mixed)
      profileCandidates.mixed=profileCandidates.mixed.filter((_,index)=>groups[index].groupMembers[0]===index)
    }
    report.selectable=profileCandidates[key].length
  }
  const rarefactionSearch=run('RR',()=>searchRarefactionPairs(states,Array.isArray(branches)?branches.map(extendedToExtremum):branches,p))
  const contactChains=run('RC, SC, CR, CS, CC',()=>searchContactChains(states,branches,hugoniot,p)).candidates
  const compositeChains=run('RK, SK, CK, KR, KS, KC, KK',()=>searchCompositeBlockChains(states,branches,hugoniot,p)).candidates
  // Chains with one transitional (saddle → saddle) shock, viscosity B = I.
  const transitionalChains=transitional?run('RTR, RTS, STR, STS',()=>searchTransitionalChains(states,p)).candidates:[]
  // Data joined by one wave: the two-wave searches reject a middle equal to a data state.
  const singleWaves=run('S, R',()=>searchSingleWaveCandidates(states,branches,p)).candidates
  const allProfiles=[...singleWaves,...profileCandidates.twoShock,...profileCandidates.mixed,...rarefactionSearch.candidates,...contactChains,...compositeChains,...transitionalChains]
  return {shockCandidates,mixedCandidates,mixedLiuCandidates,profileCandidates,rarefactionSearch,
    rarefactionPairs:rarefactionSearch.candidates,singleWaves,contactChains,compositeChains,transitionalChains,allProfiles,reports,stateBranches,revision}
}
