import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {stateWaveCurve,stateWaveCurves,nearestOnWaveCurve} from '../src/math/solution/stateWaveCurves.js'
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
  })
}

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
