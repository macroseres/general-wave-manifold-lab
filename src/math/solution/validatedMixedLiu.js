import * as I from '../numerics/outwardInterval.js'
import {validateInAxisFrames} from './axisReflectedValidation.js'
import {validatedCurvedRR} from './validatedCurvedRR.js'
import {signedSwapFlux,signedSwapState} from '../flux/signedSwapReflection.js'
import {validatedCurvedRS} from './validatedCurvedRS.js'

const point=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const value=I.interval
const close=(U,V)=>point(U)&&Math.hypot(U[0]-V[0],U[1]-V[1])<=1e-6
// These products are exact in binary64. For a different nonzero anchor,
// hold the certificate unless exact cancellation has been established.
const zeroTransverse=(linear,mixed,anchor)=>{
  if(!Number.isFinite(mixed))return false
  if(mixed===0||anchor===0)return linear===0
  return Math.abs(anchor)===1&&linear===-mixed*anchor
}

/** Exact scalar waves on coordinate lines, with outward-rounded
 * bounds for the family separation, speed inequalities and displayed data. */
function validateStraightRS(candidate,p){
  const {left,right,middle,fanStates,fanSpeeds,shockSpeed}=candidate
  if(!point(left)||!point(right)||!Number.isFinite(shockSpeed))return null
  const M=[right[0],left[1]]
  // F₂ is constant along v=vL; F₁ is constant along u=uR.
  if(p.b20!==0||p.a02!==0||!zeroTransverse(p.b10,p.b11,M[1])||
    !zeroTransverse(p.a01,p.a11,M[0]))return null
  if(!close(middle,M)||!Array.isArray(fanStates)||fanStates.length<2||
    fanSpeeds?.length!==fanStates.length||!close(fanStates[0],left)||!close(fanStates.at(-1),M))return null

  const linear=(base,cross,anchor)=>I.add(value(base),I.scale(value(anchor),cross))
  const derivative=(coefficient,offset,state)=>I.add(I.scale(I.scale(state,coefficient),2),offset)
  const slowSlope=linear(p.a10,p.a11,M[1])
  const fastSlope=linear(p.b01,p.b11,M[0])
  const slow=u=>derivative(p.a20,slowSlope,u)
  const fast=v=>derivative(p.b02,fastSlope,v)
  const fanStart=slow(value(left[0])),fanEnd=slow(value(right[0]))
  const fastLeft=fast(value(left[1])),fastRight=fast(value(right[1]))
  // On both lines the Jacobian is triangular. Check its diagonal ordering
  // throughout each wave, including the transverse eigenvalue.
  const transverseFast=derivative(p.b02,linear(p.b01,p.b11,left[0]),value(M[1]))
  const transverseSlow=derivative(p.a20,linear(p.a10,p.a11,right[1]),value(M[0]))
  const fanSeparation=I.sub(I.hull(transverseFast,fastLeft),I.hull(fanStart,fanEnd))
  const shockSeparation=I.sub(I.hull(fastLeft,fastRight),I.hull(fanEnd,transverseSlow))
  const shock=I.add(fastSlope,I.scale(I.add(value(left[1]),value(right[1])),p.b02))
  const gap=I.sub(shock,fanEnd)
  if(!(fanSeparation[0]>0&&shockSeparation[0]>0&&I.sub(fanEnd,fanStart)[0]>0&&
    I.sub(fastLeft,shock)[0]>0&&I.sub(shock,fastRight)[0]>0&&gap[0]>0&&
    I.magnitude(I.sub(value(shockSpeed),shock))<=1e-6))return null

  for(const [i,U] of fanStates.entries()){
    if(!point(U)||Math.abs(U[1]-left[1])>1e-6||!Number.isFinite(fanSpeeds[i])||
      (i>0&&fanSpeeds[i]<fanSpeeds[i-1])||
      I.magnitude(I.sub(value(fanSpeeds[i]),slow(value(U[0]))))>1e-6)return null
  }
  // The secant is b01+b11*u_right+b02(v_left+v). Its difference from the full
  // shock speed is b02(v-v_right), nonnegative on the closed segment
  // by the strict endpoint Lax inequalities just checked.
  return {status:'validated',pattern:'RS',criterion:'Liu',middleState:M.map(x=>value(x)),
    speed:shock,fanSpeeds:[fanStart,fanEnd],minimumWaveGap:gap[0],
    coupled:p.a11!==0||p.b11!==0,
    liu:{status:'validated',direction:'forward'},selfSimilarAssembly:'validated'}
}

const validateRS=(candidate,p)=>validateStraightRS(candidate,p)??validatedCurvedRS(candidate,p)

function matchesStraightFan(fan,axis,from,to,speedAt){
  const {states,speeds}=fan
  if(!Array.isArray(states)||states.length<2||!Array.isArray(speeds)||speeds.length!==states.length||
    !close(states[0],from)||!close(states.at(-1),to))return false
  const lo=Math.min(from[axis],to[axis]),hi=Math.max(from[axis],to[axis])
  return states.every((U,i)=>point(U)&&Math.abs(U[1-axis]-from[1-axis])<=1e-6&&
    U[axis]>=lo-1e-6&&U[axis]<=hi+1e-6&&matchesSpeed(speeds[i],speedAt(value(U[axis])))&&
    (i===0||speeds[i]>=speeds[i-1]))
}

