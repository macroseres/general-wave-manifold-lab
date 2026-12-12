import test from 'node:test'
import assert from 'node:assert/strict'
import {clipStatePolyline} from '../src/geometry/state/stateSpace.js'

test('a point cut on the window edge does not inherit the event of the sample outside',()=>{
  const [piece]=clipStatePolyline([{u:0,v:0,tau:0,zc:0},{u:2,v:0,event:'coincidence',tau:1,zc:.3}],{uMin:-1,uMax:1,vMin:-1,vMax:1})
  const edge=piece.at(-1)
  assert.equal(edge.u,1)
  assert.equal(edge.event,undefined)
  assert.equal(edge.tau,.5)
  assert.ok(Math.abs(edge.zc-.15)<1e-15)
})
