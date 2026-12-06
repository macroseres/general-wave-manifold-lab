import test from 'node:test'
import assert from 'node:assert/strict'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {candidateStateGeometry,stateShockArc} from '../src/geometry/state/candidateStateGeometry.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {riemannMonotoneRarefactions} from '../src/math/rarefaction/monotoneBranches.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {traceStateRarefaction} from '../src/math/rarefaction/stateIntegralCurves.js'
import {seededRarefactionCurves} from '../src/geometry/state/seededRarefactionCurves.js'
import {trimShockAtLift} from '../src/geometry/state/seededNonlocalShock.js'
import {middleBackwardArc,twoShockFibreArc,twoShockMiddleLift} from '../src/geometry/state/reflectedFastWave.js'
import {localSlowShockToMiddle} from '../src/geometry/state/fibreGeometry.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {certifiedChainExamples} from '../src/experiment/chainExamples.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {nativeKSConnection} from '../src/geometry/state/nativeKSConnection.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'

const burgers={a20:.5,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:.5,b10:0,b01:5}
const build=(states,p,requested=true)=>stateConstructionSearch(states,riemannMonotoneRarefactions(states,p),{left:[],right:[]},p,requested)
const near=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)

test('explicit construction stays empty before request and rejects missing states without throwing',()=>{
  const pending=build({left:[2,2],right:[0,0]},burgers,false)
  assert.equal(pending.allProfiles.length,0)
  assert.ok(pending.reports.every(r=>r.status==='not-requested'))
  assert.equal(pending.stateBranches,null)
  const invalid=build({left:null,right:null},burgers)
  assert.ok(invalid.reports.every(r=>r.status==='invalid-input'))
})

test('all four classical patterns are constructible without projected manifold curves',()=>{
  for(const [pattern,left,right] of [['SS',[2,2],[0,0]],['RS',[0,2],[2,0]],['SR',[2,0],[0,2]],['RR',[0,0],[2,2]]]){
    const result=build({left,right},burgers)
    const candidate=result.allProfiles.find(q=>q.pattern===pattern)
    assert.ok(candidate,`${pattern} must be selectable`)
    const geometry=candidateStateGeometry(candidate,burgers)
    assert.equal(geometry.complete,true,`${pattern} has a complete independent state layer`)
    assert.equal(geometry.segments.length,2)
    near(geometry.segments[0].from,left);near(geometry.segments.at(-1).to,right)
    near(geometry.segments[0].to,geometry.segments[1].from)
    for(const segment of geometry.segments.filter(s=>s.type==='shock')){
      near(segment.arc.points[0],segment.from);near(segment.arc.points.at(-1),segment.to)
      const fixed=segment.arc.reverse?segment.to:segment.from
      for(const U of segment.arc.points)if(Math.hypot(U[0]-fixed[0],U[1]-fixed[1])>1e-10)
        assert.ok(directShockDiagnostic(fixed,U,burgers).rankineHugoniot)
    }
    assert.equal(candidate.evidence.entropyCertified,false)
    assert.equal(result.stateBranches.complete,false)
  }
})

test('the second SS shock uses the backward branch in 2D and a native reflected fibre in 3D',()=>{
  const p=oldWavePreset()
  const states={left:[1.36578,-.899023],right:[-.905445,-1.6123]}
  const candidate=build(states,p).allProfiles.find(q=>q.pattern==='SS')
  assert.ok(candidate)
  const [,second]=candidateStateGeometry(candidate,p).segments
  assert.equal(second.arc.reverse,true)
  near(second.arc.points[0],second.from)
  near(second.arc.points.at(-1),states.right)
  const sample=second.arc.points[Math.floor(second.arc.points.length/2)]
  assert.ok(directShockDiagnostic(sample,states.right,p).rankineHugoniot)
  assert.equal(directShockDiagnostic(second.from,sample,p).rankineHugoniot,false)
  const hit=twoShockMiddleLift(candidate,p)
  assert.ok(hit)
  const seed=selectedHugoniotCharacteristicMarkers(states,p).backward[0]
  const arc=twoShockFibreArc(states.right,seed,hit.position,p)
  assert.ok(arc.length>1)
  for(const {tau,Y,zc} of arc)near(waveState(tau,Y,zFromZc(zc),p).Um,states.right)
  const end=arc.at(-1)
  near(waveState(end.tau,end.Y,zFromZc(end.zc),p).Up,second.from)
})

test('the local slow branch stops at its exact SS middle connection',()=>{
  const {states,coefficients:p}=certifiedChainExamples.find(q=>q.pattern==='SS')
  const candidate=stateConstructionSearch(states,riemannMonotoneRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true).allProfiles.find(q=>q.pattern==='SS')
  const hit=twoShockMiddleLift(candidate,p)
  assert.ok(hit)
  const seed=selectedHugoniotCharacteristicMarkers(states,p).forward[0]
  const arc=localSlowShockToMiddle(states.left,seed,hit.slowPosition,p)
  assert.ok(arc.length>1)
  assert.deepEqual(Object.values(arc.at(-1)),hit.slowPosition)
  const statesOnArc=arc.map(({tau,Y,zc})=>waveState(tau,Y,zFromZc(zc),p))
  assert.ok(statesOnArc.every((q,i)=>i===0||q.s<statesOnArc[i-1].s))
})

