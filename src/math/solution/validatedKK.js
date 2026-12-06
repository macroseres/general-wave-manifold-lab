import * as I from '../numerics/outwardInterval.js'
import {validatedScalarFlow} from '../numerics/intervalTaylor.js'
import {encloseShootingRoot} from '../numerics/intervalShootingRoot.js'
import {signedSwapFlux,signedSwapState} from '../flux/signedSwapReflection.js'
import {dual,flowAudit,shockMap,shootingAlgebra,slowSlope,validateSonicLiu,validatedSpectrum} from './validatedKR.js'

const A=shootingAlgebra(4), interval=I.interval
const finite=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const same=(a,b)=>finite(a)&&finite(b)&&a.every((x,i)=>x===b[i])
const enclosureError=(U,V)=>Math.max(...U.map((x,i)=>I.magnitude(I.sub(interval(x),V[i]))))

function shootingSide(anchor,sonic,middle,p,offset,step){
  const slope=slowSlope(p), orientation=Math.sign(sonic[1]-anchor[1])
  if(!orientation||middle[1]===sonic[1])throw new Error('unsupported sonic or fan chart')
  const flow=validatedScalarFlow(slope,anchor[1],anchor[0],sonic[1],{step})
  const center=[sonic[1],(middle[0]-sonic[0])/(middle[1]-sonic[1])]
  const derivatives=(i,d)=>Array.from({length:4},(_,j)=>j===offset+i?d:interval(0))
  return {p,flow,center,orientation,anchor,evaluate:(x,z)=>{
    const fan=flow.at(x)
    const u=dual(fan.value,derivatives(0,slope(I.intervalAlgebra,x,fan.value)))
    const v=dual(x,derivatives(0,interval(1)))
    const shock=shockMap(A,u,v,dual(z,derivatives(1,interval(1))),p)
    return {sonic:[u.value,x],middle:[shock.u.value,shock.v.value],fan,shock}
  }}
}

function checkSide(side,result,direction,fan,shownSonic,shownMiddle,shownSpeed){
  const {p,flow,orientation,anchor}=side
  const {sonic,middle,shock}=result
  const speed=shock.speed.value
  const end=validatedSpectrum(I.intervalAlgebra,...middle,p)
  const positive=I.sub(sonic[1],interval(anchor[1]))
  if(!(I.scale(positive,orientation)[0]>0&&
    (shock.r.value[0]>0||shock.r.value[1]<0)&&I.sub(shock.S.fast.value,speed)[0]>0&&
    I.sub(speed,end.slow)[0]>0&&I.sub(end.fast,speed)[0]>0))
    throw new Error('sonic shock endpoint inequalities not validated')
  const liu=validateSonicLiu(...sonic,direction,p,{checkArcHyperbolicity:true,allowEitherOrientation:true})
  const audit=flowAudit(flow,'slow',p,result.fan,orientation)
  if(!Array.isArray(fan.states)||fan.states.length<2||fan.speeds?.length!==fan.states.length||
    !same(fan.states[0],anchor)||!same(fan.states.at(-1),shownSonic))
    throw new Error('displayed rarefaction endpoints do not match')
  if(fan.states.some((U,i)=>!finite(U)||!Number.isFinite(fan.speeds[i])||
    i>0&&(orientation*(U[1]-fan.states[i-1][1])<=0||fan.speeds[i]<fan.speeds[i-1])))
    throw new Error('displayed rarefaction states are unordered')
  const maxSampleError=Math.max(...fan.states.map(U=>
    I.magnitude(I.sub(interval(U[0]),flow.sampleAt(U[1])))))
  if(maxSampleError>1e-4)throw new Error('displayed rarefaction deviates from its enclosure')
  const sonicStateError=enclosureError(shownSonic,sonic),middleStateError=enclosureError(shownMiddle,middle)
  if(sonicStateError>1e-4)throw new Error('displayed sonic state deviates from its enclosure')
  if(middleStateError>1e-4)throw new Error('displayed middle state deviates from its enclosure')
  if(!Number.isFinite(shownSpeed)||I.magnitude(I.sub(interval(shownSpeed),speed))>1e-4)
    throw new Error('displayed shock speed deviates from its enclosure')
  return {speed,liu,fan:audit,maxSampleError,sonicStateError,middleStateError}
}

