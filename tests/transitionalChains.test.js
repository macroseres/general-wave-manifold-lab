import test from 'node:test'
import assert from 'node:assert/strict'
import {laxShock,searchTransitionalChains} from '../src/math/viscous/transitionalChains.js'
import {hugoniotPoint,transitionalShocks} from '../src/math/viscous/transitionalShocks.js'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {selectRiemannSolutions} from '../src/math/solution/admissibilityModel.js'
import {evaluateSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'

const caseIA=oldWavePreset({B1:-1.5,B2:.5,a:0,c:1})
const left=[-.487,-.021]

// A Riemann problem built forwards: U_L → R₁ → U₁ → T → U₂ → S₂ → U_R.
function forwardProblem(){
  const start=stateCharacteristicDirection(left,caseIA,'slow')
  const lambda=h=>stateCharacteristicDirection(left.map((x,i)=>x+h*start.direction[i]),caseIA,'slow').lambda
  const sense=Math.sign(lambda(1e-4)-lambda(-1e-4))
  const U1=left.map((x,i)=>x+.01*sense*start.direction[i])
  const [shock]=transitionalShocks(U1,caseIA,{samples:180}).shocks
  for(let k=0;k<720;k++){
    const q=hugoniotPoint(shock.to,Math.PI*k/720,caseIA)
    if(q&&Math.abs(q.r)>.2&&Math.abs(q.r)<.6&&laxShock(shock.to,q.right,q.speed,caseIA,'fast')&&q.speed>shock.speed)
      return {U1,shock,right:q.right}
  }
  return null
}

test('Lax shocks of each family are recognized by their endpoint spectra', () => {
  // Decoupled Burgers: λ₁ = u, λ₂ = v + 5.
  const burgers={a20:.5,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:.5,b10:0,b01:5}
  assert.ok(laxShock([1,0],[0,0],.5,burgers,'slow'))
  assert.ok(!laxShock([0,0],[1,0],.5,burgers,'slow'))
  assert.ok(!laxShock([1,0],[0,0],.5,burgers,'fast'))
  assert.ok(laxShock([0,1],[0,0],5.5,burgers,'fast'))
  assert.ok(!laxShock([0,0],[0,1],5.5,burgers,'fast'))
})

test('case I-A: an R T S chain is recovered and admissible only with viscous profiles', () => {
  const problem=forwardProblem()
  assert.ok(problem)
  const {candidates,report}=searchTransitionalChains({left,right:problem.right},caseIA)
  assert.equal(report.status,'candidates-found')
  const chain=candidates.find(q=>q.pattern==='RTS')
  assert.ok(chain)
  const [,U1,U2]=chain.states
  assert.ok(Math.hypot(U1[0]-problem.U1[0],U1[1]-problem.U1[1])<1e-3)
  assert.ok(Math.hypot(U2[0]-problem.shock.to[0],U2[1]-problem.shock.to[1])<1e-2)
  // Speeds ordered across the three waves, and U(x/t) is the left and right state far away.
  const T=chain.segments[1]
  assert.ok(chain.segments[0].speeds.at(-1)<=T.speed&&T.speed<=chain.segments[2].speed)
  assert.deepEqual(evaluateSelfSimilarCandidate(chain,-10),left)
  assert.deepEqual(evaluateSelfSimilarCandidate(chain,10),problem.right)

  const classification=classifyWaveChain(chain,caseIA,null)
  assert.equal(classification.chainGeometry.continuity.status,'numerically-compatible')
  assert.equal(classification.chainGeometry.speedOrdering.status,'numerically-compatible')
  assert.equal(classification.weakSolution.status,'necessary-rh-checks-passed')
  const status=model=>assessWaveChain(classification,model,{p:caseIA}).status
  assert.equal(status('viscous-profile'),'numerically-compatible')
  assert.equal(status('weak'),'numerically-compatible')
  assert.equal(status('lax'),'incompatible')
  assert.equal(status('liu'),'incompatible')
  const viscous=assessWaveChain(classification,'viscous-profile',{p:caseIA})
  assert.equal(viscous.criteria[1].viscousProfile.kind,'undercompressive')
  assert.equal(selectRiemannSolutions([chain],[viscous]).status,'unique-numerical')
})

test('a genuinely nonlinear flux without transitional shocks yields no chain', () => {
  const {candidates,report}=searchTransitionalChains({left:[.3,.1],right:[.6,-.2]},oldWavePreset())
  assert.equal(candidates.length,0)
  assert.equal(report.status,'no-candidates-found')
})
