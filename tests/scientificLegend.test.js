import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {legendGroupOf,legendWaves} from '../src/config/legendGroups.js'
import {locusOrder,locusPresentation} from '../src/geometry/sharedProjectedLoci.js'
import {createDrawnWaves} from '../src/components/scene/drawnWaves.js'
import {inflectionColor,reflectedFastArcColors,slowWaveArcColors} from '../src/config/waveColors.js'

const source=file=>readFileSync(new URL(`../src/components/${file}`,import.meta.url),'utf8')
const settled=()=>new Promise(resolve=>setTimeout(resolve))

test('the legend lists only the wave types and families on the screen',()=>{
  assert.deepEqual(legendWaves([]),[])
  const arcs=[{kind:'composite',family:'slow',color:'a'},{kind:'shock',family:'slow',color:'b'},{kind:'shock',family:'fast',color:'c'}]
  assert.deepEqual(legendWaves(arcs),[{kind:'shock',slow:'b',fast:'c'},{kind:'composite',slow:'a',fast:null}])
})

test('an arc is in the legend while it is drawn',async()=>{
  const store=createDrawnWaves()
  const first=store.add('nonlocal',slowWaveArcColors.nonlocalShock),second=store.add('shock',slowWaveArcColors.localShock)
  store.add('rarefaction',reflectedFastArcColors.rarefaction)
  await settled()
  assert.deepEqual(store.snapshot().map(({kind,family})=>[kind,family]),[['shock','slow'],['rarefaction','fast']])
  const before=store.snapshot()
  first();await settled()
  assert.equal(store.snapshot(),before,'another shock is still drawn')
  second();await settled()
  assert.deepEqual(store.snapshot().map(({kind})=>kind),['rarefaction'])
})

test('every curve has one colour of its own, in the graphs and in the legend',()=>{
  assert.deepEqual([...locusOrder].sort(),Object.keys(locusPresentation).sort())
  assert.equal(new Set(locusOrder.map(id=>locusPresentation[id].color)).size,locusOrder.length)
  for(const light of [true,false])assert.ok(locusPresentation.J.color.includes(inflectionColor(light)))
  const drawing={'scene/SpecialLoci.jsx':['DS'],'scene/CharacteristicSurface.jsx':['E'],'scene/SonicSurfaces.jsx':['BT-','BT+'],'Scene.jsx':['Hys-','Hys+']}
  for(const [file,ids] of Object.entries(drawing))for(const id of ids)
    assert.match(source(file),new RegExp(`color=\\{locusPresentation(\\.${id.replace(/[+-]/,'')}|\\['${id.replace('+','\\+')}'\\])\\.color\\}`),`${file} ${id}`)
})

test('items go to the group of the way they are drawn',()=>{
  assert.equal(legendGroupOf({shape:'surface'}),'surfaces')
  assert.equal(legendGroupOf({shape:'line'}),'curves')
  assert.equal(legendGroupOf({kind:'hugoniotLocus'}),'curves')
  assert.equal(legendGroupOf({shape:'diamond'}),'points')
  assert.equal(legendGroupOf({}),'points')
})
