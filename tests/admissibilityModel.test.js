import test from 'node:test'
import assert from 'node:assert/strict'
import {admissibilityModel,admissibilityModels,laxCriterion,liuCriterion,selectRiemannSolutions} from '../src/math/solution/admissibilityModel.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'

const interior=(name,family=null)=>({kind:'spectral-interior',name,family})
const shock=({index=0,family='slow',spectral=interior('one-shock',1),liu='no-sampled-violation',lax='strict-endpoint-configuration',sonicSide=null,sonicLax=null}={})=>({
  index,type:'shock',family,sonicSide,sonicLax,spectral,conservation:{status:'numerically-compatible'},
  admissibility:{lax:{status:lax},liu:{status:liu}},
})
const fan=index=>({index,type:'rarefaction',family:'fast',fan:{status:'sampled-speed-ordered'},
  admissibility:{lax:{status:'not-applicable'},liu:{status:'not-applicable'}}})
const chain=waves=>({construction:{status:'numerical-candidate'},weakSolution:{status:'necessary-rh-checks-passed'},
  chainGeometry:{junctions:waves.slice(1).map((_,index)=>({index,continuity:{status:'numerically-compatible'},speedOrdering:{status:'numerically-compatible'}}))},
  waves,validation:null})

test('unknown models fall back to Liu', () => {
  assert.equal(admissibilityModel('viscous-profile').id,'viscous-profile')
  assert.equal(admissibilityModel('nonsense').id,'liu')
  assert.equal(admissibilityModel('lax').id,'lax')
  assert.deepEqual(admissibilityModels.filter(m=>m.available).map(m=>m.id),['liu','lax','weak','entropy','viscous-profile'])
})

test('Lax is read from the endpoint spectra and the declared family', () => {
  assert.equal(laxCriterion(shock()).status,'satisfied')
  assert.equal(laxCriterion(shock({spectral:interior('crossing')})).status,'violated')
  assert.equal(laxCriterion(shock({family:'fast'})).reason,'family-mismatch')
  assert.equal(laxCriterion(shock({spectral:{kind:'non-strict-hyperbolicity'}})).status,'unknown')
  // A sonic jump satisfies Lax weakly only when its inequalities were checked.
  const sonic=laxCriterion(shock({sonicSide:'minus',spectral:{kind:'sonic-boundary'},sonicLax:{passes:true}}))
  assert.deepEqual([sonic.status,sonic.weak],['satisfied',true])
  assert.equal(laxCriterion(shock({sonicSide:'minus',spectral:{kind:'sonic-boundary'},
    sonicLax:{passes:false,status:'endpoint-inequality-failed'}})).status,'violated')
  assert.equal(laxCriterion(shock({sonicSide:'minus',spectral:{kind:'sonic-boundary'}})).status,'unknown')
  assert.equal(laxCriterion(shock({lax:'validated-strict-lax'})).certified,true)
  assert.equal(laxCriterion(fan(0)).status,'not-applicable')
})

test('Liu violations and missing evaluations are distinguished', () => {
  assert.equal(liuCriterion(shock({liu:'continuous-liu-violation'})).status,'violated')
  assert.equal(liuCriterion(shock({liu:'not-evaluated'})).status,'unknown')
  assert.equal(liuCriterion(shock({liu:'validated-liu'})).certified,true)
  // Internal composite jumps still need Liu evidence.
  assert.equal(liuCriterion(shock({liu:'not-evaluated',sonicSide:'plus'})).status,'unknown')
})

test('the model decides whether a Liu violation rejects the chain', () => {
  const classification=chain([shock({liu:'sampled-violation-detected'}),fan(1)])
  assert.equal(assessWaveChain(classification).status,'incompatible')
  assert.equal(assessWaveChain(classification,'liu').status,'incompatible')
  const lax=assessWaveChain(classification,'lax')
  assert.equal(lax.status,'numerically-compatible')
  assert.match(lax.notes[0],/Liu.*não exigido/)
  assert.equal(assessWaveChain(classification,'weak').status,'numerically-compatible')
})

test('a crossing shock violates Lax but is a weak solution', () => {
  const classification=chain([shock({spectral:interior('crossing'),liu:'not-evaluated'}),fan(1)])
  assert.equal(assessWaveChain(classification,'lax').status,'incompatible')
  assert.equal(assessWaveChain(classification,'liu').status,'incompatible')
  assert.equal(assessWaveChain(classification,'weak').status,'numerically-compatible')
})

test('structural failures reject the chain under every model', () => {
  const classification=chain([shock(),fan(1)])
  classification.chainGeometry.junctions[0].speedOrdering.status='reversed'
  for(const model of ['liu','lax','weak'])assert.equal(assessWaveChain(classification,model).status,'incompatible')
})

test('an unevaluated required criterion leaves the chain inconclusive', () => {
  const classification=chain([shock({liu:'not-evaluated'}),fan(1)])
  assert.equal(assessWaveChain(classification,'liu').status,'inconclusive')
  assert.equal(assessWaveChain(classification,'lax').status,'numerically-compatible')
})

test('selection reports uniqueness and ignores numerical duplicates', () => {
  const a={pattern:'SR',left:[0,0],middle:[1,1],right:[2,2]}
  const twin={pattern:'SR',left:[0,0],middle:[1+1e-9,1],right:[2,2]}
  const b={pattern:'RS',left:[0,0],middle:[3,1],right:[2,2]}
  const unique=selectRiemannSolutions([a,twin,b],[{status:'validated'},{status:'numerically-compatible'},{status:'incompatible'}])
  assert.equal(unique.status,'unique-validated')
  assert.equal(unique.selected,0)
  const multiple=selectRiemannSolutions([a,b],[{status:'numerically-compatible'},{status:'numerically-compatible'}])
  assert.equal(multiple.status,'multiple')
  assert.deepEqual(multiple.admissible,[0,1])
  assert.equal(selectRiemannSolutions([a],[{status:'inconclusive'}]).status,'undecided')
  assert.equal(selectRiemannSolutions([],[]).status,'no-candidates')
})
