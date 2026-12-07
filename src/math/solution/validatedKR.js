import * as I from '../numerics/outwardInterval.js'
import {taylorAlgebra,validatedScalarFlow} from '../numerics/intervalTaylor.js'
import {signedSwapFlux,signedSwapState} from '../flux/signedSwapReflection.js'
import {intervalFlux,validatedForwardShockSpeed} from './validatedSS.js'
import {encloseShootingRoot,refineShootingCenter} from '../numerics/intervalShootingRoot.js'
import {validateInAxisFrames} from './axisReflectedValidation.js'

// The same algebraic flux expressions run on intervals, Taylor series and
// interval first derivatives, avoiding finite differences in the root proof.
function characteristicData(A,u,v,p){
  const c=A.constant
  const linear=(a,b,d)=>A.add(A.add(A.mul(c(a),u),A.mul(c(b),v)),c(d))
  const a=linear(2*p.a20,p.a11,p.a10),b=linear(p.a11,2*p.a02,p.a01)
  const c0=linear(2*p.b20,p.b11,p.b10),d=linear(p.b11,2*p.b02,p.b01)
  const delta=A.add(A.mul(A.sub(a,d),A.sub(a,d)),A.mul(c(4),A.mul(b,c0)))
  return {a,b,c:c0,d,delta}
}

export function validatedSpectrum(A,u,v,p){
  const data=characteristicData(A,u,v,p)
  const gap=A.sqrt(data.delta),trace=A.add(data.a,data.d),two=A.constant(2)
  return {...data,slow:A.div(A.sub(trace,gap),two),fast:A.div(A.add(trace,gap),two)}
}
const spectrum=validatedSpectrum

// Either row of (DF−λI)r=0 gives the same slope. Use the row whose
// denominator is bounded farther from zero on the current interval or tube.
function eigenvectorSlope(A,numerator,denominator,otherNumerator,otherDenominator){
  const distance=value=>{
    const [lo,hi]=Array.isArray(value[0])?value[0]:value
    return Math.max(lo,-hi,0)
  }
  return distance(otherDenominator)>distance(denominator)
    ?A.div(otherNumerator,otherDenominator):A.div(numerator,denominator)
}
export const slowSlope=p=>(A,v,u)=>{
  const S=spectrum(A,u,v,p)
  return eigenvectorSlope(A,S.b,A.sub(S.slow,S.a),A.sub(S.slow,S.d),S.c)
}
export const fastSlope=p=>(A,u,v)=>{
  const S=spectrum(A,u,v,p)
  return eigenvectorSlope(A,S.c,A.sub(S.fast,S.d),A.sub(S.fast,S.a),S.b)
}

export const shootingAlgebra=(dimension)=>({
  constant:x=>({value:I.interval(x),derivatives:Array.from({length:dimension},()=>I.interval(0))}),
  add:(a,b)=>({value:I.add(a.value,b.value),derivatives:a.derivatives.map((v,i)=>I.add(v,b.derivatives[i]))}),
  sub:(a,b)=>({value:I.sub(a.value,b.value),derivatives:a.derivatives.map((v,i)=>I.sub(v,b.derivatives[i]))}),
  mul:(a,b)=>({value:I.mul(a.value,b.value),derivatives:a.derivatives.map((v,i)=>
    I.add(I.mul(v,b.value),I.mul(a.value,b.derivatives[i])))}),
  div:(a,b)=>({value:I.div(a.value,b.value),derivatives:a.derivatives.map((v,i)=>
    I.div(I.sub(I.mul(v,b.value),I.mul(a.value,b.derivatives[i])),I.mul(b.value,b.value)))}),
  sqrt:a=>{
    const value=I.sqrt(a.value)
    return {value,derivatives:a.derivatives.map(v=>I.div(v,I.scale(value,2)))}
  },
})
const dualAlgebra=shootingAlgebra(2)
export const dual=(value,derivatives)=>({value,derivatives})

export function shockMap(A,u,v,z,p){
  const c=A.constant,S=spectrum(A,u,v,p)
  const q=key=>A.add(A.add(A.mul(c(p[key+'20']),A.mul(z,z)),A.mul(c(p[key+'11']),z)),c(p[key+'02']))
  const q1=q('a'),q2=q('b')
  const N=A.sub(A.mul(z,A.add(A.mul(S.c,z),S.d)),A.add(A.mul(S.a,z),S.b))
  const D=A.sub(A.mul(z,q2),q1)
  const r=A.div(A.sub(c(0),N),D)
  const speed=A.add(A.add(A.mul(S.c,z),S.d),A.mul(r,q2))
  return {u:A.add(u,A.mul(r,z)),v:A.add(v,r),speed,S,D,r,q1,q2}
}