function validateStraightRR(candidate,p){
  const {left,right,middle,fans}=candidate
  if(!point(left)||!point(right)||fans?.length!==2)return null
  const M=[right[0],left[1]]
  if(!close(middle,M)||fans[0].family!=='slow'||fans[1].family!=='fast'||
    p.b20!==0||p.a02!==0||!zeroTransverse(p.b10,p.b11,M[1])||
    !zeroTransverse(p.a01,p.a11,M[0]))return null

  // Each invariant line has an affine characteristic speed. The fans
  // meet at the exact intersection of the two lines through the data.
  const [uL,uM,vM,vR]=[left[0],M[0],M[1],right[1]].map(x=>value(x))
  const slope=(base,cross,anchor,quadratic,s)=>I.add(
    I.add(value(base),I.scale(anchor,cross)),I.scale(I.scale(s,quadratic),2))
  const slow=(u,v)=>slope(p.a10,p.a11,v,p.a20,u)
  const fast=(u,v)=>slope(p.b01,p.b11,u,p.b02,v)
  const slowSpeeds=[slow(uL,vM),slow(uM,vM)]
  const fastSpeeds=[fast(uM,vM),fast(uM,vR)]
  const minimumWaveGap=I.sub(fastSpeeds[0],slowSpeeds[1])[0]
  if([I.sub(slowSpeeds[1],slowSpeeds[0]),I.sub(fastSpeeds[1],fastSpeeds[0]),
    I.sub(I.hull(fast(uL,vM),fastSpeeds[0]),I.hull(...slowSpeeds)),
    I.sub(I.hull(...fastSpeeds),I.hull(slowSpeeds[1],slow(uM,vR)))].some(bound=>bound[0]<=0)||
    minimumWaveGap<=0||!matchesStraightFan(fans[0],0,left,M,u=>slow(u,vM))||
    !matchesStraightFan(fans[1],1,M,right,v=>fast(uM,v)))return null
  return {status:'validated',pattern:'RR',criterion:'two-rarefactions',middleState:M.map(x=>value(x)),
    fanSpeedEnclosures:{0:slowSpeeds,1:fastSpeeds},minimumWaveGap,selfSimilarAssembly:'validated'}
}

function validateStraightContactChain(candidate,p){
  const {left,right,middle,segments,pattern}=candidate
  if(!point(left)||!point(right)||segments?.length!==2)return null
  const [wave,contact]=segments
  const fan=pattern==='RC'
  const twoContacts=pattern==='CC'
  const M=[right[0],left[1]]
  if(wave.type!==(fan?'rarefaction':twoContacts?'contact':'shock')||wave.family!=='slow'||wave.sonicSide!=null||
    contact.type!=='contact'||contact.family!=='fast'||!close(middle,M)||
    !close(wave.from,left)||!close(wave.to,M)||!close(contact.from,M)||!close(contact.to,right)||
    !Number.isFinite(contact.speed)||M[1]===right[1])return null

  // The transverse flux is constant on each wave line. On the contact
  // line the longitudinal flux is affine, so its derivative is the RH speed.
  if(p.b20!==0||p.a02!==0||p.b02!==0||
    !zeroTransverse(p.b10,p.b11,M[1])||!zeroTransverse(p.a01,p.a11,M[0]))return null
  const [uL,uR,vL,vR]=[left[0],right[0],left[1],right[1]].map(x=>value(x))
  const slow=(u,v)=>I.add(I.add(value(p.a10),I.scale(v,p.a11)),I.scale(I.scale(u,p.a20),2))
  const fast=u=>I.add(value(p.b01),I.scale(u,p.b11))
  const slowLeft=slow(uL,vL),slowMiddle=slow(uR,vL)
  const contactSpeed=fast(uR)
  const speed=fan||twoContacts?slowMiddle:
    I.add(I.add(value(p.a10),I.scale(vL,p.a11)),I.scale(I.add(uL,uR),p.a20))
  const minimumWaveGap=I.sub(contactSpeed,speed)[0]
  if([I.sub(I.hull(fast(uL),contactSpeed),I.hull(slowLeft,slowMiddle)),
    I.sub(contactSpeed,I.hull(slowMiddle,slow(uR,vR)))].some(bound=>bound[0]<=0)||
    minimumWaveGap<=0||!matchesSpeed(contact.speed,contactSpeed))return null

  const common={status:'validated',pattern,middleState:M.map(x=>value(x)),
    minimumWaveGap,selfSimilarAssembly:'validated'}
  if(twoContacts){
    // The first restricted flux must also be affine, with a nonzero jump.
    if(p.a20!==0||left[0]===M[0]||!matchesSpeed(wave.speed,speed))return null
    return {...common,criterion:'two-contacts',
      contactSpeeds:{0:speed,1:contactSpeed}}
  }
  if(fan){
    if(I.sub(slowMiddle,slowLeft)[0]<=0||
      !matchesStraightFan(wave,0,left,M,u=>slow(u,vL)))return null
    // On this invariant line the exact characteristic speed is affine.
    // Strict growth at the endpoints therefore gives growth throughout.
    return {...common,contactSpeed,contactIndex:1,criterion:'rarefaction-contact',
      fanIndex:0,fanSpeeds:[slowLeft,slowMiddle]}
  }
  if(I.sub(slowLeft,speed)[0]<=0||I.sub(speed,slowMiddle)[0]<=0||
    !matchesSpeed(wave.speed,speed))return null

  // On the horizontal Hugoniot segment the secant speed minus the final
  // speed is a20*(u-uR). Its endpoint values are positive and zero.
  return {...common,contactSpeed,contactIndex:1,criterion:'Liu',speed,
    liu:{status:'validated',direction:'forward'}}
}

