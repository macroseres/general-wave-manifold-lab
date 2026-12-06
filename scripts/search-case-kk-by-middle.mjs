import {mkdirSync,writeFileSync} from 'node:fs'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {forwardSonicIntersections} from '../src/geometry/state/forwardSonicIntersections.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {sonicShockAdmissibility} from '../src/math/solution/sonicShockAdmissibility.js'
import {traceStateRarefaction} from '../src/math/rarefaction/stateIntegralCurves.js'
import {monotoneRarefactionSegment} from '../src/math/rarefaction/monotoneBranches.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../src/math/rarefaction/sonicContactDiagnostic.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'

const [caseId='iia',mode]=process.argv.slice(2)
const preset=schaefferShearerExamples.find(example=>example.id===caseId)
if(!preset)throw new Error('Unknown Schaeffer–Shearer preset')
if(mode!==undefined&&mode!=='--expanded')throw new Error('Expected --expanded or no search option')
const expanded=mode==='--expanded'
const {coefficients:p,B1,B2}=preset
const regions=[
  {center:[0,0],radii:[.25,.25]},
  {center:[0,-1],radii:[.5,.5]},
  {center:[0,0],radii:[2,2]},
  {center:[0,0],radii:[8,6]},
  {center:[0,0],radii:[24,16]},
]
const divisions=160
const seed=27112026
let randomState=seed
const random=()=>((randomState=(1664525*randomState+1013904223)>>>0)/4294967296)
const randomRadii=[[2,2],[8,6],[24,16],[64,48],[256,192]]
const report={caseId,B1,B2,regions,divisions,middles:0,bothShocks:0,orderedPairs:0,testedStates:0,
  bestGap:null,found:null,complete:false,
  expansion:expanded?{seed,randomRadii,randomPerRegion:100000,stripSamples:120000,localSamples:60000}:null}
mkdirSync('.cache',{recursive:true})
const save=()=>writeFileSync(`.cache/case-${caseId}-kk-middle${expanded?'-expanded':''}.json`,JSON.stringify(report,null,2))

function fanEndpoints(junction,family,side){
  return [-1,1].flatMap(sign=>{
    const trace=traceStateRarefaction(junction,p,family,sign,{step:.02,maxSteps:24,maxLength:.6})
    const {points}=monotoneRarefactionSegment({...trace,family,side},p)
    return [2,5,10].map(index=>points[index]).filter(Boolean)
  })
}
function verify(states){
  report.testedStates++
  const branches=constructionRarefactionBranches(states,p).map(branch=>
    annotateGenuineNonlinearityContact(refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch,p),p),p))
  return stateConstructionSearch(states,branches,{left:[],right:[]},p,true).allProfiles
    .find(candidate=>candidate.pattern==='KK'&&candidateStateGeometry(candidate,p).complete)
}
function searchMiddle(middle){
  report.middles++
  const slow=[],fast=[]
  for(const {Y,z} of forwardSonicIntersections(middle,p,'plus').points){
    const junction=[middle[0]+Y*z,middle[1]+Y]
    const left=sonicShockAdmissibility(junction,middle,p,'slow','minus')
    const right=sonicShockAdmissibility(middle,junction,p,'fast','plus')
    if(left.passes)slow.push({junction,speed:left.speed})
    if(right.passes)fast.push({junction,speed:right.speed})
  }
  if(slow.length&&fast.length)report.bothShocks++
  for(const a of slow)for(const b of fast){
    const gap=b.speed-a.speed
    const normalizedGap=gap/(1+Math.abs(a.speed)+Math.abs(b.speed))
    if(!report.bestGap||normalizedGap>report.bestGap.normalizedGap){
      report.bestGap={middle,gap,normalizedGap,slowSpeed:a.speed,fastSpeed:b.speed}
    }
    if(!(b.speed-a.speed>1e-7*(1+Math.abs(a.speed))))continue
    report.orderedPairs++
    // Trace from each sonic junction toward the corresponding exterior state.
    for(const left of fanEndpoints(a.junction,'slow','right')){
      for(const right of fanEndpoints(b.junction,'fast','left')){
        const states={left,right}
        const candidate=verify(states)
        if(candidate)return {states,middle:candidate.middle,entropyCertified:false}
      }
    }
  }
  return null
}

function search(){
  for(const {center,radii} of regions){
    for(let i=0;i<=divisions;i++)for(let j=0;j<=divisions;j++){
      const middle=[i,j].map((index,axis)=>center[axis]+radii[axis]*(2*index/divisions-1))
      const result=searchMiddle(middle)
      if(result)return result
    }
    save()
  }
  if(!expanded)return null
  for(const radii of randomRadii){
    for(let i=0;i<report.expansion.randomPerRegion;i++){
      const result=searchMiddle(radii.map(radius=>(2*random()-1)*radius))
      if(result)return result
    }
    save()
  }
  // Probe both sides of v=0 and v=-1 at several distances from the lines.
  for(let i=0;i<report.expansion.stripSamples;i++){
    const radius=[2,8,24,64,256][i%5]
    const v=Math.floor(i/5)%2===0?0:-1
    const offset=10**(-1-Math.floor(i/10)%8)
    const result=searchMiddle([(2*random()-1)*radius,v+(2*random()-1)*offset])
    if(result)return result
  }
  save()
  for(let i=0;i<report.expansion.localSamples&&report.bestGap;i++){
    const center=report.bestGap.middle
    const radius=[1,.1,.01,.001,.0001][i%5]
    const result=searchMiddle(center.map(value=>value+(2*random()-1)*radius))
    if(result)return result
  }
  return null
}

report.found=search()
report.complete=true
save()
console.log(JSON.stringify(report))
