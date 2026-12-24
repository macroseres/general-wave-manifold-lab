import {sphereCurve,sphereToState,stateToSphere} from './stateSphere.js'
import {evenStreamlines,flowStep,streamlineArrows} from './streamlines.js'

/** Closer to N than this angle the state is too far for a direction to mean anything. */
const NEAR_INFINITY=.02

const nearInfinity=([,,z])=>1+z<NEAR_INFINITY**2/2
const advance=(q,direction,step)=>{
  const next=q.map((value,i)=>value+step*direction[i]),length=Math.hypot(...next)
  return next.map(value=>value/length)
}

/** Unit direction on the sphere of a planar field; null next to N and at equilibria. */
export function sphereDirection(field,scale=1){
  return q=>{
    if(nearInfinity(q))return null
    const U=sphereToState(q,scale),G=field(U),size=Math.hypot(G[0],G[1])
    if(!(size>0)||!Number.isFinite(size))return null
    // Derivative of the projection along the field, up to a positive factor.
    const a=U[0]/(2*scale),b=U[1]/(2*scale),n=1+a*a+b*b,[g,h]=[G[0]/size,G[1]/size],radial=2*(a*g+b*h)/n
    const image=[g-a*radial,h-b*radial,-radial],length=Math.hypot(...image)
    return image.map(value=>value/length)
  }
}

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

/** Places spread over the whole sphere, from the front to N. */
const spread=count=>Array.from({length:count},(_,k)=>{
  const z=1-(2*k+1)/count,r=Math.sqrt(1-z*z),angle=k*Math.PI*(3-Math.sqrt(5))
  return [r*Math.cos(angle),r*Math.sin(angle),z]
})

/**
 * Flow lines of a planar field on the unit sphere, about `gap` apart there, in the sense of the flow.
 * They end next to N. `drawn` are curves of states already on the sphere, which the lines respect.
 */
export function sphereFlowLines(field,scale=1,{gap=.13,step=.012,maxLength=8,drawn=[]}={}){
  return evenStreamlines({direction:sphereDirection(field,scale),advance,side:cross},
    {gap,step,maxLength,places:spread(Math.ceil(16/gap**2)),drawn:drawn.flatMap(points=>sphereCurve(points,scale))})
}

/** Arrowheads of the lines: corners of triangles that lie on the sphere. */
export function sphereFlowHeads(lines,{spacing=.55,apart=.115,size=.017,step=.012}={}){
  return streamlineArrows(lines,{spacing,apart,step}).flatMap(({at,along})=>{
    const ahead=along.map(value=>size*value),side=cross(at,ahead)
    return [at.map((value,j)=>value+ahead[j]),...[.8,-.8].map(s=>at.map((value,j)=>value-ahead[j]+s*side[j]))]
  })
}

/**
 * States that continue an orbit, stopped far from the origin, until next to N. Empty when it does not
 * get there within `maxLength`: then nothing is known of its end.
 */
export function continueToInfinity(field,state,sense,scale=1,{step=.01,maxLength=3}={}){
  const direction=sphereDirection(field,scale),states=[]
  let q=stateToSphere(state,scale)
  for(let length=0;length<maxLength;length+=step){
    if(nearInfinity(q))return states
    const next=flowStep({direction,advance},q,sense*step)
    if(!next)return nearInfinity(advance(q,direction(q)??[0,0,0],sense*step))?states:[]
    q=next
    const U=sphereToState(q,scale)
    if(U)states.push(U)
  }
  return []
}

/** The separatrices of a portrait for the sphere: those that end at no equilibrium are followed towards N. */
export const sphereSeparatrices=({field,separatrices},scale=1)=>separatrices.map(({points,stable,reaches})=>{
  if(reaches||points.length<2)return points
  return stable?[...continueToInfinity(field,points[0],-1,scale).reverse(),...points]:[...points,...continueToInfinity(field,points.at(-1),1,scale)]
})
