/**
 * Viscous profiles of a jump U₋ → U₊ with speed σ for U_t + F(U)_x = (B U_x)_x.
 * A travelling wave U(ζ), ζ = (x − σt)/ε, satisfies
 *   B U' = F(U) − F(U₋) − σ (U − U₋),  U(−∞)=U₋, U(+∞)=U₊.
 * The jump is admissible in this sense iff the ODE has an orbit from U₋ to U₊.
 *
 * Numerical evidence only: orbits are integrated with RK4 and accepted within a
 * stated arrival radius. No interval enclosure of the orbit is computed.
 */
import {flux,jacobian} from '../flux/quadraticFlux.js'

export const identityViscosity=Object.freeze([[1,0],[0,1]])

const inverse2=B=>{
  const det=B[0][0]*B[1][1]-B[0][1]*B[1][0]
  if(!(Math.abs(det)>1e-14))return null
  return [[B[1][1]/det,-B[0][1]/det],[-B[1][0]/det,B[0][0]/det]]
}
const apply=(M,x)=>[M[0][0]*x[0]+M[0][1]*x[1],M[1][0]*x[0]+M[1][1]*x[1]]
const times=(M,N)=>[[M[0][0]*N[0][0]+M[0][1]*N[1][0],M[0][0]*N[0][1]+M[0][1]*N[1][1]],
  [M[1][0]*N[0][0]+M[1][1]*N[1][0],M[1][0]*N[0][1]+M[1][1]*N[1][1]]]
const norm=x=>Math.hypot(x[0],x[1])
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1]]

/** Right-hand side G(U) of the profile ODE and its Jacobian. */
export function profileField(from,speed,p,B=identityViscosity){
  const Binv=inverse2(B)
  if(!Binv)throw new Error('singular viscosity matrix')
  const F0=flux(from,p)
  const field=U=>{
    const F=flux(U,p)
    return apply(Binv,[F[0]-F0[0]-speed*(U[0]-from[0]),F[1]-F0[1]-speed*(U[1]-from[1])])
  }
  const derivative=U=>{
    const J=jacobian(U,p)
    return times(Binv,[[J[0][0]-speed,J[0][1]],[J[1][0],J[1][1]-speed]])
  }
  return {field,derivative}
}

/** Real eigen-structure of a 2×2 matrix; complex pairs are reported as such. */
function eigen2(M){
  const tr=M[0][0]+M[1][1],det=M[0][0]*M[1][1]-M[0][1]*M[1][0]
  const disc=tr*tr/4-det
  if(disc<0)return {complex:true,real:tr/2,imaginary:Math.sqrt(-disc)}
  const root=Math.sqrt(disc),values=[tr/2-root,tr/2+root]
  const vector=lambda=>{
    const a=[M[0][1],lambda-M[0][0]],b=[lambda-M[1][1],M[1][0]]
    const v=norm(a)>=norm(b)?a:b,n=norm(v)
    return n>0?[v[0]/n,v[1]/n]:[1,0]
  }
  // A scalar matrix has every direction as eigenvector.
  if(Math.abs(M[0][1])+Math.abs(M[1][0])+Math.abs(M[0][0]-M[1][1])<1e-14)return {complex:false,values,vectors:[[1,0],[0,1]]}
  return {complex:false,values,vectors:values.map(vector)}
}

/** Linear type of an equilibrium: repeller, saddle, attractor, degenerate or focus. */
export function equilibriumType(M,tolerance){
  const e=eigen2(M)
  if(e.complex)return {type:Math.abs(e.real)<=tolerance?'center':e.real>0?'repelling-focus':'attracting-focus',eigen:e}
  const signs=e.values.map(x=>Math.abs(x)<=tolerance?0:Math.sign(x))
  const type=signs.includes(0)?'degenerate':signs[0]>0?'repeller':signs[1]<0?'attractor':'saddle'
  return {type,eigen:e,signs}
}

// Dormand–Prince 5(4) coefficients.
const DP={c:[0,1/5,3/10,4/5,8/9,1,1],
  a:[[],[1/5],[3/40,9/40],[44/45,-56/15,32/9],[19372/6561,-25360/2187,64448/6561,-212/729],
    [9017/3168,-355/33,46732/5247,49/176,-5103/18656],[35/384,0,500/1113,125/192,-2187/6784,11/84]],
  b:[35/384,0,500/1113,125/192,-2187/6784,11/84,0],
  e:[71/57600,0,-71/16695,71/1920,-17253/339200,22/525,-1/40]}
