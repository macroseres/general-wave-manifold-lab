import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'
import {quadraticSonicPartners} from '../src/math/solution/sonicPartners.js'
import {cubicRealRoots} from '../src/math/numerics/polynomialRoots.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {evaluateContactChain} from '../src/math/solution/contactChainCandidates.js'
import {constructionLengthScale} from '../src/math/solution/stateConstructionSampling.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'

// Two exact symmetries of a quadratic flux: p → c·p scales every speed by c;
// U → cU with the quadratic coefficients divided by c keeps every speed.
const fluxScaled=c=>Object.fromEntries(Object.entries(defaultCoefficients).map(([k,v])=>[k,v*c]))
const stateScaled=c=>Object.fromEntries(Object.entries(defaultCoefficients)
  .map(([k,v])=>[k,/(20|11|02)$/.test(k)?v/c:v]))

// The random problems of the audit (seed 99): 3 is RS, 4 is RR, 11 is KS.
function auditProblems(){
  let seed=99
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  return Array.from({length:16},()=>({left:[random()*4-2,random()*4-2],right:[random()*4-2,random()*4-2]}))
}
const selected=solution=>solution.candidates.map((q,i)=>`${q.pattern}/${solution.statuses[i]}`)

test('the hyperbolicity test does not depend on the size of the flux',()=>{
  for(const c of [1e-7,1e-3,1e3]){
    for(const family of ['slow','fast']){
      const base=stateCharacteristicDirection([1,-1.5],defaultCoefficients,family)
      const scaled=stateCharacteristicDirection([1,-1.5],fluxScaled(c),family)
      assert.ok(scaled,`${family} at ${c}`)
      assert.ok(Math.hypot(scaled.direction[0]-base.direction[0],scaled.direction[1]-base.direction[1])<1e-12)
      assert.ok(Math.abs(scaled.lambda/c-base.lambda)<1e-12*Math.abs(base.lambda))
    }
  }
})

test('sonic partners of a small flux are those of the unit flux',()=>{
  const base=quadraticSonicPartners([1,-1.5],defaultCoefficients,'slow','left')
  assert.ok(base.length>0)
  for(const c of [1e-7,1e-4]){
    const scaled=quadraticSonicPartners([1,-1.5],fluxScaled(c),'slow','left')
    assert.equal(scaled.length,base.length)
    scaled.forEach((q,i)=>assert.ok(Math.hypot(q.point[0]-base[i].point[0],q.point[1]-base[i].point[1])<1e-9))
  }
})

test('a cubic scaled by 1e-9 keeps its three roots',()=>{
  // (x-1)(x-2)(x+3) = x³ - 7x + 6
  const roots=cubicRealRoots(1e-9,0,-7e-9,6e-9)
  assert.equal(roots.length,3)
  ;[-3,1,2].forEach((r,i)=>assert.ok(Math.abs(roots[i]-r)<1e-9))
})

test('a tiny jump off the Hugoniot locus is not a Rankine–Hugoniot shock',()=>{
  for(const [left,size] of [[[100,100],1e-6],[[1,1],1e-8]]){
    const right=[left[0]+size*Math.cos(1),left[1]+size*Math.sin(1)]
    const shock=directShockDiagnostic(left,right,defaultCoefficients)
    assert.equal(shock.rankineHugoniot,false)
    assert.ok(shock.jumpRelativeResidual>1e-2)
  }
})

test('a fan with two samples at the same speed evaluates without NaN',()=>{
  const candidate={kind:'contact-chain',status:'sampled-candidate',segments:[
    {type:'rarefaction',from:[0,0],to:[1,1],speeds:[1,1,2],states:[[0,0],[.5,.5],[1,1]]}]}
  const U=evaluateContactChain(candidate,1)
  assert.ok(U.every(Number.isFinite))
})

test('the length unit of a problem is its size below 0.1 and 1 above',()=>{
  assert.equal(constructionLengthScale({left:[1,0],right:[0,2]}),1)
  assert.equal(constructionLengthScale({left:[1000,0],right:[0,2000]}),1)
  assert.ok(Math.abs(constructionLengthScale({left:[.01,0],right:[0,.02]})-Math.hypot(.01,.02))<1e-12)
})

test('a flux scaled by 1e-6 gives the same Riemann solutions',()=>{
  const problems=auditProblems()
  for(const k of [3,4,11]){
    const base=selected(solveRiemannProblem(problems[k],defaultCoefficients))
    assert.equal(base.length,1)
    assert.deepEqual(selected(solveRiemannProblem(problems[k],fluxScaled(1e-6))),base,`problem ${k}`)
  }
})

test('rescaled states keep the wave pattern of the solution',()=>{
  const problems=auditProblems()
  const scaled=(states,c)=>({left:states.left.map(x=>x*c),right:states.right.map(x=>x*c)})
  for(const [k,c,pattern] of [[4,1e-3,'RR'],[4,1e-2,'RR'],[3,1e-3,'RS']]){
    const patterns=solveRiemannProblem(scaled(problems[k],c),stateScaled(c)).candidates.map(q=>q.pattern)
    assert.ok(patterns.includes(pattern),`problem ${k} at ${c}: ${patterns}`)
  }
})
