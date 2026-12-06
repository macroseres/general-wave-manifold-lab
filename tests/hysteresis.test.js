import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {projectedHysteresisLoci} from '../src/geometry/sharedProjectedLoci.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {hysteresisPaths} from '../src/geometry/sonic/hysteresis.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {defaultCoefficients as p} from '../src/math/flux/quadraticFlux.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {sonicImplicit} from '../src/math/sonic/sonic.js'
import {stateFiberPoint} from '../src/math/state/fibers.js'

test('hysteresis lies on the sonic sheets and is tangent to the opposite fixed-state fibre',()=>{
  const paths=hysteresisPaths(p,{tauMin:-1,tauMax:1,YMin:-6,YMax:6})
  assert.ok(paths.plus.length>0)
  assert.deepEqual(paths.minus,paths.plus.map(path=>path.map(([tau,Y,zc])=>[tau,-Y,zc])))
  for(const [side,segments] of Object.entries(paths)){
    for(const [tau,Y,zc] of segments.flat()){
      const z=zFromZc(zc)
      const state=waveState(tau,Y,z,p)
      const fixed=side==='plus'?state.Um:state.Up
      const fibreSide=side==='plus'?'minus':'plus'
      const alongFibre=value=>{
        const point=stateFiberPoint(fixed,value,p,fibreSide)
        return sonicImplicit(point.tau,point.Y,value,p,side)
      }
      const step=1e-5*(1+Math.abs(z))
      assert.ok(Math.abs(alongFibre(z))<1e-7)
      assert.ok(Math.abs(alongFibre(z+step)-alongFibre(z-step))/(2*step)<1e-6)
    }
  }
})


test('II-C has separate radial hysteresis branches with certified directions at the pole',()=>{
  const {coefficients}=schaefferShearerExamples.find(example=>example.id==='iic')
  const [left,right]=projectedHysteresisLoci(coefficients,{radial:true})
  assert.deepEqual(left.projected.minus,right.projected.plus)
  assert.deepEqual(left.projected.plus,right.projected.minus)
  for(const paths of Object.values(right.projected)){
    assert.equal(paths.length,2)
    const ends=[paths[0].at(-1),paths[1][0]]
    const samples=[paths[0].at(-2),paths[1][1]]
    for(const [i,end] of ends.entries()){
      const sample=samples[i],norm=Math.hypot(sample.u,sample.v)
      assert.equal(end.atInfinity,true)
      assert.ok(Math.abs(Math.hypot(end.u,end.v)-1)<1e-12)
      assert.ok(Math.hypot(end.u-sample.u/norm,end.v-sample.v/norm)<1e-3)
      assert.ok(norm>100)
    }
    assert.ok(Math.hypot(ends[0].u+ends[1].u,ends[0].v+ends[1].v)<1e-12)
    assert.ok(!paths[0][0].atInfinity&&!paths[1].at(-1).atInfinity)
  }
})
