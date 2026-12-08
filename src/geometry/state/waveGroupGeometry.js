const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-10*(1+Math.hypot(...a))

/**
 * States attained by the self-similar solution of a selected chain, in
 * increasing ξ: constant states as points, fans as continuous pieces of
 * their integral curves, and discontinuities (shocks, contacts, transitional
 * shocks) as jumps between their two traces only. No state of a shock or
 * composite branch between the traces belongs to this image.
 */
export function waveGroupGeometry(geometry){
  const segments=geometry?.segments??[]
  const states=[]
  const addState=(U,family)=>{
    if(valid(U)&&!states.some(q=>same(q.state,U)))states.push({state:U,family})
  }
  const fans=[],jumps=[]
  for(const segment of segments){
    if(segment.type==='rarefaction'){
      const points=(segment.states??[segment.from,segment.to]).filter(valid)
      if(points.length>1)fans.push({index:segment.index,family:segment.family,points})
      continue
    }
    if(valid(segment.from)&&valid(segment.to))jumps.push({index:segment.index,family:segment.family,
      type:segment.transitional?'transitional':segment.type,from:segment.from,to:segment.to,speed:segment.speed})
  }
  // Constant states: both ends of the chain and the states between waves,
  // which include both traces of every jump.
  for(const segment of segments){
    addState(segment.from,segment.family)
    addState(segment.to,segment.family)
  }
  return {states,fans,jumps}
}
