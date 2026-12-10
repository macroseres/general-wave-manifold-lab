import {computeSubregions} from './curveHierarchySubregions.js'

self.onmessage=({data})=>{
  self.postMessage({id:data.id,result:computeSubregions(data.request)})
}
