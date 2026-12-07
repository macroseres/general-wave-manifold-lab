import test from 'node:test'
import assert from 'node:assert/strict'
import {caseIvChainExamples} from '../src/experiment/caseIvChainExamples.js'
import {compareNativeWithCandidates,nativeRiemannSummary,solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'

test('the two constructions are independent and compared only afterwards',()=>{
  const example=caseIvChainExamples.find(q=>q.pattern==='RK')
  const native=nativeRiemannSummary(example.states,example.coefficients)
  // The intrinsic summary carries no state-space candidate.
  assert.ok(native.hits.every(hit=>!('candidates' in hit)))
  assert.doesNotThrow(()=>structuredClone(native))
  const solution=solveRiemannProblem(example.states,example.coefficients,{model:'liu'})
  assert.deepEqual(solution.candidates.map(q=>q.pattern),['RK'])
  assert.equal(solution.selection.status,'unique-validated')
  const comparison=compareNativeWithCandidates(native,solution.candidates)
  assert.equal(comparison.chains[0].status,'matched')
  assert.deepEqual(comparison.hits[comparison.chains[0].hit].candidates,[0])
})

test('a chain with three states per wave pair is reported as not two-wave',()=>{
  const comparison=compareNativeWithCandidates({hits:[]},[{kind:'transitional-chain',pattern:'RTS',states:[[0,0],[1,1],[2,2],[3,3]]}])
  assert.equal(comparison.chains[0].status,'not-two-wave')
})