export function flowAudit(flow,family,p,extra,orientation=1){
  const A=taylorAlgebra(1),checks=[...flow.tubes,extra]
  let minimumDelta=Infinity,minimumGrowth=Infinity
  for(const {time,tube} of checks){
    const t=A.constant(0),y=A.constant(0)
    t[0]=time;t[1]=I.interval(1);y[0]=tube
    const field=family==='slow'?slowSlope(p):fastSlope(p)
    y[1]=field(I.intervalAlgebra,time,tube)
    const S=family==='slow'?spectrum(A,y,t,p):spectrum(A,t,y,p)
    minimumDelta=Math.min(minimumDelta,S.delta[0][0])
    minimumGrowth=Math.min(minimumGrowth,I.scale(S[family][1],orientation)[0])
  }
  if(!(minimumDelta>0&&minimumGrowth>0))throw new Error('continuous rarefaction growth not validated')
  return {minimumDelta,minimumGrowth,steps:flow.tubes.length}
}

/** Algebraic Liu proof using the exact characteristic and sonic roots.
 * P(z)=(sigma(z)-lambda_s(K))D(z) is cubic and has roots z0 and zT.
 * Its remaining linear factor is bounded on the entire projective interval.
 */
export function validateSonicLiu(u,v,z,p,{checkArcHyperbolicity=false,allowEitherOrientation=false}={}){
  const A=I.intervalAlgebra,S=spectrum(A,u,v,p)
  const z0=I.div(I.sub(S.slow,S.d),S.c)
  const z1=I.div(I.sub(S.fast,S.d),S.c)
  if(!(z[1]<z0[0]||allowEitherOrientation&&z0[1]<z[0]))throw new Error('unsupported Hugoniot chart orientation')
  const range=I.hull(z,z0)
  // N=c(z-z0)(z-z1). Its second root must be outside the arc.
  if(!(range[1]<z1[0]||range[0]>z1[1]))throw new Error('second characteristic root on shock arc')
  const c3=I.sub(I.mul(I.sub(S.a,S.slow),I.interval(p.b20)),I.mul(S.c,I.interval(p.a20)))
  const c2=I.sub(I.add(I.mul(I.sub(S.a,S.slow),I.interval(p.b11)),I.mul(S.b,I.interval(p.b20))),
    I.add(I.mul(S.c,I.interval(p.a11)),I.mul(I.sub(S.d,S.slow),I.interval(p.a20))))
  const constant=I.add(c2,I.mul(c3,I.add(z0,z)))
  const denominator=[I.interval(-p.a02),I.sub(I.interval(p.b02),I.interval(p.a11)),
    I.sub(I.interval(p.b11),I.interval(p.a20)),I.interval(p.b20)]
  const denominatorAt=slice=>denominator.reduceRight((sum,q)=>I.add(q,I.mul(slice,sum)),I.interval(0))
  const [atSonic,atTerminal]=[z0,z].map(denominatorAt)
  if(atSonic[0]>0&&atTerminal[1]<0||atSonic[1]<0&&atTerminal[0]>0)
    throw new Error('sonic Hugoniot chart has a pole between the two directions')
  const boundFactor=(slice,depth)=>{
    const D=denominatorAt(slice)
    if(D[0]>0||D[1]<0){
      const ratio=I.div(I.add(I.mul(c3,slice),constant),D)
      // Between zT and z0 the two root factors have nonpositive product.
      if(ratio[1]<0)return ratio[1]
    }
    if(depth===0)throw new Error('Liu factor sign not validated')
    const mid=I.midpoint(slice)
    return Math.max(boundFactor([slice[0],mid],depth-1),boundFactor([mid,slice[1]],depth-1))
  }
  const factorUpperBound=boundFactor(range,10)
  if(checkArcHyperbolicity){
    const span=I.sub(I.interval(range[1]),I.interval(range[0]))
    const discriminantAt=slice=>{
      const {u:U,v:V}=shockMap(A,u,v,slice,p)
      return characteristicData(A,U,V,p).delta
    }
    const inside=[Math.min(z[1],z0[1]),Math.max(z[0],z0[0])]
    for(let i=1;i<32;i++){
      const sample=I.add(I.interval(range[0]),I.mul(span,I.interval(i/32)))
      if(I.interior(inside,sample)&&discriminantAt(sample)[1]<0)
        throw new Error('sonic Hugoniot arc enters an elliptic region')
    }
    const check=(lo,hi,depth)=>{
      const slice=I.add(I.interval(range[0]),I.mul(span,I.interval(lo,hi)))
      try{if(discriminantAt(slice)[0]>0)return}catch{ /* Subdivide to resolve the denominator. */ }
      if(depth===0)throw new Error('sonic arc hyperbolicity not validated')
      const middle=(lo+hi)/2
      check(lo,middle,depth-1)
      check(middle,hi,depth-1)
    }
    for(let i=0;i<32;i++)check(i/32,(i+1)/32,7)
  }
  return {status:'validated',factorUpperBound,directionRange:range}
}

