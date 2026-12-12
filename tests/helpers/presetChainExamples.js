import assert from 'node:assert/strict'
import test from 'node:test'
import {currentFluxChainExamples} from '../../src/experiment/currentFluxChainExamples.js'
import {oldWavePreset} from '../../src/math/flux/quadraticFlux.js'

export const chainPatterns = ['CK', 'CR', 'CS', 'KC', 'KK', 'KR', 'KS', 'RC', 'RK', 'RR', 'RS', 'SC', 'SK', 'SR', 'SS']

/** One test per k: the generator reproduces the fifteen menu pairs of the preset.
 * These presets take 15–25 s each, so they are spread over several test files,
 * which node --test runs in parallel. */
export function presetChainTests(cases) {
  for (const [k, examples] of cases) {
    test(`confirms the fifteen menu pairs at k=${k}`, () => {
      const p = oldWavePreset({B1: -1, B2: k})
      const confirmed = [...currentFluxChainExamples(p)]
      assert.deepEqual(confirmed.map(example => example.pattern).sort(), chainPatterns)
      assert.deepEqual(Object.fromEntries(confirmed.map(({pattern, states}) => [pattern, states])),
        Object.fromEntries(examples.map(({pattern, states}) => [pattern, states])))
    })
  }
}
