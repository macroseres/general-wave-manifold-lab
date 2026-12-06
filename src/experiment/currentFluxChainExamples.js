import {persistentChainExamples} from './persistentChainExamples.js'
import {k10ChainExamples, k10SkExample} from './k10ChainExamples.js'
import {k100ChainExamples, negativeK100ChainExamples} from './k100ChainExamples.js'
import {k200ChainExamples, negativeK200ChainExamples} from './k200ChainExamples.js'
import {k500ChainExamples, negativeK500ChainExamples} from './k500ChainExamples.js'
import {k1000ChainExamples, negativeK1000ChainExamples} from './k1000ChainExamples.js'
import {k2000ChainExamples, negativeK2000ChainExamples} from './k2000ChainExamples.js'
import {coefficientKeys} from '../math/flux/affineClassification.js'
import {fifteenBoundaryFluxChainExamples, fifteenFixedFluxChainExamples} from './localContactChainExamples.js'
import {classifyFifteenChains} from '../math/flux/fifteenChainClassification.js'
import {stateConstructionSearch} from '../math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../math/solution/stateConstructionSampling.js'
import {candidateStateGeometry} from '../geometry/state/candidateStateGeometry.js'
import {riemannHugoniotCurves} from '../geometry/state/riemannHugoniot.js'
import {compositeBlockChainCandidates} from '../math/solution/compositeBlockChainCandidates.js'
import {fromNormal, normalSonicChainTrials, normalSonicPatterns} from './normalSonicChainTrials.js'

const seedGroups = [
  [...k10ChainExamples, k10SkExample],
  fifteenFixedFluxChainExamples, fifteenBoundaryFluxChainExamples,
  ...Object.values(persistentChainExamples).flat().map(group => group.examples),
]
const patterns = fifteenFixedFluxChainExamples.map(example => example.pattern)
const extremeSeedGroups = [
  [100, [k100ChainExamples, negativeK100ChainExamples]],
  [200, [k200ChainExamples, negativeK200ChainExamples]],
  [500, [k500ChainExamples, negativeK500ChainExamples]],
  [1000, [k1000ChainExamples, negativeK1000ChainExamples]],
  [2000, [k2000ChainExamples, negativeK2000ChainExamples]],
]
const maxAttemptsPerPattern = 12
const maxSonicTrialsPerPattern = 120

const toNormal = ([u, v], {origin: [u0, v0], basis: [[a, b], [c, d]]}) => {
  const det = a*d - b*c
  return [(d*(u-u0) - b*(v-v0))/det, (a*(v-v0) - c*(u-u0))/det]
}
const reflect = ([x, y]) => [-x, y]
const baseOffsets = [[0, 0]]
const kkOffsets = [...baseOffsets, [-0.08, 0.16], [0.08, -0.16]]

