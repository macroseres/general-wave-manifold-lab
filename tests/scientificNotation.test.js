import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import {notation,sonicConstructionNotation} from '../src/config/scientificNotation.js'
import {scientificCurveStyle} from '../src/config/scientificCurveRules.js'

test('construction notation follows the selected sonic index and renders as mathematics',()=>{
  for(const index of [2,4])for(const ends of [{},{compositeEnd:'forward-hugoniot',backwardEnd:'forward-hugoniot'},
    {compositeEnd:'double-sonic',backwardEnd:'double-sonic'}]){
    const {definitions,...labels}=sonicConstructionNotation(index,ends)
    assert.equal(labels.seed,String.raw`Q_{${index}}^{\mathrm{forw},+}`)
    assert.ok(labels.backwardArc.includes(labels.seed))
    assert.equal(labels.characteristicPoint,String.raw`R_s^{\mathrm{nl}}`)
    assert.equal(labels.inflectionPoint,String.raw`J_{1,s}^{\mathrm{nl}}`)
    assert.ok(labels.rarefaction.includes(labels.characteristicPoint))
    assert.ok(labels.rarefaction.includes(labels.inflectionPoint))
    assert.equal(labels.compositeIntersection,ends.compositeEnd==='double-sonic'
      ?String.raw`\mathrm{DS}_s^{\mathrm{nl}}`:String.raw`P_K^{\mathrm{nl}}`)
    // Every point of the construction has its intersection for the hover card.
    for(const point of ['characteristicPoint','inflectionPoint','compositeIntersection','backwardFromCompositeEnd'])
      assert.ok(definitions[labels[point]],point)
    for(const tex of [...Object.values(labels),...Object.values(definitions),...Object.values(notation)])
      assert.doesNotThrow(()=>katex.renderToString(tex,{throwOnError:true,strict:'error'}))
  }
})

test('wave, forward, backward and reference fibre line patterns remain distinct',()=>{
  const forward=scientificCurveStyle('forwardHugoniot','2d').strokeDasharray
  const backward=scientificCurveStyle('auxiliary','2d').strokeDasharray
  const fibre=scientificCurveStyle('referenceFibre','2d').strokeDasharray
  assert.equal(new Set([forward,backward,fibre]).size,3)
  assert.equal(forward.split(' ').length,4)
  assert.equal(fibre.split(' ').length,6)
})
