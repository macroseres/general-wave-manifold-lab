import {coefficientKeys} from '../math/flux/affineClassification.js'

/**
 * The shared flux together with the history of the fluxes applied to it.
 *
 * Every change goes through fluxReducer: it records the new flux with its
 * origin ("Transformar", "Forma elíptica · representante", ...), so any
 * section can be undone and any earlier flux compared with the current one.
 * Typing in a coefficient field coalesces into one entry. A change after an
 * undo drops the entries that could have been redone, as in an editor.
 */
export const HISTORY_LIMIT=60

export const sameFlux=(a,b)=>coefficientKeys.every(key=>a?.[key]===b?.[key])

export function createFluxState(p){
  return {p,history:{entries:[{id:0,flux:p,origin:'Fluxo inicial'}],index:0,nextId:1}}
}

function record(history,flux,origin,coalesce){
  const current=history.entries[history.index]
  if(sameFlux(current.flux,flux))return history
  const kept=history.entries.slice(0,history.index+1)
  if(coalesce&&current.coalesce&&current.origin===origin&&history.index===history.entries.length-1&&history.index>0){
    kept[kept.length-1]={...current,flux}
    return {...history,entries:kept}
  }
  kept.push({id:history.nextId,flux,origin,coalesce:Boolean(coalesce)})
  const overflow=Math.max(0,kept.length-HISTORY_LIMIT)
  return {entries:kept.slice(overflow),index:kept.length-1-overflow,nextId:history.nextId+1}
}

export function fluxReducer(state,action){
  if(action.type==='set'){
    const next=typeof action.next==='function'?action.next(state.p):action.next
    if(!next||next===state.p)return state
    return {p:next,history:record(state.history,next,action.origin??'Outro ambiente',action.coalesce)}
  }
  if(action.type==='go'){
    const index=Math.max(0,Math.min(state.history.entries.length-1,action.index))
    if(index===state.history.index)return state
    return {p:state.history.entries[index].flux,history:{...state.history,index}}
  }
  return state
}
