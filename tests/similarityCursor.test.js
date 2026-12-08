import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {candidateJumpTraces,similarityStateAtXi} from '../src/geometry/physical/similarityCursor.js'
import {evaluateSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'

const p={...defaultCoefficients}
const candidate=solveRiemannProblem({left:[-1,-1.5],right:[-1,2]},p,{model:'liu'}).candidates.find(q=>q.pattern==='SK')

test('away from the waves the shared ξ gives the state of the self-similar solution',()=>{
  const [slow]=candidateJumpTraces(candidate)
  const xi=slow.speed+1
  const cursor=similarityStateAtXi(candidate,xi,.01)
  assert.equal(cursor.jump,undefined)
  assert.deepEqual(cursor.state,evaluateSelfSimilarCandidate(candidate,xi))
})

test('near a shock the shared ξ snaps to it and reports both of its states',()=>{
  const traces=candidateJumpTraces(candidate)
  assert.ok(traces.length>=2)
  assert.ok(traces.every((trace,i)=>!i||trace.speed>=traces[i-1].speed))
  const shock=traces[0]
  const cursor=similarityStateAtXi(candidate,shock.speed+.004,.01)
  assert.equal(cursor.jump,true)
  assert.equal(cursor.xi,shock.speed)
  assert.deepEqual([cursor.left,cursor.right],[shock.left,shock.right])
  assert.equal(similarityStateAtXi(candidate,shock.speed+.004,0).jump,undefined)
  assert.equal(similarityStateAtXi(null,0),null)
  assert.equal(similarityStateAtXi(candidate,Number.NaN),null)
})
