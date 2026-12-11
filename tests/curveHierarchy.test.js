import test from 'node:test'
import assert from 'node:assert/strict'
import {curveSignature,describeBifurcation,describeBogdanovTakens,describeDoubleSonic,describeHysteresis,describeInflection,describeOrder,lineSubregions,planeSubregions,signatureKey} from '../src/geometry/state/curveHierarchy.js'
import {secondaryBifurcationStateLines} from '../src/geometry/state/secondaryBifurcation.js'
import {coincidenceFormFlux} from '../src/math/flux/coincidenceNormalForms.js'
import {changeFlux} from '../src/math/flux/changeOfVariables.js'

const elliptic=(a20,b02,b10=1)=>coincidenceFormFlux('elliptic',{a20,b02,b10})

test('level 1 on the wave manifold: where J goes to infinity and where it meets E',()=>{
  const main=curveSignature(elliptic(-1,1))
  assert.equal(main.conic,'elipse')
  assert.deepEqual([main.inflection.poles,main.inflection.contacts],[1,3])
  assert.equal(main.order[1],'cccj')
  assert.deepEqual([curveSignature(elliptic(-2,.1)).inflection.poles,curveSignature(elliptic(-2,.1)).order[1]],[3,'cjcjcj'])
  // Past b02^2 = 2(a20-1) two invariant directions turn complex: J meets E once.
  assert.equal(curveSignature(elliptic(2,.5)).inflection.contacts,1)
  assert.equal(curveSignature(elliptic(2,2.5)).inflection.contacts,3)
  assert.equal(describeInflection(curveSignature(elliptic(2,.5))),'𝒥: vai ao infinito em 1 direção, encontra ℰ em 1 ponto')
})

test('at the umbilic (b10=0) J is a union of lines through the umbilic',()=>{
  assert.equal(curveSignature(elliptic(-1,1,0)).inflection.lines,1)
  assert.equal(curveSignature(elliptic(-2,.1,0)).inflection.lines,3)
  assert.equal(describeInflection(curveSignature(elliptic(-2,.1,0))),'𝒥: 3 retas pelo umbílico')
})

// Changes of variables act on the line of directions by a Möbius map; a badly
// conditioned one squeezes close directions together, so the test keeps to
// well-conditioned ones.
const condition=([[a,b],[c,d]])=>{const s=a*a+b*b+c*c+d*d,det=a*d-b*c;return (s+Math.sqrt(s*s-4*det*det))/(2*Math.abs(det))}

test('the signature does not change under a change of variables',()=>{
  let seed=11
  const r=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648*4-2}
  const cases=[
    ...[[-1,1],[-2,.1],[2,.5],[.2,1.3],[-3,3],[.45,.2]].map(([a20,b02])=>[`elliptic (${a20}, ${b02})`,elliptic(a20,b02),5]),
    ...[[-1,1],[2,.2],[.2,.2],[.7,.7],[2.5,3]].map(([a20,b02])=>[`hyperbolic (${a20}, ${b02})`,coincidenceFormFlux('hyperbolic',{a20,b02,b10:1}),5]),
    // In the parabolic form several directions coincide exactly; up to level 3 their counts.
    ...[[-1,1,1],[2,1,1],[-1,0,1],[2,0,0],[.7,1,1]].map(([a20,b02,a01])=>[`parabolic (${a20}, ${b02}, ${a01})`,coincidenceFormFlux('parabolic',{a20,b02,a01}),0]),
  ]
  const key=(q,level)=>level?signatureKey(curveSignature(q),level):JSON.stringify([signatureKey(curveSignature(q),1),curveSignature(q).bogdanovTakens])
  for(const [name,p,level] of cases){
    for(let i=0;i<8;i++){
      const A=[[r(),r()],[r(),r()]]
      if(condition(A)>4)continue
      const q=changeFlux(p,{A,t:[r(),r()],speed:r(),scale:[1,-1,2][i%3]}).coefficients
      assert.equal(key(q,level),key(p,level),`${name}, change ${i}`)
    }
  }
})

// Region keys without level 2 (fixed by level 1 in the normal forms); specks
// at isolated points where several directions meet are left out.
const keys=regions=>regions.filter(region=>region.share>1e-3).map(region=>region.key.replace(' | B—','')).sort()

test('the elliptic map: four subregions on the wave manifold',()=>{
  const {regions}=planeSubregions((a20,b02)=>elliptic(a20,Math.abs(b02)),{a20:[-4,3],b02:[-3,3]},{cells:24,even:true})
  assert.deepEqual(keys(regions),[
    'elipse | J1∞·c1·cj | BT0∞·cj | H1∞·x2·chxjx',
    'elipse | J1∞·c3·cccj | BT0∞·cccj | H1∞·x2·cchcxjx',
    'elipse | J1∞·c3·cccj | BT0∞·cccj | H1∞·x2·chxcjcx',
    'elipse | J3∞·c3·cjcjcj | BT0∞·cjcjcj | H3∞·x0·chjchjhcj',
  ])
})

