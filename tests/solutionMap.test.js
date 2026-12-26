import test from 'node:test'
import assert from 'node:assert/strict'
import {createSolutionMap,mapCells,mapOutline,mapRegions,nextSample,recordSample,refineMap,returnSample,samplePoint} from '../src/geometry/state/solutionMap.js'
import {NO_SOLUTION,solutionLabel} from '../src/geometry/state/solutionMapPoint.js'
import {selectRiemannSolutions} from '../src/math/solution/admissibilityModel.js'
import {nativeRiemannSummary,solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'

const window={uMin:-2,uMax:2,vMin:-1,vMax:1}
const inside=([u,v])=>Math.hypot(u-.3,v)<.6?'SR':'SS'
function solveAll(map,answer=inside){
  for(let k;(k=nextSample(map))!==null;)recordSample(map,k,answer(samplePoint(map,k)))
  return map
}

test('the map follows a border and solves few points away from it',()=>{
  const map=solveAll(createSolutionMap(window,{size:64,firstStep:8,finest:1}))
  assert.ok(map.done)
  assert.deepEqual(mapCells(map),Array.from({length:65*65},(_,k)=>inside(samplePoint(map,k))))
  assert.ok(map.solves<.25*65*65,`${map.solves} solves`)
  const [outer,inner]=mapRegions(map)
  assert.deepEqual([outer.label,inner.label,outer.cells+inner.cells],['SS','SR',65*65])
  assert.equal(inner.names.length,1)
  assert.equal(inside(inner.names[0]),'SR')
  assert.ok(mapOutline(map).length>20)
})

test('a stopped map gives its samples back, and a finished one can be refined',()=>{
  const map=createSolutionMap(window,{size:32,firstStep:8,finest:2})
  const first=nextSample(map),second=nextSample(map)
  returnSample(map,first)
  recordSample(map,second,inside(samplePoint(map,second)))
  solveAll(map)
  assert.equal(map.solved[first],1)
  const {solves}=map
  refineMap(map)
  assert.ok(solveAll(map).solves>solves)
  assert.deepEqual(mapCells(map),Array.from({length:33*33},(_,k)=>inside(samplePoint(map,k))))
})

test('Liu is tested at a shock sonic on its right, also where the proof does not close',()=>{
  const p={a20:4.5,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:-.1,b10:1,b01:0},left=[.17,-.89]
  const {candidates,selection}=solveRiemannProblem({left,right:[1,-1.2]},p)
  assert.equal(candidates[selection.selected].pattern,'SK')
  // The construction on the wave manifold reaches the same middle state.
  const [hit]=nativeRiemannSummary({left,right:[1,-1.2]},p).hits
  assert.ok(Math.hypot(...hit.middle.map((x,i)=>x-candidates[selection.selected].middle[i]))<1e-6)
})

test('one chain reached from two seeds counts once',()=>{
  const p={a20:4.5,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:-.1,b10:1,b01:0}
  const middles=[[.0725,.997],[.0725+4e-6,.997]].map(middle=>({pattern:'SK',kind:'composite-chain',left:[.17,-.89],middle,right:[.94,-1.05]}))
  const status={status:'numerically-compatible'}
  assert.equal(selectRiemannSolutions(middles,[status,status]).status,'unique-numerical')
  assert.equal(solutionLabel({left:[.17,-.89],right:[.96,-1.05]},p,'liu'),'SK')
})

test('the fast rarefaction into U_R stops at the elliptic region: no chain, in both constructions',()=>{
  const p={a20:4.5,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:-.1,b10:1,b01:0},states={left:[.17,-.89],right:[1,-.98]}
  assert.equal(solutionLabel(states,p,'liu'),NO_SOLUTION)
  assert.equal(nativeRiemannSummary(states,p).hits.length,0)
})

test('a point of the map has the chain of the full search',()=>{
  const p={a20:4.5,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:-.1,b10:1,b01:0}
  for(const right of [[.52,.37],[-1.2,-.4],[1.5,-.3],[-.2,1.2]]){
    const states={left:[.17,-.89],right}
    const {candidates,selection}=solveRiemannProblem(states,p)
    assert.equal(solutionLabel(states,p,'liu'),candidates[selection.selected].pattern)
  }
})
