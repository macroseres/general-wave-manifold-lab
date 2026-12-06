import {mkdirSync,writeFileSync} from 'node:fs'
import {caseIvChainExamples} from '../src/experiment/caseIvChainExamples.js'
import {caseIToIIIChainExamples} from '../src/experiment/caseIToIIIChainExamples.js'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {sampledCompositeCurves,searchCompositeBlockChains} from '../src/math/solution/compositeBlockChainCandidates.js'
import {intersectWavePolylines} from '../src/math/solution/mixedWaveChains.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../src/math/rarefaction/sonicContactDiagnostic.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'

const [caseId='iv',sampleCount='1200',mode='']=process.argv.slice(2)
const preset=schaefferShearerExamples.find(example=>example.id===caseId)
const samples=Number(sampleCount)
if(!preset||!Number.isSafeInteger(samples)||samples<1||!['','--near-kk'].includes(mode)){
  throw new Error('Usage: node scripts/search-case-iv-kk.mjs [preset id] [samples] [--near-kk]')
}
const {coefficients:p,B1,B2}=preset,started=Date.now()
const nearKk=mode==='--near-kk'
const examples=nearKk
  ?caseIToIIIChainExamples.filter(example=>example.id!==caseId).flatMap(example=>example.examples.filter(chain=>chain.pattern==='KK'))
  :caseId==='iv'?caseIvChainExamples:caseIToIIIChainExamples.find(example=>example.id===caseId).examples.filter(chain=>chain.pattern!=='KK')
const domains=[[-3,3,-2,2],[-6,6,-4,4],[-12,12,-8,8]]
if(caseId!=='iv')domains.push([-24,24,-16,16])
let seed=190711995
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
const record={caseId,parameters:{B1,B2},seed,samples,anchors:0,curvePairs:0,overlaps:0,intersections:0,
  refinedPairs:0,reasons:{},nearMisses:[],found:null,complete:false,
  domains:nearKk?[]:domains}
mkdirSync('.cache',{recursive:true})
const save=()=>writeFileSync(`.cache/case-${caseId}-kk-search${nearKk?'-near':''}.json`,JSON.stringify({...record,seconds:(Date.now()-started)/1000},null,2))
const bounds=points=>[Math.min(...points.map(q=>q[0])),Math.max(...points.map(q=>q[0])),Math.min(...points.map(q=>q[1])),Math.max(...points.map(q=>q[1]))]
const overlaps=(a,b)=>a[0]<=b[1]&&b[0]<=a[1]&&a[2]<=b[3]&&b[2]<=a[3]
const libraries={left:[],right:[]},seen=new Set()
function verify(a,b){
  record.curvePairs++
  if(!overlaps(a.bounds,b.bounds))return
  record.overlaps++
  if(!intersectWavePolylines(a.curve.points,b.curve.points).length)return
  record.intersections++
  const states={left:a.anchor,right:b.anchor},key=JSON.stringify(states)
  if(seen.has(key))return
  seen.add(key);record.refinedPairs++
  const result=searchCompositeBlockChains(states,[...a.branches,...b.branches],{left:[],right:[]},p)
  for(const q of result.report.attempts.filter(q=>q.pattern==='KK')){
    record.reasons[q.status]=(record.reasons[q.status]??0)+1
    if(q.status!=='no-sampled-intersection'&&record.nearMisses.length<30)record.nearMisses.push({states,...q})
  }
  const candidate=result.candidates.find(q=>q.pattern==='KK')
  if(!candidate)return
  const rare=constructionRarefactionBranches(states,p).map(branch=>
    annotateGenuineNonlinearityContact(refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch,p),p),p))
  const checked=stateConstructionSearch(states,rare,{left:[],right:[]},p,true).allProfiles.find(q=>q.pattern==='KK'&&candidateStateGeometry(q,p).complete)
  if(!checked){record.reasons['ui-default-not-reproduced']=(record.reasons['ui-default-not-reproduced']??0)+1;return}
  record.found={states,middle:checked.middle,segments:checked.segments,entropyCertified:false}
  save();console.log('FOUND KK',JSON.stringify(states))
}
function add(side,anchor){
  record.anchors++
  const branches=constructionRarefactionBranches({[side]:anchor},p).filter(q=>q.family===(side==='left'?'slow':'fast')&&q.points.length>1)
  for(const branch of branches)for(const curve of sampledCompositeCurves(branch,p)){
    const item={anchor,branches,curve,bounds:bounds(curve.points)}
    for(const other of libraries[side==='left'?'right':'left']){
      if(side==='left')verify(item,other);else verify(other,item)
      if(record.found)return
    }
    libraries[side].push(item)
  }
  if(record.anchors%100===0){save();console.log(JSON.stringify({anchors:record.anchors,curves:[libraries.left.length,libraries.right.length],pairs:record.curvePairs,hits:record.intersections,reasons:record.reasons,seconds:(Date.now()-started)/1000}))}
}
// First cross anchors already producing slow and fast composite blocks.
for(const q of examples){
  if(record.found)break
  add('left',q.states.left);add('right',q.states.right)
}
if(caseId!=='iv'||nearKk)for(let i=0;i<(nearKk?samples:480)&&!record.found;i++){
  const side=i%2===0?'left':'right'
  const example=examples[Math.floor(i/2)%examples.length]
  const radii=nearKk?[.015,.05,.15,.4,1,2]:[.03,.15,.6]
  const radius=radii[Math.floor(i/(2*examples.length))%radii.length]
  add(side,example.states[side].map(value=>value+(random()-.5)*2*radius))
}
for(const [u0,u1,v0,v1] of record.domains){
  for(let i=0;i<samples&&!record.found;i++){
    // Include strips near v=0 and v=-1, besides the full rectangle.
    const U=[u0+(u1-u0)*random(),i%3===0?(i%2===0?0:-1)+(random()-.5)*.5:v0+(v1-v0)*random()]
    add(i%2===0?'left':'right',U)
  }
  if(record.found)break
}
record.complete=true
save();console.log(JSON.stringify({...record,nearMisses:record.nearMisses.length,found:record.found?.states??null}))
