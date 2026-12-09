import test from 'node:test'
import assert from 'node:assert/strict'
import {coincidenceFormDelta,coincidenceFormFlux,invariantDirections,quadraticTypeOf,readCoincidenceForm,reduceToCoincidenceForms} from '../src/math/flux/coincidenceNormalForms.js'
import {discriminantPolynomial,transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {classifyFluxConic} from '../src/math/flux/conicClassification.js'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'

const delta=p=>{const q=discriminantPolynomial(p);return q.uv*q.uv-4*q.u2*q.v2}
const linear={a10:.2,a01:-.3,b10:.4,b01:.1}

test('the three normal forms have delta = -32 s (2a20-1)^2 and the matching coincidence conic', () => {
  for(const [kind,type] of [['elliptic','elipse'],['hyperbolic','hipérbole'],['parabolic','parábola']]){
    const p=coincidenceFormFlux(kind,{a20:1.5,b02:1,...linear})
    assert.ok(Math.abs(delta(p)-coincidenceFormDelta(kind,1.5))<1e-9)
    assert.equal(quadraticTypeOf(p),kind)
    assert.equal(classifyFluxConic(p).type,type)
    assert.deepEqual(readCoincidenceForm(kind,p),{a20:1.5,b02:1,...linear})
  }
})

test('the default flux reduces to the elliptic form by scaling v alone', () => {
  const [rep]=reduceToCoincidenceForms(defaultCoefficients)
  assert.equal(rep.kind,'elliptic')
  assert.equal(rep.A[0][0],1)
  assert.ok(Math.abs(rep.A[1][1]-Math.SQRT2)<1e-12)
  assert.equal(rep.parameters.a20,4.5)
  assert.ok(Math.abs(rep.parameters.b02+.1*Math.SQRT2)<1e-12)
})

test('a change of states keeps the type and every representative is equivalent', () => {
  for(const kind of ['elliptic','hyperbolic','parabolic']){
    const base=coincidenceFormFlux(kind,{a20:1.5,b02:1,...linear})
    const p=transformQuadraticFlux(base,[[1.3,-.4],[.7,.9]]).coefficients
    assert.equal(quadraticTypeOf(p,1e-8),kind)
    const available=reduceToCoincidenceForms(p,1e-8).filter(rep=>rep.available)
    assert.ok(available.length>=1)
    for(const rep of available){
      assert.equal(rep.kind,kind)
      // The representative is p written in the coordinates U=AV.
      const back=transformQuadraticFlux(p,rep.A).coefficients
      for(const key of Object.keys(rep.flux))assert.ok(Math.abs(back[key]-rep.flux[key])<1e-8,`${kind} ${key}`)
      if(kind==='parabolic')assert.ok(Math.abs(rep.parameters.b02-1)<1e-8)
    }
  }
})

test('parabolic parts have three invariant directions, one of them exceptional', () => {
  const p=transformQuadraticFlux(coincidenceFormFlux('parabolic',{a20:1.5,b02:1,...linear}),[[1.3,-.4],[.7,.9]]).coefficients
  assert.equal(invariantDirections(p).length,3)
  const reps=reduceToCoincidenceForms(p,1e-8)
  assert.equal(reps.filter(rep=>rep.available).length,2)
  assert.equal(reps.find(rep=>!rep.available).reason,'b11=0')
})
