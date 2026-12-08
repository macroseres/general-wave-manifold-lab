import {waveGroupGeometry} from './waveGroupGeometry.js'

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-10*(1+Math.hypot(...a))
const lerp=(a,b,s)=>[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s]

/** Time given to each step of the sweep, in units of the dwell at a constant state. */
export const SWEEP_WEIGHTS={state:1,fan:3,jump:.5}

/**
 * Normalized parameter along a fan: its characteristic speed ξ when the
 * speeds are monotone, otherwise the sample index.
 */
function fanParameters(points,speeds){
  const n=points.length
  const s=(speeds??[]).length===n&&speeds.every(Number.isFinite)?speeds:null
  if(s){
    const span=s.at(-1)-s[0]
    const monotone=s.every((x,i)=>!i||Math.sign(x-s[i-1])*Math.sign(span)>=0)
    if(monotone&&Math.abs(span)>0)return s.map(x=>(x-s[0])/span)
  }
  return points.map((_,i)=>n>1?i/(n-1):0)
}

/**
 * Incremental drawing of one wave group (Plohr, §5). The slow group is a
 * forward group: the sweep starts at U_L and runs in increasing ξ. The fast
 * group is a backward group: it starts at U_R and runs in decreasing ξ.
 * The marker rests at constant states, moves along each rarefaction and
 * jumps across each shock without leaving a trace between the two shock
 * states. Once complete, the drawing is the wave group of that family.
 */
export function waveGroupSweep(geometry,family){
  const segments=(geometry?.segments??[]).filter(s=>s.family===family)
  if(!segments.length)return null
  const backward=family==='fast'
  const group=waveGroupGeometry({segments})
  const isState=U=>group.states.some(q=>same(q.state,U))
  const ordered=backward?[...segments].reverse():segments
  const steps=[]
  const start=backward?ordered[0].to:ordered[0].from
  if(!valid(start))return null
  if(isState(start))steps.push({kind:'state',state:start})
  for(const segment of ordered){
    const from=backward?segment.to:segment.from,to=backward?segment.from:segment.to
    if(segment.type==='rarefaction'){
      let points=(segment.states??[segment.from,segment.to]).filter(valid)
      let speeds=segment.speeds
      if(backward){points=[...points].reverse();speeds=speeds?[...speeds].reverse():speeds}
      if(points.length>1)steps.push({kind:'fan',index:segment.index,points,parameters:fanParameters(points,speeds)})
    }else if(valid(from)&&valid(to)){
      steps.push({kind:'jump',index:segment.index,from,to})
    }
    if(valid(to)&&isState(to)&&!steps.some(step=>step.kind==='state'&&same(step.state,to)))
      steps.push({kind:'state',state:to})
  }
  let clock=0
  for(const step of steps){
    step.start=clock
    clock+=SWEEP_WEIGHTS[step.kind]
    step.end=clock
  }
  return {family,direction:backward?'backward':'forward',start,steps,duration:clock,group}
}

function fanPrefix(step,s){
  const {points,parameters}=step
  if(s>=1)return {points,marker:points.at(-1)}
  const out=[points[0]]
  for(let i=1;i<points.length;i++){
    if(parameters[i]<=s){out.push(points[i]);continue}
    const span=parameters[i]-parameters[i-1]
    const marker=span>0?lerp(points[i-1],points[i],(s-parameters[i-1])/span):points[i-1]
    out.push(marker)
    return {points:out,marker}
  }
  return {points:out,marker:out.at(-1)}
}

/**
 * State of the drawing at time t of the sweep (same units as `duration`):
 * the marker, the fan pieces drawn so far, the constant states reached and the
 * shocks already crossed. A crossed shock is shown only by a symbolic arrow
 * between its two traces (Plohr, §3), never by the shock branch.
 */
export function waveGroupSweepFrame(sweep,t){
  if(!sweep)return null
  const time=Math.max(0,Math.min(t,sweep.duration))
  let marker=sweep.start
  const fans=[],states=[],jumps=[]
  for(const step of sweep.steps){
    if(step.start>time)break
    if(step.kind==='state'){states.push(step.state);marker=step.state;continue}
    // The marker pauses on the near trace of the shock, then jumps to the far one.
    if(step.kind==='jump'){
      marker=time<step.end?step.from:step.to
      if(time>=step.end)jumps.push({index:step.index,from:step.from,to:step.to})
      continue
    }
    const s=step.end>step.start?(time-step.start)/(step.end-step.start):1
    const piece=fanPrefix(step,Math.min(1,s))
    fans.push({index:step.index,points:piece.points})
    marker=piece.marker
  }
  return {marker,fans,states,jumps,complete:time>=sweep.duration}
}
