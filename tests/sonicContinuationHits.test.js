import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSeededWaves3D} from '../src/geometry/state/seededRarefactionCurves.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {nativeRiemannConstruction,sonicContinuationHits} from '../src/geometry/state/nativeRiemannConstruction.js'
import {fastWave,middleBackwardArc} from '../src/geometry/state/reflectedFastWave.js'

test('the nonlocal shock after a sonic shock meets the local fast shock without the construction button',()=>{
  const p={a20:3.243,a11:0,a02:.5,b20:0,b11:1,b02:1.513,a10:0,a01:0,b10:1,b01:0}
  const states={left:[.05413722062760571,-.1066727242212862],right:[-.02722475884571718,.15599017229040338]}
  const {sonicGeometry,rightJunctions}=buildSeededWaves3D({states,p,tauMin:-1,tauMax:1,seedId:null})
  const seed=selectedHugoniotCharacteristicMarkers(states,p).backward[0]
  const reflected=fastWave(states.right,seed,p,rightJunctions.backwardMinus).map(arc=>({...arc,
    sourceState:arc.kind==='local-shock'?states.right:arc.sourceState,points:arc.points.map(q=>({...q,Y:-(q.Y??0)}))}))
  const {rarefaction,composite,nonlocalShock}=sonicGeometry
  const arcs=[{...rarefaction,kind:'rarefaction'},{...composite,kind:'composite'},{...nonlocalShock,kind:'nonlocal-shock'}]
    .filter(arc=>arc.points?.length>1)
  const hits=sonicContinuationHits(arcs,reflected,p)
  assert.equal(hits.length,1)
  const [hit]=hits,[solution]=nativeRiemannConstruction(states,p).hits
  assert.equal(hit.slowBranch,'nonlocal-shock')
  assert.ok(hit.refined&&solution.pattern==='SS')
  assert.ok(Math.hypot(...hit.middle.map((v,i)=>v-solution.middle[i]))<1e-9)
  assert.ok(middleBackwardArc(hit,p).length>1)
})
