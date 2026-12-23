import test from 'node:test'
import assert from 'node:assert/strict'
import {fastWave} from '../src/geometry/state/reflectedFastWave.js'
import {backwardSonicIntersections,sonicJunctionTex} from '../src/geometry/state/forwardSonicIntersections.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {rightWaveJunctions} from '../src/geometry/state/rightWaveJunctions.js'
import {seededRarefactionCurves} from '../src/geometry/state/seededRarefactionCurves.js'
import {defaultCoefficients as p} from '../src/math/flux/quadraticFlux.js'
import {sonicData,sonicImplicit} from '../src/math/sonic/sonic.js'
import {waveState,rhResidual} from '../src/math/manifold/waveState.js'
import {characteristicSpectrum} from '../src/math/characteristic/spectrum.js'
import {zFromZc} from '../src/math/charts/zChart.js'

test('right markers satisfy fast inflection and backward S-minus membership independently',()=>{
  const U=[-.5,1],curve=seededRarefactionCurves({right:U},p,-2,2).find(q=>q.family==='fast'),data=rightWaveJunctions(curve,U,p)
  assert.ok(data.fastInflection.length)
  assert.ok(data.backwardMinus.length)
  for(const q of data.fastInflection){
    assert.equal(q.Y,0)
    assert.ok(Math.abs(sonicData(q.tau,zFromZc(q.zc),p).K)<1e-8)
    assert.equal(characteristicSpectrum(q.tau,zFromZc(q.zc),p).branch,'fast')
  }
  for(const q of data.backwardMinus){
    const z=zFromZc(q.zc),w=waveState(q.tau,q.Y,z,p)
    assert.ok(Math.abs(sonicImplicit(q.tau,q.Y,z,p,'minus'))<1e-8)
    assert.ok(Math.hypot(...w.Up.map((v,i)=>v-U[i]))<1e-8)
    assert.ok(Math.abs(q.Y)>1e-8)
    assert.ok(rhResidual(w,p)<1e-7)
  }
})
test('missing right state and curve do not fabricate junctions',()=>{
  assert.deepEqual(rightWaveJunctions(null,null,p),{fastInflection:[],backwardMinus:[],fastInflectionEnd:null})
})

test('the sonic junctions of the fast wave are named by their index on the backward fibre',()=>{
  let locals=0,nonlocals=0
  for(const U of [[-.4,-1.2],[-.6,.2],[.3,-1.4],[.9,.3],[-1,1],[-.2,.9],[.6,-1],[-1.2,-.6]]){
    const seed=selectedHugoniotCharacteristicMarkers({right:U},p).backward.find(q=>q.branch==='fast')
    if(!seed)continue
    const {backwardMinus}=rightWaveJunctions(null,U,p),arcs=fastWave(U,seed,p,backwardMinus)
    const [minus,plus]=['minus','plus'].map(side=>backwardSonicIntersections(U,p,side))
    const local=arcs.find(arc=>arc.junction)?.junction,nonlocal=arcs.find(arc=>arc.kind==='nonlocal-shock')?.points[0]
    if(local){locals++;assert.match(sonicJunctionTex(local,minus,'missing','backward'),/^Q_\{\d\}\^\{\\mathrm\{back\},\\boldsymbol\{-\}\}$/)}
    if(nonlocal){nonlocals++;assert.match(sonicJunctionTex(nonlocal,plus,'missing','backward'),/^Q_\{\d\}\^\{\\mathrm\{back\},\\boldsymbol\{\+\}\}$/)}
  }
  assert.ok(locals&&nonlocals)
})
