import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {riemannProblems} from './helpers/riemannConsistency.js'

// A small fixed sample; scripts/audit-riemann.js scans many more pairs.
const {ia,ic,iiib,iiic}=Object.fromEntries(schaefferShearerExamples.map(q=>[q.id,q.coefficients]))
const reversed={...defaultCoefficients,b20:-1}

test('both constructions find the same solution when the slow shock starts next to a pole of the fibre',()=>{
  const {problems,hits}=riemannProblems({left:[-.44492636059640267,1.1226574562595495],right:[-1.4961326457542055,.49862280907045253]},iiib)
  assert.deepEqual(problems,[])
  assert.equal(hits[0]?.pattern,'SS')
})

test('a fan not reached by the local shock gives no solution on the wave manifold',()=>{
  const {problems,hits}=riemannProblems({left:[.27703715710762755,.16349950789636924],right:[-.06377078572463746,-.7955956739818657]},iiic)
  assert.deepEqual(problems,[])
  assert.deepEqual(hits,[])
})

test('hits with decreasing speeds are reported as such, after the solution',()=>{
  const {problems,hits}=riemannProblems({left:[1.1609487909176148,.06632895235266956],right:[-1.2092978086831503,.33172946229191913]},reversed)
  assert.deepEqual(problems,[])
  assert.deepEqual(hits.map(hit=>hit.ordered),[true,false,false])
  for(const {speeds:[slow,fast],ordered} of hits)assert.equal(slow<=fast,ordered)
})

test('a crossing next to the sampled cell is still refined on the exact arcs',()=>{
  const {problems,hits}=riemannProblems({left:[1.1877762399091276,.9552641527053267],right:[-.875385481573355,-.6037888033798844]},reversed)
  assert.deepEqual(problems,[])
  assert.deepEqual(hits.map(hit=>[hit.pattern,hit.refined]),[['KS',true]])
})

// Reference: both fans integrated with 4000 RK4 steps and Newton on their lengths.
for(const [name,p,states,middle] of [
  ['the composites cross next to the cell where their chords do',ic,
    {left:[.22606067672654095,1.4017937429723304],right:[.9474381359514958,-.40724906321021215]},[1.0038500396134913,.6997614826853445]],
  ['the fast fan bends too much for a cubic between samples',ia,
    {left:[-1.452938233014633,.46711772306222366],right:[-.15242849320752017,.1343146612096182]},[-1.6250072178764896,-.8992069291580962]],
])test(`KK is found alike by both constructions when ${name}`,()=>{
  const {problems,hits,candidates}=riemannProblems(states,p),kk=candidates.filter(q=>q.pattern==='KK')
  assert.deepEqual(problems,[])
  assert.equal(hits[0]?.pattern,'KK')
  assert.equal(kk.length,1)
  for(const U of [hits[0].middle,kk[0].middle])assert.ok(Math.hypot(U[0]-middle[0],U[1]-middle[1])<5e-8,`${U}`)
})

test('the end of a slow fan is the characteristic lift of U_M, not a chord between samples',()=>{
  const {problems,hits}=riemannProblems({left:[-1.0781435782919375,-.3591203525937723],right:[.2642339564693319,.9801063800603647]},iiib)
  assert.deepEqual(problems,[])
  assert.equal(hits[0]?.pattern,'RK')
})