function dormandPrince(field,U,h){
  const k=[]
  for(let i=0;i<7;i++){
    let x=U[0],y=U[1]
    for(let j=0;j<i;j++){x+=h*DP.a[i][j]*k[j][0];y+=h*DP.a[i][j]*k[j][1]}
    k.push(field([x,y]))
  }
  let x=U[0],y=U[1],ex=0,ey=0
  for(let i=0;i<7;i++){x+=h*DP.b[i]*k[i][0];y+=h*DP.b[i]*k[i][1];ex+=h*DP.e[i]*k[i][0];ey+=h*DP.e[i]*k[i][1]}
  return {next:[x,y],error:Math.hypot(ex,ey)}
}

/**
 * Follows an orbit from start in the given time direction (+1 forward, −1 backward)
 * and reports the closest approach to target. Adaptive Dormand–Prince steps keep
 * the local error below tolerance·scale and the arc per step below 1% of scale,
 * so slow passages near equilibria take few steps.
 */
// Near a saddle-node target the approach is algebraic. Once the orbit is close,
// almost on the center line (transverse direction contracting in this time
// direction) and its center component moves toward the target, the center
// manifold theorem gives arrival without integrating the slow tail.
function centerManifoldArrival(field,U,target,direction,center,scale){
  if(!center)return false
  const w=minus(U,target),distance=norm(w)
  if(distance>5e-2*scale)return false
  const [vc,vt]=[center.vector,center.transverse]
  const det=vc[0]*vt[1]-vc[1]*vt[0]
  if(Math.abs(det)<1e-8)return false
  const coordinates=x=>[(x[0]*vt[1]-x[1]*vt[0])/det,(vc[0]*x[1]-vc[1]*x[0])/det]
  const [wc,wt]=coordinates(w),[gc]=coordinates(field(U))
  return direction*center.transverseRate<0&&Math.abs(wt)<=.1*Math.abs(wc)&&direction*gc*Math.sign(wc)<0
}

// Linearly implicit Rosenbrock ROS2 (γ=1+1/√2) with an embedded first-order
// solution: stable for the stiff profiles of strongly separated eigenvalues.
const ROS_GAMMA=1+1/Math.SQRT2
function rosenbrock(field,jacobianOf,U,h){
  const J=jacobianOf(U),a=1-ROS_GAMMA*h*J[0][0],b=-ROS_GAMMA*h*J[0][1],c=-ROS_GAMMA*h*J[1][0],d=1-ROS_GAMMA*h*J[1][1]
  const det=a*d-b*c
  if(!(Math.abs(det)>1e-300))return {next:[NaN,NaN],error:NaN}
  const solve=r=>[(d*r[0]-b*r[1])/det,(a*r[1]-c*r[0])/det]
  const k1=solve(field(U))
  const g=field([U[0]+h*k1[0],U[1]+h*k1[1]])
  const k2=solve([g[0]-2*k1[0],g[1]-2*k1[1]])
  return {next:[U[0]+h*(1.5*k1[0]+.5*k2[0]),U[1]+h*(1.5*k1[1]+.5*k2[1])],error:Math.abs(h)/2*Math.hypot(k1[0]+k2[0],k1[1]+k2[1])}
}

export function followOrbit(field,start,target,direction,{scale,arrival,maxSteps=60000,escape=20,tolerance=1e-9,center=null,jacobianOf=null,stop=null}={}){
  const stiff=Boolean(jacobianOf)
  const order=stiff?.5:.2
  let U=[...start],closest=norm(minus(U,target)),path=[U],length=0,time=0
  const g0=norm(field(U))
  let h=g0>0?1e-3*scale/g0:1
  const arc=1e-2*scale
  for(let step=0;step<maxSteps;step++){
    const speed=norm(field(U))
    if(!Number.isFinite(speed))return {status:'diverged',closest,path,length}
    if(speed<1e-15*scale)return {status:'stalled',closest,path,length,end:U}
    h=Math.min(h,arc/speed)
    const {next,error}=stiff?rosenbrock(field,jacobianOf,U,direction*h):dormandPrince(field,U,direction*h)
    if(!next.every(Number.isFinite)||!Number.isFinite(error)){h/=4;if(h<1e-14)return {status:'diverged',closest,path,length};continue}
    const allowed=tolerance*scale
    if(error>allowed){h*=Math.max(.1,.9*(allowed/error)**order);continue}
    length+=norm(minus(next,U))
    time+=h
    const previous=U
    U=next
    path.push(U)
    // Optional early stop, e.g. at the first crossing of a section.
    if(stop?.(previous,U))return {status:'stopped',closest,path,length,end:U,time}
    h*=Math.min(5,.9*(allowed/Math.max(error,1e-300))**order)
    const distance=norm(minus(U,target))
    closest=Math.min(closest,distance)
    if(distance<=arrival)return {status:'arrived',closest,path,length,end:U,time}
    if(step%20===0&&centerManifoldArrival(field,U,target,direction,center,scale))
      return {status:'arrived',closest,path:[...path,target],length,end:U,time,centerManifold:true}
    if(distance>escape*scale)return {status:'escaped',closest,path,length,end:U,time}
    if(length>50*scale)return {status:'too-long',closest,path,length,end:U,time}
    if(time>1e8)return {status:'time-limit',closest,path,length,end:U,time}
  }
  return {status:'step-limit',closest,path,length,end:U}
}

