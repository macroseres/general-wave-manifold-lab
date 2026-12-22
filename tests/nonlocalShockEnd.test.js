import test from 'node:test'
import assert from 'node:assert/strict'
import {seededRarefactionCurves} from '../src/geometry/state/seededRarefactionCurves.js'
import {forwardSonicIntersections} from '../src/geometry/state/forwardSonicIntersections.js'

test('a slow nonlocal shock that ends does so on S+, at a point Q_k^{forw,+}',()=>{
  const p={a00:0,b00:0,a10:0,a01:0,b10:1,b01:0,a20:4.5,a11:0,a02:.5,b20:0,b11:1,b02:-.1}
  for(const [u,v] of [[.6,.1],[.6,-1.1],[.9,-.3]]){
    const shock=seededRarefactionCurves({left:[u,v],right:null},p,-20,20).find(({kind})=>kind==='nonlocal')
    assert.equal(shock?.status,'finite-speed-extremum')
    const {tau,Y,zc}=shock.endpoint
    assert.ok(forwardSonicIntersections([u,v],p,'plus').points.some(q=>
      Math.hypot(q.tau-tau,q.Y-Y,q.zc-zc)<1e-7),`U_L=(${u}, ${v})`)
  }
  // Without a finite end it runs to projective infinity, and there is no point to name.
  const open=seededRarefactionCurves({left:[.6,-.7],right:null},p,-20,20).find(({kind})=>kind==='nonlocal')
  assert.equal(open.status,'projective-cutoff')
  assert.equal(open.endpoint,null)
})
