import {flux,jacobian} from '../flux/quadraticFlux.js'

/**
 * Reference Riemann solution by a conservative finite-volume scheme.
 *
 * Second-order MUSCL reconstruction (minmod on the conserved variables),
 * local Lax-Friedrichs (Rusanov) interface flux and SSP-RK2 in time, run to
 * t=1 so that the cell centres are the self-similar coordinate xi=x/t.
 *
 * This is an independent check, not a certificate: the profile is the
 * limit of a numerically viscous scheme, so it selects the vanishing-viscosity
 * solution of this scheme's viscosity. Every quantity it reports is sampled.
 */

const finite=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)

/** Ordered characteristic speeds, or null where the Jacobian is not real-diagonalizable. */
export function characteristicSpeeds(U,p){
  const [[a,b],[c,d]]=jacobian(U,p)
  const disc=(a-d)**2+4*b*c
  if(!(disc>=0))return null
  const root=Math.sqrt(disc),trace=a+d
  return [(trace-root)/2,(trace+root)/2]
}

// Spectral radius bound, valid even where the eigenvalues are complex.
function speedBound(U,p){
  const [[a,b],[c,d]]=jacobian(U,p)
  const disc=(a-d)**2+4*b*c
  return Math.abs(a+d)/2+Math.sqrt(Math.abs(disc))/2
}

const minmod=(x,y)=>x*y<=0?0:Math.sign(x)*Math.min(Math.abs(x),Math.abs(y))

export function domainHalfWidth(left,right,p){
  const lo=[Math.min(left[0],right[0]),Math.min(left[1],right[1])]
  const hi=[Math.max(left[0],right[0]),Math.max(left[1],right[1])]
  const pad=[0,1].map(i=>Math.max(.5*(hi[i]-lo[i]),1e-3))
  let speed=0
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
    const U=[lo[0]-pad[0]+(hi[0]-lo[0]+2*pad[0])*i/8,lo[1]-pad[1]+(hi[1]-lo[1]+2*pad[1])*j/8]
    speed=Math.max(speed,speedBound(U,p))
  }
  return 1.2*speed+.1
}

function evolve(left,right,p,cells,halfWidth,cfl){
  const dx=2*halfWidth/cells
  const xi=Array.from({length:cells},(_,i)=>-halfWidth+(i+.5)*dx)
  let u=new Float64Array(cells),v=new Float64Array(cells)
  for(let i=0;i<cells;i++)[u[i],v[i]]=xi[i]<0?left:right
  const fu=new Float64Array(cells+1),fv=new Float64Array(cells+1)
  const residual=(u,v)=>{
    let maxSpeed=0
    for(let k=0;k<=cells;k++){
      // Interface k sits between cells k-1 and k; ghost cells copy the boundary.
      const iL=Math.max(k-1,0),iR=Math.min(k,cells-1)
      const slope=(w,i)=>i<=0||i>=cells-1?0:minmod(w[i]-w[i-1],w[i+1]-w[i])
      const UL=[u[iL]+.5*slope(u,iL),v[iL]+.5*slope(v,iL)]
      const UR=[u[iR]-.5*slope(u,iR),v[iR]-.5*slope(v,iR)]
      const FL=flux(UL,p),FR=flux(UR,p)
      const a=Math.max(speedBound(UL,p),speedBound(UR,p))
      maxSpeed=Math.max(maxSpeed,a)
      fu[k]=.5*(FL[0]+FR[0])-.5*a*(UR[0]-UL[0])
      fv[k]=.5*(FL[1]+FR[1])-.5*a*(UR[1]-UL[1])
    }
    const ru=new Float64Array(cells),rv=new Float64Array(cells)
    for(let i=0;i<cells;i++){ru[i]=-(fu[i+1]-fu[i])/dx;rv[i]=-(fv[i+1]-fv[i])/dx}
    return {ru,rv,maxSpeed}
  }
  let t=0,steps=0
  while(t<1-1e-14){
    const first=residual(u,v)
    if(!Number.isFinite(first.maxSpeed))return {status:'numerical-failure',reason:'non-finite state'}
    const dt=Math.min(cfl*dx/Math.max(first.maxSpeed,1e-12),1-t)
    const u1=u.map((x,i)=>x+dt*first.ru[i]),v1=v.map((x,i)=>x+dt*first.rv[i])
    const second=residual(u1,v1)
    u=u.map((x,i)=>.5*x+.5*(u1[i]+dt*second.ru[i]))
    v=v.map((x,i)=>.5*x+.5*(v1[i]+dt*second.rv[i]))
    t+=dt
    if(++steps>200000)return {status:'numerical-failure',reason:'step limit'}
  }
  return {status:'computed',xi,u:[...u],v:[...v],dx,steps}
}

/**
 * Evolve the Riemann data until t=1. The domain is widened until the
 * boundary cells still hold the data, so no wave has left the window.
 */
