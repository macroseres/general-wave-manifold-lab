import assert from 'node:assert/strict'
import test from 'node:test'
import {certifiedChainExamples} from '../src/experiment/chainExamples.js'
import {caseIToIIIChainExamples} from '../src/experiment/caseIToIIIChainExamples.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {riemannCertificationReport} from '../src/math/solution/riemannCertificationReport.js'

test('the menu contains each certified pattern once and uses the SS data from I–A',()=>{
  const patterns=[...'SRKC'].flatMap(a=>[...'SRKC'].map(b=>a+b))
  assert.deepEqual(certifiedChainExamples.map(example=>example.pattern),patterns)
  const ss=caseIToIIIChainExamples.find(preset=>preset.id==='ia').examples.find(example=>example.pattern==='SS')
  assert.deepEqual(certifiedChainExamples[0].states,ss.states)
  assert.deepEqual(certifiedChainExamples[0].coefficients,ss.coefficients)
})

for(const {pattern,states,coefficients:p} of certifiedChainExamples){
  test('the menu example for '+pattern+' is certified by the standard constructor',()=>{
    const {allProfiles}=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true)
    const candidate=allProfiles.find(candidate=>candidate.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const classification=classifyWaveChain(candidate,p,geometry)
    const report=riemannCertificationReport(candidate,classification,p)
    assert.equal(report.status,'validated')
    assert.ok(report.boundariesMatch)
    assert.deepEqual(report.pending,[])
  })
}
