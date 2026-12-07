import * as I from '../numerics/outwardInterval.js'
import {reflectEnclosure,validateInAxisFrames} from './axisReflectedValidation.js'
import {axisReflections,isIdentityReflection,reflectAxesFlux} from '../flux/axisReflection.js'

const {interval:c,add,sub,mul,div,scale}=I
const sum=values=>values.reduce(add,c(0))
const difference=(a,b)=>a.map((x,i)=>sub(x,b[i]))
const cross=(a,b)=>sub(mul(a[0],b[1]),mul(a[1],b[0]))
const excludesZero=a=>a[0]>0||a[1]<0
const evaluate=(coefficients,z)=>coefficients.reduceRight((acc,x)=>add(x,mul(z,acc)),c(0))

function fluxRow(u,v,a,b,d,e,f){
  return sum([scale(mul(u,u),a),scale(mul(u,v),b),scale(mul(v,v),d),scale(u,e),scale(v,f)])
}
export const intervalFlux=([u,v],p)=>[
  fluxRow(u,v,p.a20,p.a11,p.a02,p.a10,p.a01),
  fluxRow(u,v,p.b20,p.b11,p.b02,p.b10,p.b01),
]
const jacobian=([u,v],p)=>[
  [sum([scale(u,2*p.a20),scale(v,p.a11),c(p.a10)]),sum([scale(u,p.a11),scale(v,2*p.a02),c(p.a01)])],
  [sum([scale(u,2*p.b20),scale(v,p.b11),c(p.b10)]),sum([scale(u,p.b11),scale(v,2*p.b02),c(p.b01)])],
]

function encloseMiddle(left,seed,right,p){
  const fl=intervalFlux(left,p),fr=intervalFlux(right,p)
  // Reversing the second jump keeps its determinant equation unchanged.
  const equations=middle=>{
    const fm=intervalFlux(middle,p),J=jacobian(middle,p)
    const jumps=[difference(middle,left),difference(middle,right)]
    const fluxJumps=[difference(fm,fl),difference(fm,fr)]
    return {residual:jumps.map((d,i)=>cross(d,fluxJumps[i])),
      derivative:jumps.map((d,i)=>[0,1].map(j=>add(
        cross(j===0?[c(1),c(0)]:[c(0),c(1)],fluxJumps[i]),cross(d,[J[0][j],J[1][j]]))))}
  }
  const center=seed.map(x=>c(x)),initial=center.map(x=>add(x,c(-1e-5,1e-5)))
  const atCenter=equations(center)
  const [[a,b],[d,e]]=atCenter.derivative.map(row=>row.map(I.midpoint))
  const det=a*e-b*d
  const C=[[e/det,-b/det],[-d/det,a/det]].map(row=>row.map(x=>c(x)))
  if(!excludesZero(cross(C[0],C[1])))return null
  let box=initial
  for(let iteration=0;iteration<4;iteration++){
    const {derivative}=equations(box.map((x,i)=>I.hull(x,center[i])))
    const remainder=C.map((row,i)=>[0,1].map(j=>sub(c(i===j?1:0),
      sum(row.map((x,k)=>mul(x,derivative[k][j]))))))
    const image=center.map((x,i)=>add(sub(x,sum(C[i].map((y,j)=>mul(y,atCenter.residual[j])))),
      sum(remainder[i].map((y,j)=>mul(y,sub(box[j],center[j]))))))
    if(!image.every((x,i)=>I.interior(box[i],x)))return iteration===0?null:box
    box=image
  }
  return box
}

function discriminant([[a,b],[d,e]]){
  const difference=sub(a,e)
  return add(mul(difference,difference),scale(mul(b,d),4))
}

function spectrum(J){
  const [[a],[,e]]=J
  const gap=I.sqrt(discriminant(J))
  const trace=add(a,e)
  return [scale(sub(trace,gap),.5),scale(add(trace,gap),.5)]
}

