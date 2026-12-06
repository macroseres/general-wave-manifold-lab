import test from 'node:test'
import assert from 'node:assert/strict'
import { auditBtPaths } from '../src/geometry/sonic/btCurveDiagnostics.js'
import { btImplicitResidual } from '../src/geometry/sonic/continueBtCurve.js'
import { btRealPolesCoefficients,btRealPolesManifoldPaths } from '../src/geometry/sonic/btDiskProjection.js'

const p={a20:-4.5,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:-.1,b10:1,b01:0}
test('BT diagnostic flags off-locus points without hiding them',()=>{
  const q=[0,0,0]
  const r=btImplicitResidual(q,p)
  assert.ok(r)
  const result=auditBtPaths([[q]],p,{residualTolerance:1e-15})
  assert.equal(result.points,1)
  assert.equal(result.polylines,1)
  assert.equal(result.invalid,Math.max(...r.map(Math.abs))>1e-15?1:0)
})
test('BT diagnostic reports empty geometry without inventing completeness',()=>{
  const result=auditBtPaths([],p)
  assert.equal(result.points,0)
  assert.equal(result.polylines,0)
})

test('all BT branches for the real-pole flow reach a 3D window boundary',()=>{
  const window={tauMin:-1,tauMax:12,YMin:-6,YMax:6}
  for(const side of ['minus','plus']){
    const paths=btRealPolesManifoldPaths(btRealPolesCoefficients,window,side)
    assert.equal(paths.length,4)
    for(const path of paths)for(const [tau,y,zc] of [path[0],path.at(-1)]){
      assert.ok(Math.min(Math.abs(tau+1),Math.abs(tau-12),Math.abs(Math.abs(y)-6),Math.abs(Math.abs(zc)-.999))<1e-8)
    }
    const minusCoordinates=side==='minus'?paths:paths.map(path=>path.map(([tau,y,zc])=>[tau,-y,zc]))
    assert.equal(auditBtPaths(minusCoordinates,btRealPolesCoefficients).invalid,0)
  }
})
