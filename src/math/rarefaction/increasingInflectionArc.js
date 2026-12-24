import {adaptiveRK4Step,rk4Step} from '../numerics/integration.js'
import {NUMERICAL_POLICY} from '../numerics/policy.js'
import {rarefactionCharts} from './chartedField.js'
import {rarefactionSingularities} from './singularities.js'
import {characteristicSpectrum} from '../characteristic/spectrum.js'

const N=NUMERICAL_POLICY.rarefaction

/** An arc attracted by a singularity Σ of the field, which lies on the coincidence,
 * ends there: Σ takes infinite time, and the fast family starts beyond it. The
 * steps have fixed length, so one of them jumps over Σ, and the event it meets
 * (inflection, coincidence or a speed that drops) is a matter of roundoff. */
function endAtSingularity(arc,p,step,speedSign){
  // A true inflection may lie close to Σ, so that one must agree with it.
  const reach={'inflection-reached':1e-5,'speed-stopped':2*step,stagnation:2*step,'integration-stopped':2*step,
    'event-refinement-unresolved':2*step}[arc.status]
  if(!reach||arc.points.length<2)return arc
  const last=arc.points.at(-1)
  const sigma=rarefactionSingularities(p,-Infinity,Infinity).find(q=>q.det>0&&arc.timeDirection*q.trace<0&&
    Math.hypot(q.tau-last.tau,q.zc-last.zc)<reach)
  if(!sigma)return arc
  const {s}=characteristicSpectrum(sigma.tau,sigma.z,p),rise=speedSign*(s-arc.speeds.at(-1))
  // The last samples may already be on Σ, or just past it: they give way to it.
  if(!(rise>=-1e-5*(1+Math.abs(s))))return arc
  let kept=arc.points.length
  while(kept>1&&(Math.hypot(sigma.tau-arc.points[kept-1].tau,sigma.zc-arc.points[kept-1].zc)<1e-9||
    speedSign*(s-arc.speeds[kept-1])<=1e-12*(1+Math.abs(s))))kept--
  const end={tau:sigma.tau,zc:sigma.zc}
  return {...arc,points:[...arc.points.slice(0,kept),end],speeds:[...arc.speeds.slice(0,kept),s],
    coincidence:end,status:'characteristic-boundary',complete:false}
}

/** Prefix from the exact seed to the first inflection or coincidence.
 * Events are refined by re-integrating fractional steps, not chord interpolation.
 * Near z=∞ the integration runs in the chart Z=1/z (chartedField.js); an arc
 * that would cross z=∞ stops there with status 'window-limit'. An arc attracted by a
 * singularity of the field ends on it, with status 'characteristic-boundary'.
 */
export function increasingInflectionArc(seed,p,tauMin,tauMax,options={}){
  const {step=N.orbitStep,speedSign=1}=options
  return endAtSingularity(arcToEvent(seed,p,tauMin,tauMax,options),p,step,speedSign)
}

