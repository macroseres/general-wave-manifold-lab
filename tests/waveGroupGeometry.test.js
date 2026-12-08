import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {waveGroupGeometry} from '../src/geometry/state/waveGroupGeometry.js'

const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9

test('a wave group keeps fans and constant states, and a shock only as a jump between its traces',()=>{
  const p={...defaultCoefficients}
  const states={left:[0,-1],right:[1,.5]}
  const {candidates}=solveRiemannProblem(states,p,{model:'liu'})
  const candidate=candidates.find(q=>q.pattern==='KR')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  const group=waveGroupGeometry(geometry)
  const shock=geometry.segments.find(segment=>segment.type==='shock')
  assert.ok(shock.arc.points.length>2,'the chain draws a Hugoniot arc for the shock')
  // The group has the two traces of the shock and nothing in between.
  assert.equal(group.jumps.length,1)
  assert.ok(close(group.jumps[0].from,shock.from)&&close(group.jumps[0].to,shock.to))
  const drawn=[...group.fans.flatMap(fan=>fan.points),...group.states.map(q=>q.state)]
  const interior=shock.arc.points.slice(1,-1).filter(U=>!close(U,shock.from)&&!close(U,shock.to))
  assert.ok(interior.every(U=>!drawn.some(V=>close(U,V))))
  // Constant states: U_L, U_M, U_R. U_K ends the slow fan with a sonic shock, so it occupies
  // a single ξ and is reached only as the end of that fan. Two fans (slow in the composite, fast).
  assert.equal(group.states.length,3)
  assert.ok(!group.states.some(q=>close(q.state,shock.from)))
  assert.ok(group.fans[0].points.some(U=>close(U,shock.from)))
  assert.ok(close(group.states[0].state,states.left))
  assert.ok(group.states.some(q=>close(q.state,states.right)))
  assert.deepEqual(group.fans.map(fan=>fan.family),['slow','fast'])
})

// Plohr §4: slow shock U_L→U_M, then the fast group U_M→U_K (shock) and U_K→U_R (fan).
test('the SK solution of Plohr §4: slow group {U_L, U_M}, fast group U_M and the fan from U_K to U_R',()=>{
  const p={...defaultCoefficients}
  const states={left:[-1,-1.5],right:[-1,2]}
  const candidate=solveRiemannProblem(states,p,{model:'liu'}).candidates.find(q=>q.pattern==='SK')
  assert.ok(candidate)
  const geometry=candidateStateGeometry(candidate,p)
  const group=waveGroupGeometry(geometry)
  const [slow,fast,fan]=geometry.segments
  assert.deepEqual(geometry.segments.map(q=>[q.type,q.family]),[['shock','slow'],['shock','fast'],['rarefaction','fast']])
  // Points: U_L, U_M and U_R only; U_K is reached as the start of the fan.
  assert.equal(group.states.length,3)
  assert.ok(close(group.states[0].state,states.left))
  assert.ok(close(group.states[1].state,slow.to))
  assert.ok(close(group.states[2].state,states.right))
  assert.equal(group.fans.length,1)
  assert.ok(close(group.fans[0].points[0],fast.to)&&close(group.fans[0].points.at(-1),fan.to))
  // Both shocks enter only through their traces.
  assert.deepEqual(group.jumps.map(q=>q.family),['slow','fast'])
})
