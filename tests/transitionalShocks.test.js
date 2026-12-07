import test from 'node:test'
import assert from 'node:assert/strict'
import {hugoniotPoint,transitionalShocks} from '../src/math/viscous/transitionalShocks.js'
import {viscousProfile} from '../src/math/viscous/viscousProfile.js'
import {flux,oldWavePreset} from '../src/math/flux/quadraticFlux.js'

const caseIA=oldWavePreset({B1:-1.5,B2:.5,a:0,c:1})
const left=[-.487,-.021]
const close=(a,b,tol)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<tol,`${a} ≉ ${b}`)

test('the rational parametrization lies on the Hugoniot locus', () => {
  for(const theta of [.3,1.1,2.82,4.4]){
    const point=hugoniotPoint(left,theta,caseIA)
    if(!point)continue
    const Fl=flux(left,caseIA),Fr=flux(point.right,caseIA)
    for(const i of [0,1])
      assert.ok(Math.abs(Fr[i]-Fl[i]-point.speed*(point.right[i]-left[i]))<1e-10)
  }
})

test('case I-A has a saddle → saddle shock leaving U_L, confirmed by integration', () => {
  const found=transitionalShocks(left,caseIA,{samples:180})
  assert.equal(found.status,'found')
  assert.equal(found.shocks.length,1)
  const [shock]=found.shocks
  close(shock.to,[2.3886,-.9761],1e-3)
  assert.ok(Math.abs(shock.speed+.3098)<1e-3)
  const profile=viscousProfile(shock.from,shock.to,shock.speed,caseIA)
  assert.deepEqual([profile.status,profile.kind],['connected','undercompressive'])
})

test('the inverse search recovers the left state of a transitional shock', () => {
  const into=transitionalShocks(left,caseIA,{side:'into',samples:180})
  assert.equal(into.status,'found')
  const [shock]=into.shocks
  const back=transitionalShocks(shock.from,caseIA,{samples:180})
  assert.ok(back.shocks.some(s=>Math.hypot(s.to[0]-left[0],s.to[1]-left[1])<1e-3&&Math.abs(s.speed-shock.speed)<1e-4))
})

test('the default flux has no transitional shock from a generic state', () => {
  assert.equal(transitionalShocks([.3,.1],oldWavePreset(),{samples:180}).status,'none-found')
})
