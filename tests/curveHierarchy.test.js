import test from 'node:test'
import assert from 'node:assert/strict'
import {curveSignature,describeBifurcation,describeBogdanovTakens,describeDoubleSonic,describeHysteresis,describeInflection,lineSubregions,planeSubregions,signatureKey} from '../src/geometry/state/curveHierarchy.js'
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
      assert.equal(signatureKey(curveSignature(q),5),signatureKey(curveSignature(p),5),`${name}, change ${i}`)
    }
  }
})

// Region keys without level 2 (fixed by level 1 in the normal forms), up to a level.
const levels=(regions,upTo=4)=>[...new Set(regions.map(region=>region.key.replace(' | B—','').split(' | ').slice(0,upTo).join(' | ')))]

test('the elliptic map: three level-1 subregions, six with ext E, nine with ext J',()=>{
  const {regions}=planeSubregions((a20,b02)=>elliptic(a20,Math.abs(b02)),{a20:[-4,3],b02:[-3,3]},{cells:24,even:true})
  assert.deepEqual(levels(regions,3).sort(),[
    'elipse | J1∞·c1·x0 | BT0∞·x2','elipse | J1∞·c3·x0 | BT0∞·x2','elipse | J1∞·c3·x0 | BT0∞·x4',
    'elipse | J3∞·c3·x0 | BT0∞·x0','elipse | J3∞·c3·x0 | BT0∞·x2','elipse | J3∞·c3·x0 | BT0∞·x4',
  ])
  assert.equal(regions.length,9)
})

test('the hyperbolic map: four level-1 subregions, refined by the ends of ext E',()=>{
  const {regions}=planeSubregions((a20,b02)=>coincidenceFormFlux('hyperbolic',{a20,b02:Math.abs(b02),b10:1}),{a20:[-4,5],b02:[-4,4]},{cells:24,even:true})
  assert.deepEqual([...new Set(regions.map(region=>region.description))].sort(),[
    '𝒥: 1 ramo, toca ℰ em 1 ponto','𝒥: 1 ramo, toca ℰ em 3 pontos','𝒥: 3 ramos, toca ℰ em 1 ponto','𝒥: 3 ramos, toca ℰ em 3 pontos',
  ])
  assert.deepEqual([...new Set(regions.map(region=>region.signature.bogdanovTakens.asymptotes))].sort(),[0,2,4])
})

test('on the parabolic line the deeper levels change at pairs swapped by a20 ↦ a20/(2a20 - 1)',()=>{
  const line=(b02,a01)=>lineSubregions(a20=>coincidenceFormFlux('parabolic',{a20,b02,a01}),[-3.5,4.5],{samples:200})
  const generic=line(1,1)
  assert.equal(generic.regions.length,4)
  const at=description=>generic.boundaries.filter(boundary=>boundary.description===description).map(boundary=>boundary.a20)
  assert.deepEqual(at('𝒥 degenerado neste fluxo'),[0,.5])
  const involution=a20=>a20/(2*a20-1)
  for(const level of ['muda 𝓑𝓣±','muda 𝓗ys±']){
    const [left,right]=at(level)
    assert.ok(left<0&&right>0&&right<.5,level)
    assert.ok(Math.abs(involution(left)-right)<1e-3,`${level}: ${left} ↦ ${involution(left)}, not ${right}`)
  }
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

test('level 4: ext J is the projection of Hys± off J',()=>{
  const signature=curveSignature(elliptic(-1,1))
  assert.deepEqual(signature.hysteresis,{asymptotes:1,coincidence:0,inflection:3})
  assert.equal(describeHysteresis(signature),'𝓗ys±: ext 𝒥 1 direção ao infinito, não cruza ℰ e cruza 𝒥 em 3 pontos')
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
  assert.ok(disk.regions.length>=6)
  assert.ok(Math.abs(disk.regions.reduce((sum,region)=>sum+region.share,0)-1)<1e-9)
  assert.equal(disk.grid[0],0)
  assert.ok(!disk.regions.some(region=>region.key==='fora'))
})

test('the subregion boundaries run through the zeros of the exact equations',async()=>{
  const {computeSubregions}=await import('../src/geometry/state/curveHierarchySubregions.js')
  const {equationValue,formEquations}=await import('../src/geometry/state/hierarchyEquations.js')
  const {btRationalCurves}=await import('../src/geometry/sonic/btDiskProjection.js')
  // The denominator of ext E in the elliptic form is (1 - 2a)((2a z^2 + 1)^2 + 4(z + b)^2):
  // ext E has a direction to infinity only on 2a b^2 + 1 = 0.
  const [a,b]=[-1.3,.7],D=btRationalCurves(elliptic(a,b)).plus[2]
  const expected=[(1+4*b*b),8*b,4*(1+a),0,4*a*a].map(c=>c*(1-2*a))
  expected.forEach((c,k)=>assert.ok(Math.abs((D[k]??0)-c)<1e-9*Math.max(1,Math.abs(c))))
  const window={a20:[-3.5,4.5],b02:[-4,4]}
  const map=computeSubregions({type:'plane',kind:'elliptic',b10:1,window},{quick:true})
  const texts=map.equations.map(equation=>equation.tex)
  for(const tex of ['2a_{20} - 1 = 0','a_{20} = 0','2a_{20}b_{02}^{2} + 1 = 0','b_{02}^{2} - 2a_{20} + 2 = 0'])assert.ok(texts.includes(tex),tex)
  assert.ok(map.equations.some(equation=>!equation.tex&&equation.degree===46))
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

test('the documentation prints the long boundary polynomials the maps use',async()=>{
  const {readFileSync}=await import('node:fs')
  const {equationText,formEquations}=await import('../src/geometry/state/hierarchyEquations.js')
  for(const [file,lang] of [['docs/mathematics/30-equacoes-fronteiras-subregioes.html','pt'],['docs/translations/en/mathematics/30-equacoes-fronteiras-subregioes.html','en']]){
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8')
    const blocks=[...html.matchAll(/<pre data-equation="(elliptic|hyperbolic)([^"]+)">([\s\S]*?)<\/pre>/g)]
    assert.equal(blocks.length,4,lang)
    for(const [,kind,source,text] of blocks){
      const equation=formEquations(kind,1).find(eq=>eq.sources.join()===source)
      assert.equal(text.replace(/\s*\r?\n\s*/g,' '),equationText(equation),`${lang} ${kind} ${source}`)
    }
  }
})
