import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {rotatedFrame} from '../src/math/charts/rotatedFrame.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {piecesBefore,waveThroughInfinity} from '../src/geometry/state/waveThroughInfinity.js'
import {monotoneShockArcs} from '../src/geometry/state/fibreGeometry.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {fastWaveProblems,slowWaveProblems} from './helpers/waveConsistency.js'
import {riemannProblems} from './helpers/riemannConsistency.js'

const four={...defaultCoefficients,b20:4},reversed={...defaultCoefficients,b20:-1}
const at=(q,p)=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p)
const near=(a,b,tolerance=1e-9)=>a.forEach((x,i)=>assert.ok(Math.abs(x-b[i])<=tolerance*(1+Math.abs(x)),`${a} ≠ ${b}`))

test('a rotated frame keeps the states, up to the rotation, and the speed',()=>{
  for(const p of [defaultCoefficients,four,reversed])for(const angle of [.3,Math.PI/4,2])
    for(const q of [{tau:.4,Y:-1.1,zc:.35},{tau:-1.2,Y:.7,zc:-.62},{tau:.8,Y:0,zc:.9}]){
      const frame=rotatedFrame(p,angle),turned=frame.to(q),a=at(q,p),b=at(turned,frame.p),back=frame.from(turned)
      near(frame.stateTo(a.Um),b.Um);near(frame.stateTo(a.Up),b.Up);near([a.s],[b.s])
      near([q.tau,q.Y,q.zc],[back.tau,back.Y,back.zc])
    }
})

test('a fan that reaches z=∞ goes on from the other side and ends for a reason',()=>{
  // The last one turns by almost half a turn.
  for(const [family,U,p] of [['slow',[-1.0781435782919375,-.3591203525937723],four],
    ['fast',[1.3439456973429516,.6953352429882322],reversed],['slow',[-1.4998826044611087,.4730668221474934],four]]){
    const markers=selectedHugoniotCharacteristicMarkers({left:U,right:U},p)
    const {cut,fan}=waveThroughInfinity(family==='slow'?markers.forward[0]:markers.backward[0],p,family)
    assert.equal(cut,true);assert.equal(fan.length,2)
    assert.ok(['inflection-reached','characteristic-boundary'].includes(fan[0].status),fan[0].status)
    const [a,b]=[fan[0].points.at(-1),fan[1].points[0]]
    assert.ok(a.zc*b.zc<0&&Math.min(Math.abs(a.zc),Math.abs(b.zc))>.98)
    assert.ok(Math.hypot(...at(a,p).Up.map((x,i)=>x-at(b,p).Up[i]))<.1,'the state is continuous')
    for(const {points} of fan)assert.ok(points.every((q,i)=>!i||Math.abs(q.zc-points[i-1].zc)<1))
    assert.deepEqual((family==='slow'?slowWaveProblems:fastWaveProblems)(U,p),[])
  }
})

test('a local shock crosses z=∞ only when b20 is not zero',()=>{
  const U=[.2279787760823866,.6392896166719915]
  const arcs=p=>monotoneShockArcs(U,selectedHugoniotCharacteristicMarkers({left:U},p).forward[0],p,'minus',-1)
  const [first,beyond]=arcs(four)
  assert.ok(first.at(-1).zc<-.99&&beyond[0].zc>.99)
  assert.ok(beyond[0].s<first.at(-1).s&&beyond.every((q,i)=>!i||q.s<beyond[i-1].s))
  for(const q of beyond)near(at(q,four).Um,U,1e-7)
  assert.deepEqual(piecesBefore([first,beyond],beyond),[first])
  assert.deepEqual(piecesBefore([first,beyond],first),[])
  assert.equal(arcs(defaultCoefficients).length,1)
})

test('solutions beyond z=∞ are found on the wave manifold, once',()=>{
  for(const [p,left,right,pattern] of [
    [four,[-1.0781435782919375,-.3591203525937723],[.2642339564693319,.9801063800603647],'RR'],
    [four,[.2279787760823866,.6392896166719915],[-1.4594125938412792,-.3474646903795491],'SS'],
    [reversed,[-.9998870331327836,.8986341373057263],[1.3439456973429516,.6953352429882322],'RR'],
    [reversed,[.34655631140179777,-1.4280742699876774],[1.3557443171067836,.9947376137109183],'KR'],
    [reversed,[1.0591896965909702,-.19876939556504114],[1.2827687383549145,1.494185531043534],'SR'],
  ]){
    const {problems,hits}=riemannProblems({left,right},p)
    assert.deepEqual(problems,[])
    const ordered=hits.filter(hit=>hit.ordered)
    assert.deepEqual(ordered.map(hit=>hit.pattern),[pattern])
    assert.ok(ordered[0].connected,'the backward fibre of U_M joins both waves')
  }
})
