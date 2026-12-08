import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {WAVE_ISOLATION_MODES,waveIsolationProps} from '../src/components/scene/waveIsolation.js'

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
  assert.equal(q.showSlowMiddlePoint,true)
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

test('each mode draws the whole wave even with its arcs unchecked',()=>{
  const none={showForwardShockArc:false,showLeftSeededRarefaction:false,visibleFastArcs:{},showReflectedFastWave:false,
    hiddenReflectedArcs:{'local-shock':true}}
  const slow=waveIsolationProps(none,'slow')
  assert.equal(slow.showForwardShockArc,true)
  assert.equal(slow.showLeftSeededRarefaction,true)
  for(const key of ['showForwardCharacteristicPoint','showInflectionJunction','showSlowRarefactionCoincidence','showKsDs','showSlowNonlocalEnd','showSlowMiddlePoint'])
    assert.equal(slow[key],true,key)
  assert.deepEqual(Object.keys(waveIsolationProps(none,'fast').visibleFastArcs),['local-shock','rarefaction','composite','nonlocal-shock'])
  const reflected=waveIsolationProps(none,'reflected')
  assert.equal(reflected.showReflectedFastWave,true)
  assert.deepEqual(reflected.hiddenReflectedArcs,{})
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
  assert.equal(reflected.showMiddlePoint,true)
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
