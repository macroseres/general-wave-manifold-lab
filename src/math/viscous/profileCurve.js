const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

/**
 * The profile U(ζ) along an orbit of U' = G(U), as samples {zeta, state}. The orbit
 * is a list of states in the sense of the flow, from U₋ to U₊.
 *
 * On a step of length d the speed |G| is taken linear in the arc, so the step lasts
 * d·ln(g₁/g₀)/(g₁−g₀): exact for the exponential tails at both ends, where |G|
 * is proportional to the distance to the equilibrium. The translation of ζ is free;
 * ζ = 0 is where the state is halfway along the jump U₊ − U₋. States closer than
 * `tail` (a fraction of the jump) to an end are left out: they would only stretch
 * the axis, and a sonic end is approached so slowly that its tail has no scale.
 */
export function profileCurve(orbit,field,{tail=.01}={}){
  if(!Array.isArray(orbit)||orbit.length<4)return null
  const from=orbit[0],to=orbit.at(-1),jump=distance(from,to)
  if(!(jump>0))return null
  let first=1,last=orbit.length-2
  while(first<last&&distance(orbit[first],from)<tail*jump)first++
  while(last>first&&distance(orbit[last],to)<tail*jump)last--
  if(last-first<2)return null
  const states=orbit.slice(first,last+1),speeds=states.map(U=>Math.hypot(...field(U)))
  if(!speeds.every(g=>g>0&&Number.isFinite(g)))return null
  const zeta=[0]
  for(let i=1;i<states.length;i++){
    const a=speeds[i-1],b=speeds[i],ratio=(b-a)/a
    // Series of ln(1+r)/r for nearly equal speeds.
    const mean=Math.abs(ratio)<1e-4?a*(1+ratio/2):(b-a)/Math.log(b/a)
    zeta.push(zeta[i-1]+distance(states[i],states[i-1])/mean)
  }
  const along=U=>((U[0]-from[0])*(to[0]-from[0])+(U[1]-from[1])*(to[1]-from[1]))/jump**2-.5
  let centre=(zeta[0]+zeta.at(-1))/2
  for(let i=1;i<states.length;i++){
    const a=along(states[i-1]),b=along(states[i])
    if(a<=0&&b>0){centre=zeta[i-1]+(zeta[i]-zeta[i-1])*a/(a-b);break}
  }
  return {from,to,samples:states.map((state,i)=>({zeta:zeta[i]-centre,state}))}
}

/** State at a given ζ, interpolated between samples; null outside the curve. */
export function profileAt(curve,zeta){
  const {samples}=curve
  if(!(zeta>=samples[0].zeta&&zeta<=samples.at(-1).zeta))return null
  let lo=0,hi=samples.length-1
  while(hi-lo>1){
    const middle=(lo+hi)>>1
    if(samples[middle].zeta<=zeta)lo=middle
    else hi=middle
  }
  const a=samples[lo],b=samples[hi],t=b.zeta>a.zeta?(zeta-a.zeta)/(b.zeta-a.zeta):0
  return a.state.map((x,k)=>x+t*(b.state[k]-x))
}
