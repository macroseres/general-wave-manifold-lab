import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients as p} from '../src/math/flux/quadraticFlux.js'
import {shockPortrait} from '../src/math/viscous/shockPortrait.js'
import {hugoniotPoint} from '../src/math/viscous/transitionalShocks.js'
import {sphereToState,stateToSphere} from '../src/geometry/state/stateSphere.js'
import {SPHERE_FLOW_GAP,sphereDirection,sphereFlowLevel,sphereVisibleRadius,sphereFlowArrows,sphereFlowLines,sphereSeparatrices} from '../src/geometry/state/sphereFlow.js'

const from=[.17,-.89],q=hugoniotPoint(from,Math.atan2(1.197999,.181527),p)
const portrait=shockPortrait(from,q.right,q.speed,p),{field}=portrait
const distance=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]))

test('the direction on the sphere is the image of the field',()=>{
  for(const scale of [.7,3])for(const U of [[.3,.2],[-2,1],[4,-9],[40,25]]){
    const G=field(U),h=1e-6*Math.hypot(1,...U)/Math.hypot(...G)
    const a=stateToSphere(U,scale),b=stateToSphere([U[0]+h*G[0],U[1]+h*G[1]],scale),length=distance(a,b)
    const expected=b.map((value,i)=>(value-a[i])/length)
    assert.ok(distance(sphereDirection(field,scale)(a),expected)<1e-4)
  }
})

test('the flow lines follow the field, merge by fading and cover the sphere',()=>{
  const gap=.13,drawn=sphereFlowLines(field,1,{gap}),lines=drawn.map(line=>line.points),direction=sphereDirection(field,1)
  assert.ok(lines.length>20)
  // Within a few steps of an equilibrium a line may turn inside one step: its chord says nothing there.
  const equilibria=portrait.equilibria.map(({state})=>stateToSphere(state,1))
  for(const line of lines)for(let i=1;i<line.length;i++){
    const middle=line[i].map((value,k)=>(value+line[i-1][k])/2),length=Math.hypot(...middle)
    const step=distance(line[i],line[i-1]),along=direction(middle.map(value=>value/length))
    if(along&&equilibria.every(place=>distance(place,middle)>.036))assert.ok(along.reduce((sum,value,k)=>sum+value*(line[i][k]-line[i-1][k])/step,0)>.9)
  }
  // Two lines both drawn at full strength are never close.
  const strong=drawn.map(({points,weights})=>points.filter((_,i)=>i%4===0&&weights[i]>.95))
  strong.forEach((line,i)=>strong.slice(i+1).forEach(other=>{
    for(const a of line)for(const b of other)assert.ok(distance(a,b)>.4*gap)
  }))
  const all=lines.flat()
  for(let k=0;k<200;k++){
    const z=1-(2*k+1)/200,r=Math.sqrt(1-z*z),place=[r*Math.cos(2.4*k),r*Math.sin(2.4*k),z]
    assert.ok(Math.min(...all.map(point=>distance(point,place)))<1.6*gap)
  }
  const arrows=sphereFlowArrows(drawn)
  assert.ok(arrows.length>lines.length/2)
  for(const {at,along} of arrows){
    const flow=direction(at)
    assert.ok(along.reduce((sum,value,k)=>sum+value*flow[k],0)>.95)
  }
})

test('zooming in keeps the lines and adds finer ones, only in the part in view',()=>{
  const whole=sphereFlowLines(field,1),region={centre:[.6,0,.8],radius:.3},gap=SPHERE_FLOW_GAP/4
  const lines=sphereFlowLines(field,1,{gap,region,keep:whole}),points=lines.flatMap(line=>line.points)
  const angle=q=>Math.acos(Math.min(1,q.reduce((sum,value,i)=>sum+value*region.centre[i],0)))
  assert.ok(points.every(q=>angle(q)<=region.radius+1e-9))
  const kept=whole.flatMap(({points:all,weights})=>all.filter((q,i)=>weights[i]>.95&&angle(q)<.9*region.radius))
  assert.ok(kept.length>10)
  for(const q of kept)assert.ok(Math.min(...points.map(other=>distance(q,other)))<.15*gap)
  assert.ok(lines.length>4*whole.filter(line=>line.points.some(q=>angle(q)<region.radius)).length/2)
})

test('the level of detail follows the zoom and does not flicker',()=>{
  const levels=[8,5,3,2,1.5,1.25].map(distance=>sphereFlowLevel(distance,30,590))
  assert.equal(levels[1],0)
  assert.ok(levels.every((level,i)=>i===0||level>=levels[i-1])&&levels.at(-1)===4)
  for(let distance=5;distance>1.25;distance*=.97){
    const level=sphereFlowLevel(distance,30,590)
    assert.equal(sphereFlowLevel(distance*1.02,30,590,level),level)
  }
  assert.ok(Math.abs(sphereVisibleRadius(5,30,1.6)-Math.acos(1/5))<1e-12)
  assert.ok(sphereVisibleRadius(1.25,30,1.6)<.2)
})

test('separatrices that leave every bounded region are followed next to N',()=>{
  const drawn=sphereSeparatrices(portrait,1)
  let extended=0
  portrait.separatrices.forEach(({points,stable,reaches},i)=>{
    if(reaches){assert.equal(drawn[i],points);return}
    const end=stateToSphere(stable?drawn[i][0]:drawn[i].at(-1),1)
    assert.ok(1+end[2]<.001,`${end}`)
    assert.deepEqual(stable?drawn[i].slice(-points.length):drawn[i].slice(0,points.length),points)
    extended++
  })
  assert.ok(extended>0)
  assert.equal(sphereToState([0,0,-1]),null)
})
