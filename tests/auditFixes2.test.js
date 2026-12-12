import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients,oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {fluxSpeedUnit,speedScale} from '../src/math/numerics/speedScale.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {clipStatePolyline} from '../src/geometry/state/stateSpace.js'
import {characteristicWavePoints} from '../src/geometry/physical/similarityWavePoint.js'
import {projectedBtLoci} from '../src/geometry/sharedProjectedLoci.js'
import {catalogEntries} from '../src/experiment/catalog.js'
import {storedExperiment} from '../src/experiment/storedExperiments.js'

const scaled=(p,c)=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v*c]))

test('the speed scale keeps a floor from the flux, so stationary speeds have a tolerance',()=>{
  assert.equal(fluxSpeedUnit(defaultCoefficients),4.5)
  assert.ok(Math.abs(fluxSpeedUnit(scaled(defaultCoefficients,1e-6))-4.5e-6)<1e-18)
  assert.ok(Math.abs(speedScale(defaultCoefficients,1e-16,-1e-16)-4.5e-3)<1e-15)
  assert.ok(Math.abs(speedScale(scaled(defaultCoefficients,1e-6),3e-6)-speedScale(defaultCoefficients,3)*1e-6)<1e-18)
  assert.equal(speedScale(null,0,0),1)
  assert.equal(speedScale(null,2,-5),5)
})

// A Galilean shift F → F + a·U adds a to every speed and keeps the solution.
// With a = −s the K shock of this KR becomes stationary.
test('a stationary sonic shock keeps the validated KR',()=>{
  const data={left:[-1.9969007577732674,-1.9110358953061681],right:[1.219707589233158,-0.3745477583140824]}
  for(const a of [0,-0.7010974949267614]){
    const sol=solveRiemannProblem(data,oldWavePreset({a}))
    assert.equal(sol.selection?.status,'unique-validated',`a=${a}`)
    assert.equal(sol.candidates[0].pattern,'KR')
  }
})

test('a weak single fan is found at flux scale 1e-6 as at scale 1',()=>{
  const data={left:[1.5,-1],right:[1.4999155123424743,-1.0009964245255198]}
  for(const c of [1,1e-6]){
    const sol=solveRiemannProblem(data,scaled(defaultCoefficients,c))
    assert.equal(sol.selection?.status,'unique-numerical',`scale ${c}`)
    assert.equal(sol.candidates[0].pattern??sol.candidates[0].kind,'R')
  }
})

test('the state clipper breaks a curve at samples that are not finite',()=>{
  const w={uMin:0,uMax:1,vMin:0,vMax:1}
  assert.deepEqual(clipStatePolyline([{u:.2,v:.2},{u:NaN,v:NaN},{u:.4,v:.4},{u:.5,v:.5}],w),[[{u:.4,v:.4},{u:.5,v:.5}]])
  assert.deepEqual(clipStatePolyline([{u:.5,v:.5},{u:Infinity,v:Infinity}],w),[])
})

test('the ξ cursor keeps a characteristic lift at z=∞',()=>{
  // On v=−1 the fast eigenvector of the default flux is (1,0).
  const points=characteristicWavePoints([.3,-1],defaultCoefficients)
  assert.equal(points.length,2)
  const fast=points.find(q=>q.zc>.99)
  assert.ok(fast&&Math.abs(fast.s-2.7)<1e-6)
})

test('the projected BT locus does not depend on the vertical window of the 3D view',()=>{
  const count=Y=>projectedBtLoci(defaultCoefficients,{tauMin:-1,tauMax:1,YMin:-Y,YMax:Y})
    .map(locus=>Object.values(locus.projected).flat().length)
  assert.deepEqual(count(.5),count(2))
})

test('a stored experiment opens when the browser blocks site data',()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('SecurityError')}})
  try{
    const entry=catalogEntries()[0]
    assert.ok(storedExperiment(entry))
  }finally{
    if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor)
    else delete globalThis.localStorage
  }
})
