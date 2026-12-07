import test from 'node:test'
import assert from 'node:assert/strict'
import {hugoniotPoint,hugoniotThetas} from '../src/math/viscous/transitionalShocks.js'
import {searchTransitionalChains} from '../src/math/viscous/transitionalChains.js'
import {exactTwoShockMiddles,searchTwoShockCandidates} from '../src/math/solution/twoShockCandidates.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'

// Random flux of the diagnostic set (random1), case 18: R₁ T R₂ in the B = I reference.
const random1={a20:-.95,a11:-.93,a02:.57,a10:.77,a01:-.17,b20:.96,b11:-.67,b02:.64,b10:-.47,b01:.58}
const random18={left:[1.492173671722412,.9333243370056152],right:[-.5847687721252441,-.840120792388916]}
// Strongly anisotropic flux (B₂ = 200), case 31: a Lax S₁S₂ whose middle the sampled loci miss.
const k200=oldWavePreset({B1:-1,B2:200})
const k200case={left:[.1943528652191162,-.09637906551361083],right:[-.9770662784576416,.10397667065262794]}

test('the Hugoniot scan clusters directions at the near-cancellations of r(θ)', () => {
  const thetas=hugoniotThetas(k200case.left,k200,{samples:1440,maxAmplitude:100})
  assert.ok(thetas.every((t,i)=>t>=0&&t<Math.PI&&(i===0||t>thetas[i-1])))
  // The locus makes a narrow excursion near θ ≈ 1.5759, narrower than the uniform step.
  const near=thetas.filter(t=>Math.abs(t-1.5759)<Math.PI/1440)
  assert.ok(near.length>=10)
  const radii=near.map(t=>hugoniotPoint(k200case.left,t,k200)?.r).filter(Number.isFinite)
  assert.ok(Math.min(...radii)<0&&Math.max(...radii)>.2)
})

test('exact intersections of the loci recover a Lax two-shock middle missed by sampling', () => {
  const middles=exactTwoShockMiddles(k200case.left,k200case.right,k200)
  const target=[.19305711828571093,.15434857663378274]
  assert.ok(middles.some(M=>Math.hypot(M[0]-target[0],M[1]-target[1])<1e-6))
  // Without sampled projections the exact pass alone produces the refined candidate.
  const found=searchTwoShockCandidates(k200case.left,k200case.right,[],[],k200,{exact:true})
  const hit=found.candidates.find(q=>Math.hypot(q.middle[0]-target[0],q.middle[1]-target[1])<1e-6)
  assert.equal(hit?.refinement.status,'refined-candidate')
  assert.equal(hit.forwardSegment,'exact-hugoniot')
  // Opt-in only: the sampled API keeps its behaviour.
  assert.equal(searchTwoShockCandidates(k200case.left,k200case.right,[],[],k200).candidates.length,0)
})

test('the fibre scan finds a transitional chain whose partner is born inside the slow fan', () => {
  const {candidates,report}=searchTransitionalChains(random18,random1)
  // No partner exists at U_L: the continuation in θ has nothing to follow.
  assert.equal(report.tracks,0)
  assert.ok(report.fibreCrossings>=1)
  const chain=candidates.find(c=>c.pattern==='RTR')
  assert.ok(chain)
  assert.ok(Math.hypot(chain.middle[0]-.3187,chain.middle[1]-1.1045)<2e-3)
  assert.ok(Math.hypot(chain.transitional.to[0]+.3322,chain.transitional.to[1]+.9067)<2e-3)
  assert.ok(Math.abs(chain.transitional.speed-.5333)<2e-3)
  const classification=classifyWaveChain(chain,random1)
  assert.equal(assessWaveChain(classification,'viscous-profile',{p:random1}).status,'numerically-compatible')
  assert.equal(searchTransitionalChains(random18,random1,{fibres:false}).candidates.length,0)
})
