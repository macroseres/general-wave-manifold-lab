import {candidateSegments} from '../solution/candidateSegments.js'
import {convexPolynomialEntropy} from './polynomialEntropy.js'

const finitePoint=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)

/** Smallest padded box containing the data, every candidate state and every fan sample. */
export function problemStateBox(states,candidates=[],{padding=.02}={}){
  const points=[states?.left,states?.right]
  for(const candidate of candidates)for(const segment of candidateSegments(candidate)){
    points.push(segment.from,segment.to)
    if(Array.isArray(segment.states))points.push(...segment.states)
  }
  const valid=points.filter(finitePoint)
  if(!valid.length)return null
  return [0,1].map(axis=>{
    const values=valid.map(U=>U[axis]),lo=Math.min(...values),hi=Math.max(...values)
    const pad=padding*(hi-lo)+1e-6*(1+Math.abs(lo)+Math.abs(hi))
    return [lo-pad,hi+pad]
  })
}

/**
 * One entropy pair for the whole Riemann problem, so every candidate is judged
 * by the same (η, q). Null when no polynomial entropy is proved convex on the box.
 */
export function riemannProblemEntropy(states,candidates,p){
  const box=problemStateBox(states,candidates)
  if(!box)return {status:'missing-states',box:null}
  return {...convexPolynomialEntropy(p,box),box}
}

const number=x=>{
  const r=Number(x.toPrecision(4))
  return Math.abs(r)>=1e-3||r===0?String(r):r.toExponential(2)
}
/** Compact text form of a polynomial for display, highest degree first. */
export function polynomialText(P,{variables=['u','v']}={}){
  const scale=Math.max(...P.map(([c])=>Math.abs(c)))
  const terms=[...P].filter(([c])=>Math.abs(c)>1e-9*scale).sort((a,b)=>b[1]+b[2]-a[1]-a[2]||b[1]-a[1])
  if(!terms.length)return '0'
  return terms.map(([c,i,j],k)=>{
    const monomial=[i?variables[0]+(i>1?'^'+i:''):'',j?variables[1]+(j>1?'^'+j:''):''].filter(Boolean).join(' ')
    const magnitude=Math.abs(c)
    const coefficient=monomial&&Math.abs(magnitude-1)<1e-12?'':number(magnitude)
    const sign=c<0?(k?' − ':'−'):(k?' + ':'')
    return sign+coefficient+(coefficient&&monomial?' ':'')+monomial
  }).join('')
}
