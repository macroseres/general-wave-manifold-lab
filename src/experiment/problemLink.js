import {COEFFICIENT_KEYS,createExperiment} from './schema.js'

// A Riemann problem in the address of the app: the flux, the two states and,
// when they were chosen, the chain and the window of the plane. It goes after
// the "#", which browsers do not send to the server.
const PREFIX='#problem?'
const WINDOW_KEYS=['uMin','uMax','vMin','vMax']
export const LINKED_PROBLEM_TITLE='Problema do link'

/** The part of the address that holds this experiment's problem. */
export function problemHash({flux,states,construction,stateWindow}){
  const parts=[['flux',COEFFICIENT_KEYS.map(key=>flux[key])],['L',states.left],['R',states.right],
    ['chain',construction&&[construction.pattern??'']],['window',stateWindow&&WINDOW_KEYS.map(key=>stateWindow[key])]]
  return PREFIX+parts.filter(([,values])=>values).map(([key,values])=>`${key}=${values.map(value=>encodeURIComponent(value)).join(',')}`).join('&')
}

function numbers(text,count,name){
  const parts=text.split(',')
  if(parts.length!==count||parts.some(part=>!part.trim()||!Number.isFinite(Number(part))))throw new Error(name)
  return parts.map(Number)
}

/** The experiment in an address: null when it holds none, an error when it is damaged. */
export function readProblemHash(hash){
  if(!hash?.startsWith(PREFIX))return null
  const query=new URLSearchParams(hash.slice(PREFIX.length))
  const read=(key,count)=>query.has(key)?numbers(query.get(key),count,key):undefined
  const flux=numbers(query.get('flux')??'',COEFFICIENT_KEYS.length,'flux'),window=read('window',4)
  return createExperiment({
    title:LINKED_PROBLEM_TITLE,
    flux:Object.fromEntries(COEFFICIENT_KEYS.map((key,i)=>[key,flux[i]])),
    states:{left:read('L',2),right:read('R',2)},
    construction:query.has('chain')?{pattern:query.get('chain')||null}:undefined,
    stateWindow:window&&Object.fromEntries(WINDOW_KEYS.map((key,i)=>[key,window[i]])),
  })
}

/** What the address of the app asks to open: an experiment, or an error; null when nothing. */
export function linkedProblem(){
  try{
    const experiment=readProblemHash(window.location.hash)
    return experiment&&{experiment,source:null}
  }catch(error){return {error}}
}

/** Takes the problem out of the address, which stays as it is otherwise. */
export function forgetLinkedProblem(){
  if(window.location.hash.startsWith(PREFIX))window.history.replaceState(null,'',window.location.pathname+window.location.search)
}

/** Whether an experiment read from an address has this flux and these states. */
export const isSameProblem=(experiment,flux,states)=>COEFFICIENT_KEYS.every(key=>experiment.flux[key]===flux[key])&&
  ['left','right'].every(side=>String(experiment.states[side]??'')===String(states[side]??''))
