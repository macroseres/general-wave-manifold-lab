import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { projectedBtDiskLoci, projectedBtLoci, projectedCoincidenceLocus, sharedProjectedLoci } from '../src/geometry/sharedProjectedLoci.js'
import { defaultCoefficients, jacobian } from '../src/math/flux/quadraticFlux.js'
import { inflectionCoincidencePoints } from '../src/math/sonic/intersections.js'

test('same wave-manifold loci supply both state-space projections',()=>{
  const loci=sharedProjectedLoci(defaultCoefficients,{tauMin:-1,tauMax:1,YMin:-6,YMax:6})
  assert.deepEqual(loci.map(item=>item.id),['E','DS','J'])
  for (const locus of loci) {
    assert.equal(locus.projected.minus.length,locus.projected.plus.length)
    for (const side of ['minus','plus']) {
      for (const path of locus.projected[side]) {
        assert.ok(path.length>=2)
        assert.ok(path.every(point=>Number.isFinite(point.u)&&Number.isFinite(point.v)))
      }
    }
  }
})

test('coincidence in the real-pole experiment keeps both full discriminant branches',()=>{
  const p={...defaultCoefficients,b20:4}
  const {minus,plus}=projectedCoincidenceLocus(p,false).projected
  assert.equal(plus.length,2)
  assert.deepEqual(minus,plus)
  for(const branch of plus){
    assert.ok([branch[0],branch.at(-1)].every(({u,v})=>Math.hypot(u,v)>100))
    for(const {u,v} of branch){
      const [[a,b],[c,d]]=jacobian([u,v],p)
      const diagonal=(a-d)**2,offDiagonal=4*b*c
      assert.ok(Math.abs(diagonal+offDiagonal)<1e-8*Math.max(1,diagonal,Math.abs(offDiagonal)))
    }
  }
})

test('both 3D loci pass continuously through the real-pole contact',()=>{
  const p={...defaultCoefficients,b20:4},window={tauMin:-1,tauMax:12,YMin:-6,YMax:6}
  const [{tau,zc}]=inflectionCoincidencePoints(p,window)
  const [coincidence,,inflection]=sharedProjectedLoci(p,window)
  assert.ok(coincidence.paths.some(path=>{
    const index=path.findIndex(([t,y,z])=>t===tau&&y===0&&z===zc)
    return index>0&&index<path.length-1
  }))
  assert.equal(inflection.paths.filter(segment=>segment.some(({tau:t,zc:z})=>t===tau&&z===zc)).length,2)
})


test('inflection locus J has finite 3D vertices on the characteristic plane',()=>{
  const loci=sharedProjectedLoci(defaultCoefficients,{tauMin:-5,tauMax:5,YMin:-6,YMax:6})
  const j=loci.find(item=>item.id==='J')
  assert.ok(j.paths.length>0,'expected J paths in the sampled domain')
  for(const path of j.paths)for(const point of path){
    assert.ok([point.tau,point.Y,point.zc].every(Number.isFinite))
    assert.equal(point.Y,0)
  }
})

test('BT reflection exchanges the state projections and preserves both curves',()=>{
  const [minus,plus]=projectedBtLoci(defaultCoefficients,{tauMin:-1,tauMax:1,YMin:-6,YMax:6})
  assert.equal(minus.id,'BT-')
  assert.equal(plus.id,'BT+')
  assert.ok(minus.projected.minus.some(path=>path.length>2))
  assert.ok(minus.projected.plus.some(path=>path.length>2))
  assert.deepEqual(plus.projected.minus,minus.projected.plus)
  assert.deepEqual(plus.projected.plus,minus.projected.minus)
})


test('BT disk keeps finite II-C curves inside and separates the ends at genuine poles',()=>{
  const {coefficients}=schaefferShearerExamples.find(example=>example.id==='iic')
  const [left,right]=projectedBtDiskLoci(coefficients)
  assert.deepEqual(left.projected.minus,right.projected.plus)
  assert.deepEqual(left.projected.plus,right.projected.minus)
  for(const paths of Object.values(left.projected)){
    assert.equal(paths.length,1)
    assert.deepEqual(paths[0][0],paths[0].at(-1))
    assert.ok(paths[0].every(point=>!point.atInfinity))
  }

  const [unbounded]=projectedBtDiskLoci({...defaultCoefficients,b20:4})
  const [plane]=projectedBtDiskLoci({...defaultCoefficients,b20:4},{radial:false})
  for(const [side,paths] of Object.entries(unbounded.projected)){
    assert.equal(paths.length,2)
    const endpoints=paths.flatMap(path=>[path[0],path.at(-1)]).filter(point=>point.atInfinity)
    assert.equal(endpoints.length,4)
    assert.ok(endpoints.every(({u,v})=>Math.abs(Math.hypot(u,v)-1)<1e-12))
    assert.deepEqual(plane.projected[side],paths.map(path=>path.filter(point=>!point.atInfinity)))
    assert.ok(plane.projected[side].every(path=>[path[0],path.at(-1)].every(({u,v})=>Math.hypot(u,v)>100)))
  }
})