export function finiteVolumeRiemann(left,right,p,{cells=1600,cfl=.4}={}){
  if(!finite(left)||!finite(right))return {status:'invalid-input'}
  let halfWidth=domainHalfWidth(left,right,p)
  const scale=Math.max(Math.hypot(right[0]-left[0],right[1]-left[1]),1e-12)
  for(let attempt=0;attempt<4;attempt++){
    const result=evolve(left,right,p,cells,halfWidth,cfl)
    if(result.status!=='computed')return result
    const edge=Math.max(Math.hypot(result.u[0]-left[0],result.v[0]-left[1]),
      Math.hypot(result.u.at(-1)-right[0],result.v.at(-1)-right[1]))
    if(edge<=1e-6*scale)return {...result,halfWidth,left,right}
    halfWidth*=2
  }
  return {status:'domain-exceeded',reason:'waves reached the window boundary'}
}

/**
 * Read the wave structure off a computed profile.
 * Constant states are runs of cells with negligible variation; everything
 * between two constant states is one wave group. Inside a group a cell is a
 * fan cell when a characteristic speed matches xi there (lambda_k(U(xi))=xi),
 * otherwise it belongs to a jump. A group with only jump cells is a shock
 * (or a contact when both sides travel at the jump speed), only fan cells a
 * rarefaction, and both a composite wave.
 *
 * A wave sits where xi equals its own speed. A group away from its speed is a ripple of
 * a viscous profile at the foot of a wave of its own family: the state between them is an
 * extremum, not a constant state, and the two are read as one group.
 */
