import * as I from '../numerics/outwardInterval.js'
import {validatedScalarFlow} from '../numerics/intervalTaylor.js'
import {fastSlope,flowAudit,slowSlope,validatedSpectrum} from './validatedKR.js'

const finite=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const near=(U,V)=>finite(U)&&U.every((x,i)=>Math.abs(x-V[i])<=1e-6)

/** Two curved rarefactions. The slow integral curve through U_L is a graph
 * u(v) and the fast integral curve through U_R a graph v(u), both enclosed by
 * validated Taylor flows. A sign change of v_fast(u_slow(v))-v on a small
 * bracket encloses their intersection U_M; the characteristic speeds then
 * grow strictly along each fan and stay separated at U_M.
 */
function curvedRRWithStep(candidate,p,step){
  const {left,middle,right,fans}=candidate
  if(![left,middle,right].every(finite)||fans?.length!==2||fans[0].family!=='slow'||fans[1].family!=='fast')return null
  for(const [fan,from,to] of [[fans[0],left,middle],[fans[1],middle,right]]){
    if(!Array.isArray(fan.states)||fan.states.length<2||fan.speeds?.length!==fan.states.length||
      !near(fan.states[0],from)||!near(fan.states.at(-1),to))return null
  }
  const slowOrientation=Math.sign(middle[1]-left[1]),fastOrientation=Math.sign(right[0]-middle[0])
  if(!slowOrientation||!fastOrientation)return null

  // The step is only a cap: the flow shrinks it wherever the enclosure needs.
  const slowFlow=validatedScalarFlow(slowSlope(p),left[1],left[0],middle[1],{step})
  const fastFlow=validatedScalarFlow(fastSlope(p),right[0],right[1],middle[0],{step})
  const gapAt=v=>{
    const u=slowFlow.at(I.interval(v)).value
    return I.sub(fastFlow.at(u).value,I.interval(v))
  }
  let box=null
  for(const radius of [1e-8,1e-7,1e-6,1e-5]){
    const lo=middle[1]-radius,hi=middle[1]+radius
    // The bracket must stay on the far side of U_L along the slow fan.
    if(slowOrientation*(slowOrientation>0?lo-left[1]:hi-left[1])<=0)return null
    const a=gapAt(lo),b=gapAt(hi)
    if(a[1]<0&&b[0]>0||a[0]>0&&b[1]<0){box=I.interval(lo,hi);break}
  }
  if(!box)return null

  const slowEnd=slowFlow.at(box),uBox=slowEnd.value,fastEnd=fastFlow.at(uBox)
  const M=[uBox,box]
  if(!(fastOrientation*(fastOrientation>0?right[0]-uBox[1]:right[0]-uBox[0])>0))return null
  const slowAudit=flowAudit(slowFlow,'slow',p,slowEnd,slowOrientation)
  const fastAudit=flowAudit(fastFlow,'fast',p,fastEnd,fastOrientation)

  const spectrum=U=>validatedSpectrum(I.intervalAlgebra,...U,p)
  const SL=spectrum(left.map(x=>I.interval(x))),SM=spectrum(M),SR=spectrum(right.map(x=>I.interval(x)))
  const minimumWaveGap=I.sub(SM.fast,SM.slow)[0]
  if(!(minimumWaveGap>0))return null

  // Displayed samples lie on the enclosed curves with nondecreasing speeds.
  const matches=(fan,flow,axis)=>fan.states.every((U,i)=>finite(U)&&Number.isFinite(fan.speeds[i])&&
    (i===0||fan.speeds[i]>=fan.speeds[i-1])&&I.magnitude(I.sub(I.interval(U[1-axis]),flow.sampleAt(U[axis])))<=1e-5)
  if(!matches(fans[0],slowFlow,1)||!matches(fans[1],fastFlow,0))return null
  if(middle.some((x,i)=>I.magnitude(I.sub(I.interval(x),M[i]))>1e-5))return null

  return {status:'validated',pattern:'RR',criterion:'two-rarefactions',middleState:M,
    fanSpeedEnclosures:{0:[SL.slow,SM.slow],1:[SM.fast,SR.fast]},minimumWaveGap,
    slow:slowAudit,fast:fastAudit,curved:true,selfSimilarAssembly:'validated'}
}

/** Coarse step caps first: wider Taylor tubes are much cheaper but can lose
 * the growth margin near a weak end of a fan, so a failure is retried fine. */
export function validatedCurvedRR(candidate,p){
  try{
    const coarse=curvedRRWithStep(candidate,p,.005)
    if(coarse)return coarse
  }catch{ /* Retried below with the finer default step. */ }
  return curvedRRWithStep(candidate,p,.001)
}
