import test from 'node:test'
import assert from 'node:assert/strict'
import {brightnessOf,element,katexFontFile,paint,paintAttributes} from '../src/rendering/svgPaint.js'

test('computed colours become colours every SVG reader knows',()=>{
  assert.deepEqual(paint('rgb(255, 159, 10)'),{color:'#ff9f0a',opacity:1})
  assert.deepEqual(paint('rgba(0, 0, 0, 0.5)'),{color:'#000000',opacity:.5})
  assert.deepEqual(paint('color(srgb 1 0.5 0 / 0.25)'),{color:'#ff8000',opacity:.25})
  assert.equal(paint('rgba(0, 0, 0, 0)'),null)
  assert.equal(paint('none'),null)
})

test('opacity and the darkening of the light theme are written in the paint',()=>{
  assert.deepEqual(paintAttributes('stroke','rgb(100, 200, 50)',{opacity:.5,brightness:brightnessOf('brightness(0.5)')}),
    {stroke:'#326419','stroke-opacity':.5})
  assert.deepEqual(paintAttributes('fill','none'),{fill:'none'})
  assert.equal(brightnessOf('none'),1)
})

test('elements escape their text and leave empty attributes out',()=>{
  assert.equal(element('text',{x:1.23456,fill:null,title:'a"<b'},'ok'),'<text x="1.235" title="a&quot;&lt;b">ok</text>')
})

test('each KaTeX font finds its file, or the closest one',()=>{
  const files=['KaTeX_Main-Regular','KaTeX_Main-Bold','KaTeX_Math-Italic','KaTeX_Caligraphic-Regular']
  assert.equal(katexFontFile('KaTeX_Main, "Times New Roman", serif','700','normal',files),'KaTeX_Main-Bold')
  assert.equal(katexFontFile('KaTeX_Math','400','italic',files),'KaTeX_Math-Italic')
  assert.equal(katexFontFile('KaTeX_Caligraphic','400','italic',files),'KaTeX_Caligraphic-Regular')
  assert.equal(katexFontFile('Arial','400','normal',files),null)
})
