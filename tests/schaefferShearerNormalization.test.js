import test from 'node:test'
import assert from 'node:assert/strict'
import {transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {
  normalizeSchaefferShearer, schaefferShearerFlux, schaefferShearerRegion, schaefferShearerUpperBoundary,
} from '../src/math/flux/schaefferShearerNormalization.js'

test('the homogeneous part of each preset falls in its named region',()=>{
  for(const preset of [...schaefferShearerExamples,...symmetricSchaefferShearerExamples]){
    assert.equal(normalizeSchaefferShearer(preset.coefficients).status,'linear',preset.id)
    const chart=normalizeSchaefferShearer({...preset.coefficients,b10:0})
    assert.equal(chart.status,'ready',preset.id)
    assert.equal(chart.region,preset.label.split('-')[0],preset.id)
    if(preset.B2===0) assert.equal(chart.b,0,preset.id)
  }
})

test('the reported affine change recovers the canonical flux in the moving frame',()=>{
  const canonical=schaefferShearerFlux(1.5,.2)
  const {coefficients}=transformQuadraticFlux(canonical,[[1.3,.2],[-.3,.9]],[.4,-.75])
  const p={...coefficients,a10:coefficients.a10+2,b01:coefficients.b01+2}
  const chart=normalizeSchaefferShearer(p)
  assert.equal(chart.status,'ready')
  assert.equal(chart.region,'III')
  const {coefficients:actual}=transformQuadraticFlux(p,chart.matrix,chart.center)
  actual.a10-=chart.speed
  actual.b01-=chart.speed
  for(const key of Object.keys(actual)) assert.ok(Math.abs(actual[key]-chart.coefficients[key])<1e-10,key)
})

test('the isolated-umbilic test distinguishes an elliptic sector from a degenerate discriminant',()=>{
  assert.equal(normalizeSchaefferShearer({...defaultCoefficients,b10:0,b20:4}).status,'elliptic')
  assert.equal(normalizeSchaefferShearer(schaefferShearerFlux(1,0)).status,'degenerate')
  assert.equal(schaefferShearerRegion(.75,1),'I–II')
  assert.equal(schaefferShearerRegion(1,0),'umbilic')
  assert.equal(schaefferShearerRegion(2,0),'III–IV')
  assert.equal(schaefferShearerRegion(2-1e-5,0),'III')
  assert.equal(schaefferShearerRegion(2+1e-5,0),'IV')
  for(const b of [-1.5,-.5,0,.5,1.5]){
    const a=schaefferShearerUpperBoundary(b)
    assert.equal(schaefferShearerRegion(a,b),'III–IV')
    assert.equal(schaefferShearerRegion(a-1e-3,b),'III')
    assert.equal(schaefferShearerRegion(a+1e-3,b),'IV')
  }
})
