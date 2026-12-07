import {computePhysicalReference} from './physicalReference.js'

self.onmessage=({data})=>{
  const {id,request}=data
  let last=0
  const result=computePhysicalReference(request,{onProgress:fraction=>{
    if(fraction-last>=.02){last=fraction;self.postMessage({id,progress:fraction})}
  }})
  self.postMessage({id,result})
}
