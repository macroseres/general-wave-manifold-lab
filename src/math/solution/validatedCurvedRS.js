import * as I from '../numerics/outwardInterval.js'
import {taylorAlgebra,validatedScalarFlow} from '../numerics/intervalTaylor.js'
import {slowSlope,validatedSpectrum} from './validatedKR.js'
import {intervalFlux,validatedForwardShockSpeed} from './validatedSS.js'

const {interval:value,sub,mul}=I
const algebra=I.intervalAlgebra
const finite=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const excludesZero=x=>x[0]>0||x[1]<0
const near=(U,V)=>finite(U)&&U.every((x,i)=>Math.abs(x-V[i])<=1e-6)
// Returned where wider Taylor tubes, not the chain itself, may be at fault.
const stepSensitive={status:'step-sensitive'}

/** A sign-changing RH residual on a validated, monotone fan chart
 * encloses the continuous fan–shock junction. */
function curvedRSWithStep(candidate,p,step){
  const {left,middle,right,fanStates,fanSpeeds,shockSpeed}=candidate
  if(![left,middle,right].every(finite)||!Number.isFinite(shockSpeed)||
    !Array.isArray(fanStates)||fanStates.length<2||fanSpeeds?.length!==fanStates.length||
    !near(fanStates[0],left)||!near(fanStates.at(-1),middle))return null

  const axis=middle[0]>left[0]?0:1
  const orientation=Math.sign(middle[axis]-left[axis])
  if(!orientation)return null
  const coordinate=(t,y)=>axis===0?[t,y]:[y,t]
  const field=axis===1?slowSlope(p):(A,u,v)=>{
    const S=validatedSpectrum(A,u,v,p)
    return A.div(S.c,A.sub(S.slow,S.d))
  }
  // The bracket stays close to the junction displayed by the constructor.
  const box=value(middle[axis]-1e-7,middle[axis]+1e-7)
  if(orientation*(box[orientation>0?0:1]-left[axis])<=0)return null
  const flow=validatedScalarFlow(field,left[axis],left[1-axis],middle[axis],{step:step(axis)})
  const R=right.map(x=>value(x)), fR=intervalFlux(R,p)
  const incidence=t=>{
    const time=value(t)
    const [x,y]=coordinate(time,flow.at(time).value)
    const F=intervalFlux([x,y],p)
    return sub(mul(sub(x,R[0]),sub(F[1],fR[1])),mul(sub(y,R[1]),sub(F[0],fR[0])))
  }
  const low=incidence(box[0]),high=incidence(box[1])
  if(!(low[1]<0&&high[0]>0||high[1]<0&&low[0]>0))return stepSensitive
  const end=flow.at(box),M=coordinate(box,end.value)
  if(M.some((x,i)=>I.magnitude(sub(x,value(middle[i])))>1e-5))return stepSensitive

  const T=taylorAlgebra(1)
  const tangent=(t,y)=>[[t,value(1)],[y,field(algebra,t,y)]]
  const endpointGrowth=I.scale(validatedSpectrum(T,...coordinate(...tangent(box,end.value)),p).slow[1],orientation)
  if(endpointGrowth[1]<0)return {status:'rejected',pattern:'RS',criterion:'Liu',
    reason:'rarefaction-speed-decrease',middleState:M,endpointGrowth}
  // Nonzero change of slope at the start rules out a straight rarefaction.
  if(!excludesZero(field(T,...tangent(value(left[axis]),value(left[1-axis])))[1]))return null
  let minimumDelta=Infinity
  for(const {time,tube} of [...flow.tubes,end]){
    const S=validatedSpectrum(T,...coordinate(...tangent(time,tube)),p)
    if(!(S.delta[0][0]>0&&I.scale(S.slow[1],orientation)[0]>0))return stepSensitive
    minimumDelta=Math.min(minimumDelta,S.delta[0][0])
  }
  const fanStart=validatedSpectrum(algebra,...left.map(x=>value(x)),p).slow
  const fanEnd=validatedSpectrum(algebra,...M,p).slow
  const speed=validatedForwardShockSpeed(M,R,1,p,{checkArcHyperbolicity:true})
  if(!speed||I.magnitude(sub(value(shockSpeed),speed))>1e-5)return null
  const gap=sub(speed,fanEnd)
  if(!(gap[0]>0))return null

  for(const [i,U] of fanStates.entries()){
    if(!finite(U)||!Number.isFinite(fanSpeeds[i])||
      (i>0&&(orientation*(U[axis]-fanStates[i-1][axis])<=0||fanSpeeds[i]<fanSpeeds[i-1])))return null
    const t=value(U[axis]),y=flow.sampleAt(U[axis])
    if(I.magnitude(sub(value(U[1-axis]),y))>1e-5||
      I.magnitude(sub(value(fanSpeeds[i]),validatedSpectrum(algebra,...coordinate(t,y),p).slow))>1e-5)return stepSensitive
  }
  return {status:'validated',pattern:'RS',criterion:'Liu',middleState:M,speed,
    fanSpeeds:[fanStart,fanEnd],slow:{minimumDelta},minimumWaveGap:gap[0],coupled:true,curved:true,
    liu:{status:'validated',direction:'forward'},selfSimilarAssembly:'validated'}
}

/** Coarse step caps first. Only the slow fan read along v used a finer cap,
 * and only failures that wider Taylor tubes can cause are retried with it. */
export function validatedCurvedRS(candidate,p){
  let coarse
  try{coarse=curvedRSWithStep(candidate,p,()=>.005)}catch{coarse=stepSensitive}
  const alongV=Array.isArray(candidate?.middle)&&Array.isArray(candidate?.left)&&!(candidate.middle[0]>candidate.left[0])
  if(coarse!==stepSensitive||!alongV)return coarse===stepSensitive?null:coarse
  const fine=curvedRSWithStep(candidate,p,axis=>axis===1?.0001:.005)
  return fine===stepSensitive?null:fine
}
