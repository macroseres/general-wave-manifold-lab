import test from 'node:test'
import assert from 'node:assert/strict'
import {curveOccupancy,estimateLabelSize,labelSize,rememberLabelWidth,mergeCoincidentLabels,separateLabels} from '../src/components/scene/labelLayout.js'
import {intersectionTex} from '../src/config/scientificNotation.js'

const label=(id,anchorX,anchorY,extra={})=>({id,tex:id,anchorX,anchorY,x:anchorX+10,y:anchorY-20,...estimateLabelSize(id),...extra})

test('label width grows with the symbol and scripts count smaller than the base',()=>{
  const short=estimateLabelSize('P_s'),long=estimateLabelSize(String.raw`\mathrm{BT}_{1,\mathrm{DS}}^{-}`)
  assert.ok(long.width>short.width)
  assert.equal(estimateLabelSize('PP').width>estimateLabelSize('P_P').width,true)
  assert.equal(estimateLabelSize(String.raw`\mathcal{DS}`).width,estimateLabelSize('DS').width)
  assert.equal(estimateLabelSize(String.raw`\mathrm{BT}_{1}^{-}`).height,25)
  // Stacked scripts share their width: Q_1^{forw,+} is about 40 px wide on screen.
  const stacked=estimateLabelSize(String.raw`Q_{1}^{\mathrm{forw},+}`).width
  assert.ok(stacked>=40&&stacked<=48,String(stacked))
})

test('points on top of each other share one label that keeps every symbol and colour',()=>{
  const merged=mergeCoincidentLabels([label('A',100,100,{color:'red'}),label('B',105,103,{color:'blue'}),label('C',300,100)])
  assert.equal(merged.length,2)
  assert.deepEqual(merged[0].parts.map(part=>[part.tex,part.color]),[['A','red'],['B','blue']])
  assert.equal(merged[0].width>label('A',0,0).width+label('B',0,0).width,true)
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

const screen={width:800,height:600}

test('a lone label sits next to its point, with no leader and off its marker',()=>{
  const [placed]=separateLabels([label('P_s',300,300)],screen)
  assert.equal(placed.leader,null)
  assert.ok(placed.x>=308&&placed.x<=320)
})

test('a label moves off a curve that crosses its usual place',()=>{
  const point=label('P_s',300,300)
  const usual=separateLabels([point],screen)[0]
  const middle=usual.y+usual.height/2,segment=[usual.x-5,middle,usual.x+usual.width+40,middle]
  const [moved]=separateLabels([point],screen,{curves:curveOccupancy([segment])})
  assert.notEqual(moved.place,usual.place)
  assert.equal(moved.leader,null)
})

test('a short label leaves its last place when a curve reaches it',()=>{
  const point=label('P_K',300,300)
  const [moved]=separateLabels([point],screen,{previous:new Map([['P_K','0:1']]),curves:curveOccupancy([[300,300,340,300]])})
  assert.notEqual(moved.place,'0:1')
})

test('no leader is drawn while the label is near its point',()=>{
  // Two neighbours block the usual sides; the label moves out only one ring.
  for(const item of separateLabels([label('A',300,300),label('B',325,300),label('C',300,325),label('D',275,300),label('E',300,275)],screen))
    assert.equal(Boolean(item.leader),Number(item.place[0])>=2,item.id)
})

test('the measured width of a symbol replaces the estimate',()=>{
  const tex=String.raw`(J_f)^\dagger`
  assert.equal(labelSize(tex).width,estimateLabelSize(tex).width)
  assert.equal(rememberLabelWidth(tex,28.4),true)
  assert.equal(rememberLabelWidth(tex,28.6),false)
  assert.equal(rememberLabelWidth(tex,0),false)
  assert.equal(labelSize(tex).width,29)
})

test('two close points keep their labels on their own sides',()=>{
  const placed=separateLabels([label('P_f',300,300),label('J_f',330,292)],screen)
  for(const item of placed){
    const other=placed.find(q=>q!==item)
    const away=(q)=>Math.hypot(Math.max(item.x-q.anchorX,0,q.anchorX-item.x-item.width),Math.max(item.y-q.anchorY,0,q.anchorY-item.y-item.height))
    assert.ok(away(item)<=away(other),item.id)
  }
})

test('a label keeps its place while the change is small',()=>{
  const point=label('P_s',300,300)
  const [placed]=separateLabels([point],screen,{previous:new Map([['P_s','0:4']])})
  assert.equal(placed.place,'0:4')
})

test('labels stay inside the view, clear of the toolbar and of the legend',()=>{
  for(const [x,y] of [[790,300],[8,300],[400,62],[400,550]]){
    const [placed]=separateLabels([label('P_{M,s}',x,y)],screen)
    assert.ok(placed.x>=0&&placed.x+placed.width<=800&&placed.y>=58&&placed.y+placed.height<=558,`${x},${y}`)
  }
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
