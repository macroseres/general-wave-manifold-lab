import { zFromZc, zcFromZ } from '../charts/zChart.js'
import { characteristicSpectrum } from '../characteristic/spectrum.js'
import { adaptiveRK4Step, locateBracketedEvent, normalized2 } from '../numerics/integration.js'
import { NUMERICAL_POLICY } from '../numerics/policy.js'
import { rarefactionCharts } from './chartedField.js'
import { rarefactionField, rarefactionFieldZ } from './field.js'

const N = NUMERICAL_POLICY.rarefaction
const S = NUMERICAL_POLICY.spectrum

/** Continue a finite-chart endpoint across the projective seam for state projection. */
export function continueRarefactionAtInfinity(endpoint,previous,p){
  if(!previous||Math.abs(endpoint.zc)<.99)return []
  const Z=1/zFromZc(endpoint.zc),previousZ=1/zFromZc(previous.zc)
  let q={Z,eta:endpoint.tau/(Z*Z)},h=.005
  const initial=rarefactionFieldZ(q.eta,q.Z,p)
  const direction=Math.sign(initial.ZDot*(Z-previousZ))
  if(!direction)return []
  const field=({eta,Z})=>{
    const value=rarefactionFieldZ(eta,Z,p)
    return value.kind==='regular'?normalized2([direction*value.etaDot,direction*value.ZDot],N.normalizedFieldFloor):null
  }
  const add=(q,v,step)=>({eta:q.eta+step*v[0],Z:q.Z+step*v[1]})
  const points=[]
  for(let i=0;i<N.orbitMaxSteps;i++){
    const result=adaptiveRK4Step(q,h,field,add,{
      absoluteTolerance:N.adaptiveAbsoluteTolerance,relativeTolerance:N.adaptiveRelativeTolerance,
      minStep:N.adaptiveMinStep,maxStep:.005,maxReject:N.adaptiveMaxReject,safety:N.adaptiveSafety,
      norm:q=>Math.hypot(q.eta,q.Z),distance:(a,b)=>Math.hypot(a.eta-b.eta,a.Z-b.Z),
    })
    if(result.kind!=='accepted')break
    q=result.state
    h=Math.abs(result.nextStep)
    if(Math.abs(q.Z)>2)break
    if(Math.abs(q.Z)>1e-7)points.push({tau:q.eta*q.Z*q.Z,zc:zcFromZ(1/q.Z)})
  }
  return points
}

export function rarefactionOrbits(p, tauMin, tauMax, {
  step=N.orbitStep,
  maxSteps=N.orbitMaxSteps,
  zcLimit=N.orbitZcLimit,
  nTau=N.orbitSeedTauCount,
  nZ=N.orbitSeedZCount,
  stagnationTolerance=N.orbitStagnationTolerance,
  fieldFloor=N.normalizedFieldFloor,
  onIntegrationDiagnostic=null,
  seeds=null,
  clipTau=true,
}={}) {
  const inside=q=>Number.isFinite(q.tau)&&(!clipTau||(q.tau>=tauMin&&q.tau<=tauMax))&&Math.abs(q.zc)<zcLimit
  const vf=q=>{
    const d=rarefactionField(q.tau,zFromZc(q.zc),p)
    if(d.kind!=='regular')return null
    return normalized2([d.tauDot,d.zcDot],fieldFloor)
  }
  const add=(q,v,h)=>({tau:q.tau+h*v[0],zc:q.zc+h*v[1]})
  const integrate=(seed,sign)=>{
    const points=[seed];let q=seed,h=step
    for(let k=0;k<maxSteps;k++){
      const a=adaptiveRK4Step(q,h,x=>{const v=vf(x);return v&&[sign*v[0],sign*v[1]]},add,{
        absoluteTolerance:N.adaptiveAbsoluteTolerance,relativeTolerance:N.adaptiveRelativeTolerance,
        minStep:N.adaptiveMinStep,maxStep:step,maxReject:N.adaptiveMaxReject,safety:N.adaptiveSafety,
        norm:x=>Math.hypot(x.tau,x.zc),distance:(a,b)=>Math.hypot(a.tau-b.tau,a.zc-b.zc),
      })
      if (typeof onIntegrationDiagnostic === 'function') onIntegrationDiagnostic({source:'orbit',seed,sign,stepIndex:k,...a})
      if(a.kind!=='accepted')break
      const nq=a.state;h=Math.abs(a.nextStep)
      if(!inside(nq)||Math.hypot(nq.tau-q.tau,nq.zc-q.zc)<stagnationTolerance)break
      points.push(nq);q=nq
    }
    return points
  }
  const result=[]
  const initialSeeds=seeds??Array.from({length:nZ-1},(_,j)=>j+1).filter(j=>j%2===1).flatMap(j=>
    Array.from({length:nTau-1},(_,i)=>i+1).filter(i=>i%2===1).map(i=>({tau:tauMin+i*(tauMax-tauMin)/nTau,zc:-.9+1.8*j/nZ})))
  for(const seed of initialSeeds){
    if(![seed?.tau,seed?.zc].every(Number.isFinite)||!inside(seed))continue
    const joined=integrate(seed,-1).reverse().concat(integrate(seed,1).slice(1))
    if(joined.length>4)result.push(joined)
  }
  return result
}