const orientationError='displayed rarefaction data are incomplete or unordered'
const signedSwapEnclosure=([u,v])=>[I.neg(v),I.neg(u)]

function validateWithSteps(candidate,p,{ordinaryShockInOriginalFrame=false,fine=false}={}){
  if(!['KR','KS','KC'].includes(candidate?.pattern)||candidate.segments?.length!==3)throw new Error('unsupported chain')
  const endsWithShock=candidate.pattern==='KS'
  const endsWithContact=candidate.pattern==='KC'
  const endsWithFan=candidate.pattern==='KR'
  const [slow,jump,fast]=candidate.segments
  if(slow.type!=='rarefaction'||slow.family!=='slow'||jump.type!=='shock'||
    jump.family!=='slow'||jump.sonicSide!=='minus'||fast.family!=='fast'||
    (endsWithShock?fast.type!=='shock'||fast.sonicSide!=null:fast.type!==(endsWithContact?'contact':'rarefaction')))
    throw new Error('unsupported wave orientation')
  const left=candidate.left,right=candidate.right
  if(![left,right,jump.from,jump.to].every(U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)))
    throw new Error('missing states')
  const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===2&&b.length===2&&
    a.every((value,i)=>value===b[i])
  if(!same(slow.from,left)||!same(slow.to,jump.from)||!same(jump.to,fast.from)||!same(fast.to,right)||
    candidate.middle&&!same(candidate.middle,jump.to))
    throw new Error('candidate junctions do not match')
  const orientation=endsWithContact?Math.sign(jump.from[1]-left[1]):1
  for(const segment of endsWithFan?[slow,fast]:[slow]){
    const axis=segment.family==='slow'?1:0
    if(!Array.isArray(segment.states)||segment.states.length<2||
      !Array.isArray(segment.speeds)||segment.speeds.length!==segment.states.length||
      !same(segment.states[0],segment.from)||!same(segment.states.at(-1),segment.to)||
      segment.states.some((U,i)=>!Array.isArray(U)||!U.every(Number.isFinite)||
        i>0&&orientation*(U[axis]-segment.states[i-1][axis])<=0||
        !Number.isFinite(segment.speeds[i])||i>0&&segment.speeds[i]<segment.speeds[i-1]))
      throw new Error(orientationError)
  }
  // Anchor each continuous rarefaction to the exact stored Riemann data.
  // Steps are caps: each flow shrinks its step wherever the enclosure needs.
  // Coarse caps are tried first; `validate` falls back to the fine ones.
  const slowFlow=validatedScalarFlow(slowSlope(p),left[1],left[0],jump.from[1],
    endsWithContact?{step:.0001}:!fine?{step:.005}:ordinaryShockInOriginalFrame?
      {step:Math.min(.001,Math.max(.0001,Math.abs(jump.from[1]-left[1])/1500))}:undefined)
  const fastFlow=endsWithFan?validatedScalarFlow(fastSlope(p),right[0],right[1],jump.to[0],fine?undefined:{step:.005}):null
  const A=dualAlgebra
  const rightState=right.map(x=>I.interval(x))
  const rightFlux=endsWithShock?intervalFlux(rightState,p):null
  const fastShockResidual=({u,v})=>{
    const F=intervalFlux([u.value,v.value],p)
    const S=spectrum(I.intervalAlgebra,u.value,v.value,p)
    const fluxJump=(i,a,b)=>dual(I.sub(F[i],rightFlux[i]),
      u.derivatives.map((du,j)=>I.add(I.mul(a,du),I.mul(b,v.derivatives[j]))))
    const dx=A.sub(u,A.constant(right[0])),dy=A.sub(v,A.constant(right[1]))
    return A.sub(A.mul(dx,fluxJump(1,S.c,S.d)),A.mul(dy,fluxJump(0,S.a,S.b)))
  }
  const evaluate=parameters=>{
    const [x,z]=parameters
    const slowValue=slowFlow.at(x)
    const u=dual(slowValue.value,[slowSlope(p)(I.intervalAlgebra,x,slowValue.value),I.interval(0)])
    const v=dual(x,[I.interval(1),I.interval(0)])
    const direction=dual(z,[I.interval(0),I.interval(1)])
    const shock=shockMap(dualAlgebra,u,v,direction,p)
    const fastValue=fastFlow?.at(shock.u.value)
    let join
    if(endsWithShock)join=fastShockResidual(shock)
    else if(endsWithContact)join=A.sub(shock.v,A.constant(right[1]))
    else{
      const slope=fastSlope(p)(I.intervalAlgebra,shock.u.value,fastValue.value)
      join=A.sub(shock.v,dual(fastValue.value,shock.u.derivatives.map(d=>I.mul(slope,d))))
    }
    // (sigma−lambda)D=(z−z0)[(a−lambda)Q₂−cQ₁]. Remove the
    // zero-amplitude root; the nonzero amplitude is checked below.
    const sonic=A.sub(A.mul(A.sub(shock.S.a,shock.S.slow),shock.q2),A.mul(shock.S.c,shock.q1))
    const residual=[sonic,join]
    return {values:residual.map(q=>q.value),jacobian:residual.map(q=>q.derivatives),
      shock,slowValue,fastValue,u:u.value,v:x}
  }
  const center=[jump.from[1],(jump.to[0]-jump.from[0])/(jump.to[1]-jump.from[1])]
  let enclosure
  const certifiedCenter=refineShootingCenter(center,evaluate)
  for(const radius of [1e-7,1e-6,1e-5,1e-4,1e-3]){
    try{enclosure=encloseShootingRoot(certifiedCenter,evaluate,radius);break}
    catch(error){if(radius===.001)throw error}
  }
  const {box,contraction}=enclosure
  const result=evaluate(box),M=[result.shock.u.value,result.shock.v.value]
  const slowAudit=flowAudit(slowFlow,'slow',p,result.slowValue,orientation)
  const fastAudit=fastFlow?flowAudit(fastFlow,'fast',p,result.fastValue):null
  const speed=result.shock.speed.value,SK=result.shock.S,SM=spectrum(I.intervalAlgebra,...M,p)
  // The amplitude r only has to be nonzero: its sign records on which side of
  // the sonic state the chart (z,1) points, and the Liu factor below is
  // symmetric in the two orientations of the arc between z0 and z.
  if(!((result.shock.r.value[0]>0||result.shock.r.value[1]<0)&&I.sub(SK.fast.value,speed)[0]>0&&
    I.sub(speed,SM.slow)[0]>0&&I.sub(SM.fast,speed)[0]>0))
    throw new Error('sonic shock endpoint inequalities not validated')
  const originalSpeed=ordinaryShockInOriginalFrame?validatedForwardShockSpeed(
    signedSwapEnclosure(rightState),signedSwapEnclosure(M),0,signedSwapFlux(p),{checkArcHyperbolicity:true}):null
  const fastSpeed=ordinaryShockInOriginalFrame?(originalSpeed&&I.neg(originalSpeed)):
    endsWithShock?validatedForwardShockSpeed(M,rightState,1,p,{checkArcHyperbolicity:true}):null
  if(endsWithShock){
    if(!fastSpeed)throw new Error(ordinaryShockInOriginalFrame?
      'forward Liu for the ordinary slow shock not validated':'ordinary fast shock or its Liu inequality not validated')
    if(!Number.isFinite(fast.speed)||I.magnitude(I.sub(I.interval(fast.speed),fastSpeed))>1e-4)
      throw new Error('displayed ordinary shock speed does not match the root enclosure')
  }
  const contactSpeed=endsWithContact?validatedHorizontalContact(M,right,p,fast.speed):null
  const gap=I.sub(contactSpeed??fastSpeed??SM.fast,speed)
  if(gap[0]<=0)throw new Error('wave ordering not validated')
  const liu=validateSonicLiu(result.u,result.v,box[1],p,{checkArcHyperbolicity:!endsWithFan,allowEitherOrientation:true})
  if(!(I.scale(I.sub(box[0],I.interval(left[1])),orientation)[0]>0&&(!endsWithFan||M[0][1]<right[0])))throw new Error('rarefaction traversal reversed')
  const sampleError=(segment,flow,axis)=>Math.max(...segment.states.map(U=>
    I.magnitude(I.sub(I.interval(U[1-axis]),flow.sampleAt(U[axis])))))
  const endpointError=(point,enclosure)=>Math.max(...point.map((value,i)=>
      I.magnitude(I.sub(I.interval(value),enclosure[i]))))
  const maximumSampleError=Math.max(sampleError(slow,slowFlow,1),fastFlow?sampleError(fast,fastFlow,0):0)
  if(maximumSampleError>1e-4)throw new Error('displayed rarefaction samples do not match validated curves')
  const sonicStateError=endpointError(jump.from,[result.u,result.v])
  const middleStateError=endpointError(jump.to,M)
  if(sonicStateError>1e-4||middleStateError>1e-4||!Number.isFinite(jump.speed)||
    I.magnitude(I.sub(I.interval(jump.speed),speed))>1e-4)
    throw new Error('displayed states or shock speed do not match the root enclosure')
  return {status:'validated',pattern:candidate.pattern,criterion:'Liu',parameters:box,
    sonicState:[result.u,result.v],middleState:M,speed,
    slow:slowAudit,fast:fastAudit,liu,minimumWaveGap:gap[0],contraction,
    ...(endsWithShock?{shockSpeeds:{1:speed,2:fastSpeed},liuDirection:'forward'}:{}),
    ...(endsWithContact?{contactSpeed,contactIndex:2,liuDirection:'forward'}:{}),
    maximumSampleError,
    sonicStateError,middleStateError,selfSimilarAssembly:'validated',
    method:'outward-rounded Taylor flow, Krawczyk root enclosure and algebraic Liu factor',
    exactData:'stored binary64 coefficients and Riemann states'}
}

