import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients as p} from '../src/math/flux/quadraticFlux.js'
import {hugoniotPoint} from '../src/math/viscous/transitionalShocks.js'
import {traceStateRarefaction,stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {solveRiemannProblem} from '../src/geometry/state/riemannProblemSolution.js'
import {evaluateSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {polynomialEntropyBasis,convexPolynomialEntropy,entropyPairResidual} from '../src/math/entropy/polynomialEntropy.js'

const L=[0.3,0.2]

test('a Lax shock alone solves the Riemann problem of its two states',()=>{
  const found=new Set()
  for(let theta=0;theta<6.28;theta+=0.25){
    const h=hugoniotPoint(L,theta,p)
    if(!h||Math.abs(h.r)>1.5||Math.abs(h.r)<0.05)continue
    const name=directShockDiagnostic(L,h.right,p).configuration?.name
    if(name!=='one-shock'&&name!=='two-shock')continue
    const result=solveRiemannProblem({left:L,right:h.right},p,{model:'lax'})
    const index=result.candidates.findIndex(c=>c.kind==='single-wave'&&c.pattern==='S')
    assert.ok(index>=0,`no single shock at θ=${theta}`)
    assert.equal(result.statuses[index],'numerically-compatible')
    const shock=result.candidates[index].segments[0]
    assert.equal(shock.family,name==='one-shock'?'slow':'fast')
    found.add(shock.family)
    // U(ξ) is U_L before the shock speed and U_R after it.
    assert.deepEqual(evaluateSelfSimilarCandidate(result.candidates[index],shock.speed-1e-3),L)
    assert.deepEqual(evaluateSelfSimilarCandidate(result.candidates[index],shock.speed+1e-3),[...h.right])
  }
  assert.deepEqual([...found].sort(),['fast','slow'])
})

test('a rarefaction alone solves the Riemann problem of its two states',()=>{
  for(const [family,index] of [['slow',5],['fast',20]]){
    const branch=traceStateRarefaction(L,p,family,1,{maxLength:1})
    const right=branch.points[Math.min(index,branch.points.length-1)]
    const result=solveRiemannProblem({left:L,right},p,{model:'liu'})
    const at=result.candidates.findIndex(c=>c.kind==='single-wave'&&c.pattern==='R')
    assert.ok(at>=0,family)
    assert.equal(result.statuses[at],'numerically-compatible')
    const fan=result.candidates[at].segments[0]
    assert.equal(fan.family,family)
    assert.ok(fan.speeds.every((s,i)=>i===0||s>=fan.speeds[i-1]))
    const mid=(fan.speeds[0]+fan.speeds.at(-1))/2,U=evaluateSelfSimilarCandidate(result.candidates[at],mid)
    // Inside the fan the state moves with the characteristic speed ξ.
    assert.ok(Math.abs(stateCharacteristicDirection(U,p,family).lambda-mid)<1e-3)
  }
})

test('equal data states give the constant solution',()=>{
  const result=solveRiemannProblem({left:L,right:[...L]},p)
  assert.equal(result.selection.status,'unique-numerical')
  assert.equal(result.candidates[result.selection.selected].pattern,'Constante')
})

test('genuine nonlinearity has no false inflection where r turns vertical',()=>{
  for(const U0 of [[0.3,0.5],[-0.3,0.5],[1,0.4],[0.5,-0.5],[2,1]])for(const family of ['slow','fast'])for(const sign of [1,-1]){
    const branch=traceStateRarefaction(U0,p,family,sign,{maxLength:3})
    const {events}=refineGenuineNonlinearityEvents(genuineNonlinearityEvents({...branch,family},p),p)
    for(const event of events.filter(e=>e.kind==='refined-sign-change'))
      assert.ok(Math.abs(event.value)<1e-6,`event at ${event.point} has ∇λ·r = ${event.value}`)
  }
})

// Fluxes near a codimension-one family with a quadratic entropy: the Gram
// threshold used to accept the near-entropy, whose pair condition fails at O(offset).
const base={a20:1,a11:0.3,a02:0.2,a10:0.4,a01:0,b20:0.1,b11:0.7,b02:-0.4,b10:0.5,b01:0.1}
const determinant=q=>{
  const fv=[q.a11,2*q.a02,q.a01],gvfu=[q.b11-2*q.a20,2*q.b02-q.a11,q.b01-q.a10],gu=[2*q.b20,q.b11,q.b10]
  const M=[0,1,2].map(k=>[fv[k],gvfu[k],-gu[k]])
  return M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0])
}
const d0=determinant(base),d1=determinant({...base,a01:1}),root=-d0/(d1-d0)

