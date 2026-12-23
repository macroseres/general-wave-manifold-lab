import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem,nativeRiemannSummary} from '../src/geometry/state/riemannProblemSolution.js'
import {nativeSceneCandidate} from '../src/geometry/state/nativeRiemannConstruction.js'
import {twoShockMiddleLift} from '../src/geometry/state/reflectedFastWave.js'

const p={...defaultCoefficients}
const close=(a,b,tol=1e-9)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol*(1+Math.abs(v)))

test('the 3D wave comes from a manifold hit: pattern and U_M without any state-space chain',()=>{
  for(const [left,right,pattern] of [[[1,1],[-1,2],'SS'],[[2,-1],[0,-3],'SS'],[[-1,-1.5],[-1,2],'SK'],[[-1,-2],[-1,2],'RK']]){
    const states={left,right}
    const hits=nativeRiemannSummary(states,p).hits
    const candidate=nativeSceneCandidate(states,hits[0])
    assert.equal(candidate.pattern,pattern)
    assert.equal(candidate.status,'native-construction')
    assert.deepEqual(candidate.states,[left,hits[0].middle,right])
    // The independent state-space solution agrees, but it was not used to build the candidate.
    const chain=solveRiemannProblem(states,p,{model:'liu'}).candidates.find(q=>q.pattern===pattern)
    assert.ok(close(chain.middle??chain.states[1],candidate.middle,1e-6))
  }
})

test('a native SS hit carries the same two lifts as the lifted state-space chain',()=>{
  for(const [left,right] of [[[1,1],[-1,2]],[[2,-1],[0,-3]]]){
    const states={left,right}
    const native=twoShockMiddleLift(nativeSceneCandidate(states,nativeRiemannSummary(states,p).hits[0]),p)
    const lifted=twoShockMiddleLift(solveRiemannProblem(states,p,{model:'liu'}).candidates.find(q=>q.kind==='two-shock'),p)
    assert.ok(close(native.position,lifted.position,1e-7))
    assert.ok(close(native.slowPosition,lifted.slowPosition,1e-7))
  }
})

test('no hit, no scene candidate',()=>{
  assert.equal(nativeSceneCandidate({left:[0,0],right:[1,1]},null),null)
  assert.equal(nativeSceneCandidate({left:[0,0]},{pattern:'SS',middle:[0,1]}),null)
})

test('a line reused without its opacity stays visible',()=>{
  const shared=readFileSync(new URL('../src/components/scene/shared.jsx',import.meta.url),'utf8')
  assert.match(shared,/export function Line\(\{[^}]*opacity=1/)
  assert.match(shared,/<DreiLine [^>]*\{\.\.\.props\} opacity=\{opacity\}/)
})

test('the app feeds the scene from the manifold hit and keeps the Estados chain for 2D and comparison',()=>{
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  assert.match(app,/const builtSceneCandidate=useMemo\(\(\)=>nativeSceneCandidate\(riemannStates,nativeHit\)/)
  assert.match(app,/const selectedSceneCandidate=joinAtMiddle\?builtSceneCandidate:null/)
  assert.match(app,/label="Ligar as ondas em P_M"[^>]*disabled=\{!builtSceneCandidate\}/)
  assert.match(app,/nativeHitMarkers=useMemo\(\(\)=>!joinAtMiddle\|\|/)
  assert.doesNotMatch(app,/selectedSceneCandidate=profileCandidates/)
  assert.match(app,/middleCandidate=\{selectedSceneCandidate\}/)
  assert.match(app,/ksConnection=\{ksStateConnection\}/)
})