// Failures that wider Taylor tubes can cause; any other failure is final.
const stepSensitive=new Set([
  'continuous rarefaction growth not validated',
  'displayed rarefaction samples do not match validated curves',
  'displayed states or shock speed do not match the root enclosure',
])
function validate(candidate,p,options={}){
  try{return validateWithSteps(candidate,p,options)}
  catch(error){
    if(!stepSensitive.has(error.message))throw error
    return validateWithSteps(candidate,p,{...options,fine:true})
  }
}

function validatedHorizontalContact(M,right,p,shownSpeed){
  const [u,v]=right
  // At anchors 0 and ±1 the transverse cancellation test is exact in binary64.
  if(p.a20!==0||p.b20!==0||!(p.b11===0&&p.b10===0||
    [0,1,-1].includes(v)&&p.b10===-p.b11*v))
    throw new Error('exact horizontal contact line not validated')
  const speed=I.add(I.interval(p.a10),I.scale(I.interval(v),p.a11))
  // The shooting equation puts M on this exact line. The restricted flux
  // is affine with derivative (speed, 0), so Rankine-Hugoniot holds.
  const full=I.hull(M[0],I.interval(u))
  const companion=I.add(I.add(I.scale(full,p.b11),I.scale(I.interval(v),2*p.b02)),I.interval(p.b01))
  if(!(I.sub(speed,companion)[0]>0&&(M[0][1]<u||M[0][0]>u))||
    !Number.isFinite(shownSpeed)||I.magnitude(I.sub(I.interval(shownSpeed),speed))>1e-4)
    throw new Error('contact family, jump or displayed speed not validated')
  return speed
}

