import {discriminantPolynomial, transformQuadraticFlux} from './affineClassification.js'
import {cubicRealRoots} from '../numerics/polynomialRoots.js'

/**
 * Normal forms of quadratic 2x2 conservation laws by the type of the
 * coincidence locus Delta(u,v)=0, written with the flux's own coefficients.
 *
 * A change of states U=AV acts on the flux by F -> A^{-1}F(AV), so the
 * Jacobian is conjugated and Delta'(V)=Delta(AV): the conic type of Delta=0
 * is invariant. Moving an invariant direction of the quadratic part to the
 * u axis (b20=0), shearing (a11=0) and scaling (b11=1, a02 in {1,-1,0}) gives
 *
 *   F(u,v) = ( a20 u^2 + s v^2 + a10 u + a01 v ,  uv + b02 v^2 + b10 u + b01 v ),
 *
 * with s = sign(a02 b11). The type discriminant of the quadratic part of
 * Delta is delta = B^2-4AC = -32 s (2 a20 - 1)^2, so
 *   s=+1  elliptic coincidence,
 *   s=-1  hyperbolic coincidence,
 *   s= 0  parabolic coincidence (delta identically zero; b02 scales to 1 or 0).
 * Elliptic and hyperbolic forms are open, with two quadratic moduli (a20, b02);
 * the parabolic one has codimension one and the single modulus a20.
 */
export const coincidenceForms=Object.freeze({
  elliptic:{id:'elliptic',sign:1,a02:1,conic:'elipse',label:'Coincidência elíptica'},
  hyperbolic:{id:'hyperbolic',sign:-1,a02:-1,conic:'hipérbole',label:'Coincidência hiperbólica'},
  parabolic:{id:'parabolic',sign:0,a02:0,conic:'parábola',label:'Coincidência parabólica'},
})

export const coincidenceFormKeys=Object.freeze(['a20','b02','a10','a01','b10','b01'])

export function coincidenceFormFlux(kind,{a20,b02,a10=0,a01=0,b10=0,b01=0}) {
  const form=coincidenceForms[kind]
  if(!form)throw new Error('Forma normal desconhecida')
  return {a20,a11:0,a02:form.a02,b20:0,b11:1,b02,a10,a01,b10,b01}
}

/** Free coefficients of p when it is written exactly in the given normal form. */
export function readCoincidenceForm(kind,p) {
  const form=coincidenceForms[kind]
  if(!form||p.a11!==0||p.b20!==0||p.b11!==1||p.a02!==form.a02)return null
  return Object.fromEntries(coincidenceFormKeys.map(key=>[key,p[key]]))
}

/** delta = B^2-4AC of the quadratic part of Delta, in normal-form coefficients. */
export const coincidenceFormDelta=(kind,a20)=>-32*coincidenceForms[kind].sign*(2*a20-1)**2

export function quadraticTypeOf(p,tolerance=1e-9) {
  const q=discriminantPolynomial(p)
  const delta=q.uv*q.uv-4*q.u2*q.v2
  const scale=Math.max(q.uv*q.uv,Math.abs(4*q.u2*q.v2),1e-300)
  if(Math.abs(delta)<=tolerance*scale)return 'parabolic'
  return delta<0?'elliptic':'hyperbolic'
}

/**
 * Real invariant directions r of the quadratic part, Q(r) parallel to r.
 * They are the roots of v Q1(u,v) - u Q2(u,v), a binary cubic, found on the
 * two slope charts and polished by Newton on the angle.
 */
