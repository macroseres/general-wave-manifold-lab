import {coefficientKeys} from './affineClassification.js'
import {jacobian} from './quadraticFlux.js'
import {quadraticNullDirections} from './quadraticNullDirections.js'

const cross = ([x, y], [u, v]) => x*v - y*u
const multiply = (matrix, [x, y]) => matrix.map(row => row[0]*x + row[1]*y)
const quadraticKeys = ['a20', 'a11', 'a02', 'b20', 'b11', 'b02']

/** Coefficient criterion for all fifteen chains other than CC.
 * The returned basis maps normal coordinates back to the current states. */
export function classifyFifteenChains(p, tolerance = 1e-12) {
  if (!p || !coefficientKeys.every(key => Number.isFinite(p[key]))) {
    return {status: 'inconclusive', reason: 'invalid-coefficients'}
  }
  const quadraticScale = Math.max(...quadraticKeys.map(key => Math.abs(p[key])))
  if (!quadraticScale) return {status: 'excluded', reason: 'linear'}
  const directions = quadraticNullDirections(p, tolerance)
  if (!directions.length) return {status: 'excluded', reason: 'no-contact-direction'}
  if (directions.length > 1) return {status: 'excluded', reason: 'two-contact-directions'}

  const [r] = directions
  const [u, v] = r
  // D²F(r,·) vanishes on r. Its nonzero transverse image fixes the second axis.
  const hom = {...p, a10: 0, a01: 0, b10: 0, b01: 0}
  const transverse = multiply(jacobian(r, hom), [-v, u])
  const transverseLength = Math.hypot(...transverse)
  if (!transverseLength) return {status: 'excluded', reason: 'triangular'}
  const t = transverse.map(value => value / transverseLength)
  const determinant = cross(r, t)
  // Only the component of t perpendicular to r contributes to D²F(r,t).
  const D = transverseLength * determinant
  if (!determinant) return {status: 'excluded', reason: 'triangular'}
  if (!Number.isFinite(D) || Math.abs(D) <= tolerance * quadraticScale || Math.abs(determinant) <= tolerance) {
    return {status: 'inconclusive', reason: 'ill-conditioned'}
  }
  const first = vector => cross(vector, t) / determinant
  const second = vector => cross(r, vector) / determinant
  const quadratic = multiply(jacobian(t, hom), t).map(value => value / 2)
  const C = first(quadratic), H = second(quadratic)
  if (C === 0) return {status: 'excluded', reason: 'missing-transverse-quadratic'}
  if (Math.abs(C) <= tolerance * quadraticScale) return {status: 'inconclusive', reason: 'ill-conditioned'}
  if (Math.sign(C) !== Math.sign(D)) return {status: 'excluded', reason: 'sonic-contact-order'}

  const linear = jacobian([0, 0], p)
  const linearR = multiply(linear, r), linearT = multiply(linear, t)
  const contactSpeed = first(linearR)
  const y0 = -second(linearR) / D
  const x0 = (contactSpeed - second(linearT) - 2*H*y0) / D
  const linearTerm = first(linearT)
  const shiftTerm = 2*C*y0
  const A = linearTerm + shiftTerm
  if (!A) return {status: 'excluded', reason: 'homogeneous-kk'}
  if (Math.abs(A) <= tolerance * Math.max(Math.abs(linearTerm), Math.abs(shiftTerm))) {
    return {status: 'inconclusive', reason: 'ill-conditioned'}
  }

  const mu = Math.abs(A) * Math.sqrt(D / (2*C))
  const rho = mu ** 2
  const k = (A / mu) * (H / C)
  const origin = r.map((value, index) => value*x0 + t[index]*y0)
  const basis = r.map((value, index) => [value*(mu/D), t[index]*(-A/(2*C))])
  if (!(rho > 0) || ![rho, k, contactSpeed, ...origin, ...basis.flat()].every(Number.isFinite)) {
    return {status: 'inconclusive', reason: 'ill-conditioned'}
  }
  return {status: 'admitted', k: k || 0, rho, mu, contactSpeed, origin, basis}
}
