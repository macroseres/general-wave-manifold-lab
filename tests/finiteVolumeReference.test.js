import test from 'node:test'
import assert from 'node:assert/strict'
import {finiteVolumeRiemann,referenceRiemannSolution,waveStructure,characteristicSpeeds} from '../src/math/solution/finiteVolumeReference.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'

const zero={a20:0,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:0,b10:0,b01:0}
// Decoupled Burgers pair: the exact middle state is (u_R, v_L).
const burgers={...zero,a20:.5,b02:.5,b01:5}
const close=(U,V,tol)=>Math.hypot(U[0]-V[0],U[1]-V[1])<=tol

for(const [name,left,right,pattern] of [
  ['two shocks',[1.4783,-1.3229],[-0.3478,-1.4092],'SS'],
  ['two rarefactions',[-1.0610,-1.4184],[0.6495,0.7164],'RR'],
  ['shock then rarefaction',[0.2912,-0.6022],[0.1269,1.4613],'SR'],
  ['rarefaction then shock',[-1.2763,1.4921],[-0.8711,-0.9199],'RS'],
]){
  test(`reference solution recovers the decoupled Burgers ${name}`,()=>{
    const ref=referenceRiemannSolution(left,right,burgers,{cells:800})
    assert.equal(ref.status,'computed')
    assert.equal(ref.pattern,pattern)
    assert.equal(ref.states.length,3)
    assert.ok(close(ref.states[1],[right[0],left[1]],1e-4),`middle ${ref.states[1]}`)
    assert.equal(ref.hyperbolicityLoss,null)
    for(const wave of ref.waves.filter(w=>w.type==='shock'))assert.equal(wave.lax,'lax')
  })
}

test('reference solution conserves the integral of the state',()=>{
  const left=[1.4783,-1.3229],right=[-0.3478,-1.4092]
  const profile=finiteVolumeRiemann(left,right,burgers,{cells:400})
  const {xi,u,v,dx,halfWidth}=profile
  // Over [-X,X] the exact integral at t=1 is X(U_L+U_R) minus the flux difference.
  const expected=[0,1].map(i=>halfWidth*(left[i]+right[i])-(flux(right)[i]-flux(left)[i]))
  const actual=[u,v].map(w=>w.reduce((s,x)=>s+x*dx,0))
  assert.equal(xi.length,400)
  for(const i of [0,1])assert.ok(Math.abs(actual[i]-expected[i])<1e-9,`component ${i}: ${actual[i]} vs ${expected[i]}`)
  function flux([a,b]){return [.5*a*a,.5*b*b+5*b]}
})

test('a linear flux gives two contacts at the characteristic speeds',()=>{
  const linear={...zero,a10:-1,b01:2}
  const ref=referenceRiemannSolution([0,0],[1,1],linear,{cells:800})
  assert.equal(ref.pattern,'CC')
  assert.ok(close(ref.states[1],[1,0],1e-6))
  assert.ok(Math.abs(ref.waves[0].jumpSpeed+1)<1e-9&&Math.abs(ref.waves[1].jumpSpeed-2)<1e-9)
})

test('profiles that cross the non-hyperbolic region are flagged',()=>{
  const p=oldWavePreset({B2:0})
  const left=[-0.3508,-0.6018],right=[0.8706,-0.5613]
  assert.ok(characteristicSpeeds(left,p)&&characteristicSpeeds(right,p),'data must be hyperbolic')
  const ref=referenceRiemannSolution(left,right,p,{cells:800})
  assert.equal(ref.status,'computed')
  assert.ok(ref.hyperbolicityLoss?.cells>0)
})

test('reference solver rejects invalid data',()=>{
  assert.equal(finiteVolumeRiemann([0,NaN],[1,1],burgers).status,'invalid-input')
  assert.equal(waveStructure({status:'invalid-input'},burgers).status,'invalid-input')
})

test('fans narrower than the numerical smearing are still read as rarefactions',()=>{
  const ref=referenceRiemannSolution([0,0],[0.002,0.002],burgers,{cells:800})
  assert.equal(ref.pattern,'RR')
  assert.ok(close(ref.states[1],[0.002,0],1e-6))
})
