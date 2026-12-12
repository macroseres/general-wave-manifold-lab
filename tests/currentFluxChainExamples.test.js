import assert from 'node:assert/strict'
import test from 'node:test'
import {currentFluxChainExamples} from '../src/experiment/currentFluxChainExamples.js'
import {k10ChainExamples} from '../src/experiment/k10ChainExamples.js'
import {k100ChainExamples} from '../src/experiment/k100ChainExamples.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'

import {chainPatterns as patterns} from './helpers/presetChainExamples.js'

// The preset checks at k=±200 … ±2000 are in currentFluxChainPresetsK*.test.js,
// so the slow generator runs spread over parallel test processes.

test('reconstructs the reflected RK and KR pairs at k=-100 with the standard RH tolerance', () => {
  const p = oldWavePreset({B1: -1, B2: -100})
  const reflect = ([u, v]) => [-u, v]
  for (const [original, pattern] of [['RK', 'KR'], ['KR', 'RK']]) {
    const {states: source} = k100ChainExamples.find(example => example.pattern === original)
    const states = {left: reflect(source.right), right: reflect(source.left)}
    const result = stateConstructionSearch(states, annotatedConstructionRarefactions(states, p),
      riemannHugoniotCurves(states, p), p, true)
    const candidate = result.allProfiles.find(q => q.pattern === pattern && candidateStateGeometry(q, p).complete)
    assert.ok(candidate, pattern)
    const [shock] = candidateStateGeometry(candidate, p).segments.filter(segment => segment.type === 'shock')
    assert.ok(shock.rh.rankineHugoniot && shock.rh.relativeResidual <= 1e-8, pattern)
    assert.ok(shock.weakLax.passes, pattern)
    const [first, second] = candidate.blocks
    const lastLeft = first.segments.at(-1)
    const firstRight = second.segments[0]
    assert.ok((lastLeft.speeds?.at(-1) ?? lastLeft.speed) < (firstRight.speeds?.[0] ?? firstRight.speed), pattern)
  }
})

test('generates no examples when the current flux is excluded', () => {
  assert.deepEqual([...currentFluxChainExamples(oldWavePreset())], [])
})

test('confirms all patterns at a k without a preset of its own', () => {
  const p = oldWavePreset({B1: -1, B2: 1.25})
  assert.deepEqual([...currentFluxChainExamples(p)].map(example => example.pattern).sort(), patterns)
})

test('maps examples into the current coordinates for an oblique contact', () => {
  const base = oldWavePreset({B1: -1, B2: 0.5})
  const {coefficients: p} = transformQuadraticFlux(base, [[1, 3], [-2, -1]], [0.2, -0.3])
  assert.deepEqual([...currentFluxChainExamples(p)].map(example => example.pattern).sort(), patterns)
})

test('reproduces CK, KC and KK at k=10 with complete geometry and ordered speeds', () => {
  const expected = ['CK', 'KC', 'KK']
  assert.deepEqual(k10ChainExamples.map(example => example.pattern), expected)
  for (const {pattern, states, coefficients: p} of k10ChainExamples) {
    const result = stateConstructionSearch(states, annotatedConstructionRarefactions(states, p),
      riemannHugoniotCurves(states, p), p, true)
    const candidate = result.allProfiles.find(q => q.pattern === pattern && candidateStateGeometry(q, p).complete)
    assert.ok(candidate, pattern)
    const [first, second] = candidate.blocks
    const leftSpeed = first.segments.at(-1).speed
    const rightSpeed = second.segments[0].speed
    assert.ok(leftSpeed < rightSpeed, pattern)
    assert.ok(candidate.shocks.every(shock => shock.weakLax.passes), pattern)
  }
  const generated = [...currentFluxChainExamples(k10ChainExamples[0].coefficients)]
  assert.deepEqual(generated.slice(0, 3).map(example => example.pattern), expected)
  assert.deepEqual(generated.map(example => example.pattern).sort(), patterns)
})
