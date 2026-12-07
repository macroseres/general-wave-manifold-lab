import test from 'node:test'
import assert from 'node:assert/strict'
import {quadraticRoots, cubicRealRoots} from '../src/math/numerics/polynomialRoots.js'
import {adaptiveRK4Step} from '../src/math/numerics/integration.js'

const relativeError = (x, exact) => Math.abs(x - exact) / Math.abs(exact)

test('quadratic roots keep full precision when b^2 >> 4ac', () => {
  // x^2 + 1e8 x + 1 = 0: roots ~ -1e-8 and ~ -1e8. The naive formula loses
  // every significant digit of the small root to cancellation.
  const [small, large] = [...quadraticRoots(1, 1e8, 1)].sort((a, b) => b - a)
  assert.ok(relativeError(small, -1.0000000000000000e-8) < 1e-12, `small root ${small}`)
  assert.ok(relativeError(large, -1e8) < 1e-12, `large root ${large}`)
  // Same case with b < 0 exercises the other branch of the stable form.
  const [low, high] = [...quadraticRoots(1, -1e8, 1)].sort((a, b) => a - b)
  assert.ok(relativeError(low, 1e-8) < 1e-12, `small root ${low}`)
  assert.ok(relativeError(high, 1e8) < 1e-12, `large root ${high}`)
})

test('quadratic roots keep the documented order and handle a zero root', () => {
  assert.deepEqual(quadraticRoots(1, -3, 2), [1, 2])
  assert.deepEqual(quadraticRoots(-1, 3, -2), [2, 1])
  assert.deepEqual(quadraticRoots(1, -5, 0), [0, 5])
  assert.deepEqual(quadraticRoots(1, 0, 0), [0])
})

test('cubic roots of widely separated factors are found in order', () => {
  // (x - 1)(x - 2)(x - 1e6). The small roots are not polished (see the note in
  // polynomialRoots.js), so only a loose bound is asserted here.
  const roots = cubicRealRoots(1, -(1e6 + 3), 3e6 + 2, -2e6)
  assert.equal(roots.length, 3)
  for (const [x, exact] of roots.map((x, i) => [x, [1, 2, 1e6][i]])) {
    assert.ok(relativeError(x, exact) < 1e-4, `root ${x} vs ${exact}`)
  }
})

test('adaptive RK4 rejects a state with a NaN component under the default norm', () => {
  // The field becomes NaN in its second component once the state leaves x<1.
  const field = s => [1, s.x < 1 ? 0 : Number.NaN]
  const add = (s, v, h) => ({x: s.x + h * v[0], y: s.y + h * v[1]})
  const result = adaptiveRK4Step({x: 0.99, y: 0}, 0.1, field, add)
  assert.equal(result.kind, 'failure')
  assert.equal(result.reason, 'nonfinite_state')
  // A regular step is still accepted, and non-numeric fields are ignored.
  const ok = adaptiveRK4Step({x: 0, y: 0, label: 'seed'}, 0.01, () => [1, 0], add)
  assert.equal(ok.kind, 'accepted')
})
