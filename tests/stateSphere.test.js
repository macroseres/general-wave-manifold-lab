import test from 'node:test'
import assert from 'node:assert/strict'
import {stateDiscriminant} from '../src/math/characteristic/discriminantRegions.js'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {SPHERE_INFINITY,closestOnSphereCurve,sphereCameraDistance,sphereCurve,sphereDiscriminantForms,sphereFromRay,sphereGridLine,sphereGridUnit,sphereToState,stateToSphere,stateToTangentPlane,tangentPlaneCurve} from '../src/geometry/state/stateSphere.js'

const near=(a,b,tolerance=1e-9)=>a.forEach((value,i)=>assert.ok(Math.abs(value-b[i])<tolerance,`${a} != ${b}`))
const distance=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]))

test('the origin faces the viewer, u goes right, v goes up and infinity is behind',()=>{
  near(stateToSphere([0,0]),[0,0,1])
  near(stateToSphere({u:1,v:0,atInfinity:true}),SPHERE_INFINITY)
  assert.ok(stateToSphere([1,0])[0]>0&&stateToSphere([0,1])[1]>0)
  assert.ok(distance(stateToSphere([1e9,-1e9]),SPHERE_INFINITY)<1e-8)
})

test('near the origin the sphere seen from the front agrees with the disk',()=>{
  for(const scale of [1,3]){
    const [u,v]=[.05*scale,-.08*scale],[x,y]=stateToSphere([u,v],scale),norm=Math.hypot(1,u/scale,v/scale)
    near([x,y],[u/scale/norm,v/scale/norm],1e-3)
  }
})

test('states come back from the sphere',()=>{
  for(const state of [[0,0],[1.22,.78],[-40,3],[.01,-7]])near(sphereToState(stateToSphere(state,2),2),state,1e-6)
  assert.equal(sphereToState(SPHERE_INFINITY),null)
})

test('angles are kept',()=>{
  const at=[1.3,-.7],h=1e-5,o=stateToSphere(at)
  const tangent=([a,b])=>stateToSphere([at[0]+h*a,at[1]+h*b]).map((value,i)=>value-o[i])
  const cosine=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0)/(Math.hypot(...a)*Math.hypot(...b))
  assert.ok(Math.abs(cosine(tangent([1,0]),tangent([1,2]))-1/Math.sqrt(5))<1e-4)
})

test('a long segment stays on the line and is evenly sampled',()=>{
  const [path]=sphereCurve([[-.5,1],[1e6,1]])
  for(const p of path){
    assert.ok(Math.abs(Math.hypot(...p)-1)<1e-9)
    const state=sphereToState(p);if(state&&Math.abs(state[0])<1e4)assert.ok(Math.abs(state[1]-1)<1e-6)
  }
  path.slice(1).forEach((p,i)=>assert.ok(distance(p,path[i])<=Math.PI/60+1e-9))
})

test('whole lines are circles that close at infinity',()=>{
  for(const [axis,value] of [['u',0],['u',2],['v',-1]]){
    const [path,...rest]=sphereGridLine(axis,value)
    assert.equal(rest.length,0)
    near(path[0],SPHERE_INFINITY);near(path.at(-1),SPHERE_INFINITY)
    assert.ok(path.some(p=>distance(p,stateToSphere(axis==='u'?[value,0]:[0,value]))<1e-9))
    path.slice(1).forEach((p,i)=>assert.ok(distance(p,path[i])<=Math.PI/60+1e-9))
  }
})

test('a pole joins through infinity only when both samples are near it',()=>{
  const [joined,...rest]=sphereCurve([[10,0],[100,1],[-100,-1],[-10,0]])
  assert.equal(rest.length,0)
  assert.ok(joined.some(p=>distance(p,SPHERE_INFINITY)<1e-9))
  assert.equal(sphereCurve([[0,0],[2,0],[-2,0],[-1,0]]).length,2)
  assert.deepEqual(sphereCurve([]),[])
})

test('a line of sight picks the near side, and the visible edge when it misses',()=>{
  const eye=[1,2,4],target=stateToSphere([.4,.7])
  near(sphereFromRay(eye,target.map((value,i)=>3*(value-eye[i]))),target)
  for(const aim of [[3,0,0],[-2,5,1],[1.02,0,0]]){
    const hit=sphereFromRay([0,0,5],aim.map((value,i)=>value-[0,0,5][i]))
    assert.ok(Math.abs(Math.hypot(...hit)-1)<1e-9)
    if(aim[0]!==1.02)near([hit[2]],[1/5])
    assert.ok(hit[0]*aim[0]>0)
  }
})

test('the discriminant on the sphere is the one of the plane',()=>{
  const p={...defaultCoefficients,b10:.4,a01:-.3},scale=1.6
  const forms=sphereDiscriminantForms(p,scale)
  const delta=state=>{
    const [x,y,z]=stateToSphere(state,scale),w=1+z
    const [difference,b,c]=forms.map(([m,n,k])=>m*x+n*y+k*w)
    return (difference**2+4*b*c)/w**2
  }
  const factor=stateDiscriminant([2,1],p)/delta([2,1])
  assert.ok(factor>0)
  for(const state of [[0,0],[.05,-.5],[-3,2],[40,-90]])
    assert.ok(Math.abs(delta(state)*factor-stateDiscriminant(state,p))<1e-9*(1+Math.hypot(...state)**2))
})

test('N, the point of the sphere and the point of the tangent plane are on one line',()=>{
  for(const state of [[.59,-1.34],[-2,.3],[0,0]]){
    const sphere=stateToSphere(state,1.4),plane=stateToTangentPlane(state,1.4),t=(sphere[2]+1)/2
    near(sphere,plane.map((value,i)=>SPHERE_INFINITY[i]+t*(value-SPHERE_INFINITY[i])))
  }
})

test('a curve on the tangent plane is cut at the square and not joined across infinity',()=>{
  const curves=tangentPlaneCurve([[-1,.5],[1e5,.5],{u:1,v:0,atInfinity:true},[-1e5,.5],[-1.5,.5]],1,2)
  assert.equal(curves.length,2)
  for(const [x,y,z] of curves.flat()){assert.ok(Math.abs(x)<=2+1e-9&&Math.abs(y-.5)<1e-6);assert.equal(z,1)}
})

test('picking a curve on the sphere gives a state of the curve, and only where it is in front',()=>{
  const line=[[-1,.5],[2,2]],project=([x,y])=>[100*x,-100*y],front=([,,z])=>z>0
  const target=[.4,1.2],[x,y]=project(stateToSphere(target,1.3))
  const hit=closestOnSphereCurve(line,1.3,[x,y],project,front)
  assert.ok(hit.distance<.5)
  near(hit.state,target,.02)
  assert.ok(Math.abs(hit.state[1]-(1+.5*hit.state[0]))<1e-9)
  assert.equal(closestOnSphereCurve([[9,9],[12,10]],1.3,[0,0],project,front),null)
})

test('the grid keeps round numbers at any scale',()=>{
  assert.deepEqual([.03,.3,1,1.3,1.6,8].map(sphereGridUnit),[.02,.2,1,1,2,10])
})

test('the first camera shows the whole sphere, also in a narrow view',()=>{
  assert.ok(sphereCameraDistance(30,1.5)>1)
  assert.ok(sphereCameraDistance(30,.6)>sphereCameraDistance(30,1.5))
})
