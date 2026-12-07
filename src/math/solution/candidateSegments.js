/** Adapt existing candidate formats without changing their mathematical evidence. */
export function candidateSegments(candidate){
  if(candidate?.status!=='sampled-candidate')return []
  if(candidate.segments)return candidate.segments
  if(candidate.kind==='two-rarefaction')return candidate.fans.map(f=>({...f,type:'rarefaction',from:f.states[0],to:f.states.at(-1)}))
  const waves=candidate.provenance?.waves??[]
  if(candidate.kind==='two-shock')return candidate.speeds.map((speed,i)=>({type:'shock',family:waves[i]?.family??(i?'fast':'slow'),from:candidate.states[i],to:candidate.states[i+1],speed}))
  const rareFirst=candidate.kind==='rarefaction-shock'
  if(!rareFirst&&candidate.kind!=='shock-rarefaction')return []
  const rare={type:'rarefaction',family:rareFirst?'slow':'fast',states:candidate.fanStates,speeds:candidate.fanSpeeds,
    from:rareFirst?candidate.left:candidate.middle,to:rareFirst?candidate.middle:candidate.right}
  const shock={type:'shock',family:rareFirst?'fast':'slow',speed:candidate.shockSpeed,
    from:rareFirst?candidate.middle:candidate.left,to:rareFirst?candidate.right:candidate.middle}
  return rareFirst?[rare,shock]:[shock,rare]
}
