import { stateCharacteristicDirection } from './stateIntegralCurves.js'

/** Directional derivative ∇λ_i(U)·r_i(U), with unit r_i.
 * Without a reference, r_i has the canonical orientation, which flips where
 * r_i turns vertical; pass the traversal direction to get a sign that is
 * continuous along a curve.
 * Central differences estimate the derivative; no claim of exact zeros is made.
 */
export function genuineNonlinearityAt(U, p, family, { relativeStep = 1e-4, reference = null } = {}) {
  const eigen = stateCharacteristicDirection(U, p, family, reference)
  if (!eigen) return { status: 'non-strict-hyperbolicity', value: null }
  const h = relativeStep * (1 + Math.hypot(...U))
  const r = eigen.direction
  const forward = stateCharacteristicDirection(U.map((x, i) => x + h * r[i]), p, family, r)
  const backward = stateCharacteristicDirection(U.map((x, i) => x - h * r[i]), p, family, r)
  if (!forward || !backward) return { status: 'near-hyperbolicity-boundary', value: null }
  return { status: 'estimated', value: (forward.lambda - backward.lambda) / (2 * h), lambda: eigen.lambda, direction: r }
}

/** Find approximate loss-of-genuine-nonlinearity events on sampled integral curves.
 * Sign changes are bracketed; near-zero samples are flagged, not certified.
 */
export function genuineNonlinearityEvents(branch, p, { zeroTolerance = 1e-5 } = {}) {
  const points = branch?.points ?? []
  // Orient r_i along the branch, so a sign change means an inflection and not
  // the canonical orientation flipping where r_i is vertical.
  const tangent = i => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const chord = [b[0] - a[0], b[1] - a[1]]
    return chord.every(Number.isFinite) && Math.hypot(...chord) > 0 ? chord : null
  }
  const values = points.map((U, i) => genuineNonlinearityAt(U, p, branch.family, { reference: tangent(i) }).value)
  const events = []
  for (let i = 0; i < values.length; i++) {
    const a = values[i]
    if (a === null || !Number.isFinite(a)) continue
    if (Math.abs(a) <= zeroTolerance) {
      events.push({ kind: 'near-zero', point: [...points[i]], index: i, value: a })
    } else if (i > 0 && values[i - 1] !== null && Number.isFinite(values[i - 1]) && a * values[i - 1] < 0) {
      const b = values[i - 1], weight = Math.abs(b) / (Math.abs(b) + Math.abs(a))
      events.push({ kind: 'sign-change', point: points[i].map((x, j) => points[i - 1][j] * (1 - weight) + x * weight), index: i, bracket: [i - 1, i] })
    }
  }
  return { ...branch, genuineNonlinearity: values, events }
}