function arcToEvent(seed,p,tauMin,tauMax,{step=N.orbitStep,maxSteps=N.orbitMaxSteps,eventTolerance=1e-9,family="slow",speedSign=1,zcLimit=N.orbitZcLimit}={}){
  const points=[],speeds=[]
  let direction=0
  let coincidence=null
  const finish=status=>({points,speeds,status,coincidence,timeDirection:direction,complete:status==='inflection-reached'})
  const zcEnd=1-NUMERICAL_POLICY.charts.zcClampMargin
  const inside=q=>[q?.tau,q?.zc].every(Number.isFinite)&&q.tau>=tauMin&&q.tau<=tauMax&&Math.abs(q.zc)<Math.min(zcLimit,1)
  if(!inside(seed))return finish('invalid-seed')
  const chartAt=rarefactionCharts(p)
  // `current`, `next` and the samples are in the coordinates of `chart`.
  let chart=chartAt(seed),current=chart.to(seed)
  const {spectrum,add}=chart
  const initial=spectrum(current),v=chart.field(current),k0=chart.K(current)
  if(initial.kind!=='regular'||initial.branch!==family||!v||!Number.isFinite(k0))return finish('unverified-seed')
  points.push({tau:seed.tau,zc:seed.zc});speeds.push(initial.s)
  if(Math.abs(k0)<=eventTolerance)return finish('seed-on-inflection')
  const delta=1e-5*(1+chart.norm(current))
  const derivative=(spectrum(add(current,v,delta)).s-spectrum(add(current,v,-delta)).s)/(2*delta)
  if(!Number.isFinite(derivative)||Math.abs(derivative)<1e-10)return finish('speed-direction-unresolved')
  // `along` orients the field of the current chart, `direction` the finite one.
  let along=speedSign*Math.sign(derivative)
  direction=along*chart.orientation(current)
  const field=q=>{const w=chart.field(q);return w&&w.map(x=>along*x)}
  const atStep=(q,h)=>{
    const half=rk4Step(q,h/2,field,chart.add)
    return half&&rk4Step(half,h/2,field,chart.add)
  }
  const familySign=family==='slow'?-1:1
  const advance=(q,h)=>adaptiveRK4Step(q,h,field,chart.add,{
    absoluteTolerance:N.adaptiveAbsoluteTolerance,relativeTolerance:N.adaptiveRelativeTolerance,
    minStep:N.adaptiveMinStep,maxStep:step,maxReject:N.adaptiveMaxReject,safety:N.adaptiveSafety,
    norm:chart.norm,distance:chart.distance})
  // A step in the chart Z that changes the sign of Z has crossed z=∞.
  // zFromZc clamps zc next to ±1, where a sample would be read as another
  // state: an arc may start there and come back, but not leave through there.
  const leaves=(from,q)=>Math.abs(q.zc)>=zcEnd&&Math.abs(q.zc)>=Math.abs(from.zc)
  const insideStep=(from,q)=>Boolean(q)&&!(chart.id==='Z'&&from.Z*q.Z<=0)&&inside(chart.from(q))&&
    !leaves(chart.from(from),chart.from(q))
  let k=k0,h=step
  for(let index=0;index<maxSteps;index++){
    const position=chart.from(current),nextChart=chartAt(position)
    if(nextChart.id!==chart.id){
      along=direction*nextChart.orientation(nextChart.to(position))
      chart=nextChart;current=chart.to(position);k=chart.K(current);h=step
    }
    const result=advance(current,h)
    if(result.kind!=='accepted')return finish('integration-stopped')
    let next=result.state,nextK=chart.K(next)
    if(!insideStep(current,next))return finish('window-limit')
    if(!Number.isFinite(nextK))return finish('inflection-unverified')
    let reached=false,eventStep=0
    if(k*nextK<=0||Math.abs(nextK)<=eventTolerance){
      let lo=0,hi=result.stepUsed
      for(let iteration=0;iteration<60;iteration++){
        const mid=(lo+hi)/2,trial=atStep(current,mid)
        if(!trial)return finish('event-refinement-unresolved')
        const value=chart.K(trial)
        if(!Number.isFinite(value))return finish('event-refinement-unresolved')
        next=trial;nextK=value
        if(Math.abs(value)<=eventTolerance){reached=true;eventStep=mid;break}
        if(k*value<=0)hi=mid;else lo=mid
        if(hi-lo<1e-12)return finish('event-refinement-unresolved')
      }
      if(!reached)return finish('event-refinement-unresolved')
    }
    const sampleSteps=reached?Array.from({length:8},(_,i)=>eventStep*(i+1)/8):[result.stepUsed]
    let previousStep=0
    for(const sampleStep of sampleSteps){
      const sample=reached?atStep(current,sampleStep):next
      if(!insideStep(current,sample))return finish('window-limit')
      const data=chart.spectrum(sample),last=speeds.at(-1),point=chart.from(sample)
      if(data.kind!=='regular')return finish('characteristic-unverified')
      if(familySign*data.gap<=0){
        let lo=previousStep,hi=sampleStep
        let endpoint=null,endpointData=chart.spectrum(chart.to(points.at(-1)))
        for(let iteration=0;iteration<60&&hi-lo>1e-14;iteration++){
          const mid=(lo+hi)/2,trial=atStep(current,mid)
          if(!insideStep(current,trial))return finish('event-refinement-unresolved')
          const value=chart.spectrum(trial)
          if(value.kind!=='regular')return finish('event-refinement-unresolved')
          if(familySign*value.gap>0){lo=mid;endpoint=trial;endpointData=value}
          else hi=mid
        }
        if(Math.abs(endpointData.gap)>eventTolerance*(1+Math.abs(endpointData.s)+Math.abs(endpointData.other)))
          return finish('event-refinement-unresolved')
        if(speedSign*(endpointData.s-last)<-1e-12*(1+Math.abs(last)))return finish('speed-stopped')
        if(endpoint){points.push(chart.from(endpoint));speeds.push(endpointData.s)}
        coincidence=points.at(-1)
        return finish('characteristic-boundary')
      }
      const flat=1e-12*(1+Math.abs(last)),rise=speedSign*(data.s-last)
      // The speed is stationary at the inflection: when the step before it ended
      // very close, the last fractional steps raise the speed by less than
      // roundoff. The event is bracketed, so the arc does end there.
      if(reached&&Math.abs(rise)<=flat){
        if(sampleStep===eventStep){
          if(points.length>1){points[points.length-1]=point;speeds[speeds.length-1]=data.s}
          else{points.push(point);speeds.push(data.s)}
        }
        previousStep=sampleStep
        continue
      }
      if(!(rise>flat))return finish('speed-stopped')
      if(chart.distance(sample,chart.to(points.at(-1)))<1e-12)return finish('stagnation')
      points.push(point);speeds.push(data.s)
      previousStep=sampleStep
    }
    if(reached)return finish('inflection-reached')
    current=next;k=nextK;h=Math.abs(result.nextStep)
  }
  return finish('step-limit')
}
