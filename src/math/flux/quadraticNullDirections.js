import {quadraticRoots} from '../numerics/polynomialRoots.js'

/** Isolated projective directions on which both components of Q vanish. */
export function quadraticNullDirections(p, tolerance = 1e-12) {
  const quadratics = [[p.a20, p.a11, p.a02], [p.b20, p.b11, p.b02]]
  // The two slope charts keep directions near either axis well conditioned.
  // Either component can supply a simple root when the other has a double root.
  const candidates = quadratics.flatMap(coefficients => {
    const scale = Math.hypot(...coefficients)
    if (!scale) return []
    const [a, b, c] = coefficients.map(value => value / scale)
    return [
      ...quadraticRoots(c, b, a).filter(z => Math.abs(z) <= 1 + tolerance).map(z => [1, z]),
      ...quadraticRoots(a, b, c).filter(z => Math.abs(z) <= 1 + tolerance).map(z => [z, 1]),
    ]
  })
  const directions = []
  for (const candidate of candidates) {
    const length = Math.hypot(...candidate)
    const [x, y] = candidate.map(value => value / length)
    if (quadratics.some(([A, B, C]) => Math.abs(A*x*x + B*x*y + C*y*y) > tolerance * Math.hypot(A, B, C))) continue
    if (!directions.some(([u, v]) => Math.abs(u*y - v*x) <= tolerance)) directions.push([x, y])
  }
  return directions
}
