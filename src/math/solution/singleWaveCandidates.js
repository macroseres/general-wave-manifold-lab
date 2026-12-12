import {directShockDiagnostic} from './directShockDiagnostic.js'
import {stateCharacteristicDirection} from '../rarefaction/stateIntegralCurves.js'
import {flux,jacobian} from '../flux/quadraticFlux.js'
import {sonicShockAdmissibility} from './sonicShockAdmissibility.js'
import {speedScale} from '../numerics/speedScale.js'

const coords=q=>Array.isArray(q)?q:[q?.u,q?.v]
const valid=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const add=(U,v,h)=>U.map((x,i)=>x+h*v[i])

/** RK4 along the oriented integral curve from U0, saving every step. */
function integrate(U0,p,family,reference,length,step){
  const count=Math.max(1,Math.ceil(length/step)),h=length/count
  const f=(q,r)=>stateCharacteristicDirection(q,p,family,r)?.direction
  let U=[...U0],ref=reference
  const states=[[...U]]
  for(let i=0;i<count;i++){
    const a=f(U,ref);if(!a)return null
    const b=f(add(U,a,h/2),a);if(!b)return null
    const c=f(add(U,b,h/2),b);if(!c)return null
    const d=f(add(U,c,h),c);if(!d)return null
    U=U.map((x,j)=>x+h*(a[j]+2*b[j]+2*c[j]+d[j])/6)
    ref=f(U,d);if(!ref)return null
    states.push([...U])
  }
  return {U,direction:ref,states}
}

/** Nearest point of a polyline to U, as an arc length along the polyline. */
function nearestArcLength(points,U){
  let best=null,arc=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],d=[b[0]-a[0],b[1]-a[1]],length=Math.hypot(...d)
    if(!(length>0))continue
    const t=Math.max(0,Math.min(1,((U[0]-a[0])*d[0]+(U[1]-a[1])*d[1])/(length*length)))
    const gap=distance([a[0]+t*d[0],a[1]+t*d[1]],U)
    if(!best||gap<best.gap)best={gap,length:arc+t*length,segment:length}
    arc+=length
  }
  return best
}

/** The data are one wave apart when U_R is within the tolerance of the wave
 * curve of U_L: an absolute floor tied to the scale of the states, and a
 * fraction of the jump, so a tiny jump is never matched to the wrong curve.
 */
const negligible=(miss,amplitude,scale,opts)=>miss<=1e-12*scale||
  miss<=Math.min(opts.stateTolerance*scale,opts.amplitudeFraction*amplitude)

/** Closest point to U on the Hugoniot locus φ(U)=(U−L)×(F(U)−F(L))=0, by Newton. */
function projectOnHugoniot(left,U,p){
  const FL=flux(left,p)
  let H=[...U]
  for(let iteration=0;iteration<8;iteration++){
    const d=[H[0]-left[0],H[1]-left[1]],F=flux(H,p),b=[F[0]-FL[0],F[1]-FL[1]],J=jacobian(H,p)
    const phi=d[0]*b[1]-d[1]*b[0]
    // ∂φ/∂U_i = e_i×b + d×(J e_i)
    const grad=[0,1].map(i=>(i===0?b[1]:-b[0])+d[0]*J[1][i]-d[1]*J[0][i])
    const g2=grad[0]**2+grad[1]**2
    if(!(g2>0))return null
    H=[H[0]-phi*grad[0]/g2,H[1]-phi*grad[1]/g2]
    if(Math.abs(phi)<=1e-15*Math.sqrt(g2)*(1+Math.hypot(...H)))break
  }
  return H.every(Number.isFinite)?H:null
}

