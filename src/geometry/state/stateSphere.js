import {jacobian} from '../../math/flux/quadraticFlux.js'
import {clipStatePolyline} from './stateSpace.js'

/**
 * The state plane on a unit sphere, by stereographic projection. The plane touches the sphere at
 * (u, v) = (0, 0), which faces the viewer at (0, 0, 1); the centre of projection N = (0, 0, -1) is
 * the single point at infinity, behind. With u to the right and v upwards, the first view looks
 * like the disk, and near the origin both agree. One scale for u and v keeps the angles.
 */
export const SPHERE_INFINITY=Object.freeze([0,0,-1])

const read=q=>Array.isArray(q)?{u:q[0],v:q[1],atInfinity:false}:{u:q.u,v:q.v,atInfinity:Boolean(q.atInfinity)}

/** State to sphere; `scale` is the state that a tangent plane at unit distance would show at length 1. */
export function stateToSphere(q,scale=1){
  const {u,v,atInfinity}=read(q)
  if(atInfinity)return [...SPHERE_INFINITY]
  const a=u/(2*scale),b=v/(2*scale),r2=a*a+b*b
  return Number.isFinite(r2)?[2*a/(1+r2),2*b/(1+r2),(1-r2)/(1+r2)]:[...SPHERE_INFINITY]
}

/** Sphere to state; null at N. */
export function sphereToState([x,y,z],scale=1){
  const length=Math.hypot(x,y,z),depth=length+z
  return depth>1e-9*length?[2*scale*x/depth,2*scale*y/depth]:null
}

/**
 * Image of the straight segment a→b (b may be the point at infinity in the direction b-a), without a.
 * The line is a circle through N, and equal angles seen from N are equal arcs of that circle.
 */
function segmentOnSphere(a,b,direction,scale,step){
  const length=Math.hypot(...direction)
  if(!(length>0))return [stateToSphere(b,scale)]
  const [du,dv]=direction.map(value=>value/length)
  const start=a.u*du+a.v*dv,foot={u:a.u-start*du,v:a.v-start*dv}
  const height=Math.hypot(2*scale,foot.u,foot.v)
  const from=Math.atan2(start,height),to=b.atInfinity?Math.PI/2:Math.atan2(start+length,height)
  const count=Math.max(1,Math.ceil(2*Math.abs(to-from)/step))
  return Array.from({length:count},(_,i)=>{
    if(i===count-1)return stateToSphere(b,scale)
    const s=height*Math.tan(from+(to-from)*(i+1)/count)
    return stateToSphere({u:foot.u+s*du,v:foot.v+s*dv},scale)
  })
}

/**
 * A curve of the state plane as paths on the sphere. Samples on opposite far sides straddle a pole of
 * the curve: they are joined through N when both are already near it, and otherwise the curve is broken.
 */
export function sphereCurve(points,scale=1,{step=Math.PI/60,joinDistance=.35}={}){
  const paths=[]
  let path=[],last=null
  const flush=()=>{if(path.length>1)paths.push(path);path=[]}
  const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
  for(const raw of points??[]){
    const q=read(raw)
    if(!Number.isFinite(q.u)||!Number.isFinite(q.v)){flush();last=null;continue}
    const image=stateToSphere(q,scale)
    if(!last){path=[image];last=q;continue}
    if(q.atInfinity&&last.atInfinity){last=q;continue}
    if(q.atInfinity||last.atInfinity){
      // The direction at infinity is a line, so either end of it may be given.
      const finite=q.atInfinity?last:q,far=q.atInfinity?q:last
      const side=far.u*finite.u+far.v*finite.v<0?-1:1
      const ray=[stateToSphere(finite,scale),...segmentOnSphere(finite,{...far,atInfinity:true},[side*far.u,side*far.v],scale,step)]
      path.push(...(q.atInfinity?ray:ray.reverse()).slice(1))
      last=q
      continue
    }
    const previous=path.at(-1),opposite=last.u*q.u+last.v*q.v<0&&
      Math.min(Math.hypot(last.u,last.v),Math.hypot(q.u,q.v))>4/3*scale
    if(opposite){
      if(distance(previous,SPHERE_INFINITY)<joinDistance&&distance(image,SPHERE_INFINITY)<joinDistance)path.push([...SPHERE_INFINITY],image)
      else{flush();path=[image]}
    }else path.push(...segmentOnSphere(last,q,[q.u-last.u,q.v-last.v],scale,step))
    last=q
  }
  flush()
  return paths
}

/** The whole line u = value or v = value: a circle through N. */
export function sphereGridLine(axis,value,scale=1){
  const at=(t,atInfinity=false)=>axis==='u'?{u:atInfinity?0:value,v:t,atInfinity}:{u:t,v:atInfinity?0:value,atInfinity}
  return sphereCurve([at(-1,true),at(0),at(1,true)],scale)
}

