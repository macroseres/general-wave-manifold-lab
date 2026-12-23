import test from 'node:test'
import assert from 'node:assert/strict'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {decreasingForwardShockArcs} from '../src/geometry/state/fibreGeometry.js'
import {forwardSonicIntersections} from '../src/geometry/state/forwardSonicIntersections.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {WAVE_ISOLATION_MODES,sonicEndIds,waveIsolationProps} from '../src/components/scene/waveIsolation.js'

const props={showForwardShockArc:true,showNonlocalShock:true,showSlowMiddlePoint:true,
  visibleFastArcs:{'local-shock':true},showFastMinus:true,
  showReflectedFastWave:true,hiddenReflectedArcs:{},showMiddlePoint:true,reflectedSonicVisibility:{a:true},
  showMiddleFibre:true,showIntermediateSurface:true,showDS:true,showJ:true,showLeftRiemannFibre:true,
  showSMinus:true,showCharacteristicSlow:true,intersectionPoints:[{visible:true}],
  ksArcVisibility:{0:true,2:true,'reflected-local-shock-0':true}}

test('the 3D offers all, slow, fast and reflected fast wave modes',()=>{
  assert.deepEqual(WAVE_ISOLATION_MODES.map(q=>q.value),['all','slow','fast','reflected'])
  assert.equal(waveIsolationProps(props,'all'),props)
})

test('slow mode keeps the slow wave and hides the other waves and auxiliary curves',()=>{
  const q=waveIsolationProps(props,'slow')
  assert.equal(q.showForwardShockArc,true)
  assert.equal(q.showNonlocalShock,true)
  assert.deepEqual(q.visibleFastArcs,{})
  assert.equal(q.showReflectedFastWave,false)
  assert.equal(q.showMiddleFibre,false)
  assert.equal(q.showDS,false)
  assert.equal(q.showLeftRiemannFibre,false)
  assert.deepEqual(q.intersectionPoints,[])
  assert.equal(q.ksArcVisibility[0],true)
  assert.equal(q.ksArcVisibility[1],undefined)
  assert.equal(q.ksArcVisibility[2],false)
  assert.equal(q.ksArcVisibility[3],false)
  assert.equal(q.ksArcVisibility['reflected-local-shock-0'],false)
  // Surfaces stay under the surface-isolation control.
  assert.equal(q.showSMinus,true)
  assert.equal(q.showCharacteristicSlow,true)
})

test('isolated waves are whole: nothing is cut at P_{M,s} or P_M',()=>{
  for(const mode of ['slow','fast','reflected']){
    const q=waveIsolationProps({...props,middleCandidate:{kind:'two-wave'},ksConnection:{PM:[0,0,0]},ssLocalShock:{points:[]},
      hasSSSlowSegment:true,showSlowMiddlePoint:true,showMiddlePoint:true,showRarefactionJoin:true,checkIntermediateAvailability:true},mode)
    assert.equal(q.middleCandidate,null)
    assert.equal(q.ksConnection,null)
    assert.equal(q.ssLocalShock,null)
    assert.equal(q.hasSSSlowSegment,false)
    for(const key of ['showSlowMiddlePoint','showMiddlePoint','showRarefactionJoin','checkIntermediateAvailability'])assert.equal(q[key],false,key)
  }
})

test('sonicEndIds picks the panel points at the sonic end of S_s',()=>{
  const ends=[[{tau:1,Y:2,zc:.299},{tau:1,Y:2,zc:.3}]]
  assert.deepEqual(sonicEndIds(ends,[{id:'q1',tau:1.001,Y:2,zc:.3},{id:'q2',tau:0,Y:0,zc:0}]),['q1'])
  assert.deepEqual(sonicEndIds([],[{id:'q1',tau:1,Y:2,zc:.3}]),[])
})

test('a slow shock that leaves to infinity has no sonic end',()=>{
  // Schaeffer–Shearer I, B1=-1.5, B2=0: the last step of S_s is larger than the
  // distance to both points of S^+, which are not on the shock.
  const p=symmetricSchaefferShearerExamples[0].coefficients
  const ends=U=>{
    const seed=selectedHugoniotCharacteristicMarkers({left:U},p).forward.find(q=>q.branch==='slow')
    const points=forwardSonicIntersections(U,p,'plus').points
    assert.ok(points.length)
    return sonicEndIds(decreasingForwardShockArcs(U,seed,p),points)
  }
  assert.deepEqual(ends([-0.4291953410423222,0.12463187569873305]),[])
})

test('a slow shock that stops on S^+ keeps its sonic end',()=>{
  const p=schaefferShearerExamples.find(q=>q.id==='iia').coefficients,U=[1.087,-.813]
  const seed=selectedHugoniotCharacteristicMarkers({left:U},p).forward.find(q=>q.branch==='slow')
  assert.deepEqual(sonicEndIds(decreasingForwardShockArcs(U,seed,p),forwardSonicIntersections(U,p,'plus').points),
    ['forward-plus-sonic-1'])
})

test('fast and reflected modes keep only their own wave',()=>{
  const fast=waveIsolationProps(props,'fast')
  assert.equal(fast.visibleFastArcs['local-shock'],true)
  assert.equal(fast.showFastMinus,true)
  assert.equal(waveIsolationProps({showBackwardCharacteristicPoint:true},'fast').showBackwardCharacteristicPoint,true)
  assert.equal(fast.showForwardShockArc,false)
  assert.equal(fast.showReflectedFastWave,false)
  assert.ok(Object.values(fast.ksArcVisibility).every(v=>v===false))
  const reflected=waveIsolationProps(props,'reflected')
  assert.equal(reflected.showReflectedFastWave,true)
  assert.deepEqual(reflected.reflectedSonicVisibility,{a:true})
  assert.equal(reflected.showForwardShockArc,false)
  assert.deepEqual(reflected.visibleFastArcs,{})
  assert.equal(reflected.ksArcVisibility['reflected-local-shock-0'],true)
  assert.equal(reflected.ksArcVisibility[0],false)
  assert.equal(reflected.ksArcVisibility[3],undefined)
})
