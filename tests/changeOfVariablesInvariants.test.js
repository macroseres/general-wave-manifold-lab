import test from 'node:test'
import assert from 'node:assert/strict'
import {changeFlux} from '../src/math/flux/changeOfVariables.js'
import {invariantDirections,quadraticTypeOf} from '../src/math/flux/coincidenceNormalForms.js'
import {schaefferShearerPoints} from '../src/math/flux/schaefferShearerNormalization.js'

// Deterministic pseudo-random numbers in [-2, 2).
function generator(seed){let s=seed;return ()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648*4-2}}
const invariants=p=>[quadraticTypeOf(p,1e-8),invariantDirections(p).length,schaefferShearerPoints(p).map(point=>point.region).join(',')].join('|')

test('an invertible change keeps the type of Δ=0, the real invariant directions and the case I–IV',()=>{
  const r=generator(7)
  let checked=0
  for(let i=0;i<200;i++){
    const p=Object.fromEntries(['a20','a11','a02','b20','b11','b02','a10','a01','b10','b01'].map(key=>[key,r()]))
    const A=[[r(),r()],[r(),r()]]
    if(Math.abs(A[0][0]*A[1][1]-A[0][1]*A[1][0])<.2)continue
    const changed=changeFlux(p,{A,t:[r(),r()],speed:r(),scale:[1,-1,2.5,-.3][i%4]}).coefficients
    assert.equal(invariants(changed),invariants(p))
    checked++
  }
  assert.ok(checked>100)
})
