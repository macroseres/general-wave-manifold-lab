import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {candidateJumpTraces} from '../src/geometry/physical/similarityCursor.js'
import {characteristicWavePoints,similarityWavePointAtXi} from '../src/geometry/physical/similarityWavePoint.js'

const p={...defaultCoefficients}
const candidate=solveRiemannProblem({left:[-1,-1.5],right:[-1,2]},p,{model:'liu'}).candidates.find(q=>q.pattern==='SK')
const fan=candidate.segments.find(segment=>segment.type==='rarefaction')
const onManifold=({tau,Y,zc})=>waveState(tau,Y,zFromZc(zc),p)
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`)

test('at a shock the shared ξ lifts to (U₋,U₊,σ) with σ equal to the shock speed',()=>{
  for(const trace of candidateJumpTraces(candidate)){
    const wave=similarityWavePointAtXi(candidate,trace.speed+.002,p,{toleranceXi:.01})
    assert.equal(wave.kind,'jump')
    assert.equal(wave.certified,true)
    close(wave.sigma,trace.speed,1e-9)
    const state=onManifold(wave.point)
    for(const [U,V] of [[state.Um,trace.left],[state.Up,trace.right]])U.forEach((x,i)=>close(x,V[i],1e-6))
  }
})

test('inside a rarefaction fan ξ lifts to the characteristic point (U,U,λ) with λ=ξ',()=>{
  const [a,b]=[fan.speeds[0],fan.speeds.at(-1)]
  for(const t of [.1,.5,.9]){
    const xi=a+(b-a)*t
    const wave=similarityWavePointAtXi(candidate,xi,p)
    assert.equal(wave.kind,'rarefaction')
    assert.equal(wave.point.Y,0)
    close(wave.sigma,xi,1e-3)
    const state=onManifold(wave.point)
    wave.state.forEach((x,i)=>{close(state.Um[i],x,1e-9);close(state.Up[i],x,1e-9)})
  }
})

test('in a constant region no wave point has σ=ξ, so the lift is marked constant',()=>{
  const last=candidateJumpTraces(candidate).at(-1).speed
  const xi=Math.max(last,fan.speeds.at(-1))+1
  const wave=similarityWavePointAtXi(candidate,xi,p)
  assert.equal(wave.kind,'constant')
  assert.deepEqual(wave.state,candidate.right)
  assert.ok(Math.abs(wave.sigma-xi)>1e-3)
})

test('characteristic points sit over the state and invalid input gives nothing',()=>{
  const points=characteristicWavePoints([0,0],p)
  for(const q of points){const state=onManifold(q);state.Ubar.forEach(x=>close(x,0,1e-9));close(state.s,q.s,1e-12)}
  assert.deepEqual(characteristicWavePoints([0,Number.NaN],p),[])
  assert.equal(similarityWavePointAtXi(null,0,p),null)
  assert.equal(similarityWavePointAtXi(candidate,Number.NaN,p),null)
})