/** Both time directions from a seed beyond orbitZcLimit, where the finite chart
 * loses the orbit: the chart Z=1/z is used there (chartedField.js). It stops
 * before crossing z=∞ and, back from it, at the usual limit on the other side. */
function orbitFromNearInfinity(seed,p,tauMin,tauMax){
  const chartAt=rarefactionCharts(p),start=chartAt(seed).to(seed)
  const inside=q=>[q.tau,q.zc].every(Number.isFinite)&&q.tau>=tauMin&&q.tau<=tauMax&&Math.abs(q.zc)<1
  const integrate=sign=>{
    let chart=chartAt(seed),q=start,along=sign*chart.orientation(q),h=N.orbitStep,left=false
    const points=[]
    for(let k=0;k<N.orbitMaxSteps;k++){
      const {field,add,norm,distance,id}=chart
      const a=adaptiveRK4Step(q,h,x=>{const v=field(x);return v&&v.map(w=>along*w)},add,{
        absoluteTolerance:N.adaptiveAbsoluteTolerance,relativeTolerance:N.adaptiveRelativeTolerance,
        minStep:N.adaptiveMinStep,maxStep:N.orbitStep,maxReject:N.adaptiveMaxReject,safety:N.adaptiveSafety,norm,distance})
      if(a.kind!=='accepted'||(id==='Z'&&a.state.Z*q.Z<=0))break
      const point=chart.from(a.state)
      left||=Math.abs(point.zc)<N.orbitZcLimit
      if(!inside(point)||(left&&Math.abs(point.zc)>=N.orbitZcLimit)||distance(a.state,q)<N.orbitStagnationTolerance)break
      points.push(point);q=a.state;h=Math.abs(a.nextStep)
      const next=chartAt(point)
      if(next.id!==id){along=sign*next.orientation(next.to(point));chart=next;q=chart.to(point);h=N.orbitStep}
    }
    return points
  }
  const joined=[...integrate(-1).reverse(),{tau:seed.tau,zc:seed.zc},...integrate(1)]
  return joined.length>4?joined:[]
}

/** Both time directions of the existing field, retaining the exact seed once. */
export function rarefactionOrbitThrough(seed,p,tauMin,tauMax,options={}){
  if(Number.isFinite(seed?.tau)&&Math.abs(seed.zc)>=N.orbitZcLimit&&Math.abs(seed.zc)<1&&options.zcLimit===undefined)
    return orbitFromNearInfinity(seed,p,...(options.clipTau===false?[-Infinity,Infinity]:[tauMin,tauMax]))
  return rarefactionOrbits(p,tauMin,tauMax,{...options,seeds:[seed]})[0]??[]
}

function projectedPoint(tau,zc,p){
  const z=zFromZc(zc),spectrum=characteristicSpectrum(tau,z,p)
  if(spectrum.kind!=='regular')return null
  return {u:spectrum.Ubar[0],v:spectrum.Ubar[1],tau,z,zc,branch:spectrum.branch,s:spectrum.s,other:spectrum.other,gap:spectrum.gap,discriminant:spectrum.discriminant}
}

/** Project an already-computed orbit on C to state space. */
export function projectRarefactionOrbitToState(orbit,p){return orbit.map(q=>projectedPoint(q.tau,q.zc,p)).filter(Boolean)}

/** Refine an E crossing on an already-computed orbit chord; no reintegration. */
export function refineCoincidenceCrossing(a,b,p,{
  iterations=S.coincidenceRefinementIterations,
  relativeTolerance=S.coincidenceEventRelativeTolerance,
}={}){
  if(!a||!b||!Number.isFinite(a.gap)||!Number.isFinite(b.gap)||a.gap*b.gap>0)return null
  const scale=1+Math.max(Math.abs(a.s||0),Math.abs(a.other||0),Math.abs(b.s||0),Math.abs(b.other||0))
  const q=locateBracketedEvent(a,b,
    x=>{const y=projectedPoint(x.tau,x.zc,p);return y?y.gap:NaN},
    (x,y,t)=>({tau:x.tau+t*(y.tau-x.tau),zc:x.zc+t*(y.zc-x.zc)}),
    {iterations,valueTolerance:relativeTolerance*scale})
  if(!q)return null
  const projected=projectedPoint(q.tau,q.zc,p)
  return projected?{...projected,branch:'coincidence'}:null
}

/** Segment one integral orbit without breaking its identity at E. */
export function splitProjectedRarefactionByBranch(points,p,{orbitId='orbit'}={}){
  const segments=[];let current=[];let branch=null;let transitionIndex=0
  const flush=()=>{if(current.length>1)segments.push({orbitId,branch,points:current});current=[]}
  for(let i=0;i<points.length;i++){
    const q=points[i]
    if(q.branch!=='slow'&&q.branch!=='fast'){if(current.length)current.push(q);flush();branch=null;continue}
    if(branch===null){branch=q.branch;current=[q];continue}
    if(branch===q.branch){current.push(q);continue}
    const prev=points[i-1],cross=p?refineCoincidenceCrossing(prev,q,p):null
    if(cross){const event={...cross,event:'coincidence',transitionIndex};current.push(event);flush();branch=q.branch;current=[event,q];transitionIndex++}
    else{flush();branch=q.branch;current=[q]}
  }
  flush();return segments
}