export function waveStructure(profile,p,{plateauTolerance=1e-4,fanTolerance=null,compositeShare=.15}={}){
  if(profile?.status!=='computed')return {status:profile?.status??'invalid-input',waves:[],states:[]}
  const {xi,u,v,dx,left,right}=profile,n=xi.length
  const scale=Math.max(Math.hypot(right[0]-left[0],right[1]-left[1]),1e-12)
  const step=i=>Math.hypot(u[i+1]-u[i],v[i+1]-v[i])/scale
  // A cell is flat when its neighbourhood barely moves.
  const flat=Array.from({length:n},(_,i)=>{
    for(let j=Math.max(i-3,0);j<Math.min(i+3,n-1);j++)if(step(j)>plateauTolerance)return false
    return true
  })
  const plateaus=[]
  for(let i=0;i<n;){
    if(!flat[i]){i++;continue}
    let j=i;while(j+1<n&&flat[j+1])j++
    if(j-i>=4||i===0||j===n-1)plateaus.push([i,j])
    i=j+1
  }
  const stateAt=([i,j])=>{const k=Math.floor((i+j)/2);return [u[k],v[k]]}
  const speedBetween=(before,after)=>Math.abs(after[0]-before[0])>=Math.abs(after[1]-before[1])?
    (flux(after,p)[0]-flux(before,p)[0])/(after[0]-before[0]):
    (flux(after,p)[1]-flux(before,p)[1])/(after[1]-before[1])
  // Family: the characteristic field whose speeds bracket or sit nearest the group.
  const familyOf=(before,after,centre)=>{
    const speedsBefore=characteristicSpeeds(before,p),speedsAfter=characteristicSpeeds(after,p)
    const distance=k=>{
      const values=[speedsBefore?.[k],speedsAfter?.[k]].filter(Number.isFinite)
      if(!values.length)return Infinity
      const lo=Math.min(...values),hi=Math.max(...values)
      return centre<lo?lo-centre:centre>hi?centre-hi:0
    }
    return distance(0)<=distance(1)?0:1
  }
  // Merge each misplaced group with the nearer neighbour of its family.
  const group=w=>{
    const low=xi[plateaus[w][1]],high=xi[plateaus[w+1][0]],before=stateAt(plateaus[w]),after=stateAt(plateaus[w+1])
    return {low,high,speed:speedBetween(before,after),family:familyOf(before,after,.5*(low+high))}
  }
  for(let w=0;w+1<plateaus.length;){
    const {low,high,speed,family}=group(w),margin=.5*(high-low)+2*dx
    const gapBefore=w>0&&group(w-1).family===family?low-group(w-1).high:Infinity
    const gapAfter=w+2<plateaus.length&&group(w+1).family===family?group(w+1).low-high:Infinity
    const misplaced=speed<low-margin||speed>high+margin
    if(!misplaced||Math.min(gapBefore,gapAfter)===Infinity){w++;continue}
    plateaus.splice(gapAfter<=gapBefore?w+1:w,1)
    w=0
  }
  const states=plateaus.map(stateAt)
  const tolerance=fanTolerance??6*dx
  const waves=[]
  for(let w=0;w+1<plateaus.length;w++){
    const from=plateaus[w][1]+1,to=plateaus[w+1][0]-1
    if(to<from)continue
    const before=states[w],after=states[w+1]
    const jumpSpeed=speedBetween(before,after)
    const speedsBefore=characteristicSpeeds(before,p),speedsAfter=characteristicSpeeds(after,p)
    const family=familyOf(before,after,.5*(xi[from]+xi[to]))
    // Weigh cells by the variation they carry: the rounded corners of a
    // captured fan and the diffusive tails of a shock hold little of it.
    const lambda=i=>characteristicSpeeds([u[i],v[i]],p)?.[family]??NaN
    const cells=[]
    for(let i=from;i<=to;i++){
      const variation=.5*(step(Math.max(i-1,0))+step(Math.min(i,n-2)))
      // In a fan lambda_k = xi, so lambda_k grows by one cell width per cell
      // (two over this central difference); a contact keeps it constant.
      // Inside a captured Lax shock lambda_k also crosses xi, but falls steeply.
      const growth=lambda(Math.min(i+1,n-1))-lambda(Math.max(i-1,0))
      cells.push({variation,fan:Math.abs(lambda(i)-xi[i])<=tolerance&&growth>=.5*dx&&growth<=6*dx})
    }
    // The rounded corners of a captured fan are smoother than the fan itself;
    // only cells steeper than the fan count as a jump.
    const fanSteps=cells.filter(c=>c.fan).map(c=>c.variation).sort((a,b)=>a-b)
    const typicalFanStep=fanSteps.length?fanSteps[Math.floor(fanSteps.length/2)]:0
    let fanVariation=0,jumpVariation=0
    for(const c of cells){
      if(c.fan)fanVariation+=c.variation
      else if(!fanSteps.length||c.variation>2*typicalFanStep)jumpVariation+=c.variation
    }
    const total=fanVariation+jumpVariation||1
    const fanShare=fanVariation/total
    const width=xi[to]-xi[from]
    // A weak shock also travels close to both characteristic speeds, so a
    // contact needs them to agree well beyond the grid resolution.
    const contactTolerance=1e-5*(1+Math.abs(jumpSpeed))
    const contact=fanShare<compositeShare&&speedsBefore&&speedsAfter&&
      Math.abs(speedsBefore[family]-jumpSpeed)<=contactTolerance&&Math.abs(speedsAfter[family]-jumpSpeed)<=contactTolerance
    // A fan narrower than the numerical smearing looks like a jump; it is
    // recognised by its expansive end states, lambda_k(before) < lambda_k(after).
    const expansive=speedsBefore&&speedsAfter&&speedsAfter[family]-speedsBefore[family]>1e-6*(1+Math.abs(jumpSpeed))
    const type=fanShare>=1-compositeShare||fanShare<compositeShare&&!contact&&expansive?'rarefaction':
      fanShare>=compositeShare?'composite':contact?'contact':'shock'
    // Lax inequalities for the captured shock, read on the sampled end states:
    // a family-k shock is compressive in field k and travels between the
    // speeds of the other field. Anything else is a non-classical jump.
    let lax=null
    if(type==='shock'&&speedsBefore&&speedsAfter){
      const slack=1e-3*(1+Math.abs(jumpSpeed))
      const compressive=speedsBefore[family]>=jumpSpeed-slack&&jumpSpeed+slack>=speedsAfter[family]
      const separated=family===0?jumpSpeed<=speedsBefore[1]+slack&&jumpSpeed<=speedsAfter[1]+slack:
        jumpSpeed+slack>=speedsBefore[0]&&jumpSpeed+slack>=speedsAfter[0]
      lax=compressive&&separated?'lax':'non-lax'
    }
    waves.push({type,letter:{composite:'K',rarefaction:'R',contact:'C',shock:'S'}[type],family:family===0?'slow':'fast',
      from:before,to:after,speedRange:[xi[from],xi[to]],width,jumpSpeed:type==='rarefaction'?null:jumpSpeed,fanShare,lax})
  }
  // Hyperbolic data can still produce a profile that enters the region with
  // complex characteristic speeds; the wave letters do not apply there.
  const nonHyperbolic=xi.filter((_,i)=>!characteristicSpeeds([u[i],v[i]],p))
  const hyperbolicityLoss=nonHyperbolic.length?{cells:nonHyperbolic.length,xiRange:[nonHyperbolic[0],nonHyperbolic.at(-1)]}:null
  return {status:'computed',pattern:waves.map(w=>w.letter).join(''),waves,states,hyperbolicityLoss}
}

/** Profile and structure at two resolutions, with the change between them. */
export function referenceRiemannSolution(left,right,p,{cells=1600}={}){
  const coarse=finiteVolumeRiemann(left,right,p,{cells:cells/2})
  const fine=finiteVolumeRiemann(left,right,p,{cells})
  if(fine.status!=='computed')return {status:fine.status,reason:fine.reason}
  const structure=waveStructure(fine,p),coarseStructure=waveStructure(coarse,p)
  const scale=Math.max(Math.hypot(right[0]-left[0],right[1]-left[1]),1e-12)
  const stateChange=structure.states.length===coarseStructure.states.length?
    Math.max(0,...structure.states.map((U,i)=>Math.hypot(U[0]-coarseStructure.states[i][0],U[1]-coarseStructure.states[i][1])/scale)):null
  return {status:'computed',profile:fine,...structure,
    resolution:{cells,patternStable:structure.pattern===coarseStructure.pattern,coarsePattern:coarseStructure.pattern,stateChange}}
}
