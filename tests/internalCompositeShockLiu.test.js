import test from 'node:test'
import assert from 'node:assert/strict'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {internalCompositeShockLiu} from '../src/math/solution/internalCompositeShockLiu.js'
import {quadraticSonicPartners} from '../src/math/solution/sonicPartners.js'
import {correctForwardHugoniotPoint} from '../src/math/solution/forwardHugoniotContinuation.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {forwardLiuOnFiniteFibre} from '../src/math/solution/forwardLiuOnFiniteFibre.js'
import {classifyWaveChain} from '../src/math/solution/waveChainClassification.js'

const p=oldWavePreset({B2:0})
const partner=quadraticSonicPartners([1,-1],p,'slow','left').find(q=>
  Math.hypot(q.point[0]-1,q.point[1]-1)<1e-8)
const block=()=>({type:'K',family:'slow',construction:'rarefaction-shock',
  sonicJunction:[1,-1],segments:[{type:'rarefaction'},
    {type:'shock',family:'slow',sonicSide:'minus',from:[1,-1],to:[1,1]}]})

test('C04-T03: missing connected arc is not Liu approval',()=>{
  assert.ok(partner)
  const result=internalCompositeShockLiu(block(),null,p)
  assert.equal(result.status,'arc-unverified')
  assert.equal(result.entropyCertified,false)
})

test('C04-T03: reversed sonic side is rejected before Liu',()=>{
  const b=block();b.segments[1].sonicSide='plus'
  assert.equal(internalCompositeShockLiu(b,[],p).status,'invalid-block')
})

test('C04-T03: a nonmatching arc endpoint cannot be assigned to K',()=>{
  const result=internalCompositeShockLiu(block(),[[1,-1],[1,0],[2,2]],p)
  assert.equal(result.status,'arc-unverified')
})

test('C04-T03: right K must have plus sonic endpoint and shock-rarefaction orientation',()=>{
  const b=block();b.construction='shock-rarefaction'
  assert.equal(internalCompositeShockLiu(b,[],p).status,'invalid-block')
})

test('C04-T03: invalid or absent K never becomes entropy certified',()=>{
  const result=internalCompositeShockLiu({type:'S'},[],p)
  assert.equal(result.status,'invalid-block')
  assert.equal(result.entropyCertified,false)
})

/** A locally corrected intermediate RH point is used rather than a chord
 * interpolation. These tests establish sampled evaluation, not global Liu. */
function sampledArc(fixed,target){
  const seed=fixed.map((v,i)=>(v+target[i])/2)
  const corrected=correctForwardHugoniotPoint(fixed,seed,p)
  assert.equal(corrected.status,'converged')
  const middle=corrected.point
  assert.ok(Math.hypot(...middle.map((v,i)=>v-fixed[i]))>1e-5)
  assert.ok(Math.hypot(...middle.map((v,i)=>v-target[i]))>1e-5)
  assert.equal(directShockDiagnostic(fixed,middle,p).rankineHugoniot,true)
  return [[...fixed],middle,[...target]]
}

test('C04-T03: forward Liu evaluates a corrected RH arc for the KR sonic shock',()=>{
  const b=block(),jump=b.segments[1]
  const arc=sampledArc(jump.from,jump.to)
  const result=internalCompositeShockLiu(b,arc,p)
  assert.equal(result.direction,'forward')
  assert.equal(result.checked,1)
  assert.ok(['no-sampled-violation','liu-violation-detected'].includes(result.status))
  assert.equal(result.entropyCertified,false)
})

test('C04-T03: backward Liu evaluates a corrected RH arc for the RK sonic shock',()=>{
  const junction=[(1-Math.sqrt(71))/7,0],middle=[-1,-1]
  const b={type:'K',family:'fast',construction:'shock-rarefaction',
    sonicJunction:junction,segments:[{type:'shock',family:'fast',
      sonicSide:'plus',from:middle,to:junction},{type:'rarefaction'}]}
  const arc=sampledArc(junction,middle)
  const result=internalCompositeShockLiu(b,arc,p)
  assert.equal(result.direction,'backward')
  assert.equal(result.checked,1)
  assert.ok(['no-sampled-violation','liu-violation-detected'].includes(result.status))
  assert.equal(result.entropyCertified,false)
})

const chain=(b,records)=>({kind:'composite-chain',status:'sampled-candidate',
  blocks:[b,{type:'R',segments:[{type:'rarefaction',family:'fast',from:[1,1],to:[2,1],
    speeds:[3,4]}]}],
  segments:[...b.segments,{type:'rarefaction',family:'fast',from:[1,1],to:[2,1],speeds:[3,4]}],
  evidence:{liu:'liu-violation-detected',internalLiuArcs:records,entropyCertified:false}})