function forwardShockSpeedInFrame(left,right,family,p,{checkArcHyperbolicity=false}={}){
  const jump=difference(right,left)
  const end=div(jump[0],jump[1])
  // For a quadratic flux the jump is exactly DF at the midpoint times
  // the state difference. Choose a component with a resolved denominator.
  const [[am,bm],[dm,em]]=jacobian(left.map((x,i)=>scale(add(x,right[i]),.5)),p)
  const speed=excludesZero(jump[0])&&I.magnitude(jump[0])>I.magnitude(jump[1])?
    add(am,mul(bm,div(jump[1],jump[0]))):add(em,mul(dm,end))
  const J=jacobian(left,p),L=spectrum(J),R=spectrum(jacobian(right,p))
  const other=1-family
  const transverse=family===0?[sub(L[other],speed),sub(R[other],speed)]:
    [sub(speed,L[other]),sub(speed,R[other])]
  if([sub(L[family],speed),sub(speed,R[family]),...transverse].some(x=>x[0]<=0))return null

  const [[a,b],[d,e]]=J
  const directionOf=lambda=>{
    const firstRow=sub(lambda,a)
    return excludesZero(firstRow)?div(b,firstRow):div(sub(lambda,e),d)
  }
  const start=directionOf(L[family])
  // With d exactly zero and lambda != e, the second row forces a horizontal
  // eigenvector: its root sits at z = infinity, outside any finite range.
  const horizontalOther=d[0]===0&&d[1]===0&&!excludesZero(sub(L[other],a))&&excludesZero(sub(L[other],e))
  const otherRoot=horizontalOther?null:directionOf(L[other])
  const range=I.hull(start,end)
  const direction=sub(start,end)
  if(!excludesZero(direction)||otherRoot&&!(otherRoot[1]<range[0]||otherRoot[0]>range[1]))return null
  const denominator=[c(-p.a02),sub(c(p.b02),c(p.a11)),sub(c(p.b11),c(p.a20)),c(p.b20)]
  const hyperbolicOn=(slice,depth)=>{
    const N=sub(mul(slice,add(mul(d,slice),e)),add(mul(a,slice),b))
    const amplitude=div(I.neg(N),evaluate(denominator,slice))
    const state=[add(left[0],mul(amplitude,slice)),add(left[1],amplitude)]
    const delta=discriminant(jacobian(state,p))
    if(delta[0]>0)return true
    if(delta[1]<=0||depth===0)return false
    const mid=I.midpoint(slice)
    return hyperbolicOn([slice[0],mid],depth-1)&&hyperbolicOn([mid,slice[1]],depth-1)
  }
  // Bound the denominator throughout the chart, including its endpoints.
  let denominatorSign
  for(let i=0;i<32;i++){
    const slice=add(c(range[0]),mul(sub(c(range[1]),c(range[0])),c(i/32,(i+1)/32)))
    const value=evaluate(denominator,slice)
    if(!excludesZero(value)||denominatorSign&&Math.sign(value[0])!==denominatorSign)return null
    denominatorSign=Math.sign(value[0])
    if(checkArcHyperbolicity&&!hyperbolicOn(slice,7))return null
  }
  // RH makes the numerator of sigma(z)-speed vanish exactly at z=end.
  const A=sub(a,speed),E=sub(e,speed)
  const cubic=sub(scale(A,p.b20),scale(d,p.a20))
  const quadratic=sub(add(scale(A,p.b11),scale(b,p.b20)),add(scale(d,p.a11),scale(E,p.a20)))
  const linear=sub(add(scale(A,p.b02),scale(b,p.b11)),add(scale(d,p.a02),scale(E,p.a11)))
  const q1=add(quadratic,mul(end,cubic)),q0=add(linear,mul(end,q1))
  const q=[q0,q1,cubic]
  const atStart=evaluate(q,start),atEnd=evaluate(q,end)
  // The three Bernstein coefficients enclose the quadratic on [start,end].
  const inner=add(atStart,scale(mul(sub(end,start),add(q1,scale(mul(cubic,start),2))),.5))
  const sign=Math.sign(direction[0])*denominatorSign
  const positiveBernstein=(a,b,c,depth)=>{
    if(a[0]>0&&b[0]>0&&c[0]>0)return true
    if(a[0]<=0||c[0]<=0||depth===0)return false
    const ab=scale(add(a,b),.5),bc=scale(add(b,c),.5)
    const midpoint=scale(add(ab,bc),.5)
    return positiveBernstein(a,ab,midpoint,depth-1)&&positiveBernstein(midpoint,bc,c,depth-1)
  }
  if(!positiveBernstein(...[atStart,inner,atEnd].map(value=>scale(value,sign)),8))return null
  return speed
}

// For these anchors the products are exact in binary64; otherwise hold.
const zeroTransverse=(linear,mixed,anchor)=>{
  if(!Number.isFinite(mixed))return false
  if(mixed===0||anchor===0)return linear===0
  return Math.abs(anchor)===1&&linear===-mixed*anchor
}