/** The round number (1, 2 or 5 times a power of ten) nearest to the scale: the unit of the grid. */
export function sphereGridUnit(scale=1){
  const base=10**Math.floor(Math.log10(scale))
  return [1,2,5,10].map(n=>Number((n*base).toPrecision(1)))
    .reduce((best,value)=>Math.abs(Math.log(value/scale))<Math.abs(Math.log(best/scale))?value:best)
}

/** The state on the plane that touches the sphere at (0, 0, 1): on the line from N through its image. */
export function stateToTangentPlane(q,scale=1){
  const {u,v}=read(q)
  return [u/scale,v/scale,1]
}

/** A curve on the square |x|, |y| ≤ half of the tangent plane, broken where it goes through infinity. */
export function tangentPlaneCurve(points,scale=1,half=2){
  const pieces=[]
  for(const path of sphereCurve(points,scale)){
    let piece=[]
    for(const image of [...path,null]){
      const state=image&&sphereToState(image)
      if(state&&Math.hypot(...state)<1e3){piece.push({u:state[0],v:state[1]});continue}
      if(piece.length>1)pieces.push(piece)
      piece=[]
    }
  }
  return pieces.flatMap(piece=>clipStatePolyline(piece,{uMin:-half,uMax:half,vMin:-half,vMax:half}))
    .filter(piece=>piece.length>1).map(piece=>piece.map(({u,v})=>[u,v,1]))
}

/**
 * The place of a curve nearest to a pointer on the screen: {distance, state}, or null. `project` takes a
 * point of the sphere to the screen and `visible` says whether it is in front. A chord of the sphere and
 * its state segment are in one plane through N, so the state read from the chord is on the segment.
 */
export function closestOnSphereCurve(points,scale,pointer,project,visible){
  let best=null
  for(const path of sphereCurve(points,scale)){
    let from=null
    for(const image of path){
      const to=visible(image)?{image,screen:project(image)}:null
      if(from&&to){
        const dx=to.screen[0]-from.screen[0],dy=to.screen[1]-from.screen[1],length2=dx*dx+dy*dy
        const t=length2>0?Math.max(0,Math.min(1,((pointer[0]-from.screen[0])*dx+(pointer[1]-from.screen[1])*dy)/length2)):0
        const distance=Math.hypot(from.screen[0]+t*dx-pointer[0],from.screen[1]+t*dy-pointer[1])
        const [x,y,z]=from.image.map((value,i)=>value+t*(to.image[i]-value))
        if((!best||distance<best.distance)&&1+z>1e-9)best={distance,state:[2*scale*x/(1+z),2*scale*y/(1+z)]}
      }
      from=to
    }
  }
  return best
}

/** Where a line of sight first meets the unit sphere; outside it, the nearest place on the visible edge. */
export function sphereFromRay(origin,direction){
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const length=Math.hypot(...direction),d=direction.map(value=>value/length)
  const middle=-dot(origin,d),miss2=dot(origin,origin)-middle*middle
  if(miss2<=1)return origin.map((value,i)=>value+(middle-Math.sqrt(1-miss2))*d[i])
  // The edge is the circle seen from the origin of the ray where x·origin = 1.
  const far2=dot(origin,origin),nearest=origin.map((value,i)=>value+middle*d[i])
  const side=nearest.map((value,i)=>value-dot(nearest,origin)/far2*origin[i]),width=Math.hypot(...side)
  return origin.map((value,i)=>value/far2+side[i]/width*Math.sqrt(1-1/far2))
}

/**
 * The discriminant of the flux, exact on the whole sphere. With F = [[a, b], [c, d]] linear in (u, v),
 * the three vectors give a-d, b and c as products with (x, y, 1+z), up to one positive factor:
 * (a-d)² + 4bc has there the sign of Δ, N included.
 */
export function sphereDiscriminantForms(p,scale=1){
  const entries=U=>{const [[a,b],[c,d]]=jacobian(U,p);return [a-d,b,c]}
  const origin=entries([0,0]),alongU=entries([1,0]),alongV=entries([0,1])
  const forms=origin.map((value,i)=>[2*scale*(alongU[i]-value),2*scale*(alongV[i]-value),value])
  const size=Math.max(...forms.flat().map(Math.abs))||1
  return forms.map(form=>form.map(value=>value/size))
}

/** Camera distance at which the unit sphere fills `share` of the smaller side of the view. */
export function sphereCameraDistance(fov,aspect,share=.75){
  return 1/Math.sin(Math.atan(share*Math.tan(fov*Math.PI/360)*Math.min(1,aspect||1)))
}