test('the nonlocal 3D branch trims at the exact SS middle connection',()=>{
  const p=oldWavePreset()
  const states={left:[.5238272735783829,-1.4326247455198728],right:[-.5505075769956795,.9624642182522731]}
  const candidate=build(states,p).allProfiles.find(q=>q.pattern==='SS')
  const arc=seededRarefactionCurves(states,p,-1,1).find(q=>q.kind==='nonlocal')
  assert.ok(candidate&&arc)
  const hit=twoShockMiddleLift(candidate,p)
  assert.ok(hit)
  const trimmed=trimShockAtLift(arc,hit.slowPosition,p)
  assert.ok(trimmed.points.length<arc.points.length)
  assert.deepEqual(Object.values(trimmed.points.at(-1)),hit.slowPosition)
  assert.equal(trimmed.endpoint,null)
  assert.equal(trimShockAtLift(arc,hit.position,p),arc)
  const connection=middleBackwardArc(hit,p)
  assert.ok(connection.length>1)
  for(const [actual,expected] of [[connection[0],hit.position],[connection.at(-1),hit.slowPosition]]){
    assert.ok(Math.hypot(...actual.map((value,i)=>value-expected[i]))<1e-8)
  }
  for(const [tau,Y,zc] of connection)near(waveState(tau,Y,zFromZc(zc),p).Up,hit.middle)
})

test('a composite preserves its internal fan, shock, sonic junction and full fit points',()=>{
  const p=oldWavePreset({B2:0})
  const left=traceStateRarefaction([1,-1],p,'slow',-1,{step:.01,maxLength:.15}).points.at(-1)
  const right=traceStateRarefaction([1,1],p,'fast',1,{step:.01,maxLength:.15}).points.at(-1)
  const candidate=build({left,right},p).allProfiles.find(q=>q.pattern==='KR')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  assert.equal(geometry.complete,true)
  assert.deepEqual(geometry.segments.map(s=>s.type),['rarefaction','shock','rarefaction'])
  near(geometry.junctions[0],candidate.blocks[0].sonicJunction)
  near(geometry.segments[1].from,geometry.junctions[0])
  assert.ok(Math.abs(geometry.segments[0].speeds.at(-1)-geometry.segments[1].speed)<1e-6)
  for(const segment of geometry.segments)for(const U of segment.states??segment.arc.points)
    assert.ok(geometry.points.some(q=>q[0]===U[0]&&q[1]===U[1]))
})

test('the KR candidate for the Q4 example has all three connected state-plane segments',()=>{
  const p=oldWavePreset()
  const states={left:[.05,-.99],right:[.3,.625]}
  const candidate=build(states,p).allProfiles.find(q=>q.pattern==='KR')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  const [slow,shock,fast]=geometry.segments
  assert.equal(geometry.complete,true)
  assert.deepEqual(geometry.segments.map(segment=>[segment.type,segment.family]),[
    ['rarefaction','slow'],['shock','slow'],['rarefaction','fast'],
  ])
  near(slow.states[0],states.left)
  near(slow.states.at(-1),shock.arc.points[0])
  near(shock.arc.points.at(-1),fast.states[0])
  near(fast.states.at(-1),states.right)
})

test('KS connects the native rarefaction and both shock fibres through the intermediate fibre',()=>{
  const {states,coefficients:p}=certifiedChainExamples.find(q=>q.pattern==='KS')
  const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),
    riemannHugoniotCurves(states,p),p,true).allProfiles.find(q=>q.pattern==='KS')
  const construction=nativeKSConnection(states,candidate,p)
  assert.ok(construction)
  const [fan,slow,middle,fast]=construction.arcs
  const [K]=candidate.blocks
  const w=([tau,Y,zc])=>waveState(tau,Y,zFromZc(zc),p)
  near(w(fan[0]).Up,states.left)
  near(w(fan.at(-1)).Up,K.sonicJunction)
  assert.deepEqual(fan.at(-1),slow[0])
  for(const point of slow)near(w(point).Um,K.sonicJunction)
  for(const point of middle)near(w(point).Up,candidate.middle)
  for(const point of fast)near(w(point).Um,states.right)
  near(w(fast.at(-1)).Up,states.right)
})

test('nonconservative jumps never get a connecting arc; contact model retains separate segments',()=>{
  const arc=stateShockArc({from:[0,0],to:[1,1],family:'slow'},burgers)
  assert.equal(arc.status,'rh-unverified');assert.deepEqual(arc.points,[])
  const linear={...burgers,a20:0,a10:1,b02:0,b01:2}
  const q=build({left:[0,0],right:[1,1]},linear).allProfiles.find(q=>q.pattern==='CC')
  assert.ok(q)
  const g=candidateStateGeometry(q,linear)
  assert.deepEqual(g.segments.map(s=>s.type),['contact','contact'])
  assert.ok(g.segments.every(s=>s.rh.rankineHugoniot))
})
