import {coincidenceFormFlux} from '../../math/flux/coincidenceNormalForms.js'
import {lineSubregions,planeSubregions} from './curveHierarchy.js'
import {describeEquation,formEquations} from './hierarchyEquations.js'

/**
 * Poincaré compactification of the (a20, b02) plane in the unit disk, as a
 * picture in the unit square (fx, fy), y down. A point at distance ρ (in units
 * of `scale`) from (center, 0) goes to radius ρ/√(1 + ρ²): the whole plane fits,
 * infinity is the rim (antipodal rim points are the same direction), and lines
 * go to half-ellipses, diameters for those through the centre.
 */
export function diskChart({center=.5,centerY=0,scale=4}={}){
  return {
    toPlane(fx,fy){
      const x=2*fx-1,y=1-2*fy,r=Math.hypot(x,y)
      if(!(r<1))return null
      if(r===0)return [center,centerY]
      const rho=r/Math.sqrt(1-r*r)
      return [center+scale*rho*x/r,centerY+scale*rho*y/r]
    },
    toDisk(a20,b02){
      const x=(a20-center)/scale,y=(b02-centerY)/scale,rho=Math.hypot(x,y)
      if(!Number.isFinite(rho))return null
      const k=rho===0?1:1/Math.sqrt(1+rho*rho)
      return [(1+x*k)/2,(1-y*k)/2]
    },
  }
}

/**
 * Subregions of a coincidence normal form from a plain request, so the work
 * can run in a worker: a plane over (a20, b02) for the folded forms (a window,
 * or the whole plane in a disk), or the a20 line otherwise. `quick` gives a
 * coarse plane in about a seventh of the time, shown while the fine one is
 * computed. The plane is cut by the exact boundary equations of the form.
 */
export function computeSubregions(request,{quick=false}={}){
  const detail=quick?{even:true,cells:24,refine:2}:{even:true}
  if(request.type==='plane'||request.type==='disk'){
    const {kind,b10}=request
    const flux=(x,y)=>coincidenceFormFlux(kind,{a20:x,b02:Math.abs(y),b10})
    const equations=formEquations(kind,b10),options={...detail,equations}
    const result=request.type==='disk'
      ?planeSubregions(flux,{a20:[0,1],b02:[-1,1]},{...options,chart:diskChart(request.disk).toPlane})
      :planeSubregions(flux,request.window,options)
    // The equations that bound regions in view, described for the legend.
    if(result.equations)result.equations=result.equations.map(({index,steps})=>({...describeEquation(equations[index]),steps}))
      .sort((p,q)=>p.level-q.level||p.degree-q.degree)
    return result
  }
  const {kind,b02,a01,range}=request
  return lineSubregions(a20=>coincidenceFormFlux(kind,{a20,b02,a01}),range)
}
