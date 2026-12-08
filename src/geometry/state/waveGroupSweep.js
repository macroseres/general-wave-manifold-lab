import {waveGroupGeometry} from './waveGroupGeometry.js'

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-10*(1+Math.hypot(...a))
const lerp=(a,b,s)=>[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s]

/** Time given to each step of the sweep, in units of the dwell at a constant state. */
export const SWEEP_WEIGHTS={state:1,fan:3,jump:.5}

const finiteSpeeds=segment=>segment.type==='rarefaction'
  ?(segment.speeds??[]).filter(Number.isFinite):Number.isFinite(segment.speed)?[segment.speed]:[]

/**
 * Interval of similarity coordinates ξ=x/t occupied by each constant state of
 * the whole chain: it lies between the last speed of the wave that ends there
 * and the first speed of the wave that starts there. The outer states U_L and
 * U_R are given a margin outside the waves so the marker has room to rest.
 */
function stateXiIntervals(segments){
  const all=segments.flatMap(finiteSpeeds)
  if(!all.length)return null
  const low=Math.min(...all),high=Math.max(...all)
  const margin=.15*Math.max(high-low,.2*(1+Math.abs(low)+Math.abs(high)))
  return U=>{
    const before=segments.filter(segment=>valid(segment.to)&&same(segment.to,U)).map(finiteSpeeds).filter(x=>x.length)
    const after=segments.filter(segment=>valid(segment.from)&&same(segment.from,U)).map(finiteSpeeds).filter(x=>x.length)
    const a=before.length?Math.max(...before.map(x=>x.at(-1))):null
    const b=after.length?Math.min(...after.map(x=>x[0])):null
    if(a===null&&b===null)return null
    return [a??b-margin,b??a+margin]
  }
}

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
  const intervalOf=stateXiIntervals(geometry.segments)
  // The interval is crossed in the direction of the sweep.
  const stateXi=U=>{
    const interval=intervalOf?.(U)
    return interval?(backward?[interval[1],interval[0]]:interval):null
  }
  const isState=U=>group.states.some(q=>same(q.state,U))
  const ordered=backward?[...segments].reverse():segments
  const steps=[]
  const start=backward?ordered[0].to:ordered[0].from
  if(!valid(start))return null
  if(isState(start))steps.push({kind:'state',state:start,xi:stateXi(start)})
  for(const segment of ordered){
    const from=backward?segment.to:segment.from,to=backward?segment.from:segment.to
    if(segment.type==='rarefaction'){
      let points=(segment.states??[segment.from,segment.to]).filter(valid)
      let speeds=segment.speeds
      if(backward){points=[...points].reverse();speeds=speeds?[...speeds].reverse():speeds}
      const fanSpeeds=speeds?.length===points.length&&speeds.every(Number.isFinite)?speeds:null
      if(points.length>1)steps.push({kind:'fan',index:segment.index,points,speeds:fanSpeeds,parameters:fanParameters(points,speeds)})
    }else if(valid(from)&&valid(to)){
      steps.push({kind:'jump',index:segment.index,from,to,xi:Number.isFinite(segment.speed)?segment.speed:null})
    }
    if(valid(to)&&isState(to)&&!steps.some(step=>step.kind==='state'&&same(step.state,to)))
      steps.push({kind:'state',state:to,xi:stateXi(to)})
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
  const {points,parameters,speeds}=step
  if(s>=1)return {points,marker:points.at(-1),xi:speeds?.at(-1)??null}
  const out=[points[0]]
  for(let i=1;i<points.length;i++){
    if(parameters[i]<=s){out.push(points[i]);continue}
    const span=parameters[i]-parameters[i-1]
    const w=span>0?(s-parameters[i-1])/span:0
    const marker=span>0?lerp(points[i-1],points[i],w):points[i-1]
    out.push(marker)
    return {points:out,marker,xi:speeds?speeds[i-1]+(speeds[i]-speeds[i-1])*w:null}
  }
  return {points:out,marker:out.at(-1),xi:speeds?.at(-1)??null}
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
  let marker=sweep.start,xi=null
  const fans=[],states=[],jumps=[]
  for(const step of sweep.steps){
    if(step.start>time)break
    const s=step.end>step.start?Math.min(1,(time-step.start)/(step.end-step.start)):1
    if(step.kind==='state'){
      states.push(step.state);marker=step.state
      xi=step.xi?step.xi[0]+(step.xi[1]-step.xi[0])*(.02+.96*s):null
      continue
    }
    // The marker pauses on the near trace of the shock, then jumps to the far one.
    if(step.kind==='jump'){
      marker=time<step.end?step.from:step.to
      xi=step.xi
      if(time>=step.end)jumps.push({index:step.index,from:step.from,to:step.to})
      continue
    }
    const piece=fanPrefix(step,s)
    fans.push({index:step.index,points:piece.points})
    marker=piece.marker
    xi=piece.xi
  }
  // ξ=x/t of the marker, shared with the space-time diagram and the profiles (Plohr, §6).
  return {marker,xi:Number.isFinite(xi)?xi:null,fans,states,jumps,complete:time>=sweep.duration}
}
