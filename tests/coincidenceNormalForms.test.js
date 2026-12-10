import test from 'node:test'
import assert from 'node:assert/strict'
import {parabolicInvolution,coincidenceFormDelta,coincidenceFormFlux,coincidenceLinearKey,invariantDirections,quadraticTypeOf,readCoincidenceForm,reduceToCoincidenceForms} from '../src/math/flux/coincidenceNormalForms.js'
import {discriminantPolynomial,transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {classifyFluxConic} from '../src/math/flux/conicClassification.js'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {changeFlux} from '../src/math/flux/changeOfVariables.js'

const delta=p=>{const q=discriminantPolynomial(p);return q.uv*q.uv-4*q.u2*q.v2}
const linear={a10:.2,a01:-.3,b10:.4,b01:.1}
const kinds=['elliptic','hyperbolic','parabolic']
// A generic flux of each type: the normal form with a full linear part, in other coordinates.
const generic=kind=>transformQuadraticFlux({...coincidenceFormFlux(kind,{a20:1.5,b02:1}),...linear},[[1.3,-.4],[.7,.9]],[.3,-.2]).coefficients

test('the three normal forms have delta = -16 s (2a20-1)^2 and the matching coincidence conic', () => {
  for(const [kind,type] of [['elliptic','elipse'],['hyperbolic','hipérbole'],['parabolic','parábola']]){
    const key=coincidenceLinearKey(kind)
    const p=coincidenceFormFlux(kind,{a20:1.5,b02:1,[key]:.4})
    assert.ok(Math.abs(delta(p)-coincidenceFormDelta(kind,1.5))<1e-9)
    assert.equal(quadraticTypeOf(p),kind)
    assert.equal(classifyFluxConic(p).type,type)
    assert.deepEqual(readCoincidenceForm(kind,p),{a20:1.5,b02:1,[key]:.4})
    assert.equal(readCoincidenceForm(kind,{...p,a10:.1}),null)
  }
})

test('the default flux reduces by the mirror v -> -v and the scale U = -V to b02 = .1, b10 = 1', () => {
  const [rep]=reduceToCoincidenceForms(defaultCoefficients)
  assert.equal(rep.kind,'elliptic')
  assert.deepEqual(rep.A,[[-1,0],[0,1]])
  assert.equal(rep.scale,-1)
  assert.equal(rep.parameters.a20,4.5)
  assert.equal(rep.parameters.b02,.1)
  assert.equal(rep.parameters.b10,1)
  assert.deepEqual(Object.keys(rep.parameters),['a20','b02','b10'])
})

test('every representative is the flux in the states U=AV+U0 seen from the frame x\'=x-dt', () => {
  for(const kind of kinds){
    const p=generic(kind)
    assert.equal(quadraticTypeOf(p,1e-8),kind)
    const available=reduceToCoincidenceForms(p,1e-8).filter(rep=>rep.available)
    assert.ok(available.length>=1)
    for(const rep of available){
      assert.equal(rep.kind,kind)
      const back=changeFlux(p,{A:rep.A,t:rep.translation,speed:rep.speed,scale:rep.scale}).coefficients
      for(const key of Object.keys(rep.flux))assert.ok(Math.abs(back[key]-rep.flux[key])<1e-8,`${kind} ${key}`)
      const keep=coincidenceLinearKey(kind)
      for(const key of ['a10','a01','b10','b01'].filter(key=>key!==keep))assert.ok(Math.abs(back[key])<1e-8,`${kind} ${key} vanishes`)
      if(kind==='parabolic')assert.ok(rep.parameters.b02===1&&rep.parameters.a01===1)
      if(kind!=='parabolic')assert.ok(rep.parameters.b02>=0&&rep.parameters.b10===1)
    }
  }
})

test('a20 = 1/2 is the exceptional stratum of the shear, so no representative exists there', () => {
  // After the shear 2a20-1 = (2a20-b11)/b11, which is nonzero whenever the shear exists:
  // the linear normalization never fails on its own.
  const p={...coincidenceFormFlux('elliptic',{a20:.5,b02:1}),...linear}
  assert.ok(reduceToCoincidenceForms(p).every(rep=>!rep.available))
})

test('parabolic parts have three invariant directions, one of them exceptional', () => {
  const p=generic('parabolic')
  assert.equal(invariantDirections(p).length,3)
  const reps=reduceToCoincidenceForms(p,1e-8)
  assert.equal(reps.filter(rep=>rep.available).length,2)
  assert.equal(reps.find(rep=>!rep.available).reason,'b11=0')
})

test('the elliptic form keeps b10 = 0 on the umbilic slice and folds b02 to b02 >= 0', () => {
  const p=transformQuadraticFlux(coincidenceFormFlux('elliptic',{a20:2,b02:-.7,b10:0}),[[1.1,.2],[-.3,.8]],[.4,.1]).coefficients
  const reps=reduceToCoincidenceForms(p,1e-8).filter(rep=>rep.available)
  assert.ok(reps.length>=1)
  for(const rep of reps){assert.equal(rep.parameters.b10,0);assert.ok(rep.parameters.b02>=0);assert.equal(rep.scale,1)}
  assert.ok(reps.some(rep=>Math.abs(rep.parameters.a20-2)<1e-8&&Math.abs(rep.parameters.b02-.7)<1e-8))
})

test('the hyperbolic umbilic slice b10 = 0 has J(0) = 0 and stays b10 = 0', () => {
  const form=coincidenceFormFlux('hyperbolic',{a20:-1,b02:.4,b10:0})
  const p=transformQuadraticFlux(form,[[.9,.3],[-.2,1.1]],[-.3,.2]).coefficients
  const reps=reduceToCoincidenceForms(p,1e-8).filter(rep=>rep.available)
  assert.ok(reps.length>=1)
  for(const rep of reps){assert.equal(rep.kind,'hyperbolic');assert.equal(rep.parameters.b10,0);assert.ok(rep.parameters.b02>=0)}
  assert.equal(classifyFluxConic(form).type,'duas retas concorrentes')
})

test('the two parabolic representatives are exchanged by a20 -> a20/(2a20-1), outside (0, 1) first', () => {
  for(const a20 of [2,-1,.3,.75]){
    const p=transformQuadraticFlux({...coincidenceFormFlux('parabolic',{a20,b02:1,a01:.7}),a10:.2,b10:-.1},[[1,.3],[-.4,1.2]],[.1,.2]).coefficients
    const reps=reduceToCoincidenceForms(p,1e-8).filter(rep=>rep.available)
    assert.equal(reps.length,2)
    const [first,second]=reps.map(rep=>rep.parameters.a20)
    assert.ok(first<=0||first>=1,String(first))
    assert.ok(Math.abs(parabolicInvolution(first)-second)<1e-8)
    assert.ok(reps.every(rep=>rep.parameters.a01===1&&rep.parameters.b02===1))
  }
})
