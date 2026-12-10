import {computeSubregions} from './curveHierarchySubregions.js'

// `quick` asks for the coarse plane, shown while another worker computes the fine one.
self.onmessage=({data})=>{
  self.postMessage({id:data.id,result:computeSubregions(data.request,{quick:Boolean(data.quick)})})
}
