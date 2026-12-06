import test from 'node:test'
import assert from 'node:assert/strict'
import {fibreCharacteristicMarkers,selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {waveState,eigenResidual} from '../src/math/manifold/waveState.js'
import {stateFiberPoint} from '../src/math/state/fibers.js'
import {stateFibreGeometry,stateFibreReciprocalGeometry} from '../src/geometry/state/fibreGeometry.js'

test('Hugoniot polylines split at poles between samples in both charts',()=>{
  const fixed=[.24,-.95]
  const p=oldWavePreset({B1:-1.5,B2:.5})
  const finite=stateFibreGeometry(fixed,p,{n:15,zcLimit:.9})
  const poles=[(1-Math.sqrt(41))/10,(1+Math.sqrt(41))/10]
  for(const pieces of [finite.minus,finite.plus]){
    assert.equal(pieces.length,3)
    for(const piece of pieces)assert.ok(!poles.some(z=>piece[0].z<z&&z<piece.at(-1).z))
  }

  const reciprocal=stateFibreReciprocalGeometry(fixed,oldWavePreset({B1:-1.5,B2:10}), 'minus',
    {n:20,ZLimit:.35})
  const pole=2.5/(5+Math.sqrt(27.5))
  assert.equal(reciprocal.positive.length,2)
  for(const piece of reciprocal.positive)assert.ok(!(piece[0].Z<pole&&pole<piece.at(-1).Z))
})

test('forward and backward markers lie on the characteristic and both projection fibres',()=>{
  const p=oldWavePreset({B2:0})
  for(const U of [[.4895,-.3109],[.7063,.7984]]){
    const markers=fibreCharacteristicMarkers(U,p)
    assert.equal(markers.length,2)
    for(const q of markers){
      assert.deepEqual(q.position,[q.tau,0,q.zc])
      const state=waveState(q.tau,0,q.z,p)
      assert.ok(eigenResidual(state,p)<1e-8)
      for(const V of [state.Um,state.Up])assert.ok(Math.hypot(...V.map((v,i)=>v-U[i]))<1e-8)
      for(const side of ['minus','plus']){
        const fibre=stateFiberPoint(U,q.z,p,side)
        assert.ok(Math.abs(fibre.Y)<1e-8)
        assert.ok(Math.abs(fibre.tau-q.tau)<1e-8)
      }
    }
  }
})

test('missing, elliptic and nonrepresentable reciprocal points never create fake finite markers',()=>{
  const p=oldWavePreset({B2:0})
  assert.deepEqual(fibreCharacteristicMarkers(null,p),[])
  assert.deepEqual(fibreCharacteristicMarkers([0,-.5],p),[])
  const linear={a20:0,a11:0,a02:0,a10:1,a01:0,b20:0,b11:0,b02:0,b10:0,b01:2}
  assert.ok(fibreCharacteristicMarkers([1,1],linear).every(q=>q.position.every(Number.isFinite)))
})

test('3D role selection keeps only slow forward at U_L and fast backward at U_R',()=>{
  const p=oldWavePreset({B2:0}),states={left:[.4895,-.3109],right:[.7063,.7984]}
  const points=selectedHugoniotCharacteristicMarkers(states,p)
  assert.equal(points.forward.length,1)
  assert.equal(points.backward.length,1)
  assert.equal(points.forward[0].branch,'slow')
  assert.equal(points.backward[0].branch,'fast')
  const all=selectedHugoniotCharacteristicMarkers(states,p,{includeForwardFast:true,includeBackwardSlow:true})
  assert.deepEqual(all.forward.map(q=>q.branch).sort(),['fast','slow'])
  assert.deepEqual(all.backward.map(q=>q.branch).sort(),['fast','slow'])
  const extraForward=selectedHugoniotCharacteristicMarkers(states,p,{includeForwardFast:true})
  assert.equal(extraForward.forward.length,2)
  assert.deepEqual(extraForward.backward,points.backward)
  assert.deepEqual(points.forward[0].position,fibreCharacteristicMarkers(states.left,p).find(q=>q.branch==='slow').position)
  assert.deepEqual(points.backward[0].position,fibreCharacteristicMarkers(states.right,p).find(q=>q.branch==='fast').position)
  assert.deepEqual(selectedHugoniotCharacteristicMarkers({left:[0,-.5]},p),{forward:[],backward:[]})
})
