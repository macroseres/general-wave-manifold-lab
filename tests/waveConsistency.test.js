import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {fastWaveProblems,slowWaveProblems} from './helpers/waveConsistency.js'

// A small fixed sample; scripts/audit-waves.js scans many more states.
const examples=Object.fromEntries([...symmetricSchaefferShearerExamples,...schaefferShearerExamples].map(q=>[q.id,q.coefficients]))
const fluxes={standard:defaultCoefficients,'b20=4':{...defaultCoefficients,b20:4},'b20=-1':{...defaultCoefficients,b20:-1},
  'ia-symmetric':examples['ia-symmetric'],iia:examples.iia,iib:examples.iib,iv:examples.iv}
const states=[
  [-.37730566406497057,.6237040600384138], // the fast composite folds on the double sonic
  [.5535436272870484,.4077438134270457], // the slow one does
  [.9502722683596763,-.7739856789233097], // the shocks end on a sonic point and at infinity
  [.18978594555043893,.7323868662269724], // folds where both sonic states are of one family
  [-1.499835646245552,1.2622935510064908],
  [-1.1161709542461535,-.48522801510301794], // next to the inflection when b20=-1
  [-1.2272498364221538,-1.388000747136772], // its fast rarefaction leaves to z=∞ in IIa
]

test('a fold further along than one long step of the root is on the double sonic',()=>{
  assert.deepEqual(fastWaveProblems([.8965128382651661,-1.3087272773537446],fluxes['b20=-1']),[])
})

for(const [name,p] of Object.entries(fluxes))test(`the slow and fast waves are consistent in the flux ${name}`,()=>{
  let checked=0
  for(const U of states)for(const problems of [slowWaveProblems(U,p),fastWaveProblems(U,p)]){
    if(!problems)continue
    checked++
    assert.deepEqual(problems,[],`U=${U}`)
  }
  assert.ok(checked>=6)
})
