import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {stateWaveCurve,stateWaveCurves,nearestOnWaveCurve,waveCurveIntersections} from '../src/math/solution/stateWaveCurves.js'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'

const p={...defaultCoefficients}
const bounds={uMin:-4,uMax:4,vMin:-4,vMax:4}
const middleOf=candidate=>candidate.middle??candidate.states?.[1]

// [U_L, U_R, pattern, branch of W_s(U_L) carrying U_M, branch of W_f^back(U_R) carrying U_M]
const KNOWN=[
  [[0,-1],[1,.5],'KR','composite','rarefaction'],
  [[-1,-2],[-1,2],'RK','rarefaction','composite'],
  [[1,1],[-1,2],'SS','local-shock','local-shock'],
  [[2,-1],[0,-3],'SS','nonlocal-shock','local-shock'],
  // Plohr §4: slow shock, then a fast shock followed by a fast fan.
  [[-1,-1.5],[-1,2],'SK','local-shock','composite'],
]

for(const [left,right,pattern,leftKind,rightKind] of KNOWN){
  test(`${pattern} ${JSON.stringify(left)}→${JSON.stringify(right)}: U_M is W_s(U_L) ∩ W_f^back(U_R) on the expected branches`,()=>{
    const curves=stateWaveCurves({left,right},p,{bounds})
    const {candidates}=solveRiemannProblem({left,right},p,{model:'liu'})
    const candidate=candidates.find(q=>q.pattern===pattern)
    assert.ok(candidate,`the ${pattern} chain is found`)
    const M=middleOf(candidate)
    const onLeft=nearestOnWaveCurve(curves.left,M),onRight=nearestOnWaveCurve(curves.right,M)
    assert.ok(onLeft.distance<3e-3,`U_M on W_s(U_L): ${onLeft.distance}`)
    assert.ok(onRight.distance<3e-3,`U_M on W_f^back(U_R): ${onRight.distance}`)
    assert.equal(onLeft.kind,leftKind)
    assert.equal(onRight.kind,rightKind)
    // The crossing computed from the two curves alone recovers U_M and its branches.
    const crossings=waveCurveIntersections(curves.left,curves.right)
    const hit=crossings.find(q=>Math.hypot(q.point[0]-M[0],q.point[1]-M[1])<3e-3)
    assert.ok(hit,`crossing at U_M among ${JSON.stringify(crossings.map(q=>q.point))}`)
    assert.deepEqual([hit.left.kind,hit.right.kind],[leftKind,rightKind])
  })
}

test('the data are not reported as crossings and a missing curve gives none',()=>{
  const left=[0,-1],right=[1,.5],curves=stateWaveCurves({left,right},p,{bounds})
  for(const q of waveCurveIntersections(curves.left,curves.right))
    for(const U of [left,right])assert.ok(Math.hypot(q.point[0]-U[0],q.point[1]-U[1])>1e-6)
  assert.deepEqual(waveCurveIntersections(curves.left,null),[])
})

test('branch types follow Plohr: fans solid, shocks dashed, composites dash-dot',()=>{
  const curve=stateWaveCurve([1,1],p,'left',{bounds})
  const kinds=curve.branches.map(b=>b.kind)
  assert.deepEqual(kinds,['rarefaction','composite','nonlocal-shock','local-shock'])
  assert.deepEqual(curve.branches.map(b=>b.type),['rarefaction','composite','shock','shock'])
  for(const b of curve.branches)assert.ok(b.points.length>1&&b.stop)
  // The fan and the local shock start at the datum; the composite starts at the inflection.
  assert.deepEqual(curve.branches[0].points[0],[1,1])
  assert.deepEqual(curve.branches[3].points[0],[1,1])
  assert.deepEqual(curve.branches[1].points[0],curve.branches[0].points.at(-1))
})

test('forward slow shocks: σ decreases along the branch and stays between λ_s(V) and λ_s(U_L)',()=>{
  const U=[1,1],curve=stateWaveCurve(U,p,'left',{bounds}),lambda=stateCharacteristicDirection(U,p,'slow').lambda
  for(const b of curve.branches.filter(b=>b.type==='shock')){
    for(let i=1;i<b.speeds.length;i++){
      assert.ok(b.speeds[i]<=b.speeds[i-1]+1e-8,'Liu: σ is monotone along the branch')
      assert.ok(b.speeds[i]<=lambda+1e-8)
      assert.ok(b.speeds[i]>=stateCharacteristicDirection(b.points[i],p,'slow').lambda-1e-6)
    }
  }
})