// A focus has the stability of the node with the same sign of real part:
// both directions leave a repelling focus, both enter an attracting one.
const nodeLike=type=>type==='repelling-focus'?'repeller':type==='attracting-focus'?'attractor':type
const shockKind=(from,to)=>{
  const key=nodeLike(from)+'→'+nodeLike(to)
  return {'repeller→saddle':'lax-1','saddle→attractor':'lax-2','saddle→saddle':'undercompressive',
    'repeller→attractor':'overcompressive'}[key]??(from==='degenerate'||to==='degenerate'?'sonic':'no-profile-possible')
}

/**
 * Sonic jumps (one endpoint a saddle-node) are decided through their non-degenerate
 * neighbours on the same Hugoniot branch. The sonic endpoint stays fixed; with
 * σ′ = σ ∓ ε the other endpoint moves to the nearby equilibrium (Newton), and ε is
 * halved until it moves by at most 5% of the jump (the other endpoint may itself be
 * nearly degenerate). The sonic jump has a profile when a neighbour on either side
 * has one: it is their limit. ε is halved far enough for very weak jumps, whose
 * other endpoint moves by ~ε/|λ − σ| with λ − σ small.
 */
function sonicByNeighbours(from,to,speed,p,{B,arrivalFraction,directions,left,right}){
  const sonicLeft=left.type==='degenerate'
  const base=sonicLeft?from:to,moving=sonicLeft?to:from
  const jump=Math.hypot(to[0]-from[0],to[1]-from[1])
  const equilibrium=shifted=>{
    // Equilibria of F(U) − F(base) − σ′(U − base) are the states joined to base at σ′.
    const {field,derivative}=profileField(base,shifted,p,B)
    let U=[...moving]
    for(let k=0;k<40;k++){
      const g=field(U),M=derivative(U),det=M[0][0]*M[1][1]-M[0][1]*M[1][0]
      if(!(Math.abs(det)>1e-300))return null
      const d=[(M[1][1]*g[0]-M[0][1]*g[1])/det,(M[0][0]*g[1]-M[1][0]*g[0])/det]
      U=[U[0]-d[0],U[1]-d[1]]
      if(!U.every(Number.isFinite))return null
      if(Math.hypot(...d)<=1e-14*(1+Math.hypot(...U)))return U
    }
    return null
  }
  const sonic=sonicLeft?left:right
  const values=sonic.eigen.complex?[1]:sonic.eigen.values.map(Math.abs)
  const neighbours=[]
  for(const sign of [-1,1]){
    let epsilon=1e-3*Math.max(1e-6,...values),U=null
    for(let k=0;k<30;k++,epsilon/=2){
      const candidate=equilibrium(speed+sign*epsilon)
      if(candidate&&Math.hypot(candidate[0]-moving[0],candidate[1]-moving[1])<=.05*jump){U=candidate;break}
    }
    if(!U)continue
    const shifted=speed+sign*epsilon
    const [a,b]=sonicLeft?[from,U]:[U,to]
    const profile=viscousProfile(a,b,shifted,p,{B,arrivalFraction,directions,neighbours:false})
    neighbours.push({speed:shifted,from:a,to:b,status:profile.status,kind:profile.kind,relativeMiss:profile.relativeMiss,path:profile.path})
    if(profile.status==='connected'&&profile.kind!=='sonic')return {connected:true,neighbours,path:profile.path}
  }
  return {connected:false,neighbours}
}

/**
 * Existence of a viscous profile for the jump from → to with speed σ.
 * Integrates one-dimensional invariant manifolds where they exist; for a
 * repeller → attractor pair it fans out of the repeller.
 */
