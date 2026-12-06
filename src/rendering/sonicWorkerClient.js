// The 2D and 3D workspaces share the mesh worker and its bounded cache.
let worker
let serial=0
const pending=new Map()

export function requestSonicGeometry(payload,onResult,onError){
  if(!worker){
    worker=new Worker(new URL('../geometry/sonic/sonic.worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      const request=pending.get(data.id)
      if(!request)return
      pending.delete(data.id)
      request.onResult({...data,id:request.id})
    }
    const fail=event=>{
      worker.terminate()
      worker=null
      const requests=[...pending.values()]
      pending.clear()
      requests.forEach(request=>request.onError(event))
    }
    worker.onerror=fail
    worker.onmessageerror=fail
  }
  const id=++serial
  pending.set(id,{id:payload.id,onResult,onError})
  worker.postMessage({...payload,id})
  return ()=>pending.delete(id)
}

export function createSonicWorkerClient(){
  let cancel
  return {
    postMessage(payload){
      cancel?.()
      try{
        cancel=requestSonicGeometry(payload,data=>this.onmessage?.({data}),event=>this.onerror?.(event))
      }catch(error){this.onerror?.(error)}
    },
    terminate(){cancel?.()},
  }
}