const cache=new WeakMap()
function cachedValidation(candidate,p,validator){
  const key=JSON.stringify([p,candidate?.pattern,candidate?.left,candidate?.right,candidate?.middle,candidate?.segments])
  const previous=candidate&&cache.get(candidate)
  if(previous?.key===key&&previous.validator===validator)return previous.result
  let result
  try{result=validator(candidate,p)}
  catch(error){result={status:'unresolved',reason:error.message}}
  if(candidate&&typeof candidate==='object')cache.set(candidate,{key,validator,result})
  return result
}

// The proofs read the slow fan along increasing v, the fast fan along
// increasing u and shock directions in the chart z=du/dv. Other
// orientations are validated in a reflected frame and mapped back.
function withAxisReflections(validator){
  return (candidate,p)=>{
    const errors=[]
    const proof=validateInAxisFrames((c,q)=>{
      try{return validator(c,q)}catch(error){errors.push(error);return null}
    },candidate,p,{accept:Boolean})
    if(proof)return proof
    // Report a frame whose fan orientation was accepted, if any.
    throw errors.find(error=>error.message!==orientationError)??errors[0]
  }
}

export const validatedKR=(candidate,p)=>cachedValidation(candidate,p,withAxisReflections(validate))

function validateReflectedRK(candidate,p){
  if(!['RK','SK','CK'].includes(candidate?.pattern)||candidate.segments?.length!==3)throw new Error('unsupported chain')
  const pattern=[...candidate.pattern].reverse().join('')
  // A horizontal leading contact must stay horizontal in the slow-block
  // chart. Central reflection reverses the speeds without swapping the axes.
  const {from,to}=candidate.segments[0]
  const horizontal=pattern==='KC'&&from?.length===2&&to?.length===2&&
    Math.abs(to[0]-from[0])>Math.abs(to[1]-from[1])
  const reflect=horizontal?([u,v])=>[-u,-v]:signedSwapState
  const reflectedFlux=horizontal?{...p,a10:-p.a10,a01:-p.a01,b10:-p.b10,b01:-p.b01}:signedSwapFlux(p)
  const reflectPoint=point=>{
    if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw new Error('invalid reflected state')
    return reflect(point)
  }
  const reflectSpeed=speed=>{
    if(!Number.isFinite(speed))throw new Error('invalid reflected speed')
    return -speed
  }
  const reflectSegment=segment=>({
    ...segment,
    family:segment.family==='slow'?'fast':segment.family==='fast'?'slow':segment.family,
    from:reflectPoint(segment.to),to:reflectPoint(segment.from),
    ...(segment.type==='rarefaction'?{
      states:[...segment.states].reverse().map(reflectPoint),
      speeds:[...segment.speeds].reverse().map(reflectSpeed),
    }:{
      speed:reflectSpeed(segment.speed),
      sonicSide:segment.sonicSide==='plus'?'minus':segment.sonicSide==='minus'?'plus':segment.sonicSide,
    }),
  })
  const reflected={
    pattern,left:reflectPoint(candidate.right),right:reflectPoint(candidate.left),
    middle:candidate.middle==null?candidate.middle:reflectPoint(candidate.middle),
    segments:[...candidate.segments].reverse().map(reflectSegment),
  }
  const proof=validate(reflected,reflectedFlux,{ordinaryShockInOriginalFrame:pattern==='KS'})
  const reflectEnclosure=horizontal?([u,v])=>[I.neg(u),I.neg(v)]:signedSwapEnclosure
  const middleState=reflectEnclosure(proof.middleState)
  // Forward Liu with fixed left trace in KR becomes backward Liu with
  // fixed sonic right trace in RK. Both speeds change sign.
  return {
    ...proof,pattern:candidate.pattern,speed:I.neg(proof.speed),
    sonicState:reflectEnclosure(proof.sonicState),middleState,
    slow:proof.fast,fast:proof.slow,
    parameterCoordinates:'reflected-'+pattern,
    ...(proof.shockSpeeds?{shockSpeeds:{0:I.neg(proof.shockSpeeds[2]),1:I.neg(proof.shockSpeeds[1])},
      liuDirection:'backward',ordinaryForwardSpeed:I.neg(proof.shockSpeeds[2])}:{}),
    ...(proof.contactSpeed?{contactSpeed:I.neg(proof.contactSpeed),contactIndex:0,liuDirection:'backward'}:{}),
    liu:{...proof.liu,direction:'backward'},
  }
}

export const validatedRK=(candidate,p)=>cachedValidation(candidate,p,withAxisReflections(validateReflectedRK))

export function validatedCompositeLiu(candidate,p){
  if(['KR','KS','KC'].includes(candidate?.pattern))return validatedKR(candidate,p)
  if(['RK','SK','CK'].includes(candidate?.pattern))return validatedRK(candidate,p)
  return null
}
