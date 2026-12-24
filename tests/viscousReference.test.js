import test from 'node:test'
import assert from 'node:assert/strict'
import {viscousRiemann,viscousReferenceSolution} from '../src/math/solution/viscousReference.js'
import {computePhysicalReference,nearestCandidate,plateauMismatch,referenceDistance} from '../src/math/solution/physicalReference.js'
import {searchTransitionalChains} from '../src/math/viscous/transitionalChains.js'
import {defaultCoefficients,oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {certifiedChainExamples} from '../src/experiment/chainExamples.js'

const zero={a20:0,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:0,b10:0,b01:0}
// Two decoupled Burgers equations: u carries a shock, v a rarefaction.
const burgers={...zero,a20:.5,b02:.5}
const left=[1,0],right=[0,1]
const exact=xi=>[xi<.5?1:0,Math.min(1,Math.max(0,xi))]

test('the viscous problem keeps the data invalid or positive viscosity only', () => {
  assert.equal(viscousRiemann([0,NaN],right,burgers).status,'invalid-input')
  assert.equal(viscousRiemann(left,right,burgers,{epsilon:0}).status,'invalid-input')
})

test('decoupled Burgers: the viscous profile tends to the entropy solution', () => {
  // The shock layer has width O(eps); the fan corners are rounded over O(sqrt(eps)).
  const error=epsilon=>{
    const reference=viscousReferenceSolution(left,right,burgers,{epsilon})
    assert.equal(reference.status,'computed')
    assert.ok(reference.resolved)
    const {xi,u,v}=reference.profile
    let worst=0
    for(let i=0;i<xi.length;i++){
      if(Math.abs(xi[i]-.5)<.05||[0,1].some(edge=>Math.abs(xi[i]-edge)<.3))continue
      const [eu,ev]=exact(xi[i])
      worst=Math.max(worst,Math.abs(u[i]-eu),Math.abs(v[i]-ev))
    }
    // The shock in u travels at sigma=(1+0)/2.
    const crossing=xi.find((x,i)=>i>0&&u[i-1]>=.5&&u[i]<.5)
    assert.ok(Math.abs(crossing-.5)<1e-2)
    return worst
  }
  const coarse=error(4e-3),fine=error(2e-3)
  assert.ok(fine<1e-2&&fine<.75*coarse,`${coarse} ${fine}`)
})

test('a self-similar candidate is measured against the reference profile', () => {
  // Separated waves: a u-shock at speed 1/2, then a v-fan over 1 <= xi <= 2.
  const UL=[1,1],UM=[0,1],UR=[0,2]
  const reference=computePhysicalReference({kind:'viscous',left:UL,right:UR,p:burgers,epsilon:2e-3})
  assert.equal(reference.status,'computed')
  assert.ok(reference.profile.xi.length<=2401)
  const fan={type:'rarefaction',family:'fast',from:UM,to:UR,states:Array.from({length:41},(_,i)=>[0,1+i/40]),speeds:Array.from({length:41},(_,i)=>1+i/40)}
  const shockFirst={status:'sampled-candidate',kind:'composite-chain',pattern:'SR',left:UL,right:UR,middle:UM,states:[UL,UM,UR],
    segments:[{type:'shock',family:'slow',from:UL,to:UM,speed:.5},fan],fans:[fan],shocks:[],contacts:[]}
  assert.ok(plateauMismatch(reference,shockFirst)<1e-4)
  const wrongSpeed={...shockFirst,segments:[{...shockFirst.segments[0],speed:.2},shockFirst.segments[1]]}
  const good=referenceDistance(reference,shockFirst).mean,bad=referenceDistance(reference,wrongSpeed).mean
  assert.ok(good<5e-3&&bad>5*good,`${good} ${bad}`)
})

test('a wide fan is not read as a constant state, whatever the scale of the speeds', () => {
  const scaled=c=>Object.fromEntries(Object.entries(defaultCoefficients).map(([key,value])=>[key,c*value]))
  for(const c of [1,20]){
    const reference=viscousReferenceSolution([.17,-.89],[.52,.37],scaled(c))
    assert.equal(reference.pattern,'SR',`flux times ${c}`)
    // The plateau is the intermediate state of the shock-rarefaction chain, up to O(eps).
    const [,middle]=reference.states
    assert.ok(Math.hypot(middle[0]-.351527,middle[1]-.307999)<1e-2)
  }
})

test('ripples join their own wave, and a weak shock of the other family stays', () => {
  const read=pattern=>{
    const example=certifiedChainExamples.find(q=>q.pattern===pattern)
    return viscousReferenceSolution(example.states.left,example.states.right,example.coefficients??example.p??example.flux)
  }
  // The composite starts with a shock too weak to separate from its fan.
  assert.equal(read('KR').pattern,'RR')
  const weak=read('KS')
  assert.deepEqual(weak.waves.map(w=>w.family),['slow','fast'])
  assert.equal(weak.waves[1].type,'shock')
})

test('case I-A: the B = I viscous profile has the plateaus of the transitional chain', () => {
  const caseIA=oldWavePreset({B1:-1.5,B2:.5,a:0,c:1})
  const UL=[-.487,-.021],UR=[2.3433990203820434,-0.39670124711098953]
  const chain=searchTransitionalChains({left:UL,right:UR},caseIA).candidates.find(q=>q.pattern==='RTS')
  assert.ok(chain)
  const reference=computePhysicalReference({kind:'viscous',left:UL,right:UR,p:caseIA})
  assert.equal(reference.status,'computed')
  // The slow jump of the profile is not a Lax shock: it is the transitional wave.
  assert.ok(reference.waves.some(w=>w.family==='slow'&&w.lax==='non-lax'))
  assert.ok(plateauMismatch(reference,chain)<2e-4)
  // A chain with the slow shock moved to a nearby Lax state is farther from the plateaus.
  const shifted={...chain,segments:chain.segments.map((q,i)=>i===1?{...q,to:[q.to[0],q.to[1]+.01]}:i===2?{...q,from:[q.from[0],q.from[1]+.01]}:q)}
  const ranking=nearestCandidate(reference,[shifted,chain])
  assert.equal(ranking.index,1)
  assert.ok(ranking.margin>2)
})
