import assert from 'node:assert/strict'
import test from 'node:test'
import {chainExamples} from '../src/experiment/chainExamples.js'
import {caseIToIIIChainExamples} from '../src/experiment/caseIToIIIChainExamples.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {riemannCertificationReport} from '../src/math/solution/riemannCertificationReport.js'
import {validatedMixedLiu} from '../src/math/solution/validatedMixedLiu.js'

test('the standard constructor certifies SS and reports its initial traces',()=>{
  const preset=caseIToIIIChainExamples.find(example=>example.id==='ia')
  const {states,coefficients:p}=preset.examples.find(example=>example.pattern==='SS')
  const profiles=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true).allProfiles
  const certified=profiles.filter(q=>q.pattern==='SS').some(candidate=>{
    const geometry=candidateStateGeometry(candidate,p)
    const classification=classifyWaveChain(candidate,p,geometry)
    if(!geometry.complete||classification.validation?.status!=='validated')return false
    const report=riemannCertificationReport(candidate,classification,p)
    assert.ok(report.boundariesMatch)
    assert.deepEqual(report.boundaryErrors,[0,0])
    assert.equal(report.shocks.length,2)
    assert.ok(report.shocks.every(shock=>shock.liu==='validated-liu'))
    return true
  })
  assert.ok(certified)
})

test('the standard constructor certifies both rarefactions and the junction in RR',()=>{
  const {states,coefficients:p}=chainExamples.find(example=>example.label==='RR acoplada · validada')
  const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true).allProfiles.find(q=>q.pattern==='RR')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  assert.ok(geometry.complete)
  const classification=classifyWaveChain(candidate,p,geometry)
  const proof=classification.validation
  assert.equal(proof?.criterion,'two-rarefactions')
  assert.deepEqual(proof.middleState,[[1,1],[0,0]])
  assert.ok(proof.minimumWaveGap>2.24)
  for(const [i,speeds] of [[0,1],[3.25,4.25]].entries()){
    const wave=classification.waves[i]
    assert.equal(wave.fan.status,'validated-rarefaction')
    assert.equal(wave.admissibility.liu.status,'not-applicable')
    assert.ok(wave.fan.speedEnclosures.every(([lo,hi],j)=>lo<=speeds[j]&&speeds[j]<=hi))
    const altered=structuredClone(candidate)
    altered.fans[i].speeds[0]+=.1
    assert.equal(validatedMixedLiu(altered,p),null)
  }
  assert.equal(validatedMixedLiu({...candidate,middle:[1,.01]},p),null)
  assert.equal(validatedMixedLiu(candidate,{...p,a01:0}),null)
  assert.equal(assessWaveChain(classification).status,'validated')
  assert.deepEqual(riemannCertificationReport(candidate,classification,p).pending,[])
})

test('the standard constructor certifies both contacts in quadratic CC',()=>{
  const {states,coefficients:p}=chainExamples.find(example=>example.label==='CC quadrático')
  const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true).allProfiles.find(q=>q.pattern==='CC')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  assert.ok(geometry.complete)
  const classification=classifyWaveChain(candidate,p,geometry)
  const proof=classification.validation
  assert.equal(proof?.criterion,'two-contacts')
  assert.deepEqual(proof.middleState,[[0,0],[0,0]])
  assert.ok(proof.minimumWaveGap>1.99)
  for(const [index,speed] of [1,3].entries()){
    const wave=classification.waves[index].admissibility
    assert.equal(wave.contact.status,'validated-contact')
    assert.equal(wave.liu.status,'not-applicable')
    const [lo,hi]=wave.contact.speedEnclosure
    assert.ok(lo<=speed&&speed<=hi)
    const altered=structuredClone(candidate)
    altered.segments[index].speed+=.1
    assert.equal(validatedMixedLiu(altered,p),null)
  }
  assert.equal(validatedMixedLiu(candidate,{...p,a20:.01}),null)
  assert.equal(validatedMixedLiu(candidate,{...p,b20:.01}),null)
  assert.equal(assessWaveChain(classification).status,'validated')
  assert.deepEqual(riemannCertificationReport(candidate,classification,p).pending,[])
})

for(const [label,pattern,fanIndex,fanSpeeds,contactSpeed] of [
  ['RC acoplada · validada','RC',0,[0,1],3.25],
  ['CR acoplada refletida · validada','CR',1,[-1,0],-3.25],
]){
  test('the standard constructor certifies the rarefaction and contact in '+pattern,()=>{
    const {states,coefficients:p}=chainExamples.find(example=>example.label===label)
    const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true).allProfiles.find(q=>q.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const classification=classifyWaveChain(candidate,p,geometry)
    const proof=classification.validation
    assert.equal(proof?.status,'validated')
    assert.equal(proof.criterion,'rarefaction-contact')
    assert.ok(proof.fanSpeeds.every(([lo,hi],i)=>lo<=fanSpeeds[i]&&fanSpeeds[i]<=hi))
    assert.ok(proof.contactSpeed[0]<=contactSpeed&&contactSpeed<=proof.contactSpeed[1])
    assert.ok(proof.minimumWaveGap>2.24)
    assert.equal(classification.waves[fanIndex].fan.status,'validated-rarefaction')
    assert.ok(classification.waves.every(wave=>wave.admissibility.liu.status==='not-applicable'))
    assert.equal(classification.waves[1-fanIndex].admissibility.contact.status,'validated-contact')
    const report=riemannCertificationReport(candidate,classification,p)
    assert.equal(report.criterion,'rarefaction-contact')
    assert.deepEqual(report.pending,[])
    assert.equal(assessWaveChain(classification).status,'validated')

    const altered=structuredClone(candidate)
    altered.segments[fanIndex].speeds[0]+=0.1
    assert.equal(validatedMixedLiu(altered,p),null)
    assert.equal(validatedMixedLiu(candidate,{...p,b11:.5,a11:.5}),null)
  })
}