/** Two shocks on coordinate lines: slow along v=v_L, fast along u=u_R.
 * There the Jacobian is triangular and each jump is a scalar shock of a
 * quadratic flux, whose speed is exact and for which the strict Lax
 * inequalities imply Oleinik's chord condition, hence Liu. The general
 * proof cannot see these jumps: its Hugoniot chart degenerates on them. */
function straightSS(candidate,p){
  const [left,shown,right]=candidate.states
  const M=[right[0],left[1]]
  if(p.b20!==0||p.a02!==0||!zeroTransverse(p.b10,p.b11,M[1])||!zeroTransverse(p.a01,p.a11,M[0])||
    Math.hypot(shown[0]-M[0],shown[1]-M[1])>1e-6||left[0]===M[0]||M[1]===right[1])return null
  const [uL,uM,vM,vR]=[left[0],M[0],M[1],right[1]].map(x=>c(x))
  // Diagonal entries of the Jacobian on each line.
  const slowOn=u=>add(add(scale(u,2*p.a20),scale(vM,p.a11)),c(p.a10))
  const fastOnSlowLine=u=>add(add(scale(u,p.b11),scale(vM,2*p.b02)),c(p.b01))
  const fastOn=v=>add(add(scale(v,2*p.b02),scale(uM,p.b11)),c(p.b01))
  const slowOnFastLine=v=>add(add(scale(uM,2*p.a20),scale(v,p.a11)),c(p.a10))
  const slow=add(add(scale(add(uL,uM),p.a20),scale(vM,p.a11)),c(p.a10))
  const fast=add(add(scale(add(vM,vR),p.b02),scale(uM,p.b11)),c(p.b01))
  const positive=[
    // The diagonal entry named slow is the smaller eigenvalue at every end state.
    sub(fastOnSlowLine(uL),slowOn(uL)),sub(fastOnSlowLine(uM),slowOn(uM)),
    sub(fastOn(vM),slowOnFastLine(vM)),sub(fastOn(vR),slowOnFastLine(vR)),
    sub(slowOn(uL),slow),sub(slow,slowOn(uM)),
    sub(fastOnSlowLine(uL),slow),sub(fastOnSlowLine(uM),slow),
    sub(fastOn(vM),fast),sub(fast,fastOn(vR)),
    sub(fast,slowOnFastLine(vM)),sub(fast,slowOnFastLine(vR)),
    sub(fast,slow),
  ]
  if(positive.some(x=>x[0]<=0))return null
  return {status:'validated',pattern:'SS',middleState:[uM,vM],speeds:[slow,fast],
    minimumWaveGap:sub(fast,slow)[0],straight:true}
}

/** Validate the exact two-shock chain near a sampled SS candidate, treating
 * the stored binary64 flux and initial states as exact input data. */
function validatedSSInFrame(candidate,p){
  if(candidate?.kind!=='two-shock'||candidate.status!=='sampled-candidate'||candidate.states?.length!==3)return null
  const straight=straightSS(candidate,p)
  if(straight)return straight
  try{
    const [left,,right]=candidate.states.map(state=>state.map(x=>c(x)))
    const middleState=encloseMiddle(left,candidate.states[1],right,p)
    if(!middleState)return null
    const slow=validatedForwardShockSpeed(left,middleState,0,p),fast=validatedForwardShockSpeed(middleState,right,1,p)
    if(!slow||!fast)return null
    const gap=sub(fast,slow)
    if(gap[0]<=0)return null
    return {status:'validated',pattern:'SS',middleState,speeds:[slow,fast],minimumWaveGap:gap[0]}
  }catch{
    return null
  }
}

/** The speed proof reads shock directions in the chart z=du/dv, which has a
 * pole on horizontal jumps; the other axis frames cover those. */
export const validatedSS=(candidate,p)=>validateInAxisFrames(validatedSSInFrame,candidate,p)

/** Validated speed of a single Lax shock with the Liu inequality along its
 * Hugoniot arc. The arc is read in the chart z=du/dv, so each shock is tried
 * in both axis orders; the speed itself does not depend on the frame. */
export function validatedForwardShockSpeed(left,right,family,p,options){
  // The proof handles either orientation of the arc; only the axis order
  // decides where the chart z=du/dv has its pole.
  for(const t of axisReflections.filter(({signs})=>signs[0]===1&&signs[1]===1)){
    const identity=isIdentityReflection(t)
    try{
      const speed=forwardShockSpeedInFrame(identity?left:reflectEnclosure(left,t),identity?right:reflectEnclosure(right,t),
        family,identity?p:reflectAxesFlux(p,t),options)
      if(speed)return speed
    }catch{ /* The chart has a pole on this jump; try the next frame. */ }
  }
  return null
}