export function invariantDirections(p) {
  const g=t=>{const c=Math.cos(t),s=Math.sin(t);return s*(p.a20*c*c+p.a11*c*s+p.a02*s*s)-c*(p.b20*c*c+p.b11*c*s+p.b02*s*s)}
  const dg=t=>(g(t+1e-7)-g(t-1e-7))/2e-7
  const charts=[
    // u=1, t=v/u: a02 t^3+(a11-b02) t^2+(a20-b11) t-b20
    {coefficients:[p.a02,p.a11-p.b02,p.a20-p.b11,-p.b20],angle:t=>Math.atan(t)},
    // v=1, s=u/v: -b20 s^3+(a20-b11) s^2+(a11-b02) s+a02
    {coefficients:[-p.b20,p.a20-p.b11,p.a11-p.b02,p.a02],angle:s=>Math.PI/2-Math.atan(s)},
  ]
  const angles=[]
  for(const {coefficients,angle} of charts){
    const scale=Math.max(...coefficients.map(Math.abs))
    if(!scale)continue
    for(const root of cubicRealRoots(...coefficients.map(value=>value/scale),1e-12)){
      if(Math.abs(root)>1+1e-9)continue
      let t=angle(root)
      for(let i=0;i<8;i++){const d=dg(t);if(!d)break;t-=g(t)/d}
      t=((t%Math.PI)+Math.PI)%Math.PI
      if(!angles.some(a=>Math.min(Math.abs(a-t),Math.PI-Math.abs(a-t))<1e-7))angles.push(t)
    }
  }
  return angles.sort((a,b)=>a-b).map(t=>[Math.cos(t),Math.sin(t)])
}

const multiply=(A,B)=>A.map(row=>B[0].map((_,j)=>row[0]*B[0][j]+row[1]*B[1][j]))

/**
 * Reduce the whole flux (quadratic and linear part) to a coincidence normal
 * form along each real invariant direction. Each representative carries the
 * change of states U=AV that produces it. Directions on which the shear or
 * the scaling is singular (2a20=b11 or b11=0 after the rotation) are reported
 * as unavailable: they lie on exceptional strata.
 */
export function reduceToCoincidenceForms(p,tolerance=1e-9) {
  const type=quadraticTypeOf(p,tolerance)
  return invariantDirections(p).map(([c,s])=>{
    const R=[[c,-s],[s,c]]
    const rotated=transformQuadraticFlux(p,R).coefficients
    const quadraticScale=Math.max(...['a20','a11','a02','b20','b11','b02'].map(key=>Math.abs(rotated[key])),1e-300)
    const L0=2*rotated.a20-rotated.b11
    if(Math.abs(rotated.b11)<=tolerance*quadraticScale||Math.abs(L0)<=tolerance*quadraticScale){
      return {direction:[c,s],available:false,reason:Math.abs(rotated.b11)<=tolerance*quadraticScale?'b11=0':'2a20=b11'}
    }
    const S=[[1,-rotated.a11/L0],[0,1]]
    const sheared=transformQuadraticFlux(p,multiply(R,S)).coefficients
    const alpha=1/sheared.b11
    const parabolic=type==='parabolic'||Math.abs(sheared.a02)<=tolerance*quadraticScale
    // a02 -> a02 beta^2/alpha and b02 -> b02 beta under (u,v) -> (alpha u, beta v).
    const beta=parabolic
      ?(Math.abs(sheared.b02)<=tolerance*quadraticScale?1:1/sheared.b02)
      :Math.sqrt(Math.abs(alpha)/Math.abs(sheared.a02))
    const A=multiply(multiply(R,S),[[alpha,0],[0,beta]])
    // Rounding residue of the composed change: zero what is tiny and trim the last digits.
    const tidy=(value,scale)=>Math.abs(value)<=1e-12*scale?0:Number(value.toPrecision(13))
    const raw=transformQuadraticFlux(p,A).coefficients
    const fluxScale=Math.max(...Object.values(raw).map(Math.abs),1e-300)
    const reduced=Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,tidy(value,fluxScale)]))
    const matrixScale=Math.max(...A.flat().map(Math.abs))
    const kind=parabolic?'parabolic':reduced.a02>0?'elliptic':'hyperbolic'
    const clean={...reduced,a11:0,b20:0,b11:1,a02:coincidenceForms[kind].a02}
    return {direction:[c,s],available:true,kind,A:A.map(row=>row.map(value=>tidy(value,matrixScale))),flux:clean,parameters:readCoincidenceForm(kind,clean)}
  })
}
