import test from 'node:test'
import assert from 'node:assert/strict'
import {stateSpaceGeometry} from '../src/geometry/state/stateSpace.js'

test('state-space window handles very large curve samples without overflowing the stack', () => {
  const points = Array.from({length: 400000}, (_, i) => ({u: Math.cos(i), v: 2 * Math.sin(i)}))
  const geometry = stateSpaceGeometry(null, {curves: [{points}], padding: 0})
  assert.ok(geometry)
  assert.ok(Math.abs(geometry.vMin + 2) < 1e-6 && Math.abs(geometry.vMax - 2) < 1e-6)
  assert.ok(Math.abs((geometry.uMin + geometry.uMax) / 2) < 1e-6)
})
