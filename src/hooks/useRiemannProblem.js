import {useEffect,useMemo,useState} from 'react'
import {compareNativeWithCandidates,nativeRiemannSummary} from '../geometry/state/riemannProblemSolution.js'

/**
 * Intrinsic construction on the wave manifold, run in a worker only when
 * requested for the current inputs. It never reads a state-space candidate.
 */
export function useNativeRiemannConstruction(inputs,requested){
  const states=inputs?.riemannStates
  const request=useMemo(()=>requested&&states?.left&&states?.right?{inputs,states,p:inputs.p}:null,
    [requested,inputs,states])
  const [result,setResult]=useState(null)
  useEffect(()=>{
    if(!request||result?.request===request)return
    let worker,timer,done=false
    const finish=value=>{
      if(done)return
      done=true
      worker?.terminate()
      setResult({request,...value})
    }
    const fallback=()=>{
      worker?.terminate()
      timer=setTimeout(()=>{
        try{finish({data:nativeRiemannSummary(request.states,request.p)})}
        catch(error){finish({error:String(error?.message??error)})}
      },0)
    }
    try{
      worker=new Worker(new URL('../geometry/state/riemannProblem.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>data.error?finish({error:data.error}):finish({data:data.result})
      worker.onerror=fallback
      worker.onmessageerror=fallback
      worker.postMessage({states:request.states,p:request.p})
    }catch{fallback()}
    return ()=>{
      done=true
      clearTimeout(timer)
      worker?.terminate()
    }
  },[request,result?.request])
  if(!request)return {status:'idle',data:null}
  if(result?.request===request)return result.error?{status:'error',error:result.error,data:null}:{status:'done',data:result.data}
  return {status:'pending',data:null}
}

/**
 * Comparison step, after both constructions exist for the same inputs.
 * Returns null while either side is missing.
 */
export function useRiemannComparison(inputs,requested,native,solution){
  return useMemo(()=>{
    if(!requested||!native||!solution||solution.inputs!==inputs)return null
    return compareNativeWithCandidates(native,solution.candidates)
  },[requested,inputs,native,solution])
}
