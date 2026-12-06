import {sonicShockAdmissibility} from '../math/solution/sonicShockAdmissibility.js'
import {stateCharacteristicDirection, traceStateRarefaction} from '../math/rarefaction/stateIntegralCurves.js'

export const normalSonicPatterns = ['CK', 'KC', 'KK']
export const fromNormal = ([x, y], {origin, basis}) =>
  basis.map(([a, b], index) => origin[index] + a*x + b*y)

const fanSampleIndices = [4, 8, 13, 21, 32, 42]
const fanOptions = {maxLength: 0.8, step: 0.01, boundedLength: true, tolerance: 1e-9}

function fanEndpoints(junction, p, family, preferredIndex = null) {
  const signOfSpeedChange = family === 'slow' ? -1 : 1
  const initialSpeed = stateCharacteristicDirection(junction, p, family)?.lambda
  if (!Number.isFinite(initialSpeed)) return []
  const endpoints = []
  for (const sign of [-1, 1]) {
    const {points} = traceStateRarefaction(junction, p, family, sign, fanOptions)
    let previousSpeed = initialSpeed
    let lastIndex = 0
    for (const [index, point] of points.slice(1).entries()) {
      const speed = stateCharacteristicDirection(point, p, family)?.lambda
      if (!(signOfSpeedChange*(speed - previousSpeed) > 1e-8)) break
      previousSpeed = speed
      lastIndex = index + 1
      if (lastIndex === preferredIndex) endpoints.unshift(point)
      else if (fanSampleIndices.includes(lastIndex)) endpoints.push(point)
    }
    if (lastIndex > 1 && lastIndex < fanSampleIndices[0]) endpoints.push(points[lastIndex])
  }
  return endpoints
}

function* contactTrials(pattern, p, normal) {
  const {k} = normal
  const fast = pattern === 'CK'
  const family = fast ? 'fast' : 'slow'
  const scale = Math.max(1, Math.abs(k))
  for (const magnitude of [2.2, 3.5, 1.6, 1.2, 0.8, 0.45, 0.3, 0.2, 5, 7, 10, 20]) {
    const s = (fast ? 1 : -1)*magnitude/scale
    const y = 1 + k*s/2
    const m = s + y*y/(2*s)
    const middle = fromNormal([m, 0], normal)
    const junction = fromNormal([s + (k/2)*y, y], normal)
    const shock = fast ? sonicShockAdmissibility(middle, junction, p, family, 'plus') :
      sonicShockAdmissibility(junction, middle, p, family, 'minus')
    if (!shock.passes) continue
    for (const endpoint of fanEndpoints(junction, p, family)) {
      for (const factor of [0.9, 0.5, 1.3]) {
        const contact = fromNormal([factor*m, 0], normal)
        yield fast ? {left: contact, right: endpoint} : {left: endpoint, right: contact}
      }
    }
  }
}

function* doubleSonicTrials(p, normal) {
  const {k} = normal
  const speedScale = Math.hypot(1, k/Math.SQRT2/2)
  // Large |k| makes the first shock configurations costly to continue.
  // Try lower intermediate ordinates and a wider speed gap before those trials.
  const largeK = Math.abs(k) >= 75
  const ordinates = largeK ? [0.15, 0.3, 0.45, 0.6, 0.73, 0.9, 1.05, 1.2, 1.4, 1.6, 1.8] :
    [0.73, 0.9, 1.05, 1.2, 0.6, 1.4, 0.4, 1.6, 0.2, 1.8]
  const ratios = [...(largeK ? [1.4, 1.08, 1.24, 1.16] : [1.16, 1.08, 1.24, 1.4]),
    1.6, 1.9, 2.25, 2.8, 3.5, 4.5, 6, 8]
  // Choose the speed product first, then recover the horizontal component of M
  // from the sum of the roots of the normal-form sonic equation.
  for (const n of ordinates) {
    const root = (Math.abs(n-2)/Math.SQRT2/2)/speedScale
    for (const ratio of ratios) {
      for (const orientation of [k < 0 ? 1 : -1, k < 0 ? -1 : 1]) {
        const speeds = [orientation*root/ratio, orientation*root*ratio].sort((a, b) => a-b)
        const m = k*(0.5 + n/4) + speedScale*(speedScale*(speeds[0] + speeds[1]))
        const middle = fromNormal([m, n], normal)
        const [slow, fast] = speeds.map(s => {
          const y = (2 + k*s - n)/2
          const x = m + (y-n)*(y+n-2)/(2*s)
          return fromNormal([x, y], normal)
        })
        const first = sonicShockAdmissibility(slow, middle, p, 'slow', 'minus')
        const second = sonicShockAdmissibility(middle, fast, p, 'fast', 'plus')
        if (!first.passes || !second.passes || !(first.speed < second.speed)) continue
        const leftEndpoints = fanEndpoints(slow, p, 'slow', largeK ? 5 : null)
        const rightEndpoints = fanEndpoints(fast, p, 'fast', largeK ? 5 : null)
        for (const left of leftEndpoints) for (const right of rightEndpoints) yield {left, right}
      }
    }
  }
}

export function normalSonicChainTrials(pattern, p, normal) {
  return pattern === 'KK' ? doubleSonicTrials(p, normal) : contactTrials(pattern, p, normal)
}
