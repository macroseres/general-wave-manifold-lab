import test from 'node:test'
import assert from 'node:assert/strict'
import {disposeGeometry} from '../src/rendering/graphicsLifecycle.js'

test('geometry cleanup handles null and disposes exactly once per call',()=>{
  let count=0
  disposeGeometry(null)
  disposeGeometry({dispose(){count++}})
  assert.equal(count,1)
})
