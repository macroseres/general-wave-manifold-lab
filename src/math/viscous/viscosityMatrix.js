import {jacobian} from '../flux/quadraticFlux.js'

/** U_t + F(U)_x = (B U_x)_x is parabolic iff both eigenvalues of B have positive real part. */
export function isParabolic(B){
  const values=B.flat()
  const size=Math.max(...values.map(Math.abs))
  if(!values.every(Number.isFinite)||!(size>0))return false
  return B[0][0]+B[1][1]>0&&B[0][0]*B[1][1]-B[0][1]*B[1][0]>1e-9*size*size
}

export const isIdentity=B=>B[0][0]===1&&B[1][1]===1&&B[0][1]===0&&B[1][0]===0

/**
 * Whether the constant state U is strictly stable (Majda–Pego): every wave number
 * k ≠ 0 decays under U_t + A U_x = B U_xx, A = F′(U).
 *
 * A mode k B + iA (k > 0) loses its decay where it has an eigenvalue iω: then
 * k²det B = det(A − ω) and ω tr B = b₁₁a₂₂ + b₂₂a₁₁ − b₁₂a₂₁ − b₂₁a₁₂. With B parabolic
 * this has no solution, and U is stable, iff that ω lies strictly between the two
 * characteristic speeds. Next to k = 0 it is the condition lᵢ·B rᵢ > 0.
 */
export function isStrictlyStable(U,p,B){
  if(!isParabolic(B))return false
  const A=jacobian(U,p)
  const omega=(B[0][0]*A[1][1]+B[1][1]*A[0][0]-B[0][1]*A[1][0]-B[1][0]*A[0][1])/(B[0][0]+B[1][1])
  return (A[0][0]-omega)*(A[1][1]-omega)-A[0][1]*A[1][0]<0
}
