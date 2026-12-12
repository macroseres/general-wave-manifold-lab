import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {refineWaveIntersection} from '../src/math/solution/waveIntersectionCorrector.js'
import {searchSingleWaveCandidates,evaluateSingleWave} from '../src/math/solution/singleWaveCandidates.js'
import {forwardLiuOnFiniteFibre,hugoniotComponentDetached} from '../src/math/solution/forwardLiuOnFiniteFibre.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {candidateSegments} from '../src/math/solution/candidateSegments.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'

// Decoupled flux F = (u²/2, v²/2 + 3v): λ_slow = u and λ_fast = v + 3 while u < v + 3.
const decoupled={a20:.5,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:.5,b10:0,b01:3}

test('the intersection corrector meets two crossing polylines at their crossing',()=>{
  const line=(from,to)=>({points:[from,to]})
  const evaluate=(curve,t)=>{
    const [a,b]=curve.points
    return {point:[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}
  }
  const a=line([0,0],[2,2]),b=line([0,2],[2,0])
  const result=refineWaveIntersection(a,b,{aIndex:.3,bIndex:.7},evaluate,{maxIterations:20,junctionTolerance:1e-12})
  assert.ok(result)
  assert.ok(Math.hypot(result.middle[0]-1,result.middle[1]-1)<1e-12)
  const parallel=line([0,1],[2,3])
  assert.equal(refineWaveIntersection(a,parallel,{aIndex:.5,bIndex:.5},evaluate,{maxIterations:20,junctionTolerance:1e-12}),null)
})

test('a single slow Lax shock joins the data directly',()=>{
  const states={left:[1,0],right:[0,0]}
  const {candidates}=searchSingleWaveCandidates(states,[],decoupled)
  const shock=candidates.find(q=>q.pattern==='S')
  assert.ok(shock)
  assert.equal(shock.segments[0].family,'slow')
  assert.ok(Math.abs(shock.segments[0].speed-.5)<1e-12)
  assert.deepEqual(evaluateSingleWave(shock,.4),[1,0])
  assert.deepEqual(evaluateSingleWave(shock,.6),[0,0])
})

test('a single slow rarefaction joins the data directly',()=>{
  const states={left:[0,0],right:[1,0]}
  const {candidates}=searchSingleWaveCandidates(states,constructionRarefactionBranches(states,decoupled),decoupled)
  const fan=candidates.find(q=>q.pattern==='R')
  assert.ok(fan)
  assert.equal(fan.segments[0].family,'slow')
  const U=evaluateSingleWave(fan,.5)
  assert.ok(Math.hypot(U[0]-.5,U[1])<1e-6)
  assert.deepEqual(evaluateSingleWave(fan,-1),[0,0])
  assert.deepEqual(evaluateSingleWave(fan,2),[1,0])
})

test('equal data give the constant solution',()=>{
  const {candidates}=searchSingleWaveCandidates({left:[.3,.4],right:[.3,.4]},[],decoupled)
  assert.equal(candidates.length,1)
  assert.equal(candidates[0].segments.length,0)
})

test('the shocks of a validated two-shock solution satisfy Liu on their fibre',()=>{
  // Problem 6 of the audit problems (seed 99) is a validated SS.
  let seed=99
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const problems=Array.from({length:7},()=>({left:[random()*4-2,random()*4-2],right:[random()*4-2,random()*4-2]}))
  const solution=solveRiemannProblem(problems[6],defaultCoefficients)
  const index=solution.candidates.findIndex(q=>q.pattern==='SS')
  assert.equal(solution.statuses[index],'validated')
  const shocks=candidateSegments(solution.candidates[index]).filter(q=>q.type==='shock')
  assert.equal(shocks.length,2)
  for(const shock of shocks){
    assert.equal(forwardLiuOnFiniteFibre(shock,defaultCoefficients)?.status,'continuous-liu-compatible')
    assert.equal(hugoniotComponentDetached(shock.from,shock.to,defaultCoefficients),false)
  }
})
