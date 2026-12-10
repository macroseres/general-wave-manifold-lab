import test from 'node:test'
import assert from 'node:assert/strict'
import {curveSignature,describeBifurcation,describeBogdanovTakens,describeInflection,lineSubregions,planeSubregions,signatureKey} from '../src/geometry/state/curveHierarchy.js'
import {secondaryBifurcationStateLines} from '../src/geometry/state/secondaryBifurcation.js'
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
      assert.equal(signatureKey(curveSignature(q),3),signatureKey(curveSignature(p),3),`${name}, change ${i}`)
    }
  }
})

const levels=regions=>regions.map(region=>region.key.replace(' | B—',''))

test('the elliptic map: three level-1 subregions, six with ext E (level 3)',()=>{
  const {regions}=planeSubregions((a20,b02)=>elliptic(a20,b02),{a20:[-4,3],b02:[-3,3]},{cells:24})
  assert.deepEqual(levels(regions).sort(),[
    'elipse | J1∞·c1·x0 | BT0∞·x2','elipse | J1∞·c3·x0 | BT0∞·x2','elipse | J1∞·c3·x0 | BT0∞·x4',
    'elipse | J3∞·c3·x0 | BT0∞·x0','elipse | J3∞·c3·x0 | BT0∞·x2','elipse | J3∞·c3·x0 | BT0∞·x4',
  ])
})

test('the hyperbolic map: four level-1 subregions, refined by the ends of ext E',()=>{
  const {regions}=planeSubregions((a20,b02)=>coincidenceFormFlux('hyperbolic',{a20,b02,b10:1}),{a20:[-4,5],b02:[-4,4]},{cells:24})
  assert.deepEqual([...new Set(regions.map(region=>region.description))].sort(),[
    '𝒥: 1 ramo, toca ℰ em 1 ponto','𝒥: 1 ramo, toca ℰ em 3 pontos','𝒥: 3 ramos, toca ℰ em 1 ponto','𝒥: 3 ramos, toca ℰ em 3 pontos',
  ])
  assert.deepEqual([...new Set(regions.map(region=>region.signature.bogdanovTakens.asymptotes))].sort(),[0,2,4])
})

test('on the parabolic line the levels change only at a20 = 0, 1/2 and 1',()=>{
  const line=(b02,a01)=>lineSubregions(a20=>coincidenceFormFlux('parabolic',{a20,b02,a01}),[-3.5,4.5],{samples:200})
  const generic=line(1,1)
  assert.deepEqual(levels(generic.regions),['parábola | J1∞·c2·x0 | BT1∞·x2','parábola | J1∞·c2·x0 | BT1∞·x4'])
  assert.deepEqual(generic.boundaries.map(boundary=>boundary.a20),[0,.5,1])
  assert.deepEqual(generic.intervals.map(interval=>interval.region),[1,2,1,1])
  assert.deepEqual(line(0,1).regions.map(region=>region.description),['𝒥: 1 ramo, toca ℰ em 1 ponto'])
  assert.deepEqual(line(1,0).regions.map(region=>region.description),['𝒥: 1 reta pelo umbílico'])
})

test('normal forms keep the B± line of the invariant direction at z = ∞',()=>{
  const count=p=>Object.values(secondaryBifurcationStateLines(p)).map(side=>side.minus.length+side.plus.length)
  for(const [kind,a20,b02] of [['elliptic',-1,1],['elliptic',2,.5],['hyperbolic',-1,1],['hyperbolic',2,.2]]){
    const p=coincidenceFormFlux(kind,{a20,b02,b10:1})
    const q=changeFlux(p,{A:[[1.2,.3],[-.4,.9]],t:[.3,-.2],speed:.4}).coefficients
    assert.deepEqual(count(p),count(q),`${kind} (${a20}, ${b02})`)
  }
  assert.deepEqual(count(elliptic(-1,1)),[6,6])
})

test('level 2: one B± line per contact, tangent to E, crossing J once',()=>{
  const signature=curveSignature(elliptic(-1,1))
  assert.deepEqual(signature.bifurcation,{lines:3,tangent:3,crossings:[1,1,1]})
  assert.equal(describeBifurcation(signature),'𝓑±: 3 retas tangentes a ℰ; cada uma cruza 𝒥 uma vez fora do contato')
  assert.equal(describeBifurcation(curveSignature(elliptic(2,.5)),{short:true}),'𝓑±: 1 reta tangente a ℰ')
})

test('level 3: ext E is the projection of BT± off E',()=>{
  const signature=curveSignature(elliptic(-1,1))
  assert.deepEqual(signature.bogdanovTakens,{asymptotes:0,crossings:2})
  assert.equal(describeBogdanovTakens(signature),'𝓑𝓣±: ext ℰ limitada, cruza 𝒥 em 2 pontos')
  // The parabolic form with b02 = 0 has a base point on J; the resultant must not vanish.
  const p=coincidenceFormFlux('parabolic',{a20:1.371,b02:0,a01:1})
  const q=changeFlux(p,{A:[[1.2,.3],[-.4,.9]],t:[.3,-.2],speed:.4}).coefficients
  assert.deepEqual(curveSignature(q).bogdanovTakens,curveSignature(p).bogdanovTakens)
})
