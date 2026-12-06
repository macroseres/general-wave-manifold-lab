import test from 'node:test'
import assert from 'node:assert/strict'
import {auditStateWorkspace,reportedEmptyCase,comparisonAuditCase} from '../scripts/audit-state-construction.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {riemannMonotoneRarefactions} from '../src/math/rarefaction/monotoneBranches.js'
import {classifyLaxShock} from '../src/math/solution/twoShockFamilyEvidence.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {compareRiemannCandidates} from '../src/math/solution/riemannCandidateComparison.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {locateRarefactionDecrease} from '../src/math/rarefaction/rarefactionDecrease.js'
import {buildSeededWaves3D} from '../src/geometry/state/seededRarefactionCurves.js'
import {forwardArcToNonlocalStart} from '../src/geometry/state/fibreGeometry.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {fastWave,reflectedFastSonicConnection,sampledIntermediateIntersections} from '../src/geometry/state/reflectedFastWave.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'

test('reported empty case recovers SR under finer sampling, with RH, Lax and ordered fan preserved',()=>{
  const {states,p}=reportedEmptyCase
  const profiles=[]
  for(const step of [.02,.01,.005]){
    const branches=riemannMonotoneRarefactions(states,p,{step,maxSteps:Math.ceil(12/step)*2,maxLength:12})
    const result=stateConstructionSearch(states,branches,{},p,true)
    const profile=result.allProfiles.find(q=>q.pattern==='SR')
    assert.ok(profile,`SR missing at step ${step}`)
    const jump=directShockDiagnostic(states.left,profile.middle,p)
    assert.equal(jump.rankineHugoniot,true)
    assert.ok(jump.relativeResidual<1e-8)
    assert.ok(classifyLaxShock(states.left,profile.middle,p).families.includes('slow'))
    assert.ok(profile.shockSpeed<profile.fanSpeeds[0])
    assert.ok(profile.fanSpeeds.every((v,i)=>i===0||v>profile.fanSpeeds[i-1]))
    assert.equal(candidateStateGeometry(profile,p).complete,true)
    profiles.push(profile)
  }
  assert.ok(Math.hypot(...profiles[0].middle.map((v,i)=>v-profiles[2].middle[i]))<1e-7)
  const integrated=stateConstructionSearch(states,constructionRarefactionBranches(states,p),{},p,true)
  assert.ok(integrated.allProfiles.some(q=>q.pattern==='SR'))
})

test('all 13 documented positive patterns are selectable and render complete finite state geometry',async()=>{
  const rows=await auditStateWorkspace()
  const expected={RR:[0,2,0],RS:[1,1,0],SR:[1,1,0],SS:[2,0,0],RC:[0,1,1],SC:[1,0,1],
    CR:[0,1,1],CS:[1,0,1],CC:[0,0,2],RK:[1,2,0],SK:[2,1,0],KR:[1,2,0],KS:[2,1,0]}
  assert.equal(rows.length,13)
  for(const row of rows){
    assert.notEqual(row.index,null,row.pattern)
    assert.equal(row.selectedGroup,true,row.pattern)
    assert.equal(row.inspection,true,row.pattern)
    assert.equal(row.incomplete,false,row.pattern)
    assert.equal(row.finite,true,row.pattern)
    assert.deepEqual([row.shocks,row.fans,row.contacts],expected[row.pattern],row.pattern)
  }
})

test('comparison case retains SR and rejects the SK fan that starts with decreasing speed',()=>{
  const {p,states}=comparisonAuditCase
  const result=stateConstructionSearch(states,constructionRarefactionBranches(states,p),{},p,true)
  const sr=result.allProfiles.find(q=>q.pattern==='SR')
  assert.ok(sr)
  assert.ok(!result.allProfiles.some(q=>q.pattern==='SK'))
  assert.ok(result.reports.some(report=>report.attempts?.some(attempt=>
    attempt.pattern==='SK'&&attempt.status==='fan-prefix-unverified')))
  const geometry=candidateStateGeometry(sr,p)
  assert.deepEqual(geometry.segments.map(q=>q.type),['shock','rarefaction'])
  assert.equal(geometry.complete,true)
})

