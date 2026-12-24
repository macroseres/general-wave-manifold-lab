import {domainHalfWidth,waveStructure} from './finiteVolumeReference.js'

/**
 * Viscous regularization of the Riemann problem with identity viscosity:
 *
 *   U_t + F(U)_x = eps U_xx,   U(x,0) = U_L (x<0), U_R (x>0).
 *
 * This is the physical model behind the viscous-profile admissibility
 * criterion with B = I. A shock is admissible there exactly when it has a
 * travelling wave of this equation, so the profile at small eps is the
 * physical adjudication of that selection.
 *
 * Discretization: conservative central flux plus the physical diffusion
 * flux, eps (U_{i+1}-U_i)/dx, and Heun (SSP-RK2) in time. The grid resolves
 * the viscous layers: the cell Peclet number a dx/eps is kept at or below
 * one, so the central scheme adds no numerical viscosity of its own and the
 * limit is the one of B = I, not the one of the scheme. The run stops at
 * t=1, where the cell centres are xi=x/t and the profile is the
 * self-similar solution smeared over layers of width O(eps).
 *
 * Every number reported is sampled; the profile is evidence, not a
 * certificate.
 */

const finite=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)

function evolve(left,right,p,{halfWidth,epsilon,cells,speed,cfl,onProgress,shouldStop}){
  const dx=2*halfWidth/cells
  const xi=new Float64Array(cells)
  for(let i=0;i<cells;i++)xi[i]=-halfWidth+(i+.5)*dx
  let u=new Float64Array(cells),v=new Float64Array(cells)
  for(let i=0;i<cells;i++){const U=xi[i]<0?left:right;u[i]=U[0];v[i]=U[1]}
  const {a20,a11,a02,a10,a01,b20,b11,b02,b10,b01}=p
  const Fu=(x,y)=>a20*x*x+a11*x*y+a02*y*y+a10*x+a01*y
  const Fv=(x,y)=>b20*x*x+b11*x*y+b02*y*y+b10*x+b01*y
  const gu=new Float64Array(cells+1),gv=new Float64Array(cells+1)
  const ru=new Float64Array(cells),rv=new Float64Array(cells)
  const u1=new Float64Array(cells),v1=new Float64Array(cells)
  const FLu=Fu(left[0],left[1]),FLv=Fv(left[0],left[1]),FRu=Fu(right[0],right[1]),FRv=Fv(right[0],right[1])
  const fu=new Float64Array(cells),fv=new Float64Array(cells)
  const nu=epsilon/dx
  // Ghost cells hold the Riemann data, so the boundary fluxes are F(U_L), F(U_R)
  // plus diffusion towards the data.
  const residual=(u,v)=>{
    for(let i=0;i<cells;i++){fu[i]=Fu(u[i],v[i]);fv[i]=Fv(u[i],v[i])}
    gu[0]=.5*(FLu+fu[0])-nu*(u[0]-left[0])
    gv[0]=.5*(FLv+fv[0])-nu*(v[0]-left[1])
    for(let k=1;k<cells;k++){
      gu[k]=.5*(fu[k-1]+fu[k])-nu*(u[k]-u[k-1])
      gv[k]=.5*(fv[k-1]+fv[k])-nu*(v[k]-v[k-1])
    }
    gu[cells]=.5*(fu[cells-1]+FRu)-nu*(right[0]-u[cells-1])
    gv[cells]=.5*(fv[cells-1]+FRv)-nu*(right[1]-v[cells-1])
    for(let i=0;i<cells;i++){ru[i]=-(gu[i+1]-gu[i])/dx;rv[i]=-(gv[i+1]-gv[i])/dx}
  }
  const dt0=Math.min(cfl*dx/Math.max(speed,1e-12),.4*dx*dx/epsilon)
  const totalSteps=Math.ceil(1/dt0),dt=1/totalSteps
  const report=Math.max(1,Math.floor(totalSteps/50))
  const bound=1e6*(1+Math.hypot(...left)+Math.hypot(...right))
  // Cells whose Jacobian has complex eigenvalues. There U_t+F(U)_x=eps U_xx
  // amplifies wavenumbers near |Im lambda|/(2 eps) at rate (Im lambda)^2/(4 eps):
  // the B = I problem has no vanishing-viscosity limit through that region.
  let ellipticCells=0
  const scan=()=>{
    let elliptic=0
    for(let i=0;i<cells;i++){
      const x=u[i],y=v[i]
      if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)+Math.abs(y)>bound)return -1
      const a=2*a20*x+a11*y+a10,b=a11*x+2*a02*y+a01,c=2*b20*x+b11*y+b10,d=b11*x+2*b02*y+b01
      if((a-d)**2+4*b*c<0)elliptic++
    }
    ellipticCells=Math.max(ellipticCells,elliptic)
    return elliptic
  }
  const failure=()=>({status:'numerical-failure',reason:ellipticCells?'elliptic-instability':'non-finite state',ellipticCells})
  for(let step=0;step<totalSteps;step++){
    residual(u,v)
    for(let i=0;i<cells;i++){u1[i]=u[i]+dt*ru[i];v1[i]=v[i]+dt*rv[i]}
    residual(u1,v1)
    for(let i=0;i<cells;i++){u[i]=.5*(u[i]+u1[i]+dt*ru[i]);v[i]=.5*(v[i]+v1[i]+dt*rv[i])}
    if(step%report===0){
      if(scan()<0)return failure()
      onProgress?.((step+1)/totalSteps)
      if(shouldStop?.())return {status:'cancelled'}
    }
  }
  if(scan()<0)return failure()
  return {status:'computed',xi:[...xi],u:[...u],v:[...v],dx,steps:totalSteps,ellipticCells}
}

