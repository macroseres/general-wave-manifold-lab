const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const speedTolerance=1e-5
/** Range of ξ = x/t occupied by a wave: its speed, or the fan speeds at both ends. */
function speedRange(segment){
  if(segment.type==='rarefaction'){
    const speeds=(segment.speeds??[]).filter(Number.isFinite)
    return speeds.length?[Math.min(speeds[0],speeds.at(-1)),Math.max(speeds[0],speeds.at(-1))]:null
  }
  return Number.isFinite(segment.speed)?[segment.speed,segment.speed]:null
}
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
  // Constant states: both ends of the chain and every state between two waves
  // whose speeds leave a ξ-interval between them. A sonic junction (a shock with
  // σ equal to the adjacent fan speed) occupies a single ξ: it is reached only as
  // the end of the fan, not as a constant state.
  if(!segments.length){
    if(geometry?.constant)addState(geometry.constant,null)
    return {states,fans,jumps}
  }
  addState(segments[0].from,segments[0].family)
  for(let i=0;i+1<segments.length;i++){
    const a=speedRange(segments[i]),b=speedRange(segments[i+1])
    const gap=b&&a?b[0]-a[1]:Infinity
    if(!(gap<=speedTolerance*(1+Math.abs(a[1]))))addState(segments[i].to,segments[i].family)
  }
  addState(segments.at(-1).to,segments.at(-1).family)
  return {states,fans,jumps}
}
