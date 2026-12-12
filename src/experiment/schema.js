// An experiment keeps the least that reproduces a Riemann problem: the flux,
// the two states, and, only when they were chosen, the construction to build,
// the window of the state plane and the built-in study it shows. Everything
// computed from them (curves, chains, checks) and the rest of the view
// (scales, panels, fields) is left to the app. It may also name the layers
// it shows; then it opens with exactly those on. It may also keep the 3D
// view: the visual scale of the axes and the sampling window in (τ,Y).

import {LAYER_IDS} from './layers.js'

const EXPERIMENT_SCHEMA='general-wave-manifold-lab/experiment'
const EXPERIMENT_SCHEMA_VERSION=5

export const COEFFICIENT_KEYS=['a20','a11','a02','a10','a01','b20','b11','b02','b10','b01']
const KEYS=['schema','schemaVersion','title','flux','states','construction','stateWindow','study','layers','view3d']
const WINDOW_KEYS=['uMin','uMax','vMin','vMax']

function plainObject(value,name){
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error(`${name} inválido`)
  return value
}
function onlyKeys(object,keys,name){
  for(const key of Object.keys(object))if(!keys.includes(key))throw new Error(`${name}.${key} não faz parte do experimento`)
}
function finiteNumber(value,name){
  if(typeof value!=='number'||!Number.isFinite(value))throw new Error(`${name} deve ser um número finito`)
  return value
}
function text(value,name){
  if(typeof value!=='string'||!value.trim())throw new Error(`${name} deve ser um texto`)
  return value
}
function state(value,name){
  if(value===null||value===undefined)return null
  if(!Array.isArray(value)||value.length!==2)throw new Error(`${name} deve conter duas coordenadas ou null`)
  return value.map((number,index)=>finiteNumber(number,`${name}[${index}]`))
}
function flux(value){
  plainObject(value,'flux')
  onlyKeys(value,COEFFICIENT_KEYS,'flux')
  return Object.fromEntries(COEFFICIENT_KEYS.map(key=>[key,finiteNumber(value[key],`flux.${key}`)]))
}
function stateWindow(value){
  plainObject(value,'stateWindow')
  onlyKeys(value,WINDOW_KEYS,'stateWindow')
  const window=Object.fromEntries(WINDOW_KEYS.map(key=>[key,finiteNumber(value[key],`stateWindow.${key}`)]))
  if(window.uMin>=window.uMax||window.vMin>=window.vMax)throw new Error('stateWindow: o mínimo deve ser menor que o máximo')
  return window
}
function view3d(value){
  plainObject(value,'view3d')
  onlyKeys(value,['axisScale','samplingWindow'],'view3d')
  const view={}
  if(value.axisScale!==undefined){
    plainObject(value.axisScale,'view3d.axisScale')
    onlyKeys(value.axisScale,['tau','Y','zc'],'view3d.axisScale')
    view.axisScale=Object.fromEntries(['tau','Y','zc'].map(key=>{
      const scale=finiteNumber(value.axisScale[key],`view3d.axisScale.${key}`)
      if(!(scale>0))throw new Error(`view3d.axisScale.${key} deve ser positivo`)
      return [key,scale]
    }))
  }
  if(value.samplingWindow!==undefined){
    const keys=['tauMin','tauMax','YMin','YMax']
    plainObject(value.samplingWindow,'view3d.samplingWindow')
    onlyKeys(value.samplingWindow,keys,'view3d.samplingWindow')
    const window=Object.fromEntries(keys.map(key=>[key,finiteNumber(value.samplingWindow[key],`view3d.samplingWindow.${key}`)]))
    if(window.tauMin>=window.tauMax||window.YMin>=window.YMax)throw new Error('view3d.samplingWindow: o mínimo deve ser menor que o máximo')
    view.samplingWindow=window
  }
  return view
}
function layers(value){
  if(!Array.isArray(value))throw new Error('layers deve ser uma lista')
  for(const id of value)if(!LAYER_IDS.includes(id))throw new Error(`layers: camada desconhecida ${JSON.stringify(id)}`)
  return LAYER_IDS.filter(id=>value.includes(id))
}
function construction(value){
  plainObject(value,'construction')
  onlyKeys(value,['pattern'],'construction')
  if(value.pattern!==undefined&&value.pattern!==null)text(value.pattern,'construction.pattern')
  return {pattern:value.pattern??null}
}

