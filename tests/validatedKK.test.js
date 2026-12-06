import assert from 'node:assert/strict'
import test from 'node:test'
import {chainExamples} from '../src/experiment/chainExamples.js'
import {k10ChainExamples} from '../src/experiment/k10ChainExamples.js'
import {currentFluxChainExamples} from '../src/experiment/currentFluxChainExamples.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {validatedKK} from '../src/math/solution/validatedKK.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {riemannCertificationReport} from '../src/math/solution/riemannCertificationReport.js'

test('the k=10 KK menu pair certifies both sonic shocks and both fans',()=>{
  const {states,coefficients:p}=k10ChainExamples.find(example=>example.pattern==='KK')
  let generated
  for(const example of currentFluxChainExamples(p)){
    if(example.pattern!=='KK')continue
    generated=example
    break
  }
  assert.deepEqual(generated?.states,states)
  const construct=states=>stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true).allProfiles.find(candidate=>candidate.pattern==='KK')
  const candidate=construct(states)
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  assert.ok(geometry.complete)
  const classification=classifyWaveChain(candidate,p,geometry)
  const proof=classification.validation
  assert.equal(proof?.status,'validated',proof?.reason)
  assert.ok([proof.slow,proof.fast].every(fan=>fan.minimumGrowth>0&&fan.minimumDelta>0))
  assert.ok(proof.minimumWaveGap>.156)
  for(const [index,direction] of [[1,'forward'],[2,'backward']]){
    assert.equal(proof.liu[index].direction,direction)
    assert.ok(proof.liu[index].factorUpperBound<0)
    assert.equal(classification.waves[index].admissibility.liu.status,'validated-liu')
  }
  assert.deepEqual(riemannCertificationReport(candidate,classification,p).pending,[])
  const original=construct({left:[-10.464317842542131,-1.0939237586056678],
    right:[-10.182833790483592,-.9169960480440849]})
  assert.ok(original)
  assert.equal(validatedKK(original,p).reason,'sonic Hugoniot chart has a pole between the two directions')
})

test('the standard constructor certifies both sonic arcs and fans of KK',()=>{
  const {states,coefficients:p}=chainExamples.find(example=>example.label==='KK · Liu')
  const result=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true)
  const candidate=result.allProfiles.find(q=>q.pattern==='KK')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  assert.ok(geometry.complete)
  const classification=classifyWaveChain(candidate,p,geometry)
  const proof=classification.validation
  assert.equal(proof?.status,'validated',proof?.reason)
  assert.equal(proof.pattern,'KK')
  assert.ok(proof.slow.minimumDelta>0&&proof.slow.minimumGrowth>0)
  assert.ok(proof.fast.minimumDelta>0&&proof.fast.minimumGrowth>0)
  assert.ok(proof.contraction<1&&proof.minimumWaveGap>1.65)
  assert.ok(proof.shockSpeeds[1][1]<proof.shockSpeeds[2][0])
  for(const [index,direction] of [[1,'forward'],[2,'backward']]){
    assert.equal(proof.liu[index].direction,direction)
    assert.ok(proof.liu[index].factorUpperBound<0)
    const wave=classification.waves[index]
    assert.equal(wave.admissibility.liu.status,'validated-liu')
    assert.deepEqual(wave.admissibility.liu.speedEnclosure,proof.shockSpeeds[index])
    const altered=structuredClone(candidate)
    altered.segments[index].speed+=.01
    assert.equal(validatedKK(altered,p).status,'unresolved')
  }
  assert.equal(assessWaveChain(classification).status,'validated')
  assert.deepEqual(riemannCertificationReport(candidate,classification,p).pending,[])
})
