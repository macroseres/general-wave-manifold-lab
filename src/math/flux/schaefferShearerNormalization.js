import {discriminantPolynomial, transformQuadraticFlux} from './affineClassification.js'
import {normalizeQuadraticLinearPart} from './linearNormalization.js'
import {cubicRealRoots} from '../numerics/polynomialRoots.js'
import {reduceToCoincidenceForms} from './coincidenceNormalForms.js'

const tolerance = 1e-10
const quadraticKeys = ['a20', 'a11', 'a02', 'b20', 'b11', 'b02']
const dot = (u, v) => u.reduce((sum, value, i) => sum + value*v[i], 0)

export function schaefferShearerFlux(a, b) {
  return {a20:a/2, a11:b, a02:.5, b20:b/2, b11:1, b02:0, a10:0, a01:0, b10:0, b01:0}
}

// W-curve in Schaeffer–Shearer (1987), pp. 147–148.
function wPolynomial(a, b2) {
  const x = a-2
  return 4*x**3+b2*(27+36*x-4*x*x-32*b2)
}

export function schaefferShearerUpperBoundary(b) {
  if(b===0)return 2
  const b2=b*b
  let lower = 1+b2
  let upper = 2+4*b2/3
  for (let i = 0; i < 45; i++) {
    const a = (lower+upper)/2
    if (wPolynomial(a,b2) < 0) lower = a
    else upper = a
  }
  return (lower+upper)/2
}

export function schaefferShearerRegion(a, b) {
  const b2 = b*b
  const eps = tolerance*Math.max(1, Math.abs(a), b2)
  if (Math.abs(a-1-b2) <= eps) return 'umbilic'
  if (Math.abs(a-.75*b2) <= eps) return 'I–II'
  if (a < .75*b2) return 'I'
  if (a < 1+b2) return 'II'
  const boundary=schaefferShearerUpperBoundary(b)
  // Compare coordinates. W's polynomial has a triple root at (2,0).
  if (Math.abs(a-boundary) <= eps) return 'III–IV'
  return a < boundary ? 'III' : 'IV'
}

function symmetricBasis(p) {
  // Solve S DQ = DQ^T S for the three entries of the symmetric metric S.
  const u = [p.a11, p.b11-2*p.a20, -2*p.b20]
  const v = [2*p.a02, 2*p.b02-p.a11, -p.b11]
  const entries = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
  if (!entries[0]) return null
  const [, y, z] = entries.map(value => value/entries[0])
  const d = z-y*y
  if (!(d > 0)) return null
  const r = Math.sqrt(d)
  return [[1,-y/r],[0,1/r]]
}

function canonicalBasis(q) {
  // The cubic potential is W·Q(W)/3. Its simple zeros can serve as the v axis.
  const cubic = [q.a20, q.a11+q.b20, q.a02+q.b11, q.b02]
  const scale = Math.max(...cubic.map(Math.abs))
  const coefficients = cubic.map(value => value/scale)
  const roots = [
    ...(q.b02 === 0 ? [[0,1]] : []),
    ...cubicRealRoots(...coefficients, 1e-13).filter(z => Math.abs(z) <= 1).map(z => [z,1]),
    ...cubicRealRoots(...coefficients.toReversed(), 1e-13).filter(z => Math.abs(z) <= 1).map(z => [1,z]),
  ].map(direction => direction.map(value => value/Math.hypot(...direction)))
    .sort((a,b) => Math.abs(a[0])-Math.abs(b[0]) || a[0]-b[0])

  for (const v of roots) {
    const u = [v[1],-v[0]]
    const [x,y] = v
    const qv = [dot([q.a20,q.a11,q.a02],[x*x,x*y,y*y]), dot([q.b20,q.b11,q.b02],[x*x,x*y,y*y])]
    const mixed = dot(u,qv)
    if (Math.abs(mixed) <= tolerance*scale || Math.abs(dot(v,qv)) > tolerance*scale) continue
    // A common positive scaling of both axes makes the uv² coefficient 1/2.
    const direction = Math.sign(mixed)
    return {rotation:[[direction*u[0],v[0]],[direction*u[1],v[1]]], mixed:Math.abs(mixed)}
  }
  return null
}

