import { stateCharacteristicDirection, riemannRarefactionBranches } from './stateIntegralCurves.js'

/**
 * Necessary characteristic-speed ordering for a centered rarefaction.
 * From U_L towards a right-going intermediate state, lambda must increase.
 * From U_R backwards towards a left intermediate state, lambda must decrease.
 * This does not certify genuine nonlinearity or a complete Riemann solution.
 */
/**
 * Extremum of λ on the integral curve between samples a and b (b past the extremum):
 * fine RK4 steps from a towards b, then a parabola through the best three values.
 */
function characteristicExtremum(a, b, p, family, direction, steps = 64) {
  const chord = [b[0] - a[0], b[1] - a[1]], length = Math.hypot(...chord)
  if (!(length > 0)) return null
  const h = length / steps
  const field = (U, ref) => stateCharacteristicDirection(U, p, family, ref)
  let U = a, ref = chord
  const samples = []
  for (let k = 0; k <= steps; k++) {
    const e = field(U, ref)
    if (!e) break
    samples.push({ U, lambda: e.lambda, ref: e.direction, s: k * h })
    if (k === steps) break
    const k1 = e.direction, k2 = field(U.map((x, i) => x + h / 2 * k1[i]), k1)?.direction
    const k3 = k2 && field(U.map((x, i) => x + h / 2 * k2[i]), k2)?.direction
    const k4 = k3 && field(U.map((x, i) => x + h * k3[i]), k3)?.direction
    if (!k4) break
    U = U.map((x, i) => x + h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6)
    ref = k4
  }
  if (samples.length < 3) return null
  let best = 0
  for (let k = 1; k < samples.length; k++) if (direction * (samples[k].lambda - samples[best].lambda) > 0) best = k
  if (best === 0 || best === samples.length - 1) return best === 0 ? null : samples[best]
  // Vertex of the parabola through the three samples around the best one.
  const [l0, l1, l2] = [samples[best - 1], samples[best], samples[best + 1]].map(q => q.lambda)
  const curvature = l0 - 2 * l1 + l2
  const offset = curvature !== 0 ? Math.max(-1, Math.min(1, (l0 - l2) / (2 * curvature))) : 0
  const centre = samples[best], tangent = centre.ref
  const V = centre.U.map((x, i) => x + offset * h * tangent[i])
  const e = field(V, tangent)
  return e && direction * (e.lambda - centre.lambda) >= 0 ? { U: V, lambda: e.lambda, s: centre.s + offset * h } : centre
}

export function monotoneRarefactionSegment(branch, p, { tolerance = 1e-7 } = {}) {
  const points = branch?.points ?? []
  const accepted = []
  const speeds = []
  const direction = branch?.side === 'left' ? 1 : branch?.side === 'right' ? -1 : 0
  if (!direction || !['slow', 'fast'].includes(branch?.family)) return { ...branch, points: [], speeds: [], status: 'invalid-branch' }
  let status = 'complete-local-trace'
  for (const point of points) {
    const eigen = stateCharacteristicDirection(point, p, branch.family)
    if (!eigen) { status = 'non-strict-hyperbolicity'; break }
    const speed = eigen.lambda
    // Floor min(1, spectral gap): the former 1+|λ| for unit and large fluxes,
    // relative to the flux when it is small.
    if (speeds.length && direction * (speed - speeds[speeds.length - 1]) <
      -tolerance * (Math.abs(speed) + Math.min(1, Math.sqrt(eigen.delta)))) {
      status = 'speed-order-reversal'; break
    }
    accepted.push(point)
    speeds.push(speed)
  }
  if (accepted.length < 2 && points.length >= 2 && status === 'speed-order-reversal') status = 'not-expansive'
  // Where the fan really ends: the extremum of λ (an inflection of the family)
  // between the last samples, recorded beside the sampled branch.
  let extremum = null
  if (status === 'speed-order-reversal' && accepted.length >= 2) {
    const from = accepted.length - 2, rejected = points[accepted.length]
    const found = characteristicExtremum(accepted[from], rejected, p, branch.family, direction)
    const end = accepted.at(-1)
    if (found && direction * (found.lambda - speeds[from]) >= 0 &&
      Math.hypot(found.U[0] - end[0], found.U[1] - end[1]) > 1e-12 * (1 + Math.hypot(...end))) {
      // The last sample is kept only when it lies before the extremum along the curve.
      const kept = Math.hypot(end[0] - accepted[from][0], end[1] - accepted[from][1]) < found.s ? accepted.length : accepted.length - 1
      const base = branch.parameters?.[from]
      extremum = { point: found.U, lambda: found.lambda, kept, parameter: Number.isFinite(base) ? base + found.s : null }
    }
  }
  return { ...branch, points: accepted, parameters: branch.parameters?.slice(0, accepted.length), speeds, status, extremum, speedStart: speeds[0] ?? null, speedEnd: speeds.at(-1) ?? null }
}

/**
 * The fan of a branch stopped by a speed reversal, continued to the extremum of λ
 * (the inflection of the family) instead of the last sample before it. For searches
 * that need the whole monotone fan; the sampled branch is left unchanged elsewhere.
 */
export function extendedToExtremum(branch) {
  const e = branch?.extremum
  if (!e) return branch
  const points = [...branch.points.slice(0, e.kept), e.point]
  const speeds = [...branch.speeds.slice(0, e.kept), e.lambda]
  const parameters = branch.parameters ? [...branch.parameters.slice(0, e.kept), e.parameter ?? branch.parameters.at(-1)] : branch.parameters
  return { ...branch, points, speeds, parameters, speedEnd: e.lambda, extendedToExtremum: true }
}

export function riemannMonotoneRarefactions(states, p, options = {}) {
  return riemannRarefactionBranches(states, p, options).map(branch => monotoneRarefactionSegment(branch, p, options))
}
