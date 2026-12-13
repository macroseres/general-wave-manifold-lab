import test from 'node:test'
import assert from 'node:assert/strict'
import {estimateLabelSize,mergeCoincidentLabels,separateLabels} from '../src/components/scene/labelLayout.js'
import {intersectionTex} from '../src/config/scientificNotation.js'

const label=(id,anchorX,anchorY,extra={})=>({id,tex:id,anchorX,anchorY,x:anchorX+10,y:anchorY-20,...estimateLabelSize(id),...extra})

test('label width grows with the symbol and scripts count smaller than the base',()=>{
  const short=estimateLabelSize('P_s'),long=estimateLabelSize(String.raw`\mathrm{BT}_{1,\mathrm{DS}}^{-}`)
  assert.ok(long.width>short.width)
  assert.equal(estimateLabelSize('PP').width>estimateLabelSize('P_P').width,true)
  assert.equal(estimateLabelSize(String.raw`\mathcal{DS}`).width,estimateLabelSize('DS').width)
  assert.equal(estimateLabelSize(String.raw`\mathrm{BT}_{1}^{-}`).height,28)
})

test('points on top of each other share one label that keeps every symbol and colour',()=>{
  const merged=mergeCoincidentLabels([label('A',100,100,{color:'red'}),label('B',105,103,{color:'blue'}),label('C',300,100)])
  assert.equal(merged.length,2)
  assert.deepEqual(merged[0].parts.map(part=>[part.tex,part.color]),[['A','red'],['B','blue']])
  assert.equal(merged[0].callout,true)
})

test('placed labels never overlap, using their own sizes',()=>{
  const wide=String.raw`\mathcal H^{\mathrm{back}}\cap\mathcal H^{\mathrm{forw}}(P_s)`
  const labels=[label(wide,200,200),label('P_s',230,205),label('Q_1',215,180)]
  const placed=separateLabels(labels,{width:800,height:600})
  assert.equal(placed.length,3)
  for(const a of placed)for(const b of placed)if(a!==b)
    assert.ok(a.x>=b.x+b.width||b.x>=a.x+a.width||a.y>=b.y+b.height||b.y>=a.y+a.height,`${a.id} overlaps ${b.id}`)
})

test('construction points are placed before geometric landmarks',()=>{
  const landmark=label('L',200,200,{priority:0}),construction=label('P_s',200,200,{priority:1})
  const placed=separateLabels([landmark,construction],{width:800,height:600})
  assert.equal(placed[0].id,'P_s')
})

test('every intersection kind has its intersection formula',()=>{
  assert.equal(intersectionTex('doubleSonicBtMinus'),String.raw`\mathcal{DS}\cap\mathcal{BT}^{-}`)
  assert.equal(intersectionTex('inflection','s'),String.raw`\mathcal R_s(P_s)\cap\mathcal J`)
  assert.equal(intersectionTex('coincidence','f'),String.raw`\mathcal R_f(P_f)\cap\mathcal E`)
  assert.equal(intersectionTex('something-else'),null)
})

test('the same point drawn by two controls keeps a single label',()=>{
  const point={anchorX:100,anchorY:100,x:110,y:80,width:30,height:16,color:'#fff'}
  const [label]=mergeCoincidentLabels([{...point,id:'a',tex:'E_{1,s}'},{...point,id:'b',tex:'E_{1,s}',fullTex:'E_{1,s}=X'}])
  assert.equal(label.parts,undefined)
  assert.equal(label.fullTex,'E_{1,s}=X')
})
