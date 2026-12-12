import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {fastHugoniotPreviewPath} from '../src/math/state/fastHugoniotPreview.js'
import {quadraticRoots} from '../src/math/numerics/polynomialRoots.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {laxCriterion} from '../src/math/solution/admissibilityModel.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {adaptiveRK4Step} from '../src/math/numerics/integration.js'

const scaled=(p,k)=>Object.fromEntries(Object.entries(p).map(([key,value])=>[key,value*k]))

test('the Hugoniot preview joins a saddle cell the same way for F and −F',()=>{
  const p={a20:0,a11:1,a02:0,a10:-1,a01:-0.1,b20:0,b11:0,b02:0,b10:0,b01:0}
  const view={uMin:-0.4,uMax:0.6,vMin:0.5,vMax:1.5}
  const options={nx:1,ny:1,width:100,height:100,padding:0}
  const path=fastHugoniotPreviewPath([0,0],p,view,options)
  assert.equal(path,fastHugoniotPreviewPath([0,0],scaled(p,-1),view,options))
  // The zero set (u−0.1)(v−1)=0.1 cuts off the corners (0.6,1.5) and (−0.4,0.5).
  assert.equal(path,'M30.08 100.00L0.00 69.92 M100.00 30.08L69.92 0.00')
})

test('quadratic roots do not depend on the scale of the coefficients',()=>{
  for(const k of [1,1e-6,1e-12])assert.deepEqual(quadraticRoots(k,0,k),[])
  const roots=quadraticRoots(1e-12,-3e-12,2e-12)
  assert.equal(roots.length,2)
  assert.ok(Math.abs(roots[0]-1)<1e-12&&Math.abs(roots[1]-2)<1e-12)
})

test('Rankine–Hugoniot fails for small arbitrary jumps and for scaled fluxes',()=>{
  const p=defaultCoefficients
  assert.equal(directShockDiagnostic([0.3,0.2],[0.3+1e-6,0.2+2e-6],p).rankineHugoniot,false)
  for(const k of [1,1e-9,1e9])assert.equal(directShockDiagnostic([0.3,0.2],[1.3,1.2],scaled(p,k)).rankineHugoniot,false)
})

test('a sonic shock that fails its weak Lax inequalities violates Lax',()=>{
  // Slow sonic shock from U_L=[1,−0.5], with the sonic side declared on the wrong end.
  const right=[0.8641381277313962,-1.4905898062102203]
  const found=solveRiemannProblem({left:[1,-0.5],right},defaultCoefficients).candidates
    .find(c=>c.kind==='single-wave'&&c.segments[0]?.sonicSide)
  assert.equal(laxCriterion(classifyWaveChain(found,defaultCoefficients).waves[0]).status,'satisfied')
  const wrongSide={...found,segments:[{...found.segments[0],sonicSide:'plus'}]}
  assert.equal(laxCriterion(classifyWaveChain(wrongSide,defaultCoefficients).waves[0]).status,'violated')
})

test('adaptive RK4 refuses a step that misses the tolerance at the minimum step',()=>{
  const r=adaptiveRK4Step({y:1},0.5,q=>[q.y],(a,v,h)=>({y:a.y+h*v[0]}),{
    norm:q=>Math.abs(q.y),distance:(a,b)=>Math.abs(a.y-b.y),minStep:0.5,maxStep:0.5,
    absoluteTolerance:1e-18,relativeTolerance:0})
  assert.equal(r.kind,'failure')
})

test('a small homogeneous RR problem is solved like its unit-size copy',()=>{
  const p={...defaultCoefficients,b10:0}
  for(const c of [1,1e-3]){
    const result=solveRiemannProblem({left:[0.3*c,0.2*c],right:[0.6*c,0.1*c]},p,{model:'liu'})
    assert.equal(result.selection.status,'unique-validated',`c=${c}`)
    const middle=result.candidates[0].middle
    if(c!==1)assert.ok(Math.hypot(...middle)<10*c)
  }
})
