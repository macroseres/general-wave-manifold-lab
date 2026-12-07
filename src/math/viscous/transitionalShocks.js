/**
 * Transitional (undercompressive) shocks for B U' = F(U) − F(U₋) − σ(U − U₋).
 *
 * For the quadratic flux, F(U₊)−F(U₋) = DF((U₋+U₊)/2)(U₊−U₋). Writing
 * U₊ = U₋ + r d with d = (cos θ, sin θ), the Hugoniot condition says d is an
 * eigenvector of DF(U₋) + (r/2) D²F[d], whose cross product with d is linear in r:
 *   r(θ) = −2 (A₀d × d) / (A₁(d)d × d),   σ(θ) = d·(A₀ + r A₁(d)/2) d.
 * So the whole Hugoniot locus of U₋ is one rational curve in θ ∈ [0, π).
 *
 * A transitional shock is a saddle → saddle jump on this curve whose unstable
 * manifold of U₋ coincides with the stable manifold of U₊. The coincidence is
 * one condition, so such shocks are isolated points of the locus. They are
 * located by a signed separation of the two manifolds on a transversal section
 * and refined by bisection in θ. Numerical evidence; no interval proof.
 */
import {jacobian} from '../flux/quadraticFlux.js'
import {equilibriumType,followOrbit,identityViscosity,profileField,viscousProfile} from './viscousProfile.js'

const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const applyM=(M,x)=>[M[0][0]*x[0]+M[0][1]*x[1],M[1][0]*x[0]+M[1][1]*x[1]]

/** Directional second derivative A₁(d) = D²F[d] of the quadratic flux (constant). */
export function secondDerivative(d,p){
  return [[2*p.a20*d[0]+p.a11*d[1],p.a11*d[0]+2*p.a02*d[1]],
    [2*p.b20*d[0]+p.b11*d[1],p.b11*d[0]+2*p.b02*d[1]]]
}

/** Point of the Hugoniot locus of U₋ in direction θ, or null on the degenerate directions. */
export function hugoniotPoint(left,theta,p){
  const d=[Math.cos(theta),Math.sin(theta)]
  const A0=jacobian(left,p),A1=secondDerivative(d,p)
  const numerator=cross(applyM(A0,d),d),denominator=cross(applyM(A1,d),d)
  if(!(Math.abs(denominator)>1e-14*(1+Math.abs(numerator))))return null
  const r=-2*numerator/denominator
  if(!Number.isFinite(r)||Math.abs(r)<1e-12)return null
  const right=[left[0]+r*d[0],left[1]+r*d[1]]
  const Md=applyM(A0,d),M1d=applyM(A1,d)
  const speed=d[0]*(Md[0]+r/2*M1d[0])+d[1]*(Md[1]+r/2*M1d[1])
  return {theta,r,right,speed,direction:d}
}

const crossingSection=(path,origin,normal)=>{
  // First crossing of the line {x: (x−origin)·normal = 0} along a sampled orbit.
  for(let k=1;k<path.length;k++){
    const a=(path[k-1][0]-origin[0])*normal[0]+(path[k-1][1]-origin[1])*normal[1]
    const b=(path[k][0]-origin[0])*normal[0]+(path[k][1]-origin[1])*normal[1]
    if(a===0)return path[k-1]
    if(a*b<0){const t=a/(a-b);return [path[k-1][0]+t*(path[k][0]-path[k-1][0]),path[k-1][1]+t*(path[k][1]-path[k-1][1])]}
  }
  return null
}

/**
 * Signed separations, on the mid-section of the jump, between each unstable
 * branch of U₋ and each stable branch of U₊ (both saddles). Null when the jump
 * is not saddle → saddle or a branch never reaches the section.
 */
