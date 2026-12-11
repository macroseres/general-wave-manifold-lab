import test from 'node:test'
import assert from 'node:assert/strict'
import {OUTSIDE,conicCategory,conicTypeDiscriminant,parabolaDiskCurve,sampleParameterDiagram,sampleParameterDiskImage,sampleParameterImage} from '../src/math/flux/parameterDiagram.js'
import {diskChart} from '../src/geometry/state/curveHierarchySubregions.js'
const p={a20:1,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:1,b10:0,b01:0}
test('diagrama amostra dois parâmetros mantendo os demais fixos',()=>{const cells=sampleParameterDiagram(p,'a20','b20',-1,1,-2,2,5);assert.equal(cells.length,25);assert.equal(cells[0].x,-.8);assert.equal(cells[0].y,1.6);assert.ok(cells.every(c=>typeof c.type==='string'));assert.equal(p.a20,1)})
test('categorias distinguem vazio, compacto e retas',()=>{assert.equal(conicCategory('elipse imaginária'),'vazio');assert.equal(conicCategory('ponto isolado'),'compacto');assert.equal(conicCategory('reta dupla'),'retas')})
test('a imagem fina usa os mesmos pontos e tipos que o diagrama',()=>{
  const cells=sampleParameterDiagram(p,'a20','b20',-1,1,-2,2,9),image=sampleParameterImage(p,'a20','b20',-1,1,-2,2,9)
  assert.equal(image.pixels.length,81)
  assert.ok(cells.every((cell,k)=>image.types[image.pixels[k]]===cell.type))
  assert.equal(p.a20,1)
})
test('eixos iguais são rejeitados',()=>assert.throws(()=>sampleParameterDiagram(p,'a20','a20',-1,1,-1,1)))

test('suggested slice shows at least as many conic types as any other pair', async () => {
  const {suggestInformativeSlice,sampleParameterDiagram:sample}=await import('../src/math/flux/parameterDiagram.js')
  const {defaultCoefficients}=await import('../src/math/flux/quadraticFlux.js')
  const keys=Object.keys(defaultCoefficients)
  const best=suggestInformativeSlice(defaultCoefficients,keys)
  assert.equal(best.axes.length,2)
  assert.notEqual(best.axes[0],best.axes[1])
  assert.ok(best.types>=2,'the default flux has a slice with a boundary')
  const types=(h,v)=>new Set(sample(defaultCoefficients,h,v,defaultCoefficients[h]-2,defaultCoefficients[h]+2,defaultCoefficients[v]-2,defaultCoefficients[v]+2,17).map(cell=>cell.category)).size
  for(let a=0;a<keys.length;a++)for(let b=a+1;b<keys.length;b++)assert.ok(types(keys[a],keys[b])<=best.types)
})

test('parabola filter: delta=0 curve points are genuine parabolas and delta signs the type', async () => {
  const {conicTypeDiscriminant,matchesConicTarget,parabolaCurve,snapToParabola}=await import('../src/math/flux/parameterDiagram.js')
  const {classifyFluxConic}=await import('../src/math/flux/conicClassification.js')
  const {defaultCoefficients:q}=await import('../src/math/flux/quadraticFlux.js')
  assert.ok(conicTypeDiscriminant(q)<0,'default flux is of ellipse type')
  assert.equal(classifyFluxConic(q).type,'elipse')
  assert.ok(matchesConicTarget('duas retas concorrentes','hiperbólico'))
  assert.ok(matchesConicTarget('ponto isolado','compacto'))
  assert.ok(!matchesConicTarget('reta dupla','parabólico'))
  assert.ok(matchesConicTarget('reta dupla','all'))
  const bounds=[q.b20-2,q.b20+2,q.b02-2,q.b02+2]
  const curve=parabolaCurve(q,'b20','b02',...bounds)
  assert.ok(curve.segments.length>0)
  const snap=snapToParabola(q,'b20','b02',bounds,curve.segments,[.2,.2])
  const r={...q,b20:snap.x,b02:snap.y}
  assert.ok(Math.abs(conicTypeDiscriminant(r))<1e-9)
  assert.equal(classifyFluxConic(r).type,'parábola')
  // Linear coefficients do not change delta: the slice is identically of one type.
  const linear=parabolaCurve(q,'a10','b01',-2,2,-2,2,21)
  assert.equal(linear.segments.length,0)
})
test('o disco compacto classifica cada pixel interno pelo seu ponto do plano e deixa o exterior vazio',()=>{
  const chart=diskChart({center:.3,centerY:-.2,scale:1.5}),n=40
  const image=sampleParameterDiskImage(p,'a20','b20',chart.toPlane,n)
  assert.equal(image.pixels[0],OUTSIDE)
  for(const [i,j] of [[20,20],[5,20],[30,8],[12,33]]){
    const point=chart.toPlane((i+.5)/n,(j+.5)/n)
    assert.ok(point)
    const expected=sampleParameterImage(p,'a20','b20',point[0],point[0],point[1],point[1],2,2)
    assert.equal(image.types[image.pixels[j*n+i]],expected.types[expected.pixels[0]])
  }
  assert.deepEqual(chart.toPlane(.5,.5),[.3,-.2])
  const [fx,fy]=chart.toDisk(2,1);const back=chart.toPlane(fx,fy)
  assert.ok(Math.abs(back[0]-2)<1e-9&&Math.abs(back[1]-1)<1e-9)
})
test('a curva δ = 0 no disco passa por pontos onde δ troca de sinal',()=>{
  const q={a20:1,a11:0,a02:0,a10:0,a01:0,b20:0,b11:1,b02:0,b10:0,b01:0}
  const chart=diskChart({center:0,centerY:0,scale:2})
  const {segments,identical}=parabolaDiskCurve(q,'a02','b20',chart.toPlane,81)
  assert.equal(identical,false);assert.ok(segments.length>10)
  const scale=Math.max(...[[0,0],[1,1],[-1,2]].map(([x,y])=>Math.abs(conicTypeDiscriminant({...q,a02:x,b20:y}))),1)
  for(const [a] of segments.slice(0,20)){
    const point=chart.toPlane(...a)
    assert.ok(point)
    assert.ok(Math.abs(conicTypeDiscriminant({...q,a02:point[0],b20:point[1]}))<.2*scale*(1+Math.hypot(...point))**2)
  }
})
