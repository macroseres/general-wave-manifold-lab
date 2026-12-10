import test from 'node:test'
import assert from 'node:assert/strict'
import {schaefferShearerFlux,schaefferShearerPoints,schaefferShearerRegion} from '../src/math/flux/schaefferShearerNormalization.js'
import {palmeirasRepresentatives} from '../src/math/flux/palmeirasSubcases.js'
import {transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'

const moved=(a,b)=>transformQuadraticFlux(schaefferShearerFlux(a,b),[[1.1,.3],[-.2,.9]],[.2,-.1]).coefficients

test('case I has three (a, b) points for one flux, cases II–IV one, all in the same case', () => {
  for(const [a,b,count] of [[-1,1.2,3],[.5,1.5,3],[-1.5,.3,3],[.2,.4,1],[1.5,.3,1],[2.5,.5,1],[8,.2,1]]){
    const region=schaefferShearerRegion(a,b)
    const points=schaefferShearerPoints(moved(a,b))
    assert.equal(points.length,count,`${a},${b}`)
    assert.ok(points.every(point=>point.region===region&&point.b>=0))
    assert.ok(points.some(point=>Math.abs(point.a-a)<1e-6&&Math.abs(point.b-Math.abs(b))<1e-6))
  }
})

test('the Palmeiras case I–IV is the Schaeffer–Shearer case of the quadratic part', () => {
  for(const [B1,B2] of [[-1.5,-.5],[-2.17,-3.2],[1.19,-3.88],[2.5,1.3],[3.1,-.4]]){
    const p={...oldWavePreset({B1,B2}),a10:.3,a01:-.2,b10:.5,b01:.1}
    const [rep]=palmeirasRepresentatives(p)
    const points=schaefferShearerPoints(p)
    assert.ok(points.length>=1)
    assert.equal(points[0].region,rep.subcase.split('-')[0],`${B1},${B2}`)
  }
})