test('quadratic entropy basis keeps exact entropies and refuses near-entropies',()=>{
  assert.equal(polynomialEntropyBasis({...base,a01:root},{maxDegree:2}).basis.length,1)
  for(const offset of [1e-7,1e-6,1e-5])
    assert.equal(polynomialEntropyBasis({...base,a01:root+offset},{maxDegree:2}).basis.length,0,`offset ${offset}`)
})

test('a certified entropy pair satisfies Dq = Dη DF',()=>{
  // F=∇φ with φ=u³/3+uv²/2 is symmetric hyperbolic, so a convex entropy exists.
  const gradient={a20:1,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:0,b10:0,b01:0}
  const result=convexPolynomialEntropy(gradient,[[-1,1],[-1,1]])
  assert.equal(result.status,'convex-on-box')
  assert.ok(entropyPairResidual(result.eta,result.q,gradient)<=1e-9)
  const near=convexPolynomialEntropy({...base,a01:root+1e-5},[[-1,1],[-1,1]],{degrees:[2]})
  assert.notEqual(near.status,'convex-on-box')
})

test('a state just off the Hugoniot locus still gets the single shock',()=>{
  const h=hugoniotPoint(L,2.0,p).right
  for(const offset of [1e-8,1e-7,3e-7,1e-6])for(const [du,dv] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const right=[h[0]+offset*du,h[1]+offset*dv]
    const result=solveRiemannProblem({left:L,right},p,{model:'lax'})
    assert.notEqual(result.selection.status,'no-candidates',`offset ${offset} (${du},${dv})`)
    const shock=result.candidates.find(c=>c.kind==='single-wave')
    assert.ok(shock,`offset ${offset} (${du},${dv})`)
    // The shock ends on the locus, so its own RH relation holds to round-off.
    assert.ok(directShockDiagnostic(L,shock.segments[0].to,p).relativeResidual<1e-12)
    assert.ok(shock.evidence.dataMiss<=1.01*offset)
  }
})

test('a tiny jump is never matched to a rarefaction of the wrong family',()=>{
  for(const d of [[1e-7,0],[3e-6,0],[0,1e-9]]){
    const result=solveRiemannProblem({left:L,right:[L[0]+d[0],L[1]+d[1]]},p)
    for(const c of result.candidates.filter(c=>c.kind==='single-wave'&&c.pattern==='R'))
      assert.ok(c.evidence.dataMiss<=1e-3*Math.hypot(...d),`${d}: miss ${c.evidence.dataMiss}`)
  }
})

test('a single sonic shock from U_L is found and admissible by Liu',()=>{
  const right=[0.8641381277313962,-1.4905898062102203]
  const result=solveRiemannProblem({left:[1,-0.5],right},p,{model:'liu'})
  const index=result.candidates.findIndex(c=>c.kind==='single-wave'&&c.segments[0]?.sonicSide)
  assert.ok(index>=0)
  assert.equal(result.statuses[index],'numerically-compatible')
})

test('an exact entropy survives a nearby small singular value',()=>{
  for(const delta of [1e-4,1e-6,1e-8]){
    const q={a20:-0.15,a11:1,a02:0,a10:0.4,a01:0,b20:0.5,b11:0,b02:0.5,b10:delta,b01:0.4}
    const {basis}=polynomialEntropyBasis(q,{maxDegree:2})
    assert.equal(basis.length,1,`δ=${delta}`)
    // η ∝ 0.3u² − 2uv
    const c=Object.fromEntries(basis[0].map(([v,i,j])=>[i+','+j,v]))
    assert.ok(Math.abs(c['2,0']/c['1,1']+0.15)<1e-8)
  }
})