test('both archived SK shocks now have connected RH arcs without certifying the fan',()=>{
  const {p,states}=comparisonAuditCase
  const middle=[-.8796202268026633,-.34321571501463377]
  const sonic=[-.8800024588364027,-.3353219527475871]
  // The archived endpoints test shock continuation independently of fan admissibility.
  const sk={pattern:'SK',status:'sampled-candidate',middle,segments:[
    {type:'shock',family:'slow',from:states.left,to:middle,speed:-2.6211384704047593},
    {type:'shock',family:'fast',from:middle,to:sonic,speed:-.9118052905515377},
    {type:'rarefaction',family:'fast',from:sonic,to:states.right,
      states:[sonic,states.right],speeds:[-.9118052905515377,-.780900460253048]},
  ]}
  const result=stateConstructionSearch(states,constructionRarefactionBranches(states,p),{},p,true)
  const sr=result.allProfiles.find(q=>q.pattern==='SR')
  assert.ok(sr)
  const a=candidateStateGeometry(sr,p),b=candidateStateGeometry(sk,p)
  assert.deepEqual(a.segments.map(q=>q.type),['shock','rarefaction'])
  assert.deepEqual(b.segments.map(q=>q.type),['shock','shock','rarefaction'])
  assert.equal(a.complete,true)
  assert.equal(b.complete,true)
  for(const segment of b.segments.slice(0,2)){
    assert.equal(segment.arc.status,'numerically-connected')
    assert.ok(segment.arc.points.length>2)
    assert.deepEqual(segment.arc.points[0],segment.from)
    assert.deepEqual(segment.arc.points.at(-1),segment.to)
  }
  assert.ok(compareRiemannCandidates([sr,sk],p).every(q=>q.entropyCertified===false))
})

