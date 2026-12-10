import {reduceToCoincidenceForms} from './coincidenceNormalForms.js'

// Section 6.1 of López Bambarén and Eschenazi, Interseções de curvas de Hugoniot.
export function palmeirasSubcase(b1,b2){
  if(b2===0)return null
  const t=b2*b2
  const d1=t-4*(b1-1)
  const d2=t+4/(b1+1)
  const left=(b1-1)*(b1+2)**2, right=(b1+1)*t
  const d3=left-right
  const near=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(Math.abs(a),Math.abs(b),1)
  if([-1,0,1].some(line=>near(b1,line)) || near(t,4*(b1-1)) || near(t,-4/(b1+1)))return null
  if(d1<0)return 'IV'
  if(b1>0){
    if(b1<1)return 'III-C'
    return near(left,right)?null:d3>0?'III-A':'III-B'
  }
  if(b1>-1)return 'II-A'
  if(near(left,right))return null
  if(d2>0)return d3>0?'II-B':'II-C'
  return d3>0?'I-B':b1>-2?'I-A':'I-C'
}

function cut(lo,hi,below){
  for(let i=0;i<48;i++){
    const x=(lo+hi)/2
    if(below(x))lo=x
    else hi=x
  }
  return (lo+hi)/2
}

export function palmeirasSubcaseSlice(b2){
  const t=b2*b2
  const h=b1=>(b1-1)*(b1+2)**2-(b1+1)*t
  // The three branches of C3 lie in (-∞,-2], [-2,-1), and [1,∞).
  const left=cut(-3-Math.abs(b2),-2,x=>h(x)<0)
  const right=cut(-2,-1,x=>h(x)>0)
  const positive=cut(1,2+Math.abs(b2),x=>h(x)<0)
  const c1=1+t/4
  const c2=b2===0?-Infinity:-1-4/t
  return {
    boundaries:[c1,c2,left,right,positive,-1,1],
    bands:{
      'I-A':[Math.max(c2,right),-1],
      'I-B':[Math.min(right,Math.max(c2,left)),right],
      'I-C':[Math.min(c2,left),left],
      'II-A':[-1,0],
      'II-B':[left,Math.max(left,Math.min(c2,right))],
      'II-C':[-Infinity,Math.min(c2,left)],
      'III-A':[Math.min(positive,c1),c1],
      'III-B':[1,Math.min(positive,c1)],
      'III-C':[0,1],
      IV:[c1,Infinity],
    },
  }
}

/**
 * Points (b1, b2) of the current flux on the Palmeiras map: one per real
 * invariant direction of its quadratic part, b1 = 2a20 - 1, b2 = -2b02.
 * Numerically, the case I–IV is the same for all of them (I–III have three
 * directions, IV one) and the letter A/B/C changes with the direction.
 */
export function palmeirasRepresentatives(p,tolerance=1e-8){
  return reduceToCoincidenceForms(p,tolerance).map((rep,index)=>{
    if(!rep.available||rep.kind!=='elliptic')return null
    const B1=2*rep.parameters.a20-1,B2=-2*rep.parameters.b02
    return {index:index+1,B1,B2,c:rep.parameters.b10,subcase:palmeirasSubcase(B1,B2)}
  }).filter(Boolean)
}
