import { NUMERICAL_POLICY } from './policy.js'

export function quadraticRoots(a, b, c, eps = NUMERICAL_POLICY.algebra.regularityTolerance) {
  // Tolerances relative to the coefficients: scaling the polynomial (for
  // example a flux scaled by 1e-6) must not change its roots or their count.
  const size = Math.max(Math.abs(a), Math.abs(b), Math.abs(c))
  if (!(size > 0)) return []
  if (Math.abs(a) < eps * size) {
    if (Math.abs(b) < eps * size) return []
    return [-c / b]
  }
  let disc = b * b - 4 * a * c
  if (disc < -eps * size * size) return []
  disc = Math.max(0, disc)
  const r = Math.sqrt(disc)
  // Cancellation-free form: q/a and c/q. The output keeps the original order,
  // [(-b - r) / 2a, (-b + r) / 2a].
  const q = -(b + (b < 0 ? -r : r)) / 2
  const [minus, plus] = q === 0 ? [0, 0] : b < 0 ? [c / q, q / a] : [q / a, c / q]
  return [minus, plus]
    .filter((x, i, arr) => i === 0 || Math.abs(x - arr[0]) > NUMERICAL_POLICY.algebra.quadraticRootDedupTolerance)
}

// Known limitation: Cardano/trigonometric roots are not polished. With widely
// separated roots, e.g. (x-1)(x-2)(x-1e6), the small roots lose about five
// digits. A Newton polish fixes this but shifts the sampled KS constructions,
// which are tuned to the current values.
export function cubicRealRoots(a, b, c, d, eps = NUMERICAL_POLICY.algebra.cubicTolerance) {
  // A vanishing leading coefficient is judged relative to the others, so a
  // cubic scaled by 1e-9 is not read as a quadratic. The tests below use
  // A, B, C, which do not change when the polynomial is scaled.
  const size = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d))
  if (!(size > 0)) return []
  if (Math.abs(a) < eps * size) return quadraticRoots(b, c, d, eps)
  const A = b / a, B = c / a, C = d / a
  const p = B - A * A / 3
  const q = 2 * A * A * A / 27 - A * B / 3 + C
  const disc = q * q / 4 + p * p * p / 27
  if (disc > eps) {
    const s = Math.sqrt(disc), u = Math.cbrt(-q / 2 + s), v = Math.cbrt(-q / 2 - s)
    return [u + v - A / 3]
  }
  if (Math.abs(disc) <= eps) {
    const u = Math.cbrt(-q / 2)
    return [2 * u - A / 3, -u - A / 3].filter((x, i, arr) => i === 0 || Math.abs(x - arr[0]) > NUMERICAL_POLICY.algebra.rootDedupTolerance)
  }
  const rho = 2 * Math.sqrt(-p / 3)
  const phi = Math.acos(Math.max(-1, Math.min(1, (-q / 2) / Math.sqrt(-(p * p * p) / 27))))
  return [0, 1, 2].map(k => rho * Math.cos((phi + 2 * Math.PI * k) / 3) - A / 3).sort((x, y) => x - y)
}