test('backward fast shocks: σ increases along the branch and stays between λ_f(U_R) and λ_f(V)',()=>{
  const U=[-1,2],curve=stateWaveCurve(U,p,'right',{bounds}),lambda=stateCharacteristicDirection(U,p,'fast').lambda
  const shocks=curve.branches.filter(b=>b.type==='shock')
  assert.ok(shocks.length>0)
  for(const b of shocks)for(let i=1;i<b.speeds.length;i++){
    assert.ok(b.speeds[i]>=b.speeds[i-1]-1e-8)
    assert.ok(b.speeds[i]>=lambda-1e-8)
    assert.ok(b.speeds[i]<=stateCharacteristicDirection(b.points[i],p,'fast').lambda+1e-6)
  }
})

test('a missing state gives a missing curve',()=>{
  const curves=stateWaveCurves({left:[1,1]},p,{bounds})
  assert.ok(curves.left)
  assert.equal(curves.right,null)
})

// S_s(U_L) and S_f^back(U_R) drawn in the state plane follow the stopping rule of the
// manifold arcs S_s[P_s] and S_f[P_f]; the manifold is used here only as a reference.
import {stateShockBranch} from '../src/math/solution/stateWaveCurves.js'
import {decreasingForwardShockArcs,monotoneShockArcs} from '../src/geometry/state/fibreGeometry.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'

function manifoldShockStates(side,U){
  const markers=selectedHugoniotCharacteristicMarkers({[side]:U},p)
  const arcs=side==='left'?decreasingForwardShockArcs(U,markers.forward[0],p):
    monotoneShockArcs(U,markers.backward.find(q=>q.branch==='fast'),p,'plus',1)
  // U_+ - U_- = Y (z, 1) on the fibre; the anchor is U_- on the left, U_+ on the right.
  const g=side==='left'?1:-1
  return arcs.map(arc=>arc.map(q=>({state:[U[0]+g*q.Y*q.z,U[1]+g*q.Y],speed:q.s})))
}

function polylineDistance(q,points){
  let best=Infinity
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],ab=[b[0]-a[0],b[1]-a[1]],len=ab[0]**2+ab[1]**2
    const t=len>0?Math.max(0,Math.min(1,((q[0]-a[0])*ab[0]+(q[1]-a[1])*ab[1])/len)):0
    best=Math.min(best,Math.hypot(a[0]+t*ab[0]-q[0],a[1]+t*ab[1]-q[1]))
  }
  return best
}

test('state-plane shock branches coincide with the manifold arcs S_s[P_s] and S_f[P_f]',()=>{
  const bounds={uMin:-30,uMax:30,vMin:-30,vMax:30}
  for(const [side,U] of [['left',[1,1]],['left',[2,-1]],['left',[-1,-2]],['right',[-1,2]],['right',[1,.5]]]){
    const plane=stateShockBranch(U,p,side,{bounds})
    const manifold=manifoldShockStates(side,U)
    assert.equal(manifold.length,1,`${side} ${U}`)
    const inside=manifold[0].filter(q=>q.state.every(x=>Math.abs(x)<30))
    assert.ok(inside.length>10)
    for(const q of inside)assert.ok(polylineDistance(q.state,plane.points)<5e-3,`${side} ${U} ${q.state}`)
    const d=side==='left'?1:-1
    for(let i=1;i<plane.speeds.length;i++)assert.ok(d*(plane.speeds[i]-plane.speeds[i-1])<0)
  }
})

test('the state-plane shock branch ends at the sonic state where the manifold arc ends',()=>{
  const U=[2,-1],plane=stateShockBranch(U,p,'left',{})
  const end=manifoldShockStates('left',U)[0].at(-1)
  assert.equal(plane.stop,'sonic')
  assert.ok(Math.hypot(plane.sonic[0]-end.state[0],plane.sonic[1]-end.state[1])<5e-3)
  assert.ok(Math.abs(plane.speeds.at(-1)-end.speed)<1e-4)
  // Bethe–Wendroff: dσ = 0 exactly where σ equals a characteristic speed at the far state.
  const gap=Math.min(...['slow','fast'].map(f=>Math.abs(plane.speeds.at(-1)-stateCharacteristicDirection(plane.sonic,p,f).lambda)))
  assert.ok(gap<1e-5)
})

test('no local shock branch on either construction at the degenerate datum (0,-1)',()=>{
  assert.equal(stateShockBranch([0,-1],p,'left',{}),null)
  assert.equal(manifoldShockStates('left',[0,-1]).length,0)
})
