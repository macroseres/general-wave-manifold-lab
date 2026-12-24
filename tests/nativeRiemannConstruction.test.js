import test from 'node:test'
import assert from 'node:assert/strict'
import {caseIvChainExamples} from '../src/experiment/caseIvChainExamples.js'
import {caseIToIIIChainExamples} from '../src/experiment/caseIToIIIChainExamples.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {matchNativeMiddle,nativeRiemannConstruction} from '../src/geometry/state/nativeRiemannConstruction.js'
import {integralCurveOnSegment} from '../src/math/rarefaction/stateIntegralCurves.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'

function reference2D({pattern,states,coefficients:p}){
  const branches=annotatedConstructionRarefactions(states,p)
  const {allProfiles}=stateConstructionSearch(states,branches,riemannHugoniotCurves(states,p),p,true)
  const candidate=allProfiles.find(q=>(q.pattern??q.kind)===pattern)
  return candidate?.middle??candidate?.states?.[1]
}

test('the intrinsic construction recovers every Schaeffer–Shearer IV intermediate state without a target',()=>{
  for(const example of caseIvChainExamples){
    const native=nativeRiemannConstruction(example.states,example.coefficients)
    const middle=reference2D(example)
    assert.ok(middle,example.label)
    const match=matchNativeMiddle(native,middle)
    assert.ok(match.matched,`${example.label}: ${match.distance}`)
    assert.equal(match.hit.pattern,example.pattern,example.label)
  }
})

test('native hits are points of W joining the two waves through the common right projection',()=>{
  const example=caseIToIIIChainExamples.find(q=>q.id==='ia').examples.find(q=>q.pattern==='RR')
  const p=example.coefficients
  const native=nativeRiemannConstruction(example.states,p)
  const hit=native.hits.find(q=>q.pattern==='RR')
  assert.ok(hit)
  const at=([tau,Y,zc])=>waveState(tau,Y,zFromZc(zc),p)
  // Both endpoints lie on the characteristic sheet and project to the middle state.
  assert.equal(hit.position[1],0)
  assert.equal(hit.slowPosition[1],0)
  for(const position of [hit.position,hit.slowPosition]){
    const state=at(position)
    assert.ok(Math.hypot(...state.Up.map((v,i)=>v-hit.middle[i]))<1e-8)
  }
})

test('integral-curve evaluation inside a sample segment follows the characteristic field',()=>{
  const p=caseIvChainExamples[0].coefficients
  const a=[0,1]
  const direction=stateCharacteristicDirection(a,p,'slow').direction
  const b=a.map((v,i)=>v+.2*direction[i])
  const point=integralCurveOnSegment(a,b,.5,p,'slow')
  assert.ok(point.every(Number.isFinite))
  const chord=b.map((v,i)=>v-a[i])
  const projection=point.reduce((sum,v,i)=>sum+(v-a[i])*chord[i],0)/Math.hypot(...chord)
  assert.ok(Math.abs(projection-.5*Math.hypot(...chord))<1e-12)
})
