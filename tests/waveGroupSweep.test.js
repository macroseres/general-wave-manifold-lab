import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {waveGroupGeometry} from '../src/geometry/state/waveGroupGeometry.js'
import {waveGroupSweep,waveGroupSweepFrame} from '../src/geometry/state/waveGroupSweep.js'

const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9

// Plohr §5 on the SK solution of §4: the fast group is U_M →(shock) U_K →(fan) U_R.
const p={...defaultCoefficients}
const states={left:[-1,-1.5],right:[-1,2]}
const geometry=candidateStateGeometry(solveRiemannProblem(states,p,{model:'liu'}).candidates.find(q=>q.pattern==='SK'),p)
const [slowShock,fastShock,fan]=geometry.segments

test('the fast group is drawn backward from U_R: rest, fan toward U_K, then a jump to U_M',()=>{
  const sweep=waveGroupSweep(geometry,'fast')
  assert.equal(sweep.direction,'backward')
  assert.ok(close(sweep.start,states.right))
  assert.deepEqual(sweep.steps.map(step=>step.kind),['state','fan','jump','state'])
  const first=waveGroupSweepFrame(sweep,0)
  assert.ok(close(first.marker,states.right))
  assert.equal(first.fans.length,0)
  // Halfway through the fan the marker is on the fan, strictly between U_R and U_K.
  const step=sweep.steps[1]
  const mid=waveGroupSweepFrame(sweep,(step.start+step.end)/2)
  assert.ok(!close(mid.marker,fan.to)&&!close(mid.marker,fan.from))
  assert.ok(close(mid.fans[0].points[0],fan.to),'the trace starts at U_R')
  assert.ok(close(mid.fans[0].points.at(-1),mid.marker),'the trace ends at the marker')
  // During the jump the marker waits on the near trace U_K, then lands on U_M.
  const jump=sweep.steps[2]
  assert.ok(close(waveGroupSweepFrame(sweep,(jump.start+jump.end)/2).marker,fastShock.to))
  assert.ok(close(waveGroupSweepFrame(sweep,jump.end).marker,fastShock.from))
})

test('the slow group is drawn forward from U_L and a shock leaves no trace',()=>{
  const sweep=waveGroupSweep(geometry,'slow')
  assert.equal(sweep.direction,'forward')
  assert.deepEqual(sweep.steps.map(step=>step.kind),['state','jump','state'])
  const end=waveGroupSweepFrame(sweep,sweep.duration)
  assert.equal(end.fans.length,0)
  assert.deepEqual(end.states.length,2)
  assert.ok(close(end.states[0],states.left)&&close(end.states[1],slowShock.to))
})

test('the finished drawing is exactly the wave group of that family',()=>{
  for(const family of ['slow','fast']){
    const sweep=waveGroupSweep(geometry,family)
    const end=waveGroupSweepFrame(sweep,sweep.duration+10)
    assert.equal(end.complete,true)
    const group=waveGroupGeometry({segments:geometry.segments.filter(s=>s.family===family)})
    assert.equal(end.states.length,group.states.length)
    assert.ok(group.states.every(q=>end.states.some(U=>close(U,q.state))))
    assert.equal(end.fans.length,group.fans.length)
    for(const fanPiece of group.fans){
      const drawn=end.fans.find(f=>f.index===fanPiece.index)
      assert.equal(drawn.points.length,fanPiece.points.length)
      assert.ok(fanPiece.points.every(U=>drawn.points.some(V=>close(U,V))))
    }
  }
})

test('the marker moves along a fan in ξ, and a chain without the family has no sweep',()=>{
  const ramp={segments:[{index:0,type:'rarefaction',family:'slow',
    states:[[0,0],[1,0],[2,0]],speeds:[0,.9,1],from:[0,0],to:[2,0]}]}
  const sweep=waveGroupSweep(ramp,'slow')
  const step=sweep.steps.find(s=>s.kind==='fan')
  // ξ = 0.45 of the way from 0 to 1 lies halfway along the first sample interval.
  const frame=waveGroupSweepFrame(sweep,step.start+.45*(step.end-step.start))
  assert.ok(Math.abs(frame.marker[0]-.5)<1e-12&&frame.marker[1]===0)
  assert.equal(waveGroupSweep(ramp,'fast'),null)
  assert.equal(waveGroupSweep(null,'slow'),null)
})

test('a crossed shock appears as a jump between its two traces, only after the marker lands',()=>{
  const sweep=waveGroupSweep(geometry,'fast')
  const jump=sweep.steps.find(step=>step.kind==='jump')
  assert.equal(waveGroupSweepFrame(sweep,(jump.start+jump.end)/2).jumps.length,0)
  const landed=waveGroupSweepFrame(sweep,jump.end).jumps
  assert.equal(landed.length,1)
  // Backward group: from the near trace U_K to the far trace U_M.
  assert.ok(close(landed[0].from,fastShock.to)&&close(landed[0].to,fastShock.from))
  assert.equal(waveGroupSweepFrame(waveGroupSweep(geometry,'slow'),Infinity).jumps.length,1)
})

test('the sweep reports ξ=x/t of its marker, consistent with the self-similar solution (Plohr, §6)',async()=>{
  const {evaluateSelfSimilarCandidate}=await import('../src/math/solution/riemannSelfSimilarCandidate.js')
  const candidate=solveRiemannProblem(states,p,{model:'liu'}).candidates.find(q=>q.pattern==='SK')
  for(const family of ['slow','fast']){
    const sweep=waveGroupSweep(geometry,family)
    let previous=null
    for(let i=0;i<=40;i++){
      const frame=waveGroupSweepFrame(sweep,sweep.duration*i/40)
      assert.ok(Number.isFinite(frame.xi),family+' frame '+i)
      // Forward groups run in increasing ξ, backward groups in decreasing ξ.
      if(previous!==null)assert.ok(family==='slow'?frame.xi>=previous-1e-12:frame.xi<=previous+1e-12)
      previous=frame.xi
      const jumping=sweep.steps.some(step=>step.kind==='jump'&&step.xi===frame.xi)
      if(!jumping)assert.ok(close(evaluateSelfSimilarCandidate(candidate,frame.xi),frame.marker),family+' ξ='+frame.xi)
    }
  }
  const jump=waveGroupSweep(geometry,'fast').steps.find(step=>step.kind==='jump')
  assert.equal(jump.xi,fastShock.speed)
})
