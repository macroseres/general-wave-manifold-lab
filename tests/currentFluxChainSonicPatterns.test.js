import assert from 'node:assert/strict'
import test from 'node:test'
import {currentFluxChainExamples} from '../src/experiment/currentFluxChainExamples.js'
import {k100ChainExamples} from '../src/experiment/k100ChainExamples.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {chainPatterns as patterns} from './helpers/presetChainExamples.js'

for (const k of [25, -25, 100, -100]) {
  test(`constructs and confirms the three sonic patterns away from the presets at k=${k}`, () => {
    const p = oldWavePreset({B1: -1, B2: k})
    const pending = new Set(['CK', 'KC', 'KK'])
    const requireAll = Math.abs(k) === 100
    const confirmed = []
    for (const {pattern, states} of currentFluxChainExamples(p)) {
      confirmed.push(pattern)
      if (k === -100 && (pattern === 'RK' || pattern === 'KR')) {
        const original = pattern === 'RK' ? 'KR' : 'RK'
        const {states: source} = k100ChainExamples.find(example => example.pattern === original)
        assert.deepEqual(states, {
          left: [-source.right[0], source.right[1]],
          right: [-source.left[0], source.left[1]],
        }, pattern)
      }
      if (!pending.has(pattern)) continue
      const result = stateConstructionSearch(states, annotatedConstructionRarefactions(states, p),
        riemannHugoniotCurves(states, p), p, true)
      const candidate = result.allProfiles.find(q => q.pattern === pattern && candidateStateGeometry(q, p).complete)
      assert.ok(candidate, pattern)
      assert.ok(candidate.shocks.every(shock => shock.weakLax.passes), pattern)
      const [first, second] = candidate.blocks
      assert.ok(first.segments.at(-1).speed < second.segments[0].speed, pattern)
      pending.delete(pattern)
      if (!pending.size && !requireAll) break
    }
    assert.deepEqual([...pending], [])
    if (requireAll) assert.deepEqual(confirmed.sort(), patterns)
  })
}
