import {useEffect,useMemo,useState} from 'react'
import {buildSeededWaves3D} from '../geometry/state/seededRarefactionCurves.js'

const empty={curves:[],forwardPlus:{status:'missing-state',points:[],sonicSide:'plus'},
  forwardMinus:{status:'missing-state',points:[],sonicSide:'minus'},rightJunctions:{fastInflection:[],backwardMinus:[],fastInflectionEnd:null}}

export function useSeededWaves3D(active,states,p,tauMin,tauMax,seedId){
  const request=useMemo(()=>({states,p,tauMin,tauMax,seedId}),[states,p,tauMin,tauMax,seedId])
  const [result,setResult]=useState(null)
  useEffect(()=>{
    if(!active||(!states.left&&!states.right)||result?.request===request)return
    let worker
    let fallbackTimer
    const fallback=()=>{
      worker?.terminate()
      fallbackTimer=setTimeout(()=>setResult({request,data:buildSeededWaves3D(request)}),0)
    }
    try{
      worker=new Worker(new URL('../geometry/state/seededWaves3D.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>{
        worker.terminate()
        setResult({request,data})
      }
      worker.onerror=fallback
      worker.onmessageerror=fallback
      worker.postMessage(request)
    }catch{fallback()}
    return ()=>{
      clearTimeout(fallbackTimer)
      worker?.terminate()
    }
  },[active,request,result?.request,states])
  if(result?.request===request)return result.data
  return {...empty,pending:active&&Boolean(states.left||states.right)}
}