function validate(candidate,p,central=false){
  if(candidate?.pattern!=='KK'||candidate.status!=='sampled-candidate'||candidate.segments?.length!==4)
    throw new Error('unsupported chain')
  const [slow,leftShock,rightShock,fast]=candidate.segments
  if(slow.type!=='rarefaction'||slow.family!=='slow'||leftShock.type!=='shock'||leftShock.family!=='slow'||
    leftShock.sonicSide!=='minus'||rightShock.type!=='shock'||rightShock.family!=='fast'||
    rightShock.sonicSide!=='plus'||fast.type!=='rarefaction'||fast.family!=='fast')
    throw new Error('unsupported wave orientation')
  const {left,middle,right}=candidate
  if(!same(slow.from,left)||!same(slow.to,leftShock.from)||!same(leftShock.to,middle)||
    !same(rightShock.from,middle)||!same(rightShock.to,fast.from)||!same(fast.to,right))
    throw new Error('candidate junctions do not match')

  // Reflect the right K into a forward slow sonic problem and match the
  // two middle states in common coordinates.
  const P=central?([u,v])=>[-u,-v]:signedSwapState
  const rp=central?{...p,a10:-p.a10,a01:-p.a01,b10:-p.b10,b01:-p.b01}:signedSwapFlux(p)
  const step=central ? .0002 : .002
  const L=shootingSide(left,leftShock.from,middle,p,0,step)
  const R=shootingSide(P(right),P(rightShock.to),P(middle),rp,2,step)
  const evaluate=([x,z,y,w])=>{
    const l=L.evaluate(x,z),r=R.evaluate(y,w)
    const residual=[A.sub(l.shock.speed,l.shock.S.slow),A.sub(r.shock.speed,r.shock.S.slow),
      A.add(l.shock.u,central?r.shock.u:r.shock.v),A.add(l.shock.v,central?r.shock.v:r.shock.u)]
    return {values:residual.map(q=>q.value),jacobian:residual.map(q=>q.derivatives),l,r}
  }
  const center=[...L.center,...R.center]
  let enclosed
  for(const radius of [.0000001,.000001,.00001,.0001,.001]){
    try{enclosed=encloseShootingRoot(center,evaluate,radius);break}catch(error){
      if(radius===.001)throw error
    }
  }
  const {box,contraction}=enclosed,{l,r}=evaluate(box)
  const leftCheck=checkSide(L,l,box[1],slow,leftShock.from,middle,leftShock.speed)
  if(!fast.states?.every(finite)||!fast.speeds?.every(Number.isFinite))
    throw new Error('displayed fast rarefaction data are incomplete')
  const reflectedFan={states:[...fast.states].reverse().map(P),speeds:[...fast.speeds].reverse().map(s=>-s)}
  const rightCheck=checkSide(R,r,box[3],reflectedFan,P(rightShock.to),P(middle),-rightShock.speed)
  const shockSpeeds={1:leftCheck.speed,2:I.neg(rightCheck.speed)}
  const gap=I.sub(shockSpeeds[2],shockSpeeds[1])
  if(gap[0]<=0)throw new Error('sonic shock ordering not validated')
  return {status:'validated',criterion:'Liu',pattern:'KK',middleState:l.middle,
    sonicStates:[l.sonic,(central?r.sonic:[r.sonic[1],r.sonic[0]]).map(I.neg)],shockSpeeds,
    minimumWaveGap:gap[0],contraction,slow:leftCheck.fan,fast:rightCheck.fan,
    liu:{1:{...leftCheck.liu,direction:'forward'},2:{...rightCheck.liu,direction:'backward'}},
    maximumSampleError:Math.max(leftCheck.maxSampleError,rightCheck.maxSampleError),
    sonicStateError:Math.max(leftCheck.sonicStateError,rightCheck.sonicStateError),
    middleStateError:Math.max(leftCheck.middleStateError,rightCheck.middleStateError),
    selfSimilarAssembly:'validated'}
}

const cache=new WeakMap()
export function validatedKK(candidate,p){
  if(candidate?.pattern!=='KK')return null
  const key=JSON.stringify([p,candidate.status,candidate.left,candidate.middle,candidate.right,candidate.segments])
  const cached=cache.get(candidate)
  if(cached?.key===key)return cached.proof
  let proof
  try{proof=validate(candidate,p)}catch{
    try{proof=validate(candidate,p,true)}
    catch(error){proof={status:'unresolved',reason:error.message}}
  }
  cache.set(candidate,{key,proof})
  return proof
}