export function viscousProfile(from,to,speed,p,{B=identityViscosity,arrivalFraction=2e-3,directions=24,neighbours=true}={}){
  const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
  if(!valid(from)||!valid(to)||!Number.isFinite(speed))return {status:'invalid'}
  const scale=norm(minus(to,from))
  if(!(scale>0))return {status:'invalid'}
  const {field,derivative}=profileField(from,speed,p,B)
  // Rankine–Hugoniot, without the factor B⁻¹ of the field.
  const residual=norm(apply(B,field(to)))
  const fluxScale=1+norm(flux(to,p))+norm(flux(from,p))+Math.abs(speed)*scale
  if(residual>1e-7*fluxScale)return {status:'not-an-equilibrium',residual}
  const Mfrom=derivative(from),Mto=derivative(to)
  const tolerance=1e-9*(1+Math.max(...[...Mfrom,...Mto].flat().map(Math.abs)))
  const left=equilibriumType(Mfrom,tolerance),right=equilibriumType(Mto,tolerance)
  const kind=shockKind(left.type,right.type)
  const base={kind,leftType:left.type,rightType:right.type,B,sonicTolerance:left.type==='degenerate'||right.type==='degenerate'}
  if(neighbours&&kind==='sonic'){
    const decided=sonicByNeighbours(from,to,speed,p,{B,arrivalFraction,directions,left,right})
    const misses=decided.neighbours.map(q=>q.relativeMiss).filter(Number.isFinite)
    return {...base,status:decided.connected?'connected':decided.neighbours.length?'no-connection':'inconclusive',
      relativeMiss:decided.connected?0:misses.length?Math.min(...misses):null,orbitStatus:'sonic-neighbours',
      neighbours:decided.neighbours.map(({path:_,...q})=>q),path:decided.path??decided.neighbours[0]?.path??[]}
  }
  const arrival=arrivalFraction*scale,offset=1e-4*scale
  // Degenerate or nearly degenerate targets (one eigenvalue at most 1% of the other):
  // the slow direction behaves as a center line on the scale of the integration.
  const centerOf=t=>{
    if(t.eigen.complex)return null
    const [x,y]=t.eigen.values.map(Math.abs)
    if(!(t.type==='degenerate'||Math.min(x,y)<=1e-2*Math.max(x,y)))return null
    const k=x<=y?0:1
    return {vector:t.eigen.vectors[k],transverse:t.eigen.vectors[1-k],transverseRate:t.eigen.values[1-k]}
  }
  // A saddle-node is structurally unstable: an error δ in the displayed sonic state
  // moves the passage by O(√δ). Degenerate targets therefore use a wider arrival radius.
  const arrivalAt=t=>t.type==='degenerate'?Math.max(arrival,2e-2*scale):arrival
  const options={scale}
  // Leaving along a very slow eigen-direction takes ~log(1/offset)/|μ|; start further
  // out when |μ| is under 1% of the stiff eigenvalue (the manifold error is O(offset²)).
  const departureOffset=(origin,v)=>{
    const t=origin===from?left:right
    if(t.eigen.complex)return offset
    const k=t.eigen.vectors.findIndex(w=>Math.abs(w[0]*v[0]+w[1]*v[1])>1-1e-9)
    const [x,y]=t.eigen.values.map(Math.abs)
    return k>=0&&Math.abs(t.eigen.values[k])<=1e-2*Math.max(x,y)?1e-2*scale:offset
  }
  const tryDirections=(origin,vectors,target,direction)=>{
    let best=null
    for(const v of vectors)for(const sign of [1,-1]){
      const step=departureOffset(origin,v)
      const start=[origin[0]+sign*step*v[0],origin[1]+sign*step*v[1]]
      const targetType=direction>0?right:left
      const settings={...options,arrival:arrivalAt(targetType),center:centerOf(targetType)}
      let orbit=followOrbit(field,start,target,direction,settings)
      if(orbit.status==='step-limit')orbit=followOrbit(field,start,target,direction,{...settings,jacobianOf:derivative,tolerance:1e-7})
      if(!best||orbit.closest<best.closest)best=orbit
      if(orbit.status==='arrived')return {...orbit,path:direction>0?orbit.path:[...orbit.path].reverse()}
    }
    return best&&{...best,path:direction>0?best.path:[...best.path].reverse()}
  }
  const real=t=>!t.eigen.complex
  const stableAt=t=>real(t)?t.eigen.vectors.filter((_,i)=>t.signs[i]<=0):[]
  const unstableAt=t=>real(t)?t.eigen.vectors.filter((_,i)=>t.signs[i]>=0):[]
  if(['attractor','attracting-focus'].includes(left.type)||['repeller','repelling-focus'].includes(right.type))
    return {...base,status:'no-profile',reason:'endpoint-types'}
  let orbit
  if(real(right)&&right.type!=='attractor'&&stableAt(right).length===1){
    // Backward along the single stable (or center) direction of U₊.
    orbit=tryDirections(to,stableAt(right),from,-1)
  }else if(real(left)&&left.type!=='repeller'&&unstableAt(left).length===1){
    orbit=tryDirections(from,unstableAt(left),to,1)
  }else{
    const fan=Array.from({length:directions},(_,k)=>[Math.cos(2*Math.PI*k/directions),Math.sin(2*Math.PI*k/directions)])
    orbit=tryDirections(from,fan,to,1)
  }
  const connected=orbit?.status==='arrived'
  return {...base,status:connected?'connected':'no-connection',missDistance:connected?0:orbit?.closest??null,
    relativeMiss:connected?0:(orbit?.closest??Infinity)/scale,orbitStatus:orbit?.status,path:orbit?.path??[],arrival}
}
