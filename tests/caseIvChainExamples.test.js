import test from 'node:test'
import assert from 'node:assert/strict'
import {caseIvChainExamples} from '../src/experiment/caseIvChainExamples.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../src/math/rarefaction/sonicContactDiagnostic.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {candidateStateGeometry,candidateSegments} from '../src/geometry/state/candidateStateGeometry.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'

for(const example of caseIvChainExamples)test(`case IV ${example.pattern} is selectable using the UI sampling and fixed coefficients`,()=>{
  const p=example.coefficients
  assert.deepEqual(p,oldWavePreset({B1:8,B2:.2}))
  const branches=constructionRarefactionBranches(example.states,p).map(branch=>
    annotateGenuineNonlinearityContact(refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch,p),p),p))
  const candidate=stateConstructionSearch(example.states,branches,{left:[],right:[]},p,true)
    .allProfiles.find(q=>q.pattern===example.pattern)
  assert.ok(candidate,`${example.pattern} must be available without tuning the constructor`)
  const geometry=candidateStateGeometry(candidate,p)
  assert.equal(geometry.complete,true)
  const segments=candidateSegments(candidate)
  assert.deepEqual(segments[0].from,example.states.left)
  assert.deepEqual(segments.at(-1).to,example.states.right)
  assert.equal(candidate.entropyCertified??candidate.evidence?.entropyCertified,false)
  for(const shock of segments.filter(q=>q.type==='shock'))assert.ok(directShockDiagnostic(shock.from,shock.to,p).rankineHugoniot)
  for(const fan of segments.filter(q=>q.type==='rarefaction'))for(let i=1;i<fan.speeds.length;i++)assert.ok(fan.speeds[i]>fan.speeds[i-1])
})
