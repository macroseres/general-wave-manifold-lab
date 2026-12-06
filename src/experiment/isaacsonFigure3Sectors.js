import {directShockDiagnostic} from '../math/solution/directShockDiagnostic.js'
import {isIsaacsonFigure3Flux} from './isaacsonFigure3a.js'

// Lower branch of the slow integral parabola through E=(1,0).
// The line v=-sqrt(3)u meets it at (2/3,-2/sqrt(3)).
const before=-0.6, boundary=-2/Math.sqrt(3), after=-1.55
export const sectorPositions=[0,50,100]
export const sectorSource='https://www.math.ucdavis.edu/~temple/%21%21%21PubsForWeb/cv17.pdf#page=9'

export function sectorState(position){
  const v=position<=50?before+(boundary-before)*position/50:boundary+(after-boundary)*(position-50)/50
  return [1-v*v/4,v]
}

export function sectorPosition([,v]){
  return v>=boundary?50*(v-before)/(boundary-before):50+50*(v-boundary)/(after-boundary)
}

export function isSectorStudy(left,p){
  if(!left||!isIsaacsonFigure3Flux(p))return false
  const [u,v]=left
  return v<=before+1e-12&&v>=after-1e-12&&Math.abs(u-(1-v*v/4))<1e-10
}

export function sectorSpectralData([u,v]){
  const eigenvalue=2*u-Math.hypot(u,v)
  return {eigenvalue,figure:Math.abs(eigenvalue)<1e-12?'c':eigenvalue>0?'b':'d'}
}

export function sectorGuide(){
  return Array.from({length:101},(_,i)=>{
    const [u,v]=sectorState(i)
    return {u,v}
  })
}

/** Label each displayed polyline by the Table 1 class of its RH samples. */
export function sectorShockArcs(segments,left,p){
  return segments.flatMap(({id,points})=>{
    const classifications=points.map(({u,v})=>directShockDiagnostic(left,[u,v],p).configuration)
    const runs=[]
    for(let i=1;i<points.length;i++){
      const configuration=classifications[i]?.name?classifications[i]:classifications[i-1]??classifications[i]
      const key=configuration?.name??configuration?.kind??'unclassified'
      const previous=runs.at(-1)
      if(previous?.key===key)previous.points.push(points[i])
      else runs.push({key,id:`${id}:${i}`,configuration,points:[points[i-1],points[i]]})
    }
    return runs
  })
}
