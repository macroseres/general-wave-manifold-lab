import test from 'node:test'
import assert from 'node:assert/strict'
import {exceptionalHugoniotSegments,figure3a,figure3aComparison,figure3aReference,figure3AxisCase,figure3AxisWindow} from '../src/experiment/isaacsonFigure3a.js'
import {riemannHugoniotCurve} from '../src/geometry/state/riemannHugoniot.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {isSectorStudy,sectorPosition,sectorShockArcs,sectorSpectralData,sectorState} from '../src/experiment/isaacsonFigure3Sectors.js'

const {left,coefficients:p,window}=figure3a
const jump=right=>directShockDiagnostic(left,right,p)

test('the numerical circle and the exceptional axial component match the analytic Hugoniot',()=>{
  assert.equal(figure3AxisCase(left,p),'a')
  const circle=riemannHugoniotCurve(left,p,'forward')
  const axis=exceptionalHugoniotSegments(left,p,window)
  assert.equal(axis.length,1)
  assert.deepEqual(axis[0].points[0],{u:window.uMin,v:0})
  assert.ok(Math.abs(axis[0].points.at(-1).u-window.uMax)<1e-12)
  const comparison=figure3aComparison(circle,axis)
  assert.ok(comparison.circle.count>100&&comparison.circle.max<1e-12)
  assert.ok(comparison.axis.count>100&&comparison.axis.max===0)
  for(const {u,v} of figure3aReference(window.uMin,window.uMax).circle)
    assert.ok(jump([u,v]).kind==='coincident'||jump([u,v]).rankineHugoniot)
  assert.equal(exceptionalHugoniotSegments(left,p,{...window,vMin:0.5}).length,0)
})

test('samples on both components distinguish Table 1 interiors and sonic boundaries',()=>{
  for(const [state,name] of [[[-1,2],'one-shock'],[[0.5,0],'two-shock'],[[-2,0],'compressive'],[[2,0],'two-expansive']]){
    const report=jump(state)
    assert.ok(report.rankineHugoniot)
    assert.equal(report.configuration.name,name)
  }
  assert.equal(jump([-3,0]).configuration.kind,'sonic-boundary')
  assert.equal(jump(left).kind,'coincident')
})

test('the sector sweep follows the slow parabola and has an exact reference at the boundary',()=>{
  for(let i=0;i<=100;i++){
    const left=sectorState(i)
    assert.ok(isSectorStudy(left,p))
    assert.ok(Math.abs(sectorPosition(left)-i)<1e-12)
    assert.equal(sectorSpectralData(left).figure,i===50?'c':i<50?'b':'d')
  }
  const left=sectorState(50)
  const antipodalShock=directShockDiagnostic(left,left.map(value=>-value),p)
  assert.ok(antipodalShock.rankineHugoniot)
  assert.equal(antipodalShock.speed,0)
  assert.deepEqual(antipodalShock.configuration.boundaries.map(({side,family})=>[side,family]),[['minus',1],['plus',2]])
})

test('the compressive class disappears at the limiting state and stays absent in the second sector',()=>{
  for(const [position,compressive] of [[0,true],[49,true],[50,false],[51,false],[100,false]]){
    const left=sectorState(position)
    const arcs=sectorShockArcs(riemannHugoniotCurve(left,p,'forward'),left,p)
    assert.equal(arcs.some(({key})=>key==='compressive'),compressive)
    assert.ok(arcs.some(({key})=>key==='one-shock'))
    assert.ok(arcs.some(({key})=>key==='two-shock'))
  }
})

test('Figure 3(e) has a reflected circle and four sampled strict shock types',()=>{
  const left=[-1,0]
  const bounds=figure3AxisWindow('e')
  const circle=riemannHugoniotCurve(left,p,'forward')
  const axis=exceptionalHugoniotSegments(left,p,bounds)
  assert.equal(figure3AxisCase(left,p),'e')
  assert.ok(figure3aComparison(circle,axis,-1).circle.max<1e-12)
  assert.equal(figure3aComparison(circle,axis,-1).axis.max,0)
  const types=new Set(sectorShockArcs([...circle,...axis],left,p).map(arc=>arc.key))
  assert.deepEqual(types,new Set(['one-shock','one-expansive','expansive','two-expansive']))
})

test('Figure 3(f) has only the axial Hugoniot and a repeated left eigenvalue',()=>{
  const left=[0,0]
  assert.equal(figure3AxisCase(left,p),'f')
  const bounds=figure3AxisWindow('f')
  const circle=riemannHugoniotCurve(left,p,'forward')
  const axis=exceptionalHugoniotSegments(left,p,bounds)
  assert.equal(figure3aReference(bounds.uMin,bounds.uMax,0).circle.length,0)
  assert.ok(circle.every(({points})=>points.every(({u,v})=>u===0&&v===0)))
  assert.deepEqual(figure3aComparison(circle,axis,0),{circle:{count:0,max:null},axis:{count:401,max:0}})
  assert.deepEqual(new Set(sectorShockArcs(axis,left,p).map(({key})=>key)),new Set(['non-strict-hyperbolicity']))
  for(const u of [-2,2]){
    const diagnostic=directShockDiagnostic(left,[u,0],p)
    assert.ok(diagnostic.rankineHugoniot)
    assert.equal(diagnostic.speed,3*u/2)
    assert.deepEqual(diagnostic.spectrumLeft,[0,0])
    assert.equal(diagnostic.configuration.kind,'non-strict-hyperbolicity')
  }
})