test('C04-T04: chain-level Liu cannot be copied into an internal K shock',()=>{
  const result=classifyWaveChain(chain(block()),p)
  assert.deepEqual(result.waves.map(q=>q.admissibility.liu.status),
    ['not-applicable','not-evaluated','not-applicable'])
  assert.equal(result.entropyCertified,false)
})

test('C04-T04: correctly attributed forward RH arc is evaluated only for its K shock',()=>{
  const b=block(),arc=sampledArc([1,-1],[1,1])
  const candidate=chain(b,[{blockIndex:0,segmentIndex:1,arc:{
    status:'numerically-connected',reverse:false,family:'slow',points:arc}}])
  const result=classifyWaveChain(candidate,p)
  assert.equal(result.waves[1].admissibility.liu.status,
    internalCompositeShockLiu(b,arc,p).status==='liu-violation-detected'
      ?'sampled-violation-detected':'no-sampled-violation')
  assert.equal(result.waves[0].admissibility.liu.status,'not-applicable')
  assert.equal(result.entropyCertified,false)
})

test('C04-T04: wrong index or unverified provenance cannot transfer Liu',()=>{
  const arc=sampledArc([1,-1],[1,1]),b=block()
  for(const record of [
    {blockIndex:0,segmentIndex:0,arc:{status:'numerically-connected',reverse:false,family:'slow',points:arc}},
    {blockIndex:0,segmentIndex:1,arc:{status:'continuation-inconclusive',reverse:false,family:'slow',points:arc}},
    {blockIndex:0,segmentIndex:1,arc:{status:'numerically-connected',reverse:true,family:'slow',points:arc}},
    {blockIndex:0,segmentIndex:1,arc:{status:'numerically-connected',reverse:false,family:'fast',points:arc}},
  ]){
    const result=classifyWaveChain(chain(b,[record]),p)
    assert.ok(['not-evaluated','inconclusive'].includes(result.waves[1].admissibility.liu.status))
    assert.equal(result.entropyCertified,false)
  }
})

test('C05-T02: RK backward Liu is attributed only to its internal K shock',()=>{
  const junction=[(1-Math.sqrt(71))/7,0],left=[-1,-1]
  const b={type:'K',family:'fast',construction:'shock-rarefaction',
    sonicJunction:junction,segments:[{type:'shock',family:'fast',
      sonicSide:'plus',from:left,to:junction},{type:'rarefaction',
      family:'fast',from:junction,to:[1,1],speeds:[2,3]}]}
  const arc=sampledArc(junction,left)
  const candidate={kind:'composite-chain',status:'sampled-candidate',
    blocks:[b],segments:b.segments,
    evidence:{internalLiuArcs:[{blockIndex:0,segmentIndex:0,arc:{
      status:'numerically-connected',reverse:true,family:'fast',points:arc}}]}}
  const evaluated=internalCompositeShockLiu(b,arc,p)
  assert.equal(evaluated.direction,'backward')
  assert.equal(evaluated.status,'no-sampled-violation')
  const classified=classifyWaveChain(candidate,p)
  // The test on the whole fibre of the left state agrees and comes first.
  assert.equal(classified.waves[0].admissibility.liu.status,'continuous-liu-compatible')
  assert.equal(classified.waves[1].admissibility.liu.status,'not-applicable')
  assert.equal(classified.entropyCertified,false)
})

test('C05-T02: RK missing or mismatched provenance never adds sampled Liu evidence',()=>{
  const junction=[(1-Math.sqrt(71))/7,0],left=[-1,-1]
  const b={type:'K',family:'fast',construction:'shock-rarefaction',
    sonicJunction:junction,segments:[{type:'shock',family:'fast',
      sonicSide:'plus',from:left,to:junction},{type:'rarefaction',
      family:'fast',from:junction,to:[1,1],speeds:[2,3]}]}
  const arc=sampledArc(junction,left)
  const base={kind:'composite-chain',status:'sampled-candidate',
    blocks:[b],segments:b.segments}
  const missing=classifyWaveChain(base,p)
  // What is left is the test on the fibre, which reads the two states alone.
  const alone=forwardLiuOnFiniteFibre(b.segments[0],p,{tolerance:1e-6}).status
  assert.equal(missing.waves[0].admissibility.liu.status,alone)
  for(const record of [
    {blockIndex:0,segmentIndex:0,arc:{status:'continuation-inconclusive',reverse:true,family:'fast',points:arc}},
    {blockIndex:0,segmentIndex:0,arc:{status:'numerically-connected',reverse:false,family:'fast',points:arc}},
    {blockIndex:0,segmentIndex:0,arc:{status:'numerically-connected',reverse:true,family:'slow',points:arc}},
    {blockIndex:0,segmentIndex:1,arc:{status:'numerically-connected',reverse:true,family:'fast',points:arc}},
  ]){
    const result=classifyWaveChain({...base,evidence:{internalLiuArcs:[record]}},p)
    assert.equal(result.waves[0].admissibility.liu.status,alone)
    assert.equal(result.entropyCertified,false)
  }
})
