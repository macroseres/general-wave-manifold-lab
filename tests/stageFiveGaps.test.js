import test from 'node:test'
import assert from 'node:assert/strict'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'
import {extendedToExtremum} from '../src/math/rarefaction/monotoneBranches.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {candidateSegments} from '../src/math/solution/candidateSegments.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {selectRiemannSolutions} from '../src/math/solution/admissibilityModel.js'
import {viscousProfile} from '../src/math/viscous/viscousProfile.js'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'

// Random fluxes of the diagnostic set (random8 case 6, random9 case 16) and the default flux, case 16.
const random8={a20:-.86,a11:.5,a02:-.6,a10:-.16,a01:.67,b20:.15,b11:.13,b02:.68,b10:.8,b01:.37}
const random8case={left:[.7625977993011475,-.6677162647247314],right:[-1.4581797122955322,-.4678165130317211]}
const random9={a20:-.28,a11:-.44,a02:-.8,a10:.06,a01:-.98,b20:-.4,b11:.13,b02:.67,b10:-.24,b01:.62}
const random9case={left:[1.2646416015923023,.8183391094207764],right:[-.17443299293518066,1.065068006515503]}
const default16={left:[-.36243295669555664,-1.0039544105529785],right:[-.3301834166049957,1.1302181482315063]}

const search=(states,p)=>stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),riemannHugoniotCurves(states,p),p,true).allProfiles

test('a fan stopped by a speed reversal records the extremum of λ and can be continued to it', () => {
  const branch=annotatedConstructionRarefactions(random8case,random8).find(b=>b.side==='right'&&b.family==='fast'&&b.status==='speed-order-reversal')
  assert.ok(branch?.extremum)
  const extended=extendedToExtremum(branch)
  assert.ok(extended.points.length>=branch.points.length)
  // Backward fast fan: λ decreases away from U_R and is minimal at the end.
  assert.ok(extended.speeds.every((v,i)=>i===0||v<=extended.speeds[i-1]+1e-12))
  const end=extended.points.at(-1),direction=stateCharacteristicDirection(end,random8,'fast')
  const lambda=h=>stateCharacteristicDirection(end.map((x,i)=>x+h*direction.direction[i]),random8,'fast').lambda
  assert.ok(Math.abs(lambda(1e-5)-lambda(-1e-5))<1e-7)
  assert.equal(extendedToExtremum({points:[[0,0],[1,0]]}).points.length,2)
})

test('an R₁R₂ middle between the last fan sample and the inflection is found', () => {
  const chain=search(random8case,random8).find(c=>c.pattern==='RR')
  assert.ok(chain)
  assert.ok(Math.hypot(chain.middle[0]+.2793,chain.middle[1]-.0067)<2e-3)
  const classification=classifyWaveChain(chain,random8,candidateStateGeometry(chain,random8))
  assert.equal(assessWaveChain(classification,'liu',{p:random8}).status,'validated')
})

test('a very weak sonic jump finds its non-degenerate neighbour', () => {
  const chain=search(random9case,random9).find(c=>c.pattern==='RK')
  const shock=candidateSegments(chain).find(s=>s.type==='shock')
  assert.ok(Math.hypot(shock.to[0]-shock.from[0],shock.to[1]-shock.from[1])<.02)
  const result=viscousProfile(shock.from,shock.to,shock.speed,random9)
  assert.equal(result.kind,'sonic')
  assert.equal(result.status,'connected')
})

test('chains that differ only by a wave of negligible amplitude are one solution', () => {
  const profiles=search(default16,defaultCoefficients)
  assert.deepEqual(profiles.map(c=>c.pattern).sort(),['RK','SK'])
  const assessments=profiles.map(c=>assessWaveChain(classifyWaveChain(c,defaultCoefficients,candidateStateGeometry(c,defaultCoefficients)),'viscous-profile',{p:defaultCoefficients}))
  assert.ok(assessments.every(a=>a.status==='numerically-compatible'))
  const selection=selectRiemannSolutions(profiles,assessments)
  assert.equal(selection.status,'unique-numerical')
  assert.equal(selection.admissible.length,1)
  // A first wave of finite amplitude keeps the chains apart.
  const moved=profiles.map(c=>({...c,middle:[c.middle[0]+(c.pattern==='RK'?.01:0),c.middle[1]]}))
  assert.equal(selectRiemannSolutions(moved,assessments).status,'multiple')
})
