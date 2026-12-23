import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import {pointCard} from '../src/config/pointCards.js'
import {sonicIntersectionTex} from '../src/geometry/state/forwardSonicIntersections.js'
import {sonicConstructionNotation} from '../src/config/scientificNotation.js'

const point={index:2}
const nl=[{},{compositeEnd:'double-sonic',backwardEnd:'double-sonic'}].flatMap(ends=>{
  const names=sonicConstructionNotation(1,ends)
  return [names.characteristicPoint,names.inflectionPoint,names.compositeIntersection,names.backwardFromCompositeEnd]
})
const symbols=['P_s','P_f',String.raw`P_f^{\mathrm{forw}}`,String.raw`P_s^{\mathrm{back}}`,
  'J_{1,s}','J_f','J_{1,f}',String.raw`(J_f)^\dagger`,'E_{1,s}','E_{2,f}',
  String.raw`\mathrm{DS}_s`,String.raw`\mathrm{DS}_{1,s}`,String.raw`\mathrm{DS}_f`,String.raw`(\mathrm{DS}_f)^\dagger`,String.raw`(\mathrm{DS}_{2,f})^\dagger`,
  ...['plus','minus'].flatMap(side=>['forward','backward','reflected-backward'].map(kind=>sonicIntersectionTex(point,side,kind))),
  String.raw`Q^{\mathrm{forw},+}`,'Q^+','Q^-',String.raw`(J_{f,S})^\dagger`,String.raw`(J_{f,K})^\dagger`,
  'P_M','P_{M,s}','P_{M,1}','P_M^{(1)}','P_{M,s}^{(2)}','P_K','P_{r,K}',String.raw`P_{s,\min}`,...nl,
  String.raw`\Sigma_{1}`,String.raw`\Sigma_\infty^{+}`,String.raw`\Sigma_{-,1}`,'T_{-,1}','C_{-,1}','D_{-,1}',
  String.raw`W^{s}_{\Sigma_{1}}`,String.raw`W^{u}_{\infty}`,String.raw`W^{s}_{-,\infty}`]

test('every point has a formula and a sentence on its card',()=>{
  for(const tex of symbols){
    const card=pointCard({tex})
    assert.ok(card.description,`${tex} has no sentence`)
    assert.ok(card.fullTex.includes(tex),`${tex} has no formula`)
    if(!tex.startsWith('W'))assert.notEqual(card.fullTex,tex,`${tex} shows only its symbol`)
    assert.doesNotThrow(()=>katex.renderToString(card.fullTex,{throwOnError:true,strict:'ignore'}),card.fullTex)
  }
})

test('the reflected sonic points name the surface they lie on',()=>{
  // Reported on S^-, the point is the reflection of Q^{back,+}.
  const card=pointCard({tex:sonicIntersectionTex(point,'minus','reflected-backward')})
  assert.ok(card.fullTex.endsWith(String.raw`\cap \mathcal S^{-}`))
  assert.match(card.description,/à esquerda$/)
})

test('intersections of two loci use one short sentence, whatever the point carries',()=>{
  const card=pointCard({tex:'J_{1,E}',kind:'inflectionCoincidence',inspectionLabel:'Um texto longo.'})
  assert.equal(card.description,'Interseção da inflexão com a coincidência')
  assert.ok(card.fullTex.startsWith('J_{1,E}='))
})