/** A rarefaction of one family from U_L that ends at U_R, or within a negligible distance of it. */
function singleRarefaction(left,right,branch,p,opts){
  const points=(branch.points??[]).map(coords)
  if(points.length<2||!points.every(valid)||distance(points[0],left)>opts.stateTolerance*(1+Math.hypot(...left)))return null
  const near=nearestArcLength(points,right)
  // Only a state on (or within one sample of) the sampled curve is worth refining.
  if(!near||near.gap>2*near.segment)return null
  const initial=stateCharacteristicDirection(left,p,branch.family)
  if(!initial)return null
  const reference=initial.direction.map(x=>x*branch.sign)
  // Newton on the arc length: the curve has unit speed, so the residual's
  // projection on the tangent is the derivative of half the squared distance.
  let s=near.length,end=null
  for(let iteration=0;iteration<12;iteration++){
    if(!(s>0))return null
    end=integrate(left,p,branch.family,reference,s,opts.step)
    if(!end)return null
    const offset=end.U.map((x,i)=>x-right[i])
    const correction=offset[0]*end.direction[0]+offset[1]*end.direction[1]
    s-=correction
    if(Math.abs(correction)<=1e-14*(1+s))break
  }
  end=integrate(left,p,branch.family,reference,s,opts.step)
  if(!end)return null
  const miss=distance(end.U,right),scale=1+Math.max(Math.hypot(...left),Math.hypot(...right))
  if(!negligible(miss,distance(left,right),scale,opts))return {status:'off-curve',miss}
  // At round-off distance the fan ends at U_R itself; otherwise at the curve point.
  const exact=miss<=1e-12*scale
  const states=exact?end.states.slice(0,-1).concat([[...right]]):end.states
  const speeds=states.map(U=>stateCharacteristicDirection(U,p,branch.family)?.lambda)
  if(!speeds.every(Number.isFinite))return null
  for(let i=1;i<speeds.length;i++)
    if(!(speeds[i]>speeds[i-1]-opts.speedTolerance*speedScale(p,speeds[i])))return {status:'fan-reversal'}
  if(!(speeds.at(-1)-speeds[0]>opts.speedTolerance*speedScale(p,speeds[0],speeds.at(-1))))return {status:'degenerate-fan'}
  return {status:'accepted',miss,segment:{type:'rarefaction',family:branch.family,from:[...left],to:[...states.at(-1)],
    states,speeds,source:{side:'left',sign:branch.sign,length:s}}}
}

function candidate(pattern,left,right,segments,evidence){
  // No middle state and no states list: readers that fall back to states[1]
  // for U_M must not show U_R as an intermediate state.
  return {status:'sampled-candidate',kind:'single-wave',pattern,left:[...left],middle:null,right:[...right],segments,
    fans:segments.filter(q=>q.type==='rarefaction'),shocks:segments.filter(q=>q.type==='shock'),
    fanStates:segments[0]?.type==='rarefaction'?segments[0].states:[],
    fanSpeeds:segments[0]?.type==='rarefaction'?segments[0].speeds:[],
    evidence:{...evidence,entropyCertified:false},
    provenance:{kind:'single-wave',pattern,waves:segments.map(q=>({type:q.type,family:q.family,from:'U_L',to:'U_R',
      origin:q.type==='shock'?'forward-hugoniot':'sampled-characteristic-branch'})),
      entropyCertified:false},
    entropyCertified:false}
}

/**
 * Riemann problems whose data are joined by one wave: U_R on the Hugoniot
 * locus of U_L as a strict Lax shock, or on an increasing rarefaction curve
 * from U_L. The two-wave constructors reject a middle state equal to a data
 * state, so these solutions are only found here. Equal states give the
 * constant solution.
 */