test('near the historical case, only SK is selectable and it closes at both joins',async()=>{
  const p={...comparisonAuditCase.p,a20:4.507054602154531,b02:0.001631710147485137}
  const states={left:[0.2742155328113586,-0.6012539225397632],right:[-0.7964222484268249,-1.0940694097289816]}
  const result=stateConstructionSearch(states,constructionRarefactionBranches(states,p),riemannHugoniotCurves(states,p),p,true)
  const sr=result.allProfiles.find(candidate=>candidate.pattern==='SR')
  assert.ok(sr)
  const srProof=classifyWaveChain(sr,p,undefined,{validate:true}).validation
  assert.equal(srProof.status,'rejected')
  assert.equal(srProof.reason,'rarefaction-speed-decrease')
  assert.ok(srProof.endpointGrowth[1]<0)
  const sk=result.allProfiles.find(candidate=>candidate.pattern==='SK')
  assert.ok(sk)
  const geometry=candidateStateGeometry(sk,p)
  assert.equal(geometry.complete,true)
  assert.deepEqual(geometry.segments.map(segment=>segment.type),['shock','shock','rarefaction'])
  const [first,internal,fan]=geometry.segments
  assert.deepEqual(first.arc.points[0],states.left)
  assert.deepEqual(first.arc.points.at(-1),internal.arc.points[0])
  assert.deepEqual(internal.arc.points.at(-1),fan.states[0])
  assert.deepEqual(geometry.junctions,[fan.states[0]])
  assert.deepEqual(fan.states.at(-1),states.right)
  const decrease=locateRarefactionDecrease(sr.fanStates,p,geometry.junctions[0],fan.states,true)
  assert.ok(decrease)
  assert.deepEqual(decrease.points[0],sr.middle)
  assert.deepEqual(decrease.points.at(-1),decrease.turn)
  assert.ok(decrease.minimumSpeed<decrease.sonicSpeed&&decrease.sonicSpeed<decrease.startSpeed)
  assert.ok(decrease.sonic[1]<decrease.turn[1])
  assert.deepEqual(decrease.speedProfile.local[0],[sr.middle[1],decrease.startSpeed])
  assert.ok(decrease.speedProfile.local.some(([v,speed])=>v===decrease.turn[1]&&speed===decrease.minimumSpeed))
  assert.equal(decrease.speedProfile.full.at(-1)[0],states.right[1])
  assert.deepEqual(decrease.speedProfile.comparison.full[0],[geometry.junctions[0][1],decrease.sonicSpeed])
  assert.deepEqual(decrease.speedProfile.comparison.full.at(-1),decrease.speedProfile.full.at(-1))
  assert.ok(decrease.speedProfile.comparison.local.length>1)
  const {samples:difference,refinement}=decrease.speedProfile.difference
  assert.equal(difference[0][0],geometry.junctions[0][1])
  assert.deepEqual(difference.at(-1),[states.right[1],0])
  assert.ok(difference.every(([,delta])=>Math.abs(delta)<1e-6))
  assert.ok(refinement.convergence<1e-10)
  assert.ok(refinement.srResidual<1e-8&&refinement.skResidual<1e-8)
  const classification=classifyWaveChain(sk,p,geometry)
  const proof=classification.validation
  assert.equal(proof.status,'validated',proof.reason)
  assert.ok(proof.fast.minimumDelta>41&&proof.fast.minimumGrowth>0)
  assert.ok(proof.minimumWaveGap>1.7)
  assert.equal(classification.waves[0].admissibility.liu.status,'validated-liu')
  assert.equal(classification.waves[1].admissibility.liu.status,'validated-liu')
  const [workspace]=await auditStateWorkspace(undefined,[{pattern:'SK',p,states}])
  assert.deepEqual(workspace.available,['SK'])
  assert.equal(workspace.selectedGroup,true)
  assert.equal(workspace.comparisonAvailable,false)
  const native=buildSeededWaves3D({states,p,tauMin:-1,tauMax:1,seedId:null})
  const markers=selectedHugoniotCharacteristicMarkers(states,p)
  const nonlocal=native.curves.find(curve=>curve.kind==='nonlocal')
  const lead=forwardArcToNonlocalStart(states.left,markers.forward[0],nonlocal,native.forwardMinus.points,p)
  assert.equal(lead.index,1)
  assert.equal(lead.points.at(-1).zc,nonlocal.points[0].zc)
  assert.ok(lead.maximumSpeed>lead.points[0].speed&&lead.maximumSpeed>lead.points.at(-1).speed)
  const slow=native.curves.filter(curve=>curve.family==='slow'&&curve.kind!=='full')
  const fastArcs=fastWave(states.right,markers.backward[0],p,native.rightJunctions.backwardMinus)
  const fastEnd=fastArcs.find(arc=>arc.kind==='rarefaction').points.at(-1)
  assert.deepEqual(native.rightJunctions.fastInflectionEnd,{...fastEnd,Y:0})
  const reflected=fastArcs.map(arc=>arc.points.map(q=>({...q,Y:-(q.Y??0)})))
  const hit=sampledIntermediateIntersections(slow.map(curve=>curve.points),reflected,p)
    .find(candidate=>candidate.refined&&slow[candidate.slowIndex]===nonlocal)
  assert.ok(hit)
  assert.ok(Math.hypot(...hit.middle.map((x,i)=>x-sk.middle[i]))<1e-7)
  const connection=reflectedFastSonicConnection({points:reflected[fastArcs.findIndex(arc=>arc.kind==='rarefaction')]},hit,p)
  assert.ok(connection)
  assert.deepEqual(connection.rarefaction.at(-1),connection.shock[0])
  const lift=q=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p)
  const near=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]))<1e-7
  assert.ok(near(lift(connection.rarefaction[0]).Up,states.right))
  assert.ok(near(lift(connection.point).Up,fan.from))
  assert.ok(near(lift(connection.shock.at(-1)).Up,sk.middle))
  assert.ok(connection.shock.every(q=>near(lift(q).Um,fan.from)))
})
