import test from 'node:test'
import assert from 'node:assert/strict'
import { btImplicitResidual } from '../src/geometry/sonic/continueBtCurve.js'
import { btRealPolesCoefficients,btRealPolesManifoldPaths } from '../src/geometry/sonic/btDiskProjection.js'

test('all BT branches for the real-pole flow reach a 3D window boundary',()=>{
  const window={tauMin:-1,tauMax:12,YMin:-6,YMax:6}
  for(const side of ['minus','plus']){
    const paths=btRealPolesManifoldPaths(btRealPolesCoefficients,window,side)
    assert.equal(paths.length,4)
    for(const path of paths)for(const [tau,y,zc] of [path[0],path.at(-1)]){
      assert.ok(Math.min(Math.abs(tau+1),Math.abs(tau-12),Math.abs(Math.abs(y)-6),Math.abs(Math.abs(zc)-.999))<1e-8)
    }
    const minusCoordinates=side==='minus'?paths:paths.map(path=>path.map(([tau,y,zc])=>[tau,-y,zc]))
    for(const path of minusCoordinates)for(const q of path){
      const r=btImplicitResidual(q,btRealPolesCoefficients)
      assert.ok(r&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e-6),`off-locus point ${q}`)
    }
  }
})
