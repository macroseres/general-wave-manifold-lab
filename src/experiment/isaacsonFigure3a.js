import {oldWavePreset} from '../math/flux/quadraticFlux.js'
import {fibreSingularDirections} from '../math/state/fibreAnalysis.js'
import {W,H,P} from '../geometry/state/stateSpaceView.js'

const halfHeight=2.6
const halfWidth=halfHeight*(W-2*P)/(H-2*P)
export const figure3a = Object.freeze({
  coefficients: Object.freeze(oldWavePreset({B1:2,B2:0,c:0})),
  left: Object.freeze([1,0]),
  window: Object.freeze({uMin:-1-halfWidth,uMax:-1+halfWidth,vMin:-halfHeight,vMax:halfHeight}),
  source:'https://www.math.ucdavis.edu/~temple/%21%21%21PubsForWeb/cv17.pdf#page=8',
})

export const figure3AxisStates = Object.freeze({
  a:figure3a.left,
  e:Object.freeze([-1,0]),
  f:Object.freeze([0,0]),
})

export function isIsaacsonFigure3Flux(p){
  return Object.entries(figure3a.coefficients).every(([key,value])=>p[key]===value)
}

export function isFigure3a(left,p){
  return figure3AxisCase(left,p)==='a'
}

export function figure3AxisCase(left,p){
  if(left?.[1]!==0||!isIsaacsonFigure3Flux(p))return null
  return left[0]===1?'a':left[0]===-1?'e':left[0]===0?'f':null
}

export function figure3AxisWindow(figure){
  const center=-figure3AxisStates[figure][0]
  return {...figure3a.window,uMin:center-halfWidth,uMax:center+halfWidth}
}

/** The ordinary fixed-state sampler divides by the transverse RH coefficient.
 * At a common zero, RH holds along the whole direction through the fixed state.
 * Intersect each such line with the visible rectangle before sampling it.
 */
export function exceptionalHugoniotSegments(left,p,{uMin,uMax,vMin,vMax}){
  const singular=fibreSingularDirections(left,p)
  const directions=singular.finite.filter(q=>q.type==='singular-parameterization')
    .map(({z})=>[z/Math.hypot(z,1),1/Math.hypot(z,1)])
  if(singular.infinity?.type==='singular-parameterization')directions.push([1,0])
  const bounds=[[uMin,uMax],[vMin,vMax]]
  return directions.flatMap((direction,index)=>{
    let start=-Infinity,end=Infinity
    for(const [i,component] of direction.entries()){
      const [lo,hi]=bounds[i],base=left[i]
      if(component===0){
        if(base<lo||base>hi)return []
        continue
      }
      const a=(lo-base)/component,b=(hi-base)/component
      start=Math.max(start,Math.min(a,b))
      end=Math.min(end,Math.max(a,b))
    }
    if(!(end>start))return []
    return [{id:`exceptional-${index}`,points:Array.from({length:401},(_,i)=>{
      const t=start+(end-start)*i/400
      return {u:left[0]+t*direction[0],v:left[1]+t*direction[1]}
    })}]
  })
}

export function figure3aReference(uMin,uMax,baseU=1){
  const radius=2*Math.abs(baseU)
  return {
    axis:[{u:uMin,v:0},{u:uMax,v:0}],
    circle:radius>0?Array.from({length:361},(_,i)=>{
      const theta=i*Math.PI/180
      return {u:-baseU+radius*Math.cos(theta),v:radius*Math.sin(theta)}
    }):[],
  }
}

export function figure3aComparison(regular,exceptional,baseU=1){
  const summarize=(segments,distance)=>{
    let count=0,max=0
    for(const {points} of segments)for(const point of points){
      count++
      max=Math.max(max,distance(point))
    }
    return {count,max:count?max:null}
  }
  return {
    circle:summarize(baseU===0?[]:regular,({u,v})=>Math.abs(Math.hypot(u+baseU,v)-2*Math.abs(baseU))),
    axis:summarize(exceptional,({v})=>Math.abs(v)),
  }
}