test('the hyperbolic map: ten subregions, BT± going to infinity in 0, 2 or 4 directions',()=>{
  const {regions}=planeSubregions((a20,b02)=>coincidenceFormFlux('hyperbolic',{a20,b02:Math.abs(b02),b10:1}),{a20:[-4,5],b02:[-4,4]},{cells:24,even:true})
  assert.equal(keys(regions).length,10)
  assert.deepEqual([...new Set(regions.map(region=>region.description))].sort(),[
    '𝒥: vai ao infinito em 1 direção, encontra ℰ em 1 ponto','𝒥: vai ao infinito em 1 direção, encontra ℰ em 3 pontos',
    '𝒥: vai ao infinito em 3 direções, encontra ℰ em 1 ponto','𝒥: vai ao infinito em 3 direções, encontra ℰ em 3 pontos',
  ])
  assert.deepEqual([...new Set(regions.map(region=>region.signature.bogdanovTakens.poles))].sort(),[0,2,4])
  // Hys± goes to infinity in as many directions as J, and meets J twice or never.
  for(const {signature} of regions){
    assert.equal(signature.hysteresis.poles,signature.inflection.poles)
    assert.equal(signature.hysteresis.onJ,signature.inflection.poles===1?2:0)
  }
})

test('on the parabolic line the order changes only where Hys± meets J at a contact, a20 = 1/2',()=>{
  const line=(b02,a01)=>lineSubregions(a20=>coincidenceFormFlux('parabolic',{a20,b02,a01}),[-3.5,4.5],{samples:200})
  for(const [b02,a01] of [[1,1],[2,1],[1,-1]]){
    const {regions,boundaries}=line(b02,a01)
    assert.deepEqual(boundaries.map(boundary=>boundary.a20),[0,.5,1])
    assert.equal(boundaries[0].description,'𝒥 degenerado neste fluxo')
    assert.deepEqual(regions.map(region=>region.signature.order[4]),['(bhj)cxc','(bhj)ccx'])
  }
  // J, BT± and Hys± go to infinity in one same direction.
  assert.equal(describeOrder(curveSignature(coincidenceFormFlux('parabolic',{a20:2,b02:1,a01:1}))),'ordem em z: (bhj) c c x')
  assert.deepEqual(line(0,1).regions.map(region=>region.description),['𝒥: vai ao infinito em 1 direção, encontra ℰ em 1 ponto'])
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

test('level 3: where BT± goes to infinity, against the contacts',()=>{
  const signature=curveSignature(elliptic(-1,1))
  assert.deepEqual(signature.bogdanovTakens,{poles:0})
  assert.equal(describeBogdanovTakens(signature),'𝓑𝓣±: fica limitada')
  const hyperbolic=curveSignature(coincidenceFormFlux('hyperbolic',{a20:-1,b02:1,b10:1}))
  assert.equal(hyperbolic.bogdanovTakens.poles,2)
  assert.equal(hyperbolic.order[3],'bbcj')
  // The parabolic form with b02 = 0 has a base point on J; it must not count.
  const p=coincidenceFormFlux('parabolic',{a20:1.371,b02:0,a01:1})
  const q=changeFlux(p,{A:[[1.2,.3],[-.4,.9]],t:[.3,-.2],speed:.4}).coefficients
  assert.deepEqual(curveSignature(q).bogdanovTakens,curveSignature(p).bogdanovTakens)
})

test('level 4: where Hys± goes to infinity and where it meets J',()=>{
  const signature=curveSignature(elliptic(-1,1))
  assert.deepEqual(signature.hysteresis,{poles:1,onJ:2})
  assert.equal(describeHysteresis(signature),'𝓗ys±: vai ao infinito em 1 direção, encontra 𝒥 em 2 pontos')
  assert.equal(describeOrder(signature),'ordem em z: c h x c j c x')
  assert.equal(describeHysteresis(curveSignature(elliptic(-2,.1))),'𝓗ys±: vai ao infinito em 3 direções, não encontra 𝒥')
  // Degenerate parabolic forms (b02 = 0) leave level 4 undefined, also after a change of variables.
  const p=coincidenceFormFlux('parabolic',{a20:.7,b02:0,a01:1})
  assert.equal(curveSignature(p).hysteresis,null)
  assert.equal(curveSignature(changeFlux(p,{A:[[1.2,.3],[-.4,.9]],t:[.3,-.2],speed:.4}).coefficients).hysteresis,null)
})

test('level 5: the double-sonic lines follow level 1 in the normal forms',()=>{
  const one=curveSignature(elliptic(-1,1))
  assert.deepEqual(one.doubleSonic,{lines:2,tangent:2,crossings:[1,1]})
  assert.equal(describeDoubleSonic(one),'𝒟𝒮: 2 retas tangentes a ℰ; cada uma cruza 𝒥 uma vez')
  assert.equal(describeDoubleSonic(curveSignature(elliptic(-2,.1))),'𝒟𝒮: nenhuma reta real')
  assert.equal(curveSignature(coincidenceFormFlux('parabolic',{a20:2,b02:1,a01:1})).doubleSonic.lines,1)
  // Maps leave DS out, like B±.
  assert.equal(curveSignature(elliptic(-1,1),{bifurcation:false}).doubleSonic,null)
})

test('the disk chart compactifies the (a20, b02) plane and round-trips',async()=>{
  const {computeSubregions,diskChart}=await import('../src/geometry/state/curveHierarchySubregions.js')
  const chart=diskChart({center:.5,scale:4})
  for(const [a20,b02] of [[.5,0],[3,1],[-2,-7],[400,-900]]){
    const [fx,fy]=chart.toDisk(a20,b02)
    assert.ok(Math.hypot(2*fx-1,2*fy-1)<1)
    const [a,b]=chart.toPlane(fx,fy)
    assert.ok(Math.abs(a-a20)<1e-9*Math.max(1,Math.abs(a20))&&Math.abs(b-b02)<1e-9*Math.max(1,Math.abs(b02)))
  }
  assert.equal(chart.toPlane(.99,.99),null)
  // The whole plane in the disk: the regions of the window, and the outside of the disk in none.
  const disk=computeSubregions({type:'disk',kind:'elliptic',b10:1,disk:{center:.5,scale:4}},{quick:true})
  assert.equal(disk.regions.length,4)
  assert.ok(Math.abs(disk.regions.reduce((sum,region)=>sum+region.share,0)-1)<1e-9)
  assert.equal(disk.grid[0],0)
  assert.ok(!disk.regions.some(region=>region.key==='fora'))
})

test('the subregion boundaries run through the zeros of the exact equations',async()=>{
  const {computeSubregions}=await import('../src/geometry/state/curveHierarchySubregions.js')
  const {equationValue,formEquations}=await import('../src/geometry/state/hierarchyEquations.js')
  const {btRationalCurves}=await import('../src/geometry/sonic/btDiskProjection.js')
  // The denominator of BT± in the elliptic form is (1 - 2a)((2a z^2 + 1)^2 + 4(z + b)^2):
  // BT± goes to infinity only on 2a b^2 + 1 = 0.
  const [a,b]=[-1.3,.7],D=btRationalCurves(elliptic(a,b)).plus[2]
  const expected=[(1+4*b*b),8*b,4*(1+a),0,4*a*a].map(c=>c*(1-2*a))
  expected.forEach((c,k)=>assert.ok(Math.abs((D[k]??0)-c)<1e-9*Math.max(1,Math.abs(c))))
  const window={a20:[-3.5,4.5],b02:[-4,4]}
  const map=computeSubregions({type:'plane',kind:'elliptic',b10:1,window},{quick:true})
  const texts=map.equations.map(equation=>equation.tex)
  for(const tex of ['2a_{20} - 1 = 0','a_{20} = 0','2a_{20}b_{02}^{2} + 1 = 0','b_{02}^{2} - 2a_{20} + 2 = 0'])assert.ok(texts.includes(tex),tex)
  // Read on the wave manifold every boundary is short enough to print.
  assert.ok(map.equations.every(equation=>equation.tex&&equation.degree<=3))
  // Every exact outline point is a zero of one of the equations (a sign change across it).
  const equations=formEquations('elliptic',1),step=1e-9
  const points=map.contours.flatMap(({loops})=>loops.flat()).filter(point=>point.exact)
  assert.ok(points.length>100)
  for(const [x,y] of points){
    const A=window.a20[0]+8*x,B=Math.abs(window.b02[1]-8*y)
    assert.ok(equations.some(equation=>[[step,0],[0,step]].some(([da,db])=>
      equationValue(equation,A-da,B-db)*equationValue(equation,A+da,B+db)<=0)),`${A}, ${B}`)
  }
})

test('the documentation prints every boundary equation of the normal forms',async()=>{
  const {readFileSync}=await import('node:fs')
  const {equationTex,formEquations}=await import('../src/geometry/state/hierarchyEquations.js')
  for(const file of ['docs/mathematics/30-equacoes-fronteiras-subregioes.html','docs/translations/en/mathematics/30-equacoes-fronteiras-subregioes.html']){
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8')
    for(const kind of ['elliptic','hyperbolic'])for(const b10 of [1,0])
      for(const equation of formEquations(kind,b10))assert.ok(html.includes(equationTex(equation)),`${file}: ${kind}-${b10} ${equationTex(equation)}`)
  }
})
