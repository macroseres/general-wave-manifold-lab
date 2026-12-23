import {createContext,useContext,useEffect,useSyncExternalStore} from 'react'
import {scientificWaveKind} from '../../config/scientificCurveRules.js'
import {slowWaveArcColors} from '../../config/waveColors.js'

/**
 * Which wave arcs are on the screen. Each arc announces itself while it is drawn, so the legend
 * lists what the scene shows instead of repeating the conditions that decide it.
 */
export function createDrawnWaves(){
  const counts=new Map(),listeners=new Set()
  let snapshot=[],pending=false
  // One pass per commit: an arc replaced by its equal never leaves the legend.
  const refresh=()=>{
    if(pending)return
    pending=true
    queueMicrotask(()=>{
      pending=false
      const next=[...counts.values()].filter(({count})=>count>0).map(({kind,family,color})=>({kind,family,color}))
      const key=list=>list.map(({kind,color})=>kind+color).sort().join()
      if(key(next)===key(snapshot))return
      snapshot=next
      listeners.forEach(listener=>listener())
    })
  }
  return {
    add(kind,color){
      const type=scientificWaveKind(kind),key=type+color
      const entry=counts.get(key)??{kind:type,color,count:0,
        family:Object.values(slowWaveArcColors).includes(color)?'slow':'fast'}
      entry.count++
      counts.set(key,entry)
      refresh()
      return ()=>{entry.count--;refresh()}
    },
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener)},
    snapshot:()=>snapshot,
  }
}

export const DrawnWaves=createContext(null)

export function useDrawnWave(kind,color,drawn=true){
  const store=useContext(DrawnWaves)
  useEffect(()=>drawn?store?.add(kind,color):undefined,[store,kind,color,drawn])
}

/** For arcs that are not drawn by the shared wave line. */
export function DrawnWave({kind,color}){
  useDrawnWave(kind,color)
  return null
}

export const useDrawnWaves=store=>useSyncExternalStore(store.subscribe,store.snapshot)
