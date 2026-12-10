import test from 'node:test'
import assert from 'node:assert/strict'
import {curveSignature,describeInflection,lineSubregions,planeSubregions,signatureKey} from '../src/geometry/state/curveHierarchy.js'
import {coincidenceFormFlux} from '../src/math/flux/coincidenceNormalForms.js'
import {changeFlux} from '../src/math/flux/changeOfVariables.js'

const elliptic=(a20,b02,b10=1)=>coincidenceFormFlux('elliptic',{a20,b02,b10})

test('level 1 of the elliptic form: J against the ellipse E',()=>{
  const main=curveSignature(elliptic(-1,1))
  assert.equal(main.conic,'elipse')
  assert.deepEqual([main.inflection.branches,main.inflection.contacts,main.inflection.crossings],[1,3,0])
  assert.equal(curveSignature(elliptic(-2,.1)).inflection.branches,3)
  // Past b02^2 = 2(a20-1) two invariant directions turn complex: J touches E once.
  assert.equal(curveSignature(elliptic(2,.5)).inflection.contacts,1)
  assert.equal(curveSignature(elliptic(2,2.5)).inflection.contacts,3)
  assert.equal(describeInflection(curveSignature(elliptic(2,.5))),'𝒥: 1 ramo, toca ℰ em 1 ponto')
})

test('at the umbilic (b10=0) J is a union of lines through the umbilic',()=>{
  assert.equal(curveSignature(elliptic(-1,1,0)).inflection.lines,1)
  assert.equal(curveSignature(elliptic(-2,.1,0)).inflection.lines,3)
  assert.equal(describeInflection(curveSignature(elliptic(-2,.1,0))),'𝒥: 3 retas pelo umbílico')
})

test('the signature does not change under a change of variables',()=>{
  let seed=11
  const r=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648*4-2}
  const cases=[
    ...[[-1,1],[-2,.1],[2,.5],[.2,1.3]].map(([a20,b02])=>[`elliptic (${a20}, ${b02})`,elliptic(a20,b02)]),
    ...[[-1,1],[2,.5],[.2,.2]].map(([a20,b02])=>[`hyperbolic (${a20}, ${b02})`,coincidenceFormFlux('hyperbolic',{a20,b02,b10:1})]),
    ...[[-1,1,1],[2,1,1],[-1,0,1],[2,0,0]].map(([a20,b02,a01])=>[`parabolic (${a20}, ${b02}, ${a01})`,coincidenceFormFlux('parabolic',{a20,b02,a01})]),
  ]
  for(const [name,p] of cases){
    for(let i=0;i<6;i++){
      const A=[[r(),r()],[r(),r()]]
      if(Math.abs(A[0][0]*A[1][1]-A[0][1]*A[1][0])<.3)continue
      const q=changeFlux(p,{A,t:[r(),r()],speed:r(),scale:[1,-1,2][i%3]}).coefficients
      assert.equal(signatureKey(curveSignature(q)),signatureKey(curveSignature(p)),`${name}, change ${i}`)
    }
  }
})

test('the elliptic map splits into three level-1 subregions',()=>{
  const {regions}=planeSubregions((a20,b02)=>elliptic(a20,b02),{a20:[-4,3],b02:[-3,3]},{cells:24})
  assert.deepEqual(regions.map(region=>region.description),[
    '𝒥: 1 ramo, toca ℰ em 3 pontos','𝒥: 3 ramos, toca ℰ em 3 pontos','𝒥: 1 ramo, toca ℰ em 1 ponto',
  ])
})

test('the hyperbolic map splits into four level-1 subregions',()=>{
  const {regions}=planeSubregions((a20,b02)=>coincidenceFormFlux('hyperbolic',{a20,b02,b10:1}),{a20:[-4,5],b02:[-4,4]},{cells:24})
  assert.deepEqual(regions.map(region=>region.description).sort(),[
    '𝒥: 1 ramo, toca ℰ em 1 ponto','𝒥: 1 ramo, toca ℰ em 3 pontos','𝒥: 3 ramos, toca ℰ em 1 ponto','𝒥: 3 ramos, toca ℰ em 3 pontos',
  ])
})

test('on the parabolic line J changes only at a20 = 0, 1/2 and 1',()=>{
  const line=(b02,a01)=>lineSubregions(a20=>coincidenceFormFlux('parabolic',{a20,b02,a01}),[-3.5,4.5],{samples:200})
  const generic=line(1,1)
  assert.deepEqual(generic.regions.map(region=>region.description),['𝒥: 1 ramo, toca ℰ em 2 pontos'])
  assert.deepEqual(generic.boundaries.map(boundary=>boundary.a20),[0,.5,1])
  assert.deepEqual(line(0,1).regions.map(region=>region.description),['𝒥: 1 ramo, toca ℰ em 1 ponto'])
  assert.deepEqual(line(1,0).regions.map(region=>region.description),['𝒥: 1 reta pelo umbílico'])
})
