import test from 'node:test'
import assert from 'node:assert/strict'
import {shockPortrait} from '../src/math/viscous/shockPortrait.js'
import {hugoniotPoint} from '../src/math/viscous/transitionalShocks.js'
import {fieldArrows} from '../src/geometry/state/fieldArrows.js'
import {P,sx,sy} from '../src/geometry/state/stateSpaceView.js'

const p={a20:-1,a11:0,a02:1,a10:0,a01:0,b20:0,b11:2,b02:0,b10:0,b01:0}
const from=[.59,-1.34]
const shockAt=theta=>{const q=hugoniotPoint(from,theta,p);return shockPortrait(from,q.right,q.speed,p)}

test('the portrait lists U₋, U₊ and the other equilibria of the shock', () => {
  const portrait=shockAt(.35)
  assert.deepEqual(portrait.equilibria.map(q=>q.role),['from','to','other','other'])
  for(const {state} of portrait.equilibria)assert.ok(Math.hypot(...portrait.field(state))<1e-9)
})

test('an admissible shock has an orbit from U₋ to U₊', () => {
  const portrait=shockAt(.35)
  assert.equal(portrait.connected,true)
  assert.equal(portrait.kind,'lax-1')
  assert.deepEqual(portrait.orbit[0],portrait.equilibria[0].state)
  assert.deepEqual(portrait.orbit.at(-1),portrait.equilibria[1].state)
})

test('without an orbit the closest trajectory stops at its closest approach', () => {
  const portrait=shockAt(1.35)
  assert.equal(portrait.status,'no-connection')
  assert.ok(portrait.orbit.length>2)
  const [a,b]=portrait.equilibria.map(q=>q.state),d=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
  const jump=d(a,b)
  const leaves=d(portrait.orbit[0],a)<1e-2*jump,arrives=d(portrait.orbit.at(-1),b)<1e-2*jump
  assert.ok(leaves!==arrives)
})

test('each saddle has two stable and two unstable branches', () => {
  const portrait=shockAt(.35),saddles=portrait.equilibria.filter(q=>q.type==='saddle').length
  assert.equal(portrait.separatrices.length,4*saddles)
  assert.equal(portrait.separatrices.filter(q=>q.stable).length,2*saddles)
})

test('a jump of zero amplitude has no portrait', () => assert.equal(shockPortrait(from,from,0,p),null))

test('field arrows point along the field on the plane and stay inside the disk', () => {
  const plane={uMin:-1,uMax:1,vMin:-1,vMax:1}
  const [,x0,y0,x1,y1]=/^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/.exec(fieldArrows(()=>[0,1],plane)).map(Number)
  assert.equal(x0,x1)
  assert.ok(y1<y0&&x0>P)
  const disk={radial:true},rim=Math.hypot(sx({u:1e9,v:0},disk)-sx({u:0,v:0},disk),0)
  const tails=[...fieldArrows(()=>[1,0],disk).matchAll(/M([\d.]+) ([\d.]+)L[\d.]+ [\d.]+M/g)]
  assert.ok(tails.length>50)
  for(const [,x,y] of tails)assert.ok(Math.hypot(x-sx({u:0,v:0},disk),y-sy({u:0,v:0},disk))<rim+8)
})
