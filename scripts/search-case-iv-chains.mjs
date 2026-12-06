import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {stateShockBranches} from '../src/math/solution/stateShockBranches.js'
import {searchCompositeBlockChains} from '../src/math/solution/compositeBlockChainCandidates.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'

// Bounded and reproducible discovery. Acceptance uses the existing constructors.
const p=oldWavePreset({B1:8,B2:.2}),targets=['RK','SK','KS','KK']
const previous=process.argv.includes('--resume')?JSON.parse(readFileSync('.cache/case-iv-chain-search.json','utf8')):null
const found=previous?.found??{},reasons=previous?.reasons??{},started=Date.now()
let tested=previous?.tested??0,seed=previous?.seed??7141901
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
const branches=new Map()
const fans=(side,U)=>{
  const key=side+JSON.stringify(U)
  if(!branches.has(key))branches.set(key,constructionRarefactionBranches({[side]:U},p))
  const result=branches.get(key)
  if(branches.size>256)branches.delete(branches.keys().next().value)
  return result
}
mkdirSync('.cache',{recursive:true})
const save=()=>writeFileSync('.cache/case-iv-chain-search.json',JSON.stringify({
  parameters:{B1:8,B2:.2},tested,seed,seconds:(previous?.seconds??0)+(Date.now()-started)/1000,found,reasons,
  complete:false,qualification:'Bounded numerical candidates; Liu and entropy are not certified.',
},null,2))
function attempt(left,right){
  const states={left,right},rare=[...fans('left',left),...fans('right',right)]
  const shocks=stateShockBranches(states,p)
  const result=searchCompositeBlockChains(states,rare,shocks.curves,p)
  tested++
  for(const [key,count] of Object.entries(result.report.reasonCounts??{}))reasons[key]=(reasons[key]??0)+count
  for(const candidate of result.candidates){
    if(!targets.includes(candidate.pattern)||found[candidate.pattern])continue
    // Confirm that the actual default orchestration also exposes the example.
    const checked=stateConstructionSearch(states,rare,{left:[],right:[]},p,true,0,shocks)
      .allProfiles.find(q=>q.pattern===candidate.pattern)
    if(!checked)continue
    found[candidate.pattern]={states,pattern:candidate.pattern,middle:checked.middle,
      segments:checked.segments,entropyCertified:false}
    console.log('FOUND',candidate.pattern,JSON.stringify(states));save()
  }
  if(tested%100===0){save();console.log(JSON.stringify({tested,found:Object.keys(found),seconds:(Date.now()-started)/1000}))}
  return targets.every(pattern=>found[pattern])
}
const rkRight=[-1.0592763587750538,.1649896298949678]
for(let i=0;!previous&&i<900&&!targets.every(q=>found[q]);i++){
  const scale=i<300?.08:i<600?.25:.6
  const du=(random()-.5)*2*scale,dv=(random()-.5)*2*scale
  if(!found.RK)attempt([-1.165+du,-1.05+dv],rkRight)
  if(!found.SK)attempt([-.8+du,-1.05+dv],rkRight)
  if(!found.KS)attempt([.9776785705503095,-1.1634795636533988],[.9292035398230089+du,.9823008849557522+dv])
}
// Cross the slow-composite anchor with a grid of fast-composite anchors.
if(found.KS&&!found.KK){
  const left=found.KS.states.left
  for(let i=0;i<=40&&!found.KK;i++)for(let j=0;j<=40&&!found.KK;j++)
    attempt(left,[-1.5+3*i/40,-1.5+3*j/40])
}
for(let i=0;i<4000&&!targets.every(q=>found[q]);i++){
  const state=()=>[(random()-.5)*6,-1.7+random()*3.4]
  attempt(state(),state())
}
save()
console.log(JSON.stringify({tested,found:Object.keys(found),seconds:(Date.now()-started)/1000}))