export function normalizeSchaefferShearer(p) {
  // If the origin is already scalar, no centre solve is needed.
  const chart = p.a01 === 0 && p.b10 === 0 && p.a10 === p.b01
    ? {center:[0,0], speed:p.a10, c:0, coefficients:{...p,a10:0,b01:0}}
    : normalizeQuadraticLinearPart(p)
  if (!chart) return {status:'center'}
  const scale = Math.max(...quadraticKeys.map(key => Math.abs(p[key])))
  if (!(scale > 0) || !Number.isFinite(scale)) return {status:'degenerate'}
  // Use the leading Jacobian at the selected centre to scale the roundoff test for c.
  const linearScale = Math.max(Math.abs(p.b10), Math.abs(2*p.b20*chart.center[0]), Math.abs(p.b11*chart.center[1]))
  if (Math.abs(chart.c) > 64*Number.EPSILON*linearScale) return {status:'linear', c:chart.c}
  const homogeneous = {...chart.coefficients, b10:0}
  const unit = Object.fromEntries(Object.entries(homogeneous).map(([key,value]) => [key,value/scale]))
  const {u2, uv, v2} = discriminantPolynomial(unit)
  const halfTrace = (u2+v2)/2
  const radius = Math.hypot((u2-v2)/2, uv/2)
  const min = halfTrace-radius
  const limit = tolerance*Math.max(Math.abs(halfTrace),radius)
  if (min < -limit) return {status:'elliptic'}
  if (!(min > limit)) return {status:'degenerate'}

  try {
    const basis = symmetricBasis(unit)
    if (!basis) return {status:'conversion'}
    const q = transformQuadraticFlux(unit,basis).coefficients
    const canonical = canonicalBasis(q)
    if (!canonical) return {status:'conversion'}
    const {rotation,mixed} = canonical
    const rotated = transformQuadraticFlux(q,rotation).coefficients
    const a = rotated.a20/mixed
    const rawB = rotated.a11/(2*mixed)
    const b = Math.abs(rawB) <= 64*Number.EPSILON*Math.max(1,Math.abs(a)) ? 0 : rawB
    const coefficients = schaefferShearerFlux(a,b)
    const residual = Math.max(...quadraticKeys.map(key => Math.abs(rotated[key]/(2*mixed)-coefficients[key])))
    const stateScale = .5/mixed/scale
    const matrix = basis.map(row => rotation[0].map((_,i) => dot(row,[rotation[0][i],rotation[1][i]])*stateScale))
    if (residual > tolerance*Math.max(1,Math.abs(a),Math.abs(b)) || !matrix.flat().every(Number.isFinite)) return {status:'conversion'}
    return {status:'ready', a, b, coefficients, matrix, center:chart.center, speed:chart.speed, region:schaefferShearerRegion(a,b)}
  } catch {
    return {status:'conversion'}
  }
}

/**
 * Points (a, |b|) of the quadratic part of p on the Schaeffer–Shearer map. With
 * no linear part an elliptic quadratic flux has an isolated umbilic at the
 * origin; each elliptic representative (one per real invariant direction) is
 * normalized and duplicates are merged. Numerically case I gives three
 * different points for one flux and cases II–IV one; the case of the quadratic
 * part is the case I–IV of the Palmeiras map.
 */
export function schaefferShearerPoints(p,tolerance=1e-8) {
  const quadratic = {...p, a10:0, a01:0, b10:0, b01:0}
  const close = (x,y) => Math.abs(x-y) <= 1e-6*Math.max(1,Math.abs(x),Math.abs(y))
  const points = []
  for (const rep of reduceToCoincidenceForms(quadratic,tolerance)) {
    if (!rep.available || rep.kind !== 'elliptic') continue
    const chart = normalizeSchaefferShearer(rep.flux)
    if (chart.status !== 'ready') continue
    const point = {a:chart.a, b:Math.abs(chart.b), region:chart.region}
    if (!points.some(q => close(q.a,point.a) && close(q.b,point.b))) points.push(point)
  }
  return points.map((point,i) => ({...point, index:i+1}))
}