for(const [label,pattern,shockIndex,speed,contactSpeed,direction] of [
  ['SC acoplada · Liu','SC',0,1.5,3.25,'forward'],
  ['CS acoplada refletida · Liu','CS',1,-1.5,-3.25,'backward'],
]){
  test('the standard constructor certifies the ordinary shock and contact in '+pattern,()=>{
    const {states,coefficients:p}=chainExamples.find(example=>example.label===label)
    const construction=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true)
    const candidate=construction.allProfiles.find(q=>q.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const classification=classifyWaveChain(candidate,p,geometry)
    const proof=classification.validation
    assert.equal(proof?.status,'validated')
    assert.equal(proof.liu.direction,direction)
    assert.ok(proof.speed[0]<=speed&&speed<=proof.speed[1])
    assert.ok(proof.contactSpeed[0]<=contactSpeed&&contactSpeed<=proof.contactSpeed[1])
    assert.ok(proof.minimumWaveGap>1.74)
    assert.equal(classification.waves[shockIndex].admissibility.lax.status,'validated-strict-lax')
    assert.equal(classification.waves[shockIndex].admissibility.liu.status,'validated-liu')
    const contact=classification.waves[1-shockIndex].admissibility
    assert.equal(contact.contact.status,'validated-contact')
    assert.equal(contact.liu.status,'not-applicable')
    assert.deepEqual(riemannCertificationReport(candidate,classification,p).pending,[])

    const altered=structuredClone(candidate)
    altered.segments[1-shockIndex].speed+=.1
    assert.equal(validatedMixedLiu(altered,p),null)
    assert.equal(validatedMixedLiu(candidate,{...p,a11:.5}),null)
  })
}

for(const [label,pattern,middle,speed,direction,shockIndex,coupled] of [
  ['RS separável · Liu','RS',[1,1],3.5,'forward',1,false],
  ['SR refletida · Liu','SR',[-1,-1],-3.5,'backward',0,false],
  ['RS acoplada · Liu','RS',[1,1],3.75,'forward',1,true],
  ['SR acoplada refletida · Liu','SR',[-1,-1],-3.75,'backward',0,true],
]){
  test('the standard constructor certifies '+label+' with '+direction+' Liu',()=>{
    const {states,coefficients:p}=chainExamples.find(example=>example.label===label)
    const construction=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true)
    const candidate=construction.allProfiles.find(q=>q.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const classification=classifyWaveChain(candidate,p,geometry)
    const proof=classification.validation
    assert.equal(proof?.status,'validated')
    assert.equal(proof.liu.direction,direction)
    assert.equal(proof.coupled,coupled)
    assert.deepEqual(proof.middleState,middle.map(x=>[x,x]))
    assert.ok(proof.speed[0]<=speed&&speed<=proof.speed[1])
    assert.ok(proof.minimumWaveGap>2.49)
    assert.equal(classification.waves[shockIndex].admissibility.lax.status,'validated-strict-lax')
    assert.equal(classification.waves[shockIndex].admissibility.liu.status,'validated-liu')
    assert.equal(assessWaveChain(classification).status,'validated')
    const report=riemannCertificationReport(candidate,classification,p)
    assert.ok(report.boundariesMatch)
    assert.deepEqual(report.pending,[])

    assert.equal(validatedMixedLiu({...candidate,shockSpeed:speed+1},p),null)
    assert.equal(validatedMixedLiu({...candidate,middle:[10,10]},p),null)
    assert.equal(validatedMixedLiu(candidate,{...p,a11:.01}),null)
  })
}

for(const [label,pattern,speed,direction] of [
  ['RS com ondas curvas · Liu','RS',3.742215713,'forward'],
  ['SR com ondas curvas refletida · Liu','SR',-3.742215713,'backward'],
]){
  test('the standard constructor certifies '+pattern+' with curved fan and Hugoniot arc',()=>{
    const {states,coefficients:p}=chainExamples.find(example=>example.label===label)
    const result=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
      riemannHugoniotCurves(states,p),p,true)
    const candidate=result.allProfiles.find(q=>q.pattern===pattern)
    assert.ok(candidate)
    const geometry=candidateStateGeometry(candidate,p)
    assert.ok(geometry.complete)
    const proof=classifyWaveChain(candidate,p,geometry).validation
    assert.equal(proof?.status,'validated')
    assert.equal(proof.curved,true)
    assert.equal(proof.liu.direction,direction)
    assert.ok(proof.speed[0]<speed&&speed<proof.speed[1])
    assert.ok(proof.minimumWaveGap>2.475)
    assert.equal(validatedMixedLiu({...candidate,shockSpeed:speed+.01},p),null)
  })
}