export function manifoldSeparations(left,right,speed,p,{B=identityViscosity,key=null}={}){
  const r=Math.hypot(right[0]-left[0],right[1]-left[1])
  const {field,derivative}=profileField(left,speed,p,B)
  const scale=Math.abs(r)
  const tolerance=1e-9*(1+Math.max(...[...derivative(left),...derivative(right)].flat().map(Math.abs)))
  const L=equilibriumType(derivative(left),tolerance),R=equilibriumType(derivative(right),tolerance)
  if(L.type!=='saddle'||R.type!=='saddle')return null
  const unstable=L.eigen.vectors[L.signs.indexOf(1)],stable=R.eigen.vectors[R.signs.indexOf(-1)]
  const mid=[(left[0]+right[0])/2,(left[1]+right[1])/2],normal=[(right[0]-left[0])/r,(right[1]-left[1])/r],tangent=[-normal[1],normal[0]]
  // Orbits stop at their first crossing of the mid-section, the only point used.
  const side=U=>(U[0]-mid[0])*normal[0]+(U[1]-mid[1])*normal[1]
  const options={scale,arrival:0,maxSteps:4000,escape:6,stop:(a,b)=>side(a)*side(b)<=0}
  // With a branch pairing 'out/in', only those two branches are integrated.
  const wanted=key?key.split('/').map(Number):null
  const branches=(origin,v,target,direction,which)=>[1,-1].map(sign=>{
    if(which!==undefined&&sign!==which)return null
    const start=[origin[0]+sign*1e-5*scale*v[0],origin[1]+sign*1e-5*scale*v[1]]
    const orbit=followOrbit(field,start,target,direction,options)
    const hit=crossingSection(orbit.path,mid,normal)
    return hit?{sign,hit,offset:(hit[0]-mid[0])*tangent[0]+(hit[1]-mid[1])*tangent[1]}:null
  })
  const out=branches(left,unstable,right,1,wanted?.[0]),inn=branches(right,stable,left,-1,wanted?.[1])
  const pairs=[]
  for(const a of out)for(const b of inn)if(a&&b)pairs.push({key:a.sign+'/'+b.sign,separation:(a.offset-b.offset)/scale})
  return pairs
}

/**
 * Transitional shocks on the Hugoniot locus of a state (scan θ ∈ [0, π), bisection
 * on sign changes of each branch pairing), each confirmed by a direct profile
 * computation. side 'from': shocks U → U₊ leaving the state; 'into': U₋ → U.
 */
export function transitionalShocks(state,p,{side='from',B=identityViscosity,samples=360,maxAmplitude=10,bisections=40}={}){
  if(!Array.isArray(state)||!state.every(Number.isFinite))return {status:'invalid',shocks:[]}
  const jump=point=>side==='from'?[state,point.right]:[point.right,state]
  const evaluate=theta=>{
    const point=hugoniotPoint(state,theta,p)
    if(!point||Math.abs(point.r)>maxAmplitude)return null
    const pairs=manifoldSeparations(...jump(point),point.speed,p,{B})
    return pairs?{point,pairs:Object.fromEntries(pairs.map(q=>[q.key,q.separation]))}:null
  }
  const thetas=Array.from({length:samples},(_,k)=>Math.PI*k/samples)
  const values=thetas.map(evaluate)
  const found=[]
  for(let k=0;k<samples;k++){
    const a=values[k],b=values[(k+1)%samples]
    if(!a||!b)continue
    const t0=thetas[k],t1=k+1<samples?thetas[k+1]:Math.PI
    for(const key of Object.keys(a.pairs)){
      const fa=a.pairs[key],fb=b.pairs[key]
      if(!(Number.isFinite(fa)&&Number.isFinite(fb))||fa*fb>0)continue
      // Wrapping from θ≈π to θ=0 flips the direction and the sign of r: compare like with like.
      if(k+1===samples)continue
      let lo=t0,hi=t1,flo=fa,last=Math.min(Math.abs(fa),Math.abs(fb))
      for(let i=0;i<bisections;i++){
        const mid=(lo+hi)/2,value=evaluate(mid)?.pairs[key]
        if(!Number.isFinite(value))break
        last=Math.abs(value)
        if(flo*value<=0)hi=mid;else{lo=mid;flo=value}
      }
      // A sign change without the separation tending to zero is a jump of the
      // separation (a branch switching sides of another equilibrium), not a root.
      if(!(last<=1e-4))continue
      const point=hugoniotPoint(state,(lo+hi)/2,p)
      if(!point)continue
      const [from,to]=jump(point)
      const profile=viscousProfile(from,to,point.speed,p,{B,arrivalFraction:5e-3})
      if(profile.kind!=='undercompressive')continue
      found.push({from:[...from],to:[...to],speed:point.speed,theta:point.theta,branches:key,
        connected:profile.status==='connected',relativeMiss:profile.relativeMiss,path:profile.path})
    }
  }
  // Distinct shocks only (two branch pairings can report the same orbit).
  const other=q=>side==='from'?q.to:q.from
  const distinct=found.filter((q,i)=>!found.slice(0,i).some(o=>Math.hypot(other(o)[0]-other(q)[0],other(o)[1]-other(q)[1])<=1e-6*(1+Math.hypot(...other(q)))))
  const shocks=distinct.filter(q=>q.connected)
  return {status:shocks.length?'found':'none-found',side,shocks,unconfirmed:distinct.filter(q=>!q.connected),samples,B}
}
