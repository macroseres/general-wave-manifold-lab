import test from 'node:test'
import assert from 'node:assert/strict'
import {profileAt,profileCurve} from '../src/math/viscous/profileCurve.js'
import {shockPortrait} from '../src/math/viscous/shockPortrait.js'
import {hugoniotPoint} from '../src/math/viscous/transitionalShocks.js'

test('a Burgers shock has the profile −tanh(ζ/2), centred at ζ = 0', () => {
  // u_t + (u²/2)_x = u_xx from 1 to −1, beside an equation that keeps v = 0.
  const p={a20:.5,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:0,b10:0,b01:3}
  const portrait=shockPortrait([1,0],[-1,0],0,p),curve=profileCurve(portrait.orbit,portrait.field)
  assert.ok(portrait.connected&&curve.samples.length>50)
  for(const {zeta,state} of curve.samples)assert.ok(Math.abs(state[0]+Math.tanh(zeta/2))<1e-3)
  assert.ok(Math.abs(profileAt(curve,0)[0])<1e-3)
  assert.equal(profileAt(curve,1e3),null)
})

test('the profile advances in ζ, solves the equation and stops near both ends', () => {
  const p={a20:-1,a11:0,a02:1,a10:0,a01:0,b20:0,b11:2,b02:0,b10:0,b01:0},from=[.59,-1.34]
  const q=hugoniotPoint(from,.35,p),{field,orbit}=shockPortrait(from,q.right,q.speed,p)
  const {samples,to}=profileCurve(orbit,field),jump=Math.hypot(to[0]-from[0],to[1]-from[1])
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i],h=b.zeta-a.zeta,G=field(a.state.map((x,k)=>(x+b.state[k])/2))
    assert.ok(h>0)
    const miss=Math.hypot(...G.map((g,k)=>(b.state[k]-a.state[k])/h-g))/Math.hypot(...G)
    assert.ok(miss<.05,`${i} ${miss}`)
  }
  assert.ok(Math.hypot(samples[0].state[0]-from[0],samples[0].state[1]-from[1])<.03*jump)
  assert.ok(Math.hypot(samples.at(-1).state[0]-to[0],samples.at(-1).state[1]-to[1])<.03*jump)
})

test('an orbit without a jump has no profile', () => assert.equal(profileCurve([[0,0],[1,0],[1,1],[0,0]],()=>[1,0]),null))
