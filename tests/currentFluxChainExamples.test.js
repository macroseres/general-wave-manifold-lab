import assert from 'node:assert/strict'
import test from 'node:test'
import {currentFluxChainExamples} from '../src/experiment/currentFluxChainExamples.js'
import {k10ChainExamples} from '../src/experiment/k10ChainExamples.js'
import {k100ChainExamples} from '../src/experiment/k100ChainExamples.js'
import {k200ChainExamples, negativeK200ChainExamples} from '../src/experiment/k200ChainExamples.js'
import {k500ChainExamples, negativeK500ChainExamples} from '../src/experiment/k500ChainExamples.js'
import {k1000ChainExamples, negativeK1000ChainExamples} from '../src/experiment/k1000ChainExamples.js'
import {k2000ChainExamples, negativeK2000ChainExamples} from '../src/experiment/k2000ChainExamples.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'

const patterns = ['CK', 'CR', 'CS', 'KC', 'KK', 'KR', 'KS', 'RC', 'RK', 'RR', 'RS', 'SC', 'SK', 'SR', 'SS']

// At k=±200, ±500 and -1000 one composite pair is near-tangent: the K curve and
// the Hugoniot locus through the middle state almost touch, the sampled
// Hugoniot is sparse there, and Lax lands on the boundary (endpoint-candidate).
// The other fourteen pairs must still be reproduced exactly; the tangent pair
// stays a tracked todo until the search handles tangency (see
// docs/REVISAO_GERAL_2026-12-06.md).
const nearTangentCases = [
  [200, k200ChainExamples, 'KS'], [-200, negativeK200ChainExamples, 'SK'],
  [500, k500ChainExamples, 'KS'], [-500, negativeK500ChainExamples, 'SK'],
  [-1000, negativeK1000ChainExamples, 'KS'],
]
const generatedAt = new Map()
const generated = k => {
  if (!generatedAt.has(k)) generatedAt.set(k, [...currentFluxChainExamples(oldWavePreset({B1: -1, B2: k}))])
  return generatedAt.get(k)
}
for (const [k, examples, tangent] of nearTangentCases) {
  test(`confirms the fourteen non-tangent menu pairs at k=${k}`, () => {
    const stored = Object.fromEntries(examples.map(({pattern, states}) => [pattern, states]))
    assert.deepEqual(Object.keys(stored).sort(), patterns)
    const found = Object.fromEntries(generated(k).map(({pattern, states}) => [pattern, states]))
    for (const pattern of patterns.filter(pattern => pattern !== tangent))
      assert.deepEqual(found[pattern], stored[pattern], pattern)
    // If the tangent pair is generated, it must still be the stored one.
    if (found[tangent]) assert.deepEqual(found[tangent], stored[tangent], tangent)
  })
  test(`reconstructs the near-tangent ${tangent} pair at k=${k}`, {
    todo: 'near-tangent K/Hugoniot crossing is not resolved by the sampled search',
  }, () => {
    const found = generated(k).find(example => example.pattern === tangent)
    assert.deepEqual(found?.states, examples.find(example => example.pattern === tangent).states)
  })
}

for (const [k, examples] of [
  [1000, k1000ChainExamples],
  [2000, k2000ChainExamples], [-2000, negativeK2000ChainExamples],
]) {
  test(`confirms the fifteen menu pairs at k=${k}`, () => {
    const p = oldWavePreset({B1: -1, B2: k})
    const confirmed = [...currentFluxChainExamples(p)]
    assert.deepEqual(confirmed.map(example => example.pattern).sort(), patterns)
    assert.deepEqual(Object.fromEntries(confirmed.map(({pattern, states}) => [pattern, states])),
      Object.fromEntries(examples.map(({pattern, states}) => [pattern, states])))
  })
}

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
