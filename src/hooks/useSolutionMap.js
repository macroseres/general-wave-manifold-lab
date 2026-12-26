import {useCallback,useEffect,useRef,useState} from 'react'
import {createSolutionMap,mapOutline,mapRegions,nextSample,recordSample,refineMap,returnSample,samplePoint} from '../geometry/state/solutionMap.js'

// Half of the processors at most: the rest of the computer stays responsive.
const workerCount=()=>Math.max(1,Math.min(12,Math.floor((navigator.hardwareConcurrency||4)/2)))
const REDRAW_MS=500

/**
 * The map of the solutions for a fixed U_L, computed only on request by a
 * pool of workers and drawn as it is refined. It belongs to one flux, U_L and
 * criterion: when any of them changes the map is dropped.
 */
export function useSolutionMap({left,p,model}){
  const key=JSON.stringify([left,p,model])
  const [view,setView]=useState(null)
  const run=useRef(null)
  const stop=useCallback(()=>{
    const current=run.current
    if(!current?.workers.length)return
    for(const worker of current.workers)worker.terminate()
    for(const k of current.waiting)returnSample(current.map,k)
    current.workers=[]
    current.waiting.clear()
    current.publish(current.map.done?'done':'stopped')
  },[])
  const work=useCallback(()=>{
    const current=run.current
    if(!current||current.workers.length)return
    const {map,states,publish,waiting}=current,idle=[]
    let drawn=0
    const feed=()=>{
      while(idle.length){
        const k=nextSample(map)
        if(k===null)break
        waiting.add(k)
        idle.pop().postMessage({k,states:{left:states.left,right:samplePoint(map,k)},p:current.p,model:current.model})
      }
      if(map.done)stop()
      else if(performance.now()-drawn>REDRAW_MS){publish('running');drawn=performance.now()}
    }
    const fail=()=>{stop();publish('failed')}
    try{
      for(let n=workerCount();n>0;n--){
        const worker=new Worker(new URL('../geometry/state/solutionMap.worker.js',import.meta.url),{type:'module'})
        worker.onmessage=({data:{k,label}})=>{
          waiting.delete(k)
          recordSample(map,k,label)
          idle.push(worker)
          feed()
        }
        worker.onerror=fail
        current.workers.push(worker)
        idle.push(worker)
      }
      feed()
    }catch{fail()}
  },[stop])
  const start=useCallback(window=>{
    stop()
    const map=createSolutionMap(window)
    run.current={map,states:{left},p,model,workers:[],waiting:new Set(),
      publish:status=>setView({key,status,window:map.window,solves:map.solves,fine:map.finest===1,
        level:Math.log2(map.firstStep/map.step)+1,levels:Math.log2(map.firstStep/map.finest)+1,
        left:map.pending+(map.queue?.length??0),regions:mapRegions(map),outline:mapOutline(map)})}
    work()
  },[stop,work,key,left,p,model])
  const refine=useCallback(()=>{if(run.current){refineMap(run.current.map);work()}},[work])
  // Another problem, or the panel is gone: the work under way is of no use.
  useEffect(()=>()=>{
    for(const worker of run.current?.workers??[])worker.terminate()
    run.current=null
  },[key])
  return {map:view?.key===key?view:null,start,stop,resume:work,refine}
}
