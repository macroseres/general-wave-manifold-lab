import {transformQuadraticFlux} from './affineClassification.js'

/**
 * Changes of variables of a 2x2 conservation law U_t + F(U)_x = 0 that keep
 * the flux quadratic:
 *
 *   states        U = A V + U0          (det A != 0)
 *   moving frame  x' = x - d t
 *   time scale    t' = t / k            (k != 0; k = -1 is the reflection x -> -x)
 *
 * give V_t' + F'(V)_x' = 0 with F'(V) = k [A^{-1} F(A V + U0) - d V], up to a
 * constant. Characteristic speeds change as lambda' = k (lambda - d). The
 * coincidence locus moves with the states, Delta'(V) = k^2 Delta(A V + U0),
 * so its conic type is invariant.
 */
export const identityChange=Object.freeze({A:[[1,0],[0,1]],t:[0,0],speed:0,scale:1})

export function changeFlux(p,{A,t=[0,0],speed=0,scale=1}){
  if(!Number.isFinite(scale)||scale===0)throw new Error('A escala k precisa ser finita e não nula')
  if(!Number.isFinite(speed))throw new Error('A velocidade d precisa ser finita')
  const next=transformQuadraticFlux(p,A,t)
  const raw=Object.fromEntries(Object.entries(next.coefficients).map(([key,value])=>[key,scale*(value-((key==='a10'||key==='b01')?speed:0))]))
  // The coefficients come from sampling: rounding residue far below the flux scale is zeroed.
  const size=Math.max(1,...Object.values(raw).map(Math.abs))
  const coefficients=Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,Math.abs(value)<=1e-12*size?0:value]))
  return {coefficients,determinant:next.determinant,speed,scale}
}

/** V = A^{-1}(U - U0): a state written in the new coordinates. */
export function transportState(U,{A,t=[0,0]}){
  if(!Array.isArray(U)||U.length!==2||!U.every(Number.isFinite))return U
  const det=A[0][0]*A[1][1]-A[0][1]*A[1][0]
  const w=[U[0]-t[0],U[1]-t[1]]
  const V=[(A[1][1]*w[0]-A[0][1]*w[1])/det,(-A[1][0]*w[0]+A[0][0]*w[1])/det]
  return V.every(Number.isFinite)?V:U
}

export function transportRiemannStates(states,change){
  return {...states,left:transportState(states?.left??null,change),right:transportState(states?.right??null,change)}
}

/** Common changes of basis, composed on the right of A (U = A M W + U0). */
export const matrixShortcuts=Object.freeze([
  {id:'swap',label:'Trocar u ↔ v',matrix:()=>[[0,1],[1,0]]},
  {id:'reflect-u',label:'Refletir u → −u',matrix:()=>[[-1,0],[0,1]]},
  {id:'reflect-v',label:'Refletir v → −v',matrix:()=>[[1,0],[0,-1]]},
  {id:'rotation',label:'Rotação por θ (graus)',parameter:'θ',initial:45,matrix:degrees=>{const r=degrees*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [[c,-s],[s,c]]}},
  {id:'scale-u',label:'Escala em u por α',parameter:'α',initial:2,matrix:alpha=>[[alpha,0],[0,1]]},
  {id:'scale-v',label:'Escala em v por β',parameter:'β',initial:2,matrix:beta=>[[1,0],[0,beta]]},
  {id:'shear',label:'Cisalhamento u → u + s v',parameter:'s',initial:1,matrix:s=>[[1,s],[0,1]]},
])

export const composeMatrices=(A,M)=>A.map(row=>[row[0]*M[0][0]+row[1]*M[1][0],row[0]*M[0][1]+row[1]*M[1][1]])
