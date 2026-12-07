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

// Random fluxes random3 (case 5) and random2 (case 10): the Liu composites have no B = I profile.
const random3={a20:.22,a11:-.81,a02:.18,a10:.77,a01:.26,b20:.48,b11:.75,b02:.13,b10:.43,b01:-.79}
const random3case={left:[.7048824615776539,1.2840850353240967],right:[.3565213680267334,-.21422696113586426]}
const random2={a20:-.36,a11:.13,a02:.15,a10:-.82,a01:.17,b20:-.99,b11:.56,b02:-.17,b10:-.62,b01:.21}
const random2case={left:[.2915292978286743,-.4818953275680542],right:[-1.4655994176864624,.5198833532631397]}

test('a coarse fast fan is subdivided so the fibre scan reaches a near-sonic transitional shock', async () => {
  const {searchTransitionalChains}=await import('../src/math/viscous/transitionalChains.js')
  const chain=searchTransitionalChains(random3case,random3).candidates.find(c=>c.pattern==='RTR')
  assert.ok(chain)
  // The B = I reference converges to this U₂ as ε → 0, not to the Liu composite's middle.
  assert.ok(Math.hypot(chain.transitional.to[0]-.55884,chain.transitional.to[1]+.1137)<5e-4)
  const profiles=search(random3case,random3)
  const assessments=profiles.map(c=>assessWaveChain(classifyWaveChain(c,random3,candidateStateGeometry(c,random3)),'viscous-profile',{p:random3}))
  const selection=selectRiemannSolutions(profiles,assessments)
  assert.equal(selection.status,'unique-numerical')
  assert.equal(profiles[selection.selected].pattern,'RTR')
})

test('a transitional shock born at the fold where U₁ turns sonic is found', async () => {
  const {searchTransitionalChains}=await import('../src/math/viscous/transitionalChains.js')
  const chain=searchTransitionalChains(random2case,random2).candidates.find(c=>c.pattern==='RTS')
  assert.ok(chain)
  // U₁ lies just before the sonic state of the Liu composite, U₂ next to its middle.
  assert.ok(Math.hypot(chain.middle[0]+.5624,chain.middle[1]+.9849)<1e-3)
  assert.ok(Math.hypot(chain.transitional.to[0]+1.0974,chain.transitional.to[1]-1.1367)<1e-3)
  assert.equal(viscousProfile(chain.transitional.from,chain.transitional.to,chain.transitional.speed,random2).status,'connected')
})
