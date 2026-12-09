import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {characteristicSpeeds} from '../src/math/solution/finiteVolumeReference.js'
import {evaluateSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'
import {characteristicPaths} from '../src/geometry/physical/characteristicPaths.js'

const p={...defaultCoefficients}
// Plohr §4: slow shock U_L→U_M, then a fast shock U_M→U_K, sonic at U_K, and the fast fan U_K→U_R.
const candidate=solveRiemannProblem({left:[-1,-1.5],right:[-1,2]},p,{model:'liu'}).candidates.find(q=>q.pattern==='SK')
const [slowShock,fastShock,fan]=candidate.segments
const lambda=(U,k)=>characteristicSpeeds(U,p)[k]
const slope=([x1,t1],[x2,t2])=>(x2-x1)/(t2-t1)
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`)
const onRay=([x,t],s)=>close(x,s*t,1e-9*Math.max(1,Math.abs(x)))

test('in a constant state a characteristic is a straight line of slope λ_k(U)',()=>{
  const slow=characteristicPaths(candidate,p,0)
  const path=slow.paths.find(q=>q.kind==='axis'&&q.points[0][0]<0)
  close(slope(path.points[0],path.points[1]),lambda(candidate.left,0),1e-9)
  const fast=characteristicPaths(candidate,p,1)
  const right=fast.paths.find(q=>q.kind==='axis'&&q.points[0][0]>0)
  close(slope(right.points[0],right.points.at(-1)),lambda(candidate.right,1),1e-9)
})

test('slow characteristics end on the slow shock, which is compressive for them (Lax)',()=>{
  assert.ok(lambda(slowShock.from,0)>slowShock.speed&&slowShock.speed>lambda(slowShock.to,0))
  const ends=characteristicPaths(candidate,p,0).paths.filter(q=>q.end==='absorbed')
  assert.ok(ends.length>0)
  for(const q of ends)onRay(q.points.at(-1),slowShock.speed)
})

test('fast characteristics cross the slow shock with a change of slope',()=>{
  const path=characteristicPaths(candidate,p,1).paths.find(q=>q.kind==='axis'&&q.points[0][0]<0&&q.points.length>=3)
  onRay(path.points[1],slowShock.speed)
  close(slope(path.points[0],path.points[1]),lambda(slowShock.from,1),1e-9)
  close(slope(path.points[1],path.points[2]),lambda(slowShock.to,1),1e-9)
})

test('the sonic fast shock holds the fast characteristics that reach it',()=>{
  close(lambda(fastShock.to,1),fastShock.speed,1e-9)
  const ends=characteristicPaths(candidate,p,1).paths.filter(q=>q.end==='absorbed')
  assert.ok(ends.length>0)
  for(const q of ends)onRay(q.points.at(-1),fastShock.speed)
})

test('inside the fast fan a slow characteristic bends with dx/dt=λ_slow(U(x/t))',()=>{
  const [a,b]=[fan.speeds[0],fan.speeds.at(-1)]
  const path=characteristicPaths(candidate,p,0).paths.find(q=>q.points.filter(([x,t])=>t>0&&x/t>a&&x/t<b).length>4)
  assert.ok(path)
  let checked=0
  for(let i=1;i<path.points.length;i++){
    const [x1,t1]=path.points[i-1],[x2,t2]=path.points[i]
    const xi=(x1+x2)/(t1+t2)
    if(!(t1>0&&xi>a&&xi<b))continue
    close(slope(path.points[i-1],path.points[i]),lambda(evaluateSelfSimilarCandidate(candidate,xi),0),5e-3)
    checked++
  }
  assert.ok(checked>4)
})

test('the fast fan contributes its own rays to the fast family only',()=>{
  const rays=characteristicPaths(candidate,p,1).paths.filter(q=>q.kind==='fan')
  assert.ok(rays.length>=2)
  for(const q of rays){
    assert.deepEqual(q.points[0],[0,0])
    const xi=q.points[1][0]/q.points[1][1]
    assert.ok(xi>=fan.speeds[0]-1e-12&&xi<=fan.speeds.at(-1)+1e-12)
  }
  assert.equal(characteristicPaths(candidate,p,0).paths.filter(q=>q.kind==='fan').length,0)
})

test('paths start on a jump whose two sides both point away from it',()=>{
  // A synthetic jump from U_K to U_R: λ_fast grows across it, so for a speed in
  // between the fast characteristics leave it on both sides (non-Lax for them).
  const [A,B]=[fan.from,fan.to]
  assert.ok(lambda(A,1)<lambda(B,1))
  const s=(lambda(A,1)+lambda(B,1))/2
  const jump={status:'sampled-candidate',kind:'two-shock',states:[A,B,[B[0],B[1]+1]],speeds:[s,s+5]}
  const sources=characteristicPaths(jump,p,1).paths.filter(q=>q.kind==='jump')
  assert.ok(sources.length>0)
  const sides=new Set()
  for(const q of sources){
    onRay(q.points[0],s)
    const [x,t]=q.points[1]
    sides.add(Math.sign(x-s*t))
  }
  assert.deepEqual([...sides].sort(),[-1,1])
})

test('nothing is drawn without a sampled chain or for an unknown family',()=>{
  assert.equal(characteristicPaths(null,p,0),null)
  assert.equal(characteristicPaths(candidate,p,2),null)
  assert.equal(characteristicPaths({status:'pending'},p,0),null)
})
