import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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

test('choosing a mode turns on the arcs and points of that wave in the panel',()=>{
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  assert.ok(app.includes('waveIsolation={waveIsolation} onWaveIsolationChange={setWaveIsolation}'))
  // Reapplied when the data or the construction change while a wave is isolated.
  assert.ok(app.includes("if(waveIsolation!=='all'&&!seededWavesPending)revealRef.current(waveIsolation)"))
  assert.ok(app.includes('isolationKey=JSON.stringify([waveIsolation,riemannStates.left,riemannStates.right,slowConstruction'))
  const reveal=app.slice(app.indexOf('const revealIsolatedWave'),app.indexOf('const revealIsolatedWave')+4000)
  for(const setter of ['setShowForwardShockArc','setShowLeftSeededRarefaction','setShowInflectionJunction',
    'setShowForwardCharacteristicPoint','setVisibleFastArcs','setShowReflectedFastWave'])assert.match(reveal,new RegExp(setter))
  const scene=readFileSync(new URL('../src/components/Scene.jsx',import.meta.url),'utf8')
  assert.ok(scene.includes('setWaveIsolation={mode=>onWaveIsolationChange?.(mode)}'))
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

test('the sonic end of S_s is checked in the panel, so it stays when the mode goes back to all',()=>{
  const ends=[[{tau:1,Y:2,zc:.299},{tau:1,Y:2,zc:.3}]]
  assert.deepEqual(sonicEndIds(ends,[{id:'q1',tau:1.001,Y:2,zc:.3},{id:'q2',tau:0,Y:0,zc:0}]),['q1'])
  assert.deepEqual(sonicEndIds([],[{id:'q1',tau:1,Y:2,zc:.3}]),[])
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  assert.ok(app.includes('const plusEnds=sonicEndIds(ends,forwardPlusReport?.points)'))
  assert.ok(app.includes('setForwardPlusPointVisibility(visible(plusEnds))'))
  // A slow wave built from a sonic point starts at the end of S_s and shows every piece.
  assert.ok(app.includes("if(slowConstruction==='sonic-shock'){"))
  // Q_k^- joins K_s to the nonlocal shock; the forward lead to it is auxiliary.
  assert.ok(app.includes('if(slowNonlocalSonicStart)setForwardSonicPointVisibility(visible([slowNonlocalSonicStart.id]))'))
  assert.ok(app.includes('setShowForwardNonlocalLead(false)'))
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

test('the scene toolbar exposes the wave isolation selector',()=>{
  const source=readFileSync(new URL('../src/components/Scene.jsx',import.meta.url),'utf8')
  assert.match(source,/aria-label="Isolar onda"/)
  assert.match(source,/waveIsolationProps\(props,waveIsolation\)/)
})
