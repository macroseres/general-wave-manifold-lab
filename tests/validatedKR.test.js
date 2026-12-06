import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../src/math/numerics/outwardInterval.js'
import {validatedScalarFlow} from '../src/math/numerics/intervalTaylor.js'
import {validatedKR,validatedRK,validatedCompositeLiu} from '../src/math/solution/validatedKR.js'
import {chainExamples} from '../src/experiment/chainExamples.js'
import {k10ChainExamples} from '../src/experiment/k10ChainExamples.js'
import {currentFluxChainExamples} from '../src/experiment/currentFluxChainExamples.js'
import {annotatedConstructionRarefactions,constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {compositeBlockChainCandidates} from '../src/math/solution/compositeBlockChainCandidates.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {riemannCertificationReport} from '../src/math/solution/riemannCertificationReport.js'

test('outward arithmetic encloses cancellation, signs and division, and rejects poles',()=>{
  const small=2**-54
  assert.ok(I.add(I.interval(1),I.interval(small))[1]>1)
  assert.ok(I.add(I.interval(-1),I.interval(-small))[0]<-1)
  assert.ok(I.contains(I.mul([-2,3],[-4,5]),[-12,15]))
  assert.ok(I.contains(I.div([2,4],[-4,-2]),[-2,-.5]))
  assert.throws(()=>I.div([1,1],[-1,1]))
  assert.throws(()=>I.sqrt([-1,1]))
})

test('Taylor enclosure covers exact scalar flows forward and backward',()=>{
  for(const target of [-.1,.1]){
    const flow=validatedScalarFlow((A,t,y)=>y,0,1,target,{step:.01})
    assert.ok(I.contains(flow.value,I.interval(Math.exp(target))))
    assert.ok(flow.value[1]-flow.value[0]<1e-8)
  }
  const flow=validatedScalarFlow((A,t)=>A.mul(A.constant(2),t),0,0,.1)
  assert.ok(I.contains(flow.value,I.interval(.01)))
  assert.ok(I.contains(flow.sampleAt(.05),I.interval(.0025)))
})

const example=chainExamples.find(q=>q.pattern==='KR')
const p=example.coefficients
const candidate=compositeBlockChainCandidates(example.states,
  constructionRarefactionBranches(example.states,p),{left:[],right:[]},p).find(q=>q.pattern==='KR')

test('KR has a validated root, continuous fans, Liu and self-similar assembly',()=>{
  const proof=validatedKR(candidate,p)
  assert.equal(proof.status,'validated',proof.reason)
  assert.ok(proof.slow.minimumDelta>0)
  assert.ok(proof.fast.minimumDelta>0)
  assert.ok(proof.slow.minimumGrowth>0)
  assert.ok(proof.fast.minimumGrowth>0)
  assert.ok(proof.liu.factorUpperBound<0)
  assert.ok(proof.contraction<1)
  assert.ok(proof.minimumWaveGap>3)
  assert.ok(proof.middleStateError<1e-5)
  assert.ok(proof.maximumSampleError<1e-6)
  assert.equal(proof.selfSimilarAssembly,'validated')
  const classification=classifyWaveChain(candidate,p,candidateStateGeometry(candidate,p))
  assert.equal(classification.waves[1].admissibility.liu.status,'validated-liu')
  assert.equal(assessWaveChain(classification).status,'validated')
  assert.deepEqual(riemannCertificationReport(candidate,classification,p).pending,[])
})

test('a certificate is invalidated by altered data, junctions, waves or speeds',()=>{
  for(const change of [
    q=>{q.left[0]=1},
    q=>{q.segments[1].speed+=1},
    q=>{q.segments[1].from[0]+=.1},
    q=>{q.segments[0].states[3][0]+=.1},
    q=>{q.segments[1].sonicSide='plus'},
  ]){
    const altered=structuredClone(candidate)
    change(altered)
    assert.equal(validatedKR(altered,p).status,'unresolved')
  }
  const modified={...p,a20:p.a20+.2}
  assert.equal(validatedKR(candidate,modified).status,'unresolved')
  assert.equal(validatedKR(candidate,p).status,'validated')
})

test('the standard constructor certifies the reflected RK with backward Liu',()=>{
  const {states,coefficients}=chainExamples.find(example=>example.label==='RK refletida · Liu')
  const candidates=stateConstructionSearch(states,annotatedConstructionRarefactions(states,coefficients),
    riemannHugoniotCurves(states,coefficients),coefficients,true).allProfiles
  const rk=candidates.find(profile=>profile.pattern==='RK')
  assert.ok(rk)
  const geometry=candidateStateGeometry(rk,coefficients)
  assert.ok(geometry.complete)
  const classification=classifyWaveChain(rk,coefficients,geometry)
  const proof=classification.validation
  assert.equal(proof.status,'validated',proof.reason)
  assert.equal(proof.pattern,'RK')
  assert.equal(proof.liu.direction,'backward')
  assert.ok(proof.speed[1]<0)
  assert.ok(proof.minimumWaveGap>3)
  assert.ok(proof.slow.minimumGrowth>0&&proof.fast.minimumGrowth>0)
  assert.equal(classification.waves[1].admissibility.liu.status,'validated-liu')
  assert.equal(assessWaveChain(classification).status,'validated')
  assert.deepEqual(riemannCertificationReport(rk,classification,coefficients).pending,[])

  const altered=structuredClone(rk)
  altered.middle[0]+=.1
  assert.equal(validatedRK(altered,coefficients).status,'unresolved')
})

for(const [label,pattern,sonicIndex,ordinaryIndex,direction] of [
  ['KS · Liu','KS',1,2,'forward'],
  ['SK refletida · Liu','SK',1,0,'backward'],
]){
  test('the standard constructor certifies both shocks in '+pattern,()=>{
    const {states,coefficients:p}=chainExamples.find(example=>example.label===label)
    const result=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true)
    const candidate=result.allProfiles.find(profile=>profile.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const classification=classifyWaveChain(candidate,p,geometry)
    const proof=classification.validation
    assert.equal(proof?.status,'validated',proof?.reason)
    assert.equal(proof.pattern,pattern)
    assert.equal(proof.liuDirection,direction)
    assert.ok(proof.minimumWaveGap>2.77)
    if(pattern==='SK')assert.ok(proof.ordinaryForwardSpeed[1]<-3)
    for(const [index,lax] of [[sonicIndex,'validated-sonic-endpoints'],[ordinaryIndex,'validated-strict-lax']]){
      const wave=classification.waves[index]
      assert.equal(wave.admissibility.lax.status,lax)
      assert.equal(wave.admissibility.liu.status,'validated-liu')
      assert.deepEqual(wave.admissibility.liu.speedEnclosure,proof.shockSpeeds[index])
      const altered=structuredClone(candidate)
      altered.segments[index].speed+=.1
      assert.equal(validatedCompositeLiu(altered,p).status,'unresolved')
    }
    assert.equal(assessWaveChain(classification).status,'validated')
  })
}

for(const [label,pattern,contactIndex,direction,fan] of [
  ['KC · Liu','KC',2,'forward','slow'],
  ['CK refletida · Liu','CK',0,'backward','fast'],
]){
  test('the standard constructor certifies the contact and sonic wave in '+pattern,()=>{
    const {states,coefficients}=chainExamples.find(example=>example.label===label)
    const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,coefficients),
      riemannHugoniotCurves(states,coefficients),coefficients,true).allProfiles.find(profile=>profile.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,coefficients)
    assert.ok(geometry.complete)
    const classification=classifyWaveChain(candidate,coefficients,geometry)
    const proof=classification.validation
    assert.equal(proof.status,'validated',proof.reason)
    assert.equal(proof.liuDirection,direction)
    assert.ok(proof[fan].minimumDelta>0&&proof[fan].minimumGrowth>0)
    assert.ok(proof.liu.factorUpperBound<0)
    assert.ok(proof.minimumWaveGap>2.47)
    assert.equal(classification.waves[1].admissibility.liu.status,'validated-liu')
    const contact=classification.waves[contactIndex].admissibility
    assert.equal(contact.lax.status,'not-applicable')
    assert.equal(contact.liu.status,'not-applicable')
    assert.equal(contact.contact.status,'validated-contact')
    assert.deepEqual(contact.contact.speedEnclosure,proof.contactSpeed)
    assert.deepEqual(riemannCertificationReport(candidate,classification,coefficients).pending,[])

    const altered=structuredClone(candidate)
    altered.segments[contactIndex].speed+=.1
    assert.equal(validatedCompositeLiu(altered,coefficients).status,'unresolved')
  })
}
test('the k=10 KC and replacement CK are certified while the original CK enters an elliptic region',()=>{
  const kc=k10ChainExamples.find(example=>example.pattern==='KC')
  const p=kc.coefficients
  let ck
  for(const example of currentFluxChainExamples(p)){
    if(example.pattern==='CK'){ck=example;break}
  }
  assert.deepEqual(ck?.states,k10ChainExamples.find(example=>example.pattern==='CK').states)
  const oldCk={pattern:'CK',states:{left:[-.7815454545454532,-1],right:[.7837380335758706,1.112746100390246]}}
  for(const {pattern,states} of [kc,ck,oldCk]){
    const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true).allProfiles.find(profile=>profile.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const proof=classifyWaveChain(candidate,p,geometry).validation
    if(states!==oldCk.states){
      assert.equal(proof.status,'validated',proof.reason)
      assert.equal(proof.liuDirection,pattern==='KC'?'forward':'backward')
      const speed=pattern==='KC'?-.22:2
      assert.ok(proof.speed[0]<=speed&&proof.speed[1]>=speed)
      assert.ok(proof.minimumWaveGap>.219)
    }else{
      assert.equal(proof.status,'unresolved')
      assert.equal(proof.reason,'sonic Hugoniot arc enters an elliptic region')
    }
  }
})
