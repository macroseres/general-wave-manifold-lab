import {mkdirSync,writeFileSync} from 'node:fs'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {chainExamples} from '../src/experiment/chainExamples.js'
import {caseIvChainExamples} from '../src/experiment/caseIvChainExamples.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../src/math/rarefaction/sonicContactDiagnostic.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {constantContactDirections,localAxisContactDirections} from '../src/math/solution/contactChainCandidates.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'

const p=oldWavePreset({B1:8,B2:.2}),started=Date.now()
const targets=['SS','SR','RS','RR','RC','SC','CR','CS','CC','KR','CK','KC']
let seed=19112026
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
const record={parameters:{B1:8,B2:.2},initialSeed:seed,targets,tested:0,found:{},geometryRejected:{},
  contactModels:constantContactDirections(p),axisContactCoefficients:{a20:p.a20,b20:p.b20,a02:p.a02,b02:p.b02},
  qualification:'Bounded numerical candidates; no entropy certification or exhaustiveness.',complete:false}
mkdirSync('.cache',{recursive:true})
const save=()=>writeFileSync('.cache/case-iv-remaining-search.json',JSON.stringify({...record,seed,seconds:(Date.now()-started)/1000},null,2))
function attempt(states){
  const branches=constructionRarefactionBranches(states,p).map(branch=>
    annotateGenuineNonlinearityContact(refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch,p),p),p))
  const result=stateConstructionSearch(states,branches,{left:[],right:[]},p,true)
  record.tested++
  for(const candidate of result.allProfiles){
    if(!targets.includes(candidate.pattern)||record.found[candidate.pattern])continue
    if(!candidateStateGeometry(candidate,p).complete){
      record.geometryRejected[candidate.pattern]=(record.geometryRejected[candidate.pattern]??0)+1;continue
    }
    record.found[candidate.pattern]={pattern:candidate.pattern,states,middle:candidate.middle,entropyCertified:false}
    console.log('FOUND',candidate.pattern,JSON.stringify(states));save()
  }
  if(record.tested%50===0){save();console.log(JSON.stringify({tested:record.tested,found:Object.keys(record.found),seconds:(Date.now()-started)/1000}))}
}
// Re-evaluate every generic example with the fixed IV flux, then nearby states.
const anchors=[...chainExamples,...caseIvChainExamples.filter(q=>['RK','SK','KS'].includes(q.pattern))].map(q=>q.states)
for(const states of anchors)attempt(states)
for(let i=0;i<600;i++){
  const q=anchors[i%anchors.length],scale=i<200?.08:i<400?.35:1
  const perturb=U=>U.map(v=>v+(random()-.5)*2*scale)
  attempt({left:perturb(q.left),right:perturb(q.right)})
}
// Broad and local Riemann problems, across increasingly large boxes.
for(const scale of [1,3,8])for(let i=0;i<400;i++){
  const state=()=>[(random()-.5)*2*scale,(random()-.5)*2*scale]
  const left=state(),right=i%2?state():left.map(v=>v+(random()-.5)*.4*scale)
  attempt({left,right})
}
record.localContactModelsAtOrigin=localAxisContactDirections([0,0],p)
record.complete=true;save()
console.log(JSON.stringify({...record,found:Object.keys(record.found)}))