/** Default viscosity: a small fraction of the self-similar window. */
export function defaultViscosity(left,right,p){
  return 1e-3*domainHalfWidth(left,right,p)
}

/**
 * Evolve the viscous Riemann problem until t=1.
 * The window is widened while the boundary cells no longer hold the data.
 * `maxCells` caps the cost; when the cap forces a Peclet number above one the
 * result says so, because the central scheme may then oscillate.
 */
export function viscousRiemann(left,right,p,{epsilon=null,peclet=1,maxCells=24000,cfl=.4,onProgress,shouldStop}={}){
  if(!finite(left)||!finite(right))return {status:'invalid-input'}
  let halfWidth=domainHalfWidth(left,right,p)
  const eps=epsilon??defaultViscosity(left,right,p)
  if(!(eps>0))return {status:'invalid-input',reason:'viscosity must be positive'}
  const scale=Math.max(Math.hypot(right[0]-left[0],right[1]-left[1]),1e-12)
  for(let attempt=0;attempt<3;attempt++){
    // domainHalfWidth is 1.2 times the speed bound on the data box, plus 0.1.
    const speed=Math.max((halfWidth-.1)/1.2,1e-6)
    const wanted=Math.ceil(2*halfWidth*speed/(peclet*eps))
    const cells=Math.max(200,Math.min(maxCells,wanted))
    const dx=2*halfWidth/cells
    const result=evolve(left,right,p,{halfWidth,epsilon:eps,cells,speed,cfl,onProgress,shouldStop})
    if(result.status!=='computed')return result
    const edge=Math.max(Math.hypot(result.u[0]-left[0],result.v[0]-left[1]),
      Math.hypot(result.u.at(-1)-right[0],result.v.at(-1)-right[1]))
    if(edge<=1e-4*scale)return {...result,halfWidth,left,right,epsilon:eps,cellPeclet:speed*dx/eps,resolved:speed*dx/eps<=2}
    halfWidth*=1.5
  }
  return {status:'domain-exceeded',reason:'waves reached the window boundary'}
}

/**
 * Viscous profile and the wave structure read off it. A plateau is where the
 * state would change by less than PLATEAU_CHANGE of the jump across half the window.
 * The limit is not one per cell, because on these fine grids a whole fan moves little
 * in each cell, nor one per unit of xi, because the speeds scale with the flux.
 */
const PLATEAU_CHANGE=.16

export function viscousReferenceSolution(left,right,p,options={}){
  const profile=viscousRiemann(left,right,p,options)
  if(profile.status!=='computed')return {status:profile.status,reason:profile.reason,ellipticCells:profile.ellipticCells??0}
  const structure=waveStructure(profile,p,{plateauTolerance:PLATEAU_CHANGE*profile.dx/profile.halfWidth})
  return {status:'computed',profile,...structure,epsilon:profile.epsilon,resolved:profile.resolved}
}
