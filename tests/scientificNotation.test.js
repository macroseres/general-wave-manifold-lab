import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import {notation,sonicConstructionNotation} from '../src/config/scientificNotation.js'
import {scientificCurveStyle} from '../src/config/scientificCurveRules.js'

test('construction notation follows the selected sonic index and renders as mathematics',()=>{
  for(const index of [2,4]){
    const labels=sonicConstructionNotation(index)
    assert.equal(labels.seed,`Q_{${index}}^+`)
    assert.equal(labels.inflectionPoint,`J_{s,${index}}^+`)
    assert.ok(labels.rarefaction.includes(labels.characteristicPoint))
    assert.ok(labels.rarefaction.includes(labels.inflectionPoint))
    for(const tex of [...Object.values(labels),...Object.values(notation)])
      assert.doesNotThrow(()=>katex.renderToString(tex,{throwOnError:true,strict:'error'}))
  }
})

test('wave, forward, backward and reference fibre line patterns remain distinct',()=>{
  assert.equal(scientificCurveStyle('primary','2d').strokeDasharray,undefined)
  const forward=scientificCurveStyle('forwardHugoniot','2d').strokeDasharray
  const backward=scientificCurveStyle('auxiliary','2d').strokeDasharray
  const fibre=scientificCurveStyle('referenceFibre','2d').strokeDasharray
  assert.equal(new Set([forward,backward,fibre]).size,3)
  assert.equal(forward.split(' ').length,4)
  assert.equal(fibre.split(' ').length,6)
})
