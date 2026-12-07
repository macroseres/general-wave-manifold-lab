import test from 'node:test'
import assert from 'node:assert/strict'
import {exactHugoniotArc,outerSonicStates} from '../src/math/solution/outerSonicStates.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {evaluateSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'
import {flux} from '../src/math/flux/quadraticFlux.js'

// A generic quadratic flux (diagnostic family random2) where the slow wave
// leaving U_L, or the fast wave reaching U_R, must start with a shock that is
// sonic at its other end.
const p={a20:-.36,a11:.13,a02:.15,a10:-.82,a01:.17,b20:-.99,b11:.56,b02:-.17,b10:-.62,b01:.21}
const search=(left,right)=>{
  const states={left,right}
  return stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),riemannHugoniotCurves(states,p),p,true).allProfiles
}
const sigma=(a,b)=>{const Fa=flux(a,p),Fb=flux(b,p),d=[b[0]-a[0],b[1]-a[1]];return ((Fb[0]-Fa[0])*d[0]+(Fb[1]-Fa[1])*d[1])/(d[0]**2+d[1]**2)}

test('outer sonic states lie on the exact Hugoniot locus with sigma = lambda at V', () => {
  const left=[1.1516339778900146,0.261641263961792]
  const [V,...others]=outerSonicStates(left,p,'left')
  assert.equal(others.length,0)
  assert.ok(Math.abs(V.speed-stateCharacteristicDirection(V.point,p,'slow').lambda)<1e-8)
  assert.ok(Math.abs(sigma(left,V.point)-V.speed)<1e-8)
  // Liu along H(U_L): sigma(U_L,U) >= sigma(U_L,V) on the arc from U_L to V.
  const arc=exactHugoniotArc(left,V.point,p)
  assert.ok(arc.length>10)
  assert.ok(arc.slice(1,-1).every(U=>sigma(left,U)>=V.speed-1e-7))
})

test('S1 R1 composite from U_L followed by a fast shock (KS)', () => {
  const left=[1.1516339778900146,0.261641263961792],right=[-0.49707627296447754,-1.1440651416778564]
  const chain=search(left,right).find(q=>q.pattern==='KS')
  assert.ok(chain)
  assert.equal(chain.blocks[0].construction,'shock-rarefaction')
  assert.ok(chain.blocks[0].outer)
  const [shock,fan,fast]=chain.segments
  assert.deepEqual([shock.type,fan.type,fast.type],['shock','rarefaction','shock'])
  assert.equal(shock.sonicSide,'plus')
  // The fan starts at the sonic state with the shock speed.
  assert.ok(Math.abs(fan.speeds[0]-shock.speed)<1e-6*(1+Math.abs(shock.speed)))
  assert.ok(Math.hypot(chain.middle[0]+.46815,chain.middle[1]+1.2647)<1e-4)
  assert.deepEqual(evaluateSelfSimilarCandidate(chain,-10),left)
  const classification=classifyWaveChain(chain,p,candidateStateGeometry(chain,p))
  for(const model of ['liu','lax','viscous-profile'])
    assert.equal(assessWaveChain(classification,model,{p}).status,'numerically-compatible',model)
})

test('R2 S2 composite into U_R after a slow rarefaction (RK)', () => {
  const left=[-0.6345326900482178,0.08094906806945801],right=[-0.31679320335388184,0.5866234302520752]
  const chain=search(left,right).find(q=>q.pattern==='RK')
  assert.ok(chain)
  const block=chain.blocks[1]
  assert.equal(block.construction,'rarefaction-shock')
  assert.ok(block.outer)
  const shock=chain.segments.at(-1)
  assert.equal(shock.sonicSide,'minus')
  assert.ok(Math.hypot(shock.to[0]-right[0],shock.to[1]-right[1])<1e-12)
  assert.ok(Math.abs(chain.segments.at(-2).speeds.at(-1)-shock.speed)<1e-6*(1+Math.abs(shock.speed)))
})
