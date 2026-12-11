// The experiments of the Experimento menu, all in the standard form of
// schema.js. Each entry has a stable id, under which an edited copy is kept
// in the browser, and the key its edited copy had before the standard form.
import {COEFFICIENT_KEYS,createExperiment} from './schema.js'
import {MANIFOLD_LAYERS} from './layers.js'
import {certifiedChainExamples,chainExamples,fixedQuadraticChainExamples,sonicShockExamples} from './chainExamples.js'
import {caseIvChainExamples} from './caseIvChainExamples.js'
import {caseIToIIIChainExamples} from './caseIToIIIChainExamples.js'
import {negativeB1KkExamples} from './negativeB1KkExamples.js'
import {fifteenDoubledFluxChainExamples,localContactChainExamples} from './localContactChainExamples.js'
import {persistentChainExamples} from './persistentChainExamples.js'
import {k10ChainExamples} from './k10ChainExamples.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from './schaefferShearerExamples.js'
import {figure3a,figure3AxisStates} from './isaacsonFigure3a.js'
import {sectorState} from './isaacsonFigure3Sectors.js'
import {figure6Positions} from './isaacsonFigure6.js'
import {figure7Cases} from './isaacsonFigure7.js'
import {isaacsonCompositeFigures} from './isaacsonCompositeFigures.js'
import {defaultCoefficients} from '../math/flux/quadraticFlux.js'
import {btRealPolesCoefficients} from '../geometry/sonic/btDiskProjection.js'

// The layers each family opens with. A chain is read on its wave curves, so
// only the manifold of the flux is on; a study adds the loci its figure is
// about and nothing else.
const CHAIN_LAYERS=[...MANIFOLD_LAYERS]
const BT_LAYERS=['E','J','BT-','BT+',...MANIFOLD_LAYERS]
const SONIC_LAYERS=[...MANIFOLD_LAYERS,'S-','S+']
const SCHAEFFER_HYSTERESIS=['iia','iib','iic']

const statesKey=({left,right})=>`${left.join(',')};${right.join(',')}`
// A short fingerprint of the flux: several examples share states and differ
// only in their flux.
function fluxKey(flux){
  let hash=2166136261
  for(const char of COEFFICIENT_KEYS.map(key=>flux[key]).join(','))hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0
  return hash.toString(36)
}

/** A chain example: build its Riemann solution and select its pattern. */
export function chainEntry(example,group,title=example.label??example.pattern){
  return {
    id:`chain:${group}:${example.pattern}:${statesKey(example.states)}:${fluxKey(example.coefficients)}`,
    legacyKey:JSON.stringify(['chain',example.pattern,example.states,example.coefficients]),
    title,
    experiment:createExperiment({title,flux:example.coefficients,states:example.states,construction:{pattern:example.pattern},layers:CHAIN_LAYERS}),
  }
}

/** A chain found for the current flux: kept with that flux, not in the browser. */
export function currentFluxChainExperiment(example,flux){
  return createExperiment({title:`Fluxo atual · ${example.pattern}`,flux,states:example.states,construction:{pattern:example.pattern},layers:CHAIN_LAYERS})
}

function studyEntry(study,title,flux,states={},legacyKey=study,layers=MANIFOLD_LAYERS){
  return {id:study,legacyKey,title,experiment:createExperiment({title,flux,states,study,layers})}
}

const figure3Titles={
  a:'Figura 3(a) · Região IV simétrica',
  '3bd':'Figuras 3(b–d) · Região IV simétrica',
  e:'Figura 3(e) · Eixo negativo',
  f:'Figura 3(f) · Origem',
  '6a':'Figura 6(a) · Setor 1',
  '6b':'Figura 6(b) · Setor 2',
}
export function figure3Entry(figure){
  const wave=figure==='6a'?'a':figure==='6b'?'b':null
  const left=wave?sectorState(figure6Positions[wave]):figure==='3bd'?sectorState(0):[...figure3AxisStates[figure]]
  return studyEntry(`isaacson-figure-${figure}`,figure3Titles[figure],figure3a.coefficients,{left},'figure-'+figure,
    wave?MANIFOLD_LAYERS:[...MANIFOLD_LAYERS,'H-left'])
}
export function figure7Entry(id){
  const example=figure7Cases[id]
  return studyEntry(`isaacson-figure-7${id}`,`Figura 7(${id}) · ${example.label}`,figure3a.coefficients,
    {left:example.left,right:example.targets[0]},'figure-7-'+id)
}
export function compositeEntry(family){
  const study=isaacsonCompositeFigures[family]
  return studyEntry(`isaacson-composite-${family}`,family==='slow'?'Figura 4(a) · Composta lenta':'Figura 4(b) · Composta rápida',
    figure3a.coefficients,{left:study.left,right:study.right},'isaacson-'+family)
}
export const btRealPolesEntry=studyEntry('bt-real-poles','Bogdanov–Takens com polos reais',btRealPolesCoefficients,{},'bt-real-poles',BT_LAYERS)
export function sonicShockEntry({left,sonicIndex,description}){
  return studyEntry(`sonic-shock-${sonicIndex}`,`Choque sônico Q${sonicIndex} · ${description}`,defaultCoefficients,{left},
    JSON.stringify(['sonic',sonicIndex,left]),SONIC_LAYERS)
}
export function schaefferShearerEntry(example){
  return studyEntry(`schaeffer-shearer-${example.id}`,`Schaeffer–Shearer ${example.label} · B₁=${example.B1} · B₂=${example.B2}`,
    example.coefficients,{},'schaeffer-'+example.id,
    SCHAEFFER_HYSTERESIS.includes(example.id)?['B-','B+','Hys-','Hys+',...MANIFOLD_LAYERS]:MANIFOLD_LAYERS)
}

export const figure3Ids=['a','3bd','e','f','6a','6b']

/** Every entry of the menu, for converting edited copies and for tests. */
export function catalogEntries(){
  const chains=[
    ...certifiedChainExamples.map(example=>chainEntry(example,'certified')),
    ...chainExamples.map(example=>chainEntry(example,'examples')),
    ...fixedQuadraticChainExamples.map(example=>chainEntry(example,'fixed-quadratic')),
    ...Object.entries(persistentChainExamples).flatMap(([locus,groups])=>groups.flatMap(group=>
      group.examples.map(example=>chainEntry(example,`persistent-${locus}`)))),
    ...fifteenDoubledFluxChainExamples.map(example=>chainEntry(example,'doubled')),
    ...caseIToIIIChainExamples.flatMap(preset=>preset.examples.map(example=>chainEntry(example,`case-${preset.id}`))),
    ...negativeB1KkExamples.map(example=>chainEntry(example,'negative-b1-kk')),
    ...localContactChainExamples.flatMap(group=>group.examples.map(example=>chainEntry(example,`local-contact-${group.label}`))),
    ...caseIvChainExamples.map(example=>chainEntry(example,'case-iv')),
    ...k10ChainExamples.map(example=>chainEntry(example,'k10')),
  ]
  return [
    ...chains,
    btRealPolesEntry,
    ...figure3Ids.map(figure3Entry),
    ...Object.keys(figure7Cases).map(figure7Entry),
    ...['slow','fast'].map(compositeEntry),
    ...sonicShockExamples.map(sonicShockEntry),
    ...[...schaefferShearerExamples,...symmetricSchaefferShearerExamples].map(schaefferShearerEntry),
  ]
}
