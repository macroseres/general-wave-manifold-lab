import test from 'node:test'
import assert from 'node:assert/strict'
import {shockPortrait} from '../src/math/viscous/shockPortrait.js'
import {hugoniotPoint} from '../src/math/viscous/transitionalShocks.js'
import {flowLinePaths,flowLines} from '../src/geometry/state/flowLines.js'
import {portraitCurves} from '../src/config/viscousPortrait.js'
import {DISK_RADIUS,H,W,sx,sy} from '../src/geometry/state/stateSpaceView.js'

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

test('flow lines follow the sense of the field and keep apart', () => {
  const plane={uMin:-1,uMax:1,vMin:-1,vMax:1},lines=flowLines(()=>[0,1],plane).map(line=>line.points)
  assert.ok(lines.length>15)
  for(const line of lines)assert.ok(line[0][1]>line.at(-1)[1]&&Math.abs(line[0][0]-line.at(-1)[0])<1e-6)
  const abscissas=lines.map(line=>line[0][0]).sort((a,b)=>a-b)
  assert.ok(abscissas.every((x,i)=>i===0||x-abscissas[i-1]>=17))
})

test('flow lines start beside the curves already drawn, never run over them, and reach the attractor',()=>{
  const portrait=shockAt(.35),drawn=portraitCurves(portrait),view={radial:true},gap=34
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const curves=drawn.flatMap(points=>points.map(([u,v])=>[sx({u,v},view),sy({u,v},view)]))
  const drawnLines=flowLines(portrait.field,view,{drawn,gap}),lines=drawnLines.map(line=>line.points)
  for(const {points,weights} of drawnLines)points.forEach((q,i)=>{
    const nearest=Math.min(...curves.map(other=>distance(q,other)))
    assert.ok(nearest>.08*gap)
    // Next to a curve a line has faded out, so it does not end in a cut.
    if(nearest<.15*gap)assert.ok(weights[i]<.15)
  })
  for(const line of lines)assert.ok(line.length*3>=1.5*gap)
  const sinks=portrait.equilibria.filter(q=>q.type.startsWith('attract')).map(({state:[u,v]})=>[sx({u,v},view),sy({u,v},view)])
  for(const sink of sinks)assert.ok(lines.some(line=>distance(line.at(-1),sink)<gap))
})

test('flow lines of a centre and of a portrait stay finite and inside the disk', () => {
  const portrait=shockAt(.35)
  for(const field of [([u,v])=>[-v,u],portrait.field]){
    const lines=flowLines(field,{radial:true})
    assert.ok(lines.length>5)
    for(const {points} of lines)for(const [x,y] of points)assert.ok(Math.hypot(x-W/2,y-H/2)<=DISK_RADIUS)
    const {curves,heads}=flowLinePaths(lines)
    assert.doesNotMatch(curves+heads,/NaN|Infinity/)
    assert.ok(heads.split('Z').length>lines.length/2)
  }
})
