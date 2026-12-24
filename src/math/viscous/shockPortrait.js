/**
 * Phase portrait of the profile equation B U' = F(U) − F(U₋) − σ(U − U₋) of one shock:
 * its equilibria, which do not depend on the viscosity B, the separatrices of its saddles and the orbit that
 * decides the viscous-profile criterion. Numerical evidence only, as in viscousProfile.
 */
import {jacobian} from '../flux/quadraticFlux.js'
import {equilibriumType,followOrbit,identityViscosity,profileField,viscousProfile} from './viscousProfile.js'
import {isIdentity,isParabolic,isStrictlyStable} from './viscosityMatrix.js'

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

/**
 * Finite equilibria other than U₋. With U = U₋ + r d the equation is
 * (A₀ − σ)d + r Q(d) = 0, so d is a root of the cubic (A₀ − σ)d × Q(d) and r follows.
 */
function otherEquilibria(from,speed,p,samples=720){
  const A=jacobian(from,p)
  const linear=d=>[(A[0][0]-speed)*d[0]+A[0][1]*d[1],A[1][0]*d[0]+(A[1][1]-speed)*d[1]]
  const quadratic=d=>[p.a20*d[0]*d[0]+p.a11*d[0]*d[1]+p.a02*d[1]*d[1],p.b20*d[0]*d[0]+p.b11*d[0]*d[1]+p.b02*d[1]*d[1]]
  const direction=theta=>[Math.cos(theta),Math.sin(theta)]
  const cubic=theta=>{const d=direction(theta),l=linear(d),q=quadratic(d);return l[0]*q[1]-l[1]*q[0]}
  const states=[]
  const add=theta=>{
    const d=direction(theta),l=linear(d),q=quadratic(d),size=q[0]*q[0]+q[1]*q[1]
    if(!(size>1e-24))return
    const r=-(l[0]*q[0]+l[1]*q[1])/size
    if(Number.isFinite(r))states.push([from[0]+r*d[0],from[1]+r*d[1]])
  }
  // The offset keeps the samples off the axes, where decoupled fluxes have their roots.
  const at=k=>Math.PI*(k+.37)/samples
  for(let k=0;k<samples;k++){
    let a=at(k),b=at(k+1),fa=cubic(a)
    const fb=cubic(b)
    if(!(fa*fb<0))continue
    for(let i=0;i<60;i++){
      const middle=(a+b)/2,value=cubic(middle)
      if(fa*value<=0)b=middle
      else{a=middle;fa=value}
    }
    add((a+b)/2)
  }
  return states
}

/** Points at least `gap` apart (a number, or a function of the state), closer where the path turns; both ends kept. */
function thinned(path,gap){
  const spacing=typeof gap==='function'?gap:()=>gap
  const kept=[]
  path.forEach((U,i)=>{
    if(i===0||i===path.length-1||distance(U,kept.at(-1))>=spacing(U)){kept.push(U);return}
    const last=kept.at(-1),a=[U[0]-last[0],U[1]-last[1]],b=[path[i+1][0]-U[0],path[i+1][1]-U[1]],size=Math.hypot(...a)*Math.hypot(...b)
    if(Math.hypot(...a)>=.05*spacing(U)&&a[0]*b[0]+a[1]*b[1]<.995*size)kept.push(U)
  })
  return kept
}

/** The part of the best trajectory that goes from one end to its closest approach to the other. */
function closestApproach(path,from,to){
  if(path.length<2)return path
  const nearest=target=>path.reduce((best,U,i)=>distance(U,target)<distance(path[best],target)?i:best,0)
  return distance(path[0],from)<=distance(path.at(-1),to)?path.slice(0,nearest(to)+1):path.slice(nearest(from))
}

/** With another B, `identityStatus` is the answer that B = I gives for the same shock, and
 * `unstable` lists the ends that are not strictly stable constant states. */
export function shockPortrait(from,to,speed,p,B=identityViscosity){
  const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
  if(!valid(from)||!valid(to)||!Number.isFinite(speed)||!(distance(from,to)>0)||!isParabolic(B))return null
  const {field,derivative}=profileField(from,speed,p,B)
  const jump=distance(from,to)
  const states=[from,to]
  for(const U of otherEquilibria(from,speed,p))
    if(states.every(V=>distance(U,V)>1e-5*(jump+distance(U,from))))states.push(U)
  const equilibria=states.map((state,i)=>{
    const M=derivative(state),tolerance=1e-9*(1+Math.max(...M.flat().map(Math.abs)))
    return {state,role:i===0?'from':i===1?'to':'other',...equilibriumType(M,tolerance)}
  })
  const scale=Math.max(jump,...states.map(U=>distance(U,from)))
  const separatrices=equilibria.flatMap(saddle=>saddle.type!=='saddle'?[]:saddle.eigen.values.flatMap((value,k)=>[1,-1].map(sign=>{
    const v=saddle.eigen.vectors[k],offset=sign*1e-4*scale
    const start=[saddle.state[0]+offset*v[0],saddle.state[1]+offset*v[1]]
    let end=null
    // A saddle is passed at a distance unless the connection is exact.
    const stop=(_,U)=>{
      end=equilibria.find(q=>q!==saddle&&distance(q.state,U)<=(q.type==='saddle'?1e-3:5e-3)*scale)??null
      return Boolean(end)
    }
    const orbit=followOrbit(field,start,saddle.state,value>0?1:-1,{scale,arrival:0,maxSteps:12000,tolerance:1e-7,stop})
    const points=thinned([saddle.state,...orbit.path,...(end?[end.state]:[])],U=>.004*(scale+3*distance(U,from)))
    return {stable:value<0,points:value>0?points:points.reverse(),from:saddle.state,reaches:end?.state??null}
  })))
  const profile=viscousProfile(from,to,speed,p,{B})
  const connected=profile.status==='connected'
  // A sonic shock is decided by its neighbours, whose orbit ends at a displaced
  // state: the orbit of the shock itself is drawn whenever it can be followed.
  const own=connected&&profile.kind==='sonic'?viscousProfile(from,to,speed,p,{B,neighbours:false}):null
  const path=(own?.status==='connected'?own.path:profile.path)??[]
  const orbit=thinned(connected&&path.length?[from,...path,to]:closestApproach(path,from,to),.002*jump)
  return {speed,field,equilibria,separatrices,orbit,connected,status:profile.status,kind:profile.kind,
    relativeMiss:profile.relativeMiss??null,B,
    identityStatus:isIdentity(B)?profile.status:viscousProfile(from,to,speed,p).status,
    unstable:['from','to'].filter((_,i)=>!isStrictlyStable([from,to][i],p,B))}
}