export function searchSingleWaveCandidates(states,branches,p,options={}){
  // The two-wave constructors reject a middle within 1e-6 of a data state;
  // accept a single wave within the same distance so the two searches meet.
  const opts={stateTolerance:1e-6,amplitudeFraction:1e-3,speedTolerance:1e-9,step:.005,rhTolerance:1e-8,...options}
  const report={status:'not-evaluated',complete:true,limitedTo:'single-wave-data',checks:[]}
  const left=coords(states?.left),right=coords(states?.right)
  if(!valid(left)||!valid(right))return {candidates:[],report:{...report,status:'invalid-input',complete:false}}
  const scale=1+Math.max(Math.hypot(...left),Math.hypot(...right))
  if(distance(left,right)<=1e-12*scale){
    const constant=candidate('Constante',left,right,[],{status:'constant-state',geometry:'equal-data-states',lax:'not-applicable',fan:'not-applicable',liu:'not-applicable'})
    return {candidates:[constant],report:{...report,status:'candidates-found'}}
  }
  const candidates=[]
  // The shock ends at the projection of U_R on the Hugoniot locus of U_L, so
  // its Rankine–Hugoniot relation holds to round-off; dataMiss records |H−U_R|.
  const projected=projectOnHugoniot(left,right,p)??(directShockDiagnostic(left,right,p,{relativeTolerance:opts.rhTolerance}).rankineHugoniot?[...right]:null)
  const shockMiss=projected?distance(projected,right):Infinity
  const shockEnd=projected&&negligible(shockMiss,distance(left,right),scale,opts)?projected:null
  const shock=shockEnd?directShockDiagnostic(left,shockEnd,p,{relativeTolerance:opts.rhTolerance}):null
  const configuration=shock?.configuration
  report.checks.push({wave:'shock',miss:Number.isFinite(shockMiss)?shockMiss:null,rankineHugoniot:shock?.rankineHugoniot??false,
    configuration:configuration?.name??configuration?.kind??null})
  const evidence={geometry:'data-states-on-hugoniot-locus',fan:'not-applicable',liu:'not-evaluated',dataMiss:shockMiss}
  const segment=(family,extra)=>({type:'shock',family,from:[...left],to:[...shockEnd],speed:shock.speed,relativeResidual:shock.relativeResidual,...extra})
  if(shock?.rankineHugoniot&&configuration?.kind==='spectral-interior'&&(configuration.name==='one-shock'||configuration.name==='two-shock')){
    candidates.push(candidate('S',left,right,[segment(configuration.name==='one-shock'?'slow':'fast')],
      {...evidence,status:'single-lax-shock',lax:'strict-lax-endpoints'}))
  }else if(shock?.rankineHugoniot&&configuration?.kind==='sonic-boundary'&&configuration.boundaries.length===1){
    // A sonic shock: Lax holds with equality at the sonic endpoint of its own family.
    const boundary=configuration.boundaries[0],family=boundary.family===1?'slow':'fast'
    const sonicSide=boundary.side==='minus'?'minus':'plus'
    if(sonicShockAdmissibility(left,shockEnd,p,family,sonicSide).passes)
      candidates.push(candidate('S',left,right,[segment(family,{sonicSide})],
        {...evidence,status:'single-sonic-shock',lax:'weak-lax-sonic-endpoint'}))
  }
  for(const branch of branches??[]){
    if(branch?.side!=='left'||!['slow','fast'].includes(branch.family)||![-1,1].includes(branch.sign))continue
    const result=singleRarefaction(left,right,branch,p,opts)
    if(!result)continue
    report.checks.push({wave:'rarefaction',family:branch.family,sign:branch.sign,status:result.status,miss:result.miss??null})
    if(result.status!=='accepted')continue
    if(candidates.some(q=>q.pattern==='R'&&q.segments[0].family===branch.family))continue
    candidates.push(candidate('R',left,right,[result.segment],{status:'single-rarefaction',dataMiss:result.miss,
      geometry:'data-states-on-integral-curve',lax:'not-applicable',fan:'sampled-speed-and-tangent-compatible',liu:'not-applicable'}))
  }
  return {candidates,report:{...report,status:candidates.length?'candidates-found':'no-candidates-found'}}
}

/** U(x/t) for a single-wave candidate. Values at a shock use the right trace. */
export function evaluateSingleWave(candidate,xi){
  if(candidate?.kind!=='single-wave'||candidate.status!=='sampled-candidate'||!Number.isFinite(xi))return null
  const segment=candidate.segments[0]
  if(!segment)return [...candidate.left]
  if(segment.type!=='rarefaction')return xi<segment.speed?[...candidate.left]:[...candidate.right]
  const {states,speeds}=segment
  if(xi<speeds[0])return [...candidate.left]
  for(let i=1;i<speeds.length;i++)if(xi<=speeds[i]){
    const gap=speeds[i]-speeds[i-1],t=gap>0?(xi-speeds[i-1])/gap:1
    return states[i-1].map((v,j)=>v+t*(states[i][j]-v))
  }
  return [...candidate.right]
}
