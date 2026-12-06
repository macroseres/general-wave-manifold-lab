import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients,flux} from '../src/math/flux/quadraticFlux.js'
import {normalizeQuadraticLinearPart,applyNormalizedFluxParameters,reconstructNormalizedFlux} from '../src/math/flux/linearNormalization.js'

test('the default and real-pole presets have the expected map coordinates',()=>{
  for(const b20 of [0,4]){
    const chart=normalizeQuadraticLinearPart({...defaultCoefficients,b20})
    assert.deepEqual([chart.coefficients.b20,chart.c],[b20,1])
  }
})

test('applying zero rho in Palmeiras makes the two off-diagonal linear coefficients equal',()=>{
  const p={...defaultCoefficients,a20:2,a01:.1,a10:2,b01:-1}
  const next=applyNormalizedFluxParameters(p,0,0)
  assert.equal(next.b10,next.a01)
  assert.equal(normalizeQuadraticLinearPart(next).c,0)
})

test('the chart preserves the translated flux in its moving frame',()=>{
  const p={...defaultCoefficients,a01:2,a10:3,b01:1,b20:4}
  const chart=normalizeQuadraticLinearPart(p)
  const V=[.3,-.7],U=V.map((v,i)=>v+chart.center[i]),origin=flux(chart.center,p)
  const transformed=flux(U,p).map((v,i)=>v-origin[i]-chart.speed*V[i])
  assert.ok(flux(V,chart.coefficients).every((v,i)=>Math.abs(v-transformed[i])<1e-12))
  const next=normalizeQuadraticLinearPart(applyNormalizedFluxParameters(p,2,0))
  assert.deepEqual(next.center,chart.center)
  assert.equal(next.coefficients.b20,2)
  assert.ok(Math.abs(next.c)<1e-12)
  assert.equal(normalizeQuadraticLinearPart({...p,a11:0,a02:0}),null)
})

test('normalized edits preserve the centre and set the reference speed independently',()=>{
  const original=normalizeQuadraticLinearPart({...defaultCoefficients,a01:2,a10:3,b01:1})
  const edited={...original.coefficients,a11:.3,b11:2,b20:-1}
  const next=normalizeQuadraticLinearPart(reconstructNormalizedFlux(original.center,edited,.4,6))
  assert.ok(next.center.every((value,i)=>Math.abs(value-original.center[i])<1e-12))
  assert.ok(Math.abs(next.c-.4)<1e-12)
  assert.ok(Math.abs(next.speed-6)<1e-12)
  assert.deepEqual([next.coefficients.a11,next.coefficients.b11,next.coefficients.b20],[.3,2,-1])
  assert.equal(reconstructNormalizedFlux(original.center,{...edited,a02:0,a11:0},.4,6),null)
})