const matchesSpeed=(shown,enclosure)=>Number.isFinite(shown)&&
  I.magnitude(I.sub(value(shown),enclosure))<=1e-6

function validateContactChain(candidate,p){
  const {left,right,middle,segments,pattern}=candidate
  if(pattern==='SC'||pattern==='RC'||pattern==='CC')return validateStraightContactChain(candidate,p)
  if(![left,right,middle].every(point)||segments?.length!==2||
    !segments.every(wave=>point(wave.from)&&point(wave.to)))return null
  const fan=segments[1]
  if(pattern==='CR'&&(!Array.isArray(fan.states)||!fan.states.every(point)||
    !Array.isArray(fan.speeds)||!fan.speeds.every(Number.isFinite)))return null
  const proof=validateStraightContactChain({
    pattern:pattern==='CR'?'RC':'SC',
    left:signedSwapState(right),right:signedSwapState(left),middle:signedSwapState(middle),
    segments:[...segments].reverse().map(wave=>({...wave,
      from:signedSwapState(wave.to),to:signedSwapState(wave.from),
      ...(wave.type==='rarefaction'?{
        states:[...wave.states].reverse().map(signedSwapState),speeds:[...wave.speeds].reverse().map(s=>-s),
      }:{speed:Number.isFinite(wave.speed)?-wave.speed:NaN}),
      family:wave.family==='fast'?'slow':wave.family==='slow'?'fast':wave.family,
    })),
  },signedSwapFlux(p))
  if(!proof)return null
  const [u,v]=proof.middleState
  return {...proof,pattern,middleState:[I.neg(v),I.neg(u)],
    contactSpeed:I.neg(proof.contactSpeed),contactIndex:0,
    ...(proof.fanSpeeds?{fanIndex:1,fanSpeeds:[...proof.fanSpeeds].reverse().map(I.neg)}:
      {speed:I.neg(proof.speed),liu:{...proof.liu,direction:'backward'}})}
}

function validatedMixedLiuInFrame(candidate,p){
  if(candidate?.status!=='sampled-candidate')return null
  try{
    if(candidate.kind==='contact-chain'&&['SC','CS','RC','CR','CC'].includes(candidate.pattern))
      return validateContactChain(candidate,p)
    if(candidate.segments!=null)return null
    if(candidate.pattern==='RR'&&candidate.kind==='two-rarefaction')return validateStraightRR(candidate,p)??validatedCurvedRR(candidate,p)
    if(candidate.pattern==='RS'&&candidate.kind==='rarefaction-shock')return validateRS(candidate,p)
    if(candidate.pattern!=='SR'||candidate.kind!=='shock-rarefaction')return null
    if(![candidate.left,candidate.middle,candidate.right].every(point)||
      !candidate.fanStates?.every(point)||!candidate.fanSpeeds?.every(Number.isFinite)||
      !Number.isFinite(candidate.shockSpeed))return null
    const reflected={
      left:signedSwapState(candidate.right),right:signedSwapState(candidate.left),
      middle:signedSwapState(candidate.middle),
      fanStates:[...candidate.fanStates].reverse().map(signedSwapState),
      fanSpeeds:[...candidate.fanSpeeds].reverse().map(speed=>-speed),
      shockSpeed:-candidate.shockSpeed,
    }
    const proof=validateRS(reflected,signedSwapFlux(p))
    if(!proof)return null
    const [u,v]=proof.middleState
    if(proof.status==='rejected')return {...proof,pattern:'SR',middleState:[I.neg(v),I.neg(u)]}
    return {...proof,pattern:'SR',middleState:[I.neg(v),I.neg(u)],speed:I.neg(proof.speed),
      slow:undefined,fast:proof.slow,fanSpeeds:[...proof.fanSpeeds].reverse().map(I.neg),
      liu:{...proof.liu,direction:'backward'}}
  }catch{
    return null
  }
}

/** Proofs read fans along fixed state axes; try every axis frame. A rejection
 * found in the original frame is kept when no frame validates the chain. */
export const validatedMixedLiu=(candidate,p)=>validateInAxisFrames(validatedMixedLiuInFrame,candidate,p)