/** The experiment in its standard form, or an error naming what is wrong. */
export function validateExperiment(input){
  plainObject(input,'Experimento')
  if(input.schema!==EXPERIMENT_SCHEMA)throw new Error('Schema de experimento desconhecido')
  if(input.schemaVersion!==EXPERIMENT_SCHEMA_VERSION)throw new Error(`Versão de schema não suportada: ${input.schemaVersion}`)
  onlyKeys(input,KEYS,'experimento')
  plainObject(input.states,'states')
  onlyKeys(input.states,['left','right'],'states')
  const experiment={
    schema:EXPERIMENT_SCHEMA,
    schemaVersion:EXPERIMENT_SCHEMA_VERSION,
    title:input.title===undefined?'Experimento':text(input.title,'title'),
    flux:flux(input.flux),
    states:{left:state(input.states.left,'states.left'),right:state(input.states.right,'states.right')},
  }
  if(input.construction!==undefined){
    if(!experiment.states.left||!experiment.states.right)throw new Error('construction exige os dois estados')
    experiment.construction=construction(input.construction)
  }
  if(input.stateWindow!==undefined)experiment.stateWindow=stateWindow(input.stateWindow)
  if(input.study!==undefined)experiment.study=text(input.study,'study')
  if(input.layers!==undefined)experiment.layers=layers(input.layers)
  if(input.view3d!==undefined)experiment.view3d=view3d(input.view3d)
  return experiment
}

export function createExperiment({title,flux,states,construction,stateWindow,study,layers,view3d}){
  return validateExperiment({
    schema:EXPERIMENT_SCHEMA,schemaVersion:EXPERIMENT_SCHEMA_VERSION,title,flux,
    states:{left:states?.left??null,right:states?.right??null},
    ...(construction?{construction}:{}),
    ...(stateWindow?{stateWindow}:{}),
    ...(study?{study}:{}),
    ...(layers?{layers}:{}),
    ...(view3d?{view3d}:{}),
  })
}

// Files of versions 1 to 4 kept the whole session. Only the flux, the
// states, the chosen construction and the window of the plane are carried
// over; a file without a usable flux cannot be converted.
function convertLegacy(input){
  const scientific=plainObject(input.scientific,'scientific')
  const old=scientific.construction
  const pattern=old?.requested?old.selectedPattern??null:undefined
  const window=input.presentation?.statePointView?.window
  const states={left:state(scientific.riemannStates?.left,'riemannStates.left'),right:state(scientific.riemannStates?.right,'riemannStates.right')}
  return createExperiment({
    title:typeof input.title==='string'&&input.title.trim()?input.title:undefined,
    flux:scientific.flux,
    states,
    construction:pattern!==undefined&&states.left&&states.right?{pattern}:undefined,
    stateWindow:window,
  })
}

/** Any experiment this app has written, in the standard form. */
export function readExperiment(input){
  if(input?.schema===EXPERIMENT_SCHEMA&&[1,2,3,4].includes(input.schemaVersion)){
    try{return convertLegacy(input)}
    catch(error){throw new Error(`Experimento antigo (v${input.schemaVersion}) não pôde ser convertido: ${error.message}`)}
  }
  return validateExperiment(input)
}

export function parseExperiment(text){
  let input
  try{input=JSON.parse(text)}catch{throw new Error('Arquivo não contém JSON válido')}
  return readExperiment(input)
}

export function serializeExperiment(experiment){
  return JSON.stringify(validateExperiment(experiment),null,2)
}