export function* currentFluxChainExamples(p) {
  const normal = classifyFifteenChains(p)
  if (normal.status !== 'admitted') return
  const magnitude = Math.abs(normal.k)
  const extremeGroups = extremeSeedGroups.find(([k]) => Math.abs(magnitude - k) < 1e-12)?.[1] ?? []
  const groups = [...extremeGroups, ...seedGroups]
  const seeds = groups.map(examples => ({examples, normal: classifyFifteenChains(examples[0].coefficients)}))
    .filter(seed => seed.normal.status === 'admitted')
  const sources = seeds.flatMap(seed => [false, true].flatMap(reflected => {
    const deltaK = normal.k - (reflected ? -seed.normal.k : seed.normal.k)
    const source = {...seed, reflected, deltaK}
    return Math.abs(deltaK) < 1e-12 ? [{...source, shear: 0}] :
      [{...source, shear: deltaK}, {...source, shear: 0}]
  }))
  sources.sort((a, b) => Math.abs(a.deltaK) - Math.abs(b.deltaK) || Number(a.reflected) - Number(b.reflected))

  const found = new Set()
  const testedStates = new Set()
  const tried = new Map(patterns.map(pattern => [pattern, new Set()]))
  const recentBranches = {}
  function branchesFor(states, side) {
    const point = states[side]
    const recent = recentBranches[side]
    if (recent?.point[0] === point[0] && recent.point[1] === point[1]) return recent.branches
    const branches = annotatedConstructionRarefactions({[side]: point}, p)
    recentBranches[side] = {point, branches}
    return branches
  }

  function* confirm(states, target = null) {
    const key = [...states.left, ...states.right].join(',')
    if (![...states.left, ...states.right].every(Number.isFinite) || testedStates.has(key)) return
    if (target) {
      // Each composite needs only its side's characteristic family.
      const left = target === 'CK' ? [] : branchesFor(states, 'left').filter(branch => branch.family === 'slow')
      const right = target === 'KC' ? [] : branchesFor(states, 'right').filter(branch => branch.family === 'fast')
      if (!compositeBlockChainCandidates(states, [...left, ...right], {left: [], right: []}, p,
        {onlyPattern: target, maxCandidates: 1}).length) return
    }
    testedStates.add(key)
    const branches = [...branchesFor(states, 'left'), ...branchesFor(states, 'right')]
    const {allProfiles} = stateConstructionSearch(states, branches, riemannHugoniotCurves(states, p), p, true)
    for (const candidate of allProfiles) {
      if (!tried.has(candidate.pattern) || found.has(candidate.pattern) || !candidateStateGeometry(candidate, p).complete) continue
      found.add(candidate.pattern)
      yield {pattern: candidate.pattern, states}
    }
  }

  function* transport(source) {
    const exactCoefficients = !source.reflected && source.deltaK === 0 &&
      coefficientKeys.every(key => p[key] === source.examples[0].coefficients[key])
    for (const example of source.examples) {
      const pattern = source.reflected ? [...example.pattern].reverse().join('') : example.pattern
      const attempts = tried.get(pattern)
      if (found.has(pattern) || attempts.size >= maxAttemptsPerPattern) continue
      let {left, right} = example.states
      left = toNormal(left, source.normal)
      right = toNormal(right, source.normal)
      if (source.reflected) [left, right] = [reflect(right), reflect(left)]
      // Preserve X-kY, the lower right Jacobian entry of G_k, as a trial for nearby k.
      left[0] += source.shear * left[1]
      right[0] += source.shear * right[1]
      // A small displacement can recover KK when the mapped fans fall between samples.
      const offsets = pattern === 'KK' && Math.abs(source.deltaK) < 1e-12 ? kkOffsets : baseOffsets
      for (const [dx, dy] of offsets) {
        if (found.has(pattern) || attempts.size >= maxAttemptsPerPattern) break
        const map = ([x, y]) => fromNormal([x + dx, y + dy], normal)
        // Keep the verified pair intact when the affine transport is identity.
        const states = exactCoefficients && dx === 0 && dy === 0 ? example.states :
          {left: map(left), right: map(right)}
        const key = [...states.left, ...states.right].join(',')
        if (attempts.has(key)) continue
        attempts.add(key)
        yield* confirm(states)
      }
    }
  }

  const withinSeedRange = Math.abs(normal.k) <= Math.max(...seeds.map(seed => Math.abs(seed.normal.k))) + 1e-12
  // Prefer the existing examples within their sampled range. Outside it,
  // build the sonic jumps before trying to extrapolate other examples.
  for (const source of withinSeedRange ? sources : []) {
    yield* transport(source)
    if (found.size === patterns.length) return
  }
  for (const pattern of normalSonicPatterns) {
    if (found.has(pattern)) continue
    let count = 0
    for (const states of normalSonicChainTrials(pattern, p, normal)) {
      yield* confirm(states, pattern)
      if (found.has(pattern) || ++count >= maxSonicTrialsPerPattern) break
    }
  }
  for (const source of withinSeedRange ? [] : sources) {
    yield* transport(source)
    if (found.size === patterns.length) return
  }
}
