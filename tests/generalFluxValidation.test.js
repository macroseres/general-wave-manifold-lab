import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../src/math/numerics/outwardInterval.js'
import {flux,jacobian} from '../src/math/flux/quadraticFlux.js'
import {axisReflections,reflectAxesFlux,reflectAxesState,unreflectAxesState} from '../src/math/flux/axisReflection.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {validatedMixedLiu} from '../src/math/solution/validatedMixedLiu.js'
import {validatedCompositeLiu} from '../src/math/solution/validatedKR.js'
import {validatedSS} from '../src/math/solution/validatedSS.js'
import {validatedCurvedRR} from '../src/math/solution/validatedCurvedRR.js'
import {twoShockSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'
import {referenceRiemannSolution} from '../src/math/solution/finiteVolumeReference.js'

// Fluxes with all ten coefficients nonzero, drawn once from [-1,1].
const random1={a20:-0.95,a11:-0.93,a02:0.57,a10:0.77,a01:-0.17,b20:0.96,b11:-0.67,b02:0.64,b10:-0.47,b01:0.58}
const random2={a20:-0.36,a11:0.13,a02:0.15,a10:-0.82,a01:0.17,b20:-0.99,b11:0.56,b02:-0.17,b10:-0.62,b01:0.21}
const random4={a20:0.8,a11:0.25,a02:-0.24,a10:-0.37,a01:0.87,b20:-0.96,b11:0.04,b02:-0.84,b10:-0.48,b01:-0.79}

const candidateFor=(left,right,p,pattern)=>{
  const states={left,right}
  const {allProfiles}=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),riemannHugoniotCurves(states,p),p,true)
  const candidate=allProfiles.find(q=>q.pattern===pattern)
  assert.ok(candidate,`no ${pattern} candidate`)
  return candidate
}
const containsMiddle=(enclosure,middle,tolerance)=>enclosure.every((x,i)=>x[0]-tolerance<=middle[i]&&middle[i]<=x[1]+tolerance)

test('axis reflections conjugate the flux and keep its characteristic speeds',()=>{
  const U=[1.2962791621685028,1.2287871837615967]
  const eigen=([[a,b],[c,d]])=>{const r=Math.sqrt((a-d)**2+4*b*c);return [(a+d-r)/2,(a+d+r)/2]}
  for(const t of axisReflections){
    const q=reflectAxesFlux(random1,t),V=reflectAxesState(U,t)
    // F_t(T U) = T F(U) for the signed permutation T.
    const expected=reflectAxesState(flux(U,random1),t),actual=flux(V,q)
    actual.forEach((x,i)=>assert.ok(Math.abs(x-expected[i])<1e-12))
    eigen(jacobian(V,q)).forEach((x,i)=>assert.ok(Math.abs(x-eigen(jacobian(U,random1))[i])<1e-12))
    assert.deepEqual(unreflectAxesState(V,t),U)
  }
})

test('two shocks on coordinate lines of a decoupled flux are validated',()=>{
  const burgers={a20:.5,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:.5,b10:0,b01:5}
  const left=[1.4782803654670715,-1.3228976726531982],right=[-0.3478066027164459,-1.409239411354065]
  const candidate=twoShockSelfSimilarCandidate(left,[right[0],left[1]],right,burgers)
  const proof=validatedSS(candidate,burgers)
  assert.equal(proof?.status,'validated')
  assert.equal(proof.straight,true)
  assert.ok(containsMiddle(proof.middleState,[right[0],left[1]],1e-12))
})

test('two curved rarefactions of a general flux are validated and match the reference',()=>{
  const left=[-0.03454399108886719,0.21030807495117188],right=[-0.1447620391845703,-0.13744354248046875]
  const candidate=candidateFor(left,right,random2,'RR')
  const proof=validatedMixedLiu(candidate,random2)
  assert.equal(proof?.status,'validated')
  assert.equal(proof.criterion,'two-rarefactions')
  assert.ok(proof.minimumWaveGap>0)
  const reference=referenceRiemannSolution(left,right,random2,{cells:800})
  assert.equal(reference.pattern,'RR')
  assert.ok(containsMiddle(proof.middleState,reference.states[1],1e-3))
})

test('the curved RR proof rejects a displaced middle state',()=>{
  const left=[-0.03454399108886719,0.21030807495117188],right=[-0.1447620391845703,-0.13744354248046875]
  const candidate=candidateFor(left,right,random2,'RR')
  const moved=[candidate.middle[0]+1e-3,candidate.middle[1]]
  assert.equal(validatedCurvedRR({...candidate,middle:moved},random2),null)
})

test('a curved rarefaction-shock pair is validated in a reflected frame',()=>{
  const left=[1.2962791621685028,1.2287871837615967],right=[0.1415555477142334,0.9169986248016357]
  const proof=validatedMixedLiu(candidateFor(left,right,random1,'RS'),random1)
  assert.equal(proof?.status,'validated')
  assert.ok(proof.axisReflection)
  assert.ok(I.sub(proof.speed,proof.fanSpeeds[1])[0]>0)
})

test('a composite whose sonic shock points against the chart is validated',()=>{
  const left=[-1.4478799402713776,-1.0191373340785503],right=[1.0956788957118988,1.0428625345230103]
  const candidate=candidateFor(left,right,random4,'SK')
  const proof=validatedCompositeLiu(candidate,random4)
  assert.equal(proof?.status,'validated')
  const reference=referenceRiemannSolution(left,right,random4,{cells:1600})
  assert.ok(containsMiddle(proof.middleState,reference.states[1],3e-3),JSON.stringify([proof.middleState,reference.states]))
})
