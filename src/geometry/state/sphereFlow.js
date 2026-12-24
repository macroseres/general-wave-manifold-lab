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

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

/** Places about `gap` apart over the sphere, from `centre` outwards to the angle `radius`. */
function spread(gap,{centre=[0,0,1],radius=Math.PI}={}){
  const depth=1-Math.cos(radius),count=Math.ceil(8*depth/gap**2)
  const aside=cross(Math.abs(centre[0])<.8?[1,0,0]:[0,1,0],centre),length=Math.hypot(...aside)
  const x=aside.map(value=>value/length),y=cross(centre,x)
  return Array.from({length:count},(_,k)=>{
    const z=1-depth*(k+.5)/count,r=Math.sqrt(1-z*z),angle=k*Math.PI*(3-Math.sqrt(5)),a=r*Math.cos(angle),b=r*Math.sin(angle)
    return centre.map((value,i)=>z*value+a*x[i]+b*y[i])
  })
}

/** Pieces of the paths whose points are within `radius` of `centre`. */
function clipToCap(paths,{centre,radius}){
  const least=Math.cos(Math.min(Math.PI,radius)),pieces=[]
  for(const path of paths){
    let piece=[]
    for(const q of [...path,null]){
      if(q&&dot(q,centre)>=least){piece.push(q);continue}
      if(piece.length>1)pieces.push(piece)
      piece=[]
    }
  }
  return pieces
}

/** Gap of the flow lines over the whole sphere, and how many times zooming in may halve it. */
export const SPHERE_FLOW_GAP=.13
const FINEST_LEVEL=4,GAP_PIXELS=35

/**
 * How finely to draw the flow for a camera at `distance` from the centre: at each level the gap is
 * half, so that lines stay about as far apart on the screen. `current` is kept near a change of level.
 */
export function sphereFlowLevel(distance,fov,height,current=0){
  const pixels=height/2/Math.tan(fov*Math.PI/360)/Math.max(1e-3,distance-1)
  const level=Math.log2(SPHERE_FLOW_GAP*pixels/GAP_PIXELS)
  return Math.abs(level-current)<.65?current:Math.max(0,Math.min(FINEST_LEVEL,Math.round(level)))
}

/** Angle, from the direction of the camera, of the part of the sphere that the view can show. */
export function sphereVisibleRadius(distance,fov,aspect){
  const corner=Math.atan(Math.tan(fov*Math.PI/360)*Math.hypot(1,aspect)),reach=distance*Math.sin(corner)
  return reach>=1?Math.acos(1/distance):Math.asin(reach)-corner
}

/**
 * Flow lines of a planar field on the unit sphere, about `gap` apart there, in the sense of the flow.
 * They end next to N. `drawn` are curves of states already on the sphere, which the lines respect.
 * With a `region`, {centre, radius}, only that part is filled; `keep` are the lines of the whole sphere,
 * which stay in place there while finer ones appear between them.
 */
export function sphereFlowLines(field,scale=1,{gap=SPHERE_FLOW_GAP,step=.09*gap,maxLength=8,drawn=[],region=null,keep=[]}={}){
  const paths=drawn.flatMap(points=>sphereCurve(points,scale)),least=region&&Math.cos(region.radius)
  return evenStreamlines({direction:sphereDirection(field,scale),advance,side:cross,...(region?{inside:q=>dot(q,region.centre)>=least}:{})},
    {gap,step,maxLength,places:spread(gap,region??{}),drawn:region?clipToCap(paths,{...region,radius:region.radius+.06}):paths,
      first:keep.flatMap(({points,weights})=>points.filter((_,i)=>i%4===0&&weights[i]>.95))})
}

/** Arrowheads of the lines: their places on the sphere and unit directions along the flow. */
export const sphereFlowArrows=(lines,{gap=SPHERE_FLOW_GAP,spacing=4.2*gap,apart=.9*gap,step=.09*gap}={})=>streamlineArrows(lines,{spacing,apart,step})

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
