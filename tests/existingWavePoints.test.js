import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sonicConstructionPresence} from '../src/config/scientificNotation.js'

test('only the parts of the construction that exist are listed',()=>{
  assert.ok(Object.values(sonicConstructionPresence(null)).every(present=>!present))
  const present=sonicConstructionPresence({backward:[1,2],characteristic:{},rarefaction:{points:[1,2],complete:true},
    nonlocalShock:{points:[1,2],endpoint:null}})
  assert.deepEqual(Object.keys(present).filter(id=>present[id]),
    ['backwardArc','characteristicPoint','rarefaction','inflectionPoint','terminalNonlocalShock'])
})

test('the wave panels hide a missing point instead of disabling its row',()=>{
  const source=readFileSync(new URL('../src/components/SharedStateVisibility.jsx',import.meta.url),'utf8')
  assert.doesNotMatch(source,/<SceneVisibilityRow[^>]*\bdisabled=/)
})

test('the sonic points of the slow wave are kept by role, so they follow it when U_L moves',()=>{
  const source=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  // Choices by index k are dropped with U_L; those of the slow wave must not be among them.
  const reset=source.match(/if\(leftChanged\)\{.*\}/)[0]
  assert.match(reset,/setForwardPlusPointVisibility/)
  assert.doesNotMatch(reset,/setShowSlowShockEnd|setSlowNonlocalStartVisibility|setContinuationVisibility/)
  assert.match(source,/slowShockSonicEndIds\.map\(id=>\[id,showSlowShockEnd\]\)/)
  assert.match(source,/\[slowNonlocalSonicStart\.id\]:slowNonlocalStartVisibility/)
})
