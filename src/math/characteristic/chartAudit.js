import { fiber } from '../charts/zChart.js'
import { fiberZ } from '../charts/reciprocalChart.js'

/** Classify the missing projective direction z=infinity using the regular
 * reciprocal chart Z=0. Never infer it by substituting a huge finite z.
 * A degenerate equation 0=0 represents the entire state plane in this fiber;
 * an absent equation represents no states. Neither is a regular tau-line.
 */
export function characteristicInfinityFiber(p) {
  const result = fiberZ(0, 0, p)
  return {
    kind: result.kind,
    chart: 'reciprocal',
    Z: 0,
    coefficients: { P: result.P, Q: result.Q, R: result.R },
    ...(result.kind === 'regular' ? { base: result.base, tangent: result.tangent } : {}),
  }
}

/** Return a truthful description of the state fiber in the appropriate chart.
 * The caller must not render an absent or degenerate fiber as a line.
 */
export function characteristicProjectiveFiber(z, p) {
  if (z === Infinity || z === -Infinity) return characteristicInfinityFiber(p)
  if (!Number.isFinite(z)) return { kind: 'invalid', chart: null }
  const result = fiber(z, 0, p)
  return {
    kind: result.kind,
    chart: 'finite',
    z,
    coefficients: { P: result.P, Q: result.Q, R: result.R },
    ...(result.kind === 'regular' ? { base: result.base, tangent: result.tangent } : {}),
  }
}
