import {coincidenceFormFlux} from '../../math/flux/coincidenceNormalForms.js'
import {lineSubregions,planeSubregions} from './curveHierarchy.js'

/**
 * Subregions of a coincidence normal form from a plain request, so the work
 * can run in a worker: a plane over (a20, b02) for the folded forms, or the
 * a20 line otherwise.
 */
export function computeSubregions(request){
  if(request.type==='plane'){
    const {kind,b10,window:{a20,b02}}=request
    return planeSubregions((x,y)=>coincidenceFormFlux(kind,{a20:x,b02:Math.abs(y),b10}),{a20,b02},{even:true})
  }
  const {kind,b02,a01,range}=request
  return lineSubregions(a20=>coincidenceFormFlux(kind,{a20,b02,a01}),range)
}
