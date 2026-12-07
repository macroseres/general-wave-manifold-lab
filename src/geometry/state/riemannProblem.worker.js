import {nativeRiemannSummary} from './riemannProblemSolution.js'

self.onmessage=({data:{states,p}})=>{
  try{
    self.postMessage({result:nativeRiemannSummary(states,p)})
  }catch(error){
    self.postMessage({error:String(error?.message??error)})
  }
}
