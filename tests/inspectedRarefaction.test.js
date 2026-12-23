import test from 'node:test'
import assert from 'node:assert/strict'
import {rarefactionThroughPoint} from '../src/geometry/state/rarefactionPortrait.js'

const p={a00:0,b00:0,a10:0,a01:0,b10:1,b01:0,a20:4.5,a11:0,a02:.5,b20:0,b11:1,b02:-.1}

test('an inspected point of the characteristic surface lies on its own rarefaction curve',()=>{
  for(const point of [{tau:.4,Y:0,zc:.3},{tau:-.5,Y:0,zc:-.4},{tau:.2,Y:0,zc:.7}]){
    const curves=rarefactionThroughPoint(point,p,-1,1)
    assert.ok(curves.length)
    assert.ok(curves.some(({points})=>points.some(q=>Math.hypot(q.tau-point.tau,q.zc-point.zc)<1e-12)))
    for(const {branch,points} of curves){
      assert.match(branch,/^(slow|fast)$/)
      assert.ok(points.every(q=>q.tau>=-1&&q.tau<=1))
    }
  }
})

test('a point off the characteristic surface has no rarefaction curve',()=>{
  assert.deepEqual(rarefactionThroughPoint({tau:.4,Y:.2,zc:.3},p,-1,1),[])
  assert.deepEqual(rarefactionThroughPoint(null,p,-1,1),[])
})
