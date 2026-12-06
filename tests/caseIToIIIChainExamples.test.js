import test from 'node:test'
import assert from 'node:assert/strict'
import {caseIToIIIChainExamples} from '../src/experiment/caseIToIIIChainExamples.js'
import {negativeB1KkExamples} from '../src/experiment/negativeB1KkExamples.js'
import {fifteenBoundaryFluxChainExamples,fifteenDoubledFluxChainExamples,fifteenFixedFluxChainExamples,localContactChainExamples} from '../src/experiment/localContactChainExamples.js'
import {fixedQuadraticChainExamples} from '../src/experiment/chainExamples.js'
import {persistentChainExamples} from '../src/experiment/persistentChainExamples.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../src/math/rarefaction/sonicContactDiagnostic.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {candidateSegments, candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'

function construct(states, coefficients) {
  const branches = constructionRarefactionBranches(states, coefficients).map(branch =>
    annotateGenuineNonlinearityContact(refineGenuineNonlinearityEvents(
      genuineNonlinearityEvents(branch, coefficients), coefficients), coefficients))
  return stateConstructionSearch(states, branches, {left: [], right: []}, coefficients, true)
}

test('nine chain patterns share one nonlinear quadratic flux', () => {
  const {coefficients} = fixedQuadraticChainExamples[0]
  assert.deepEqual(fixedQuadraticChainExamples.map(example => example.pattern),
    ['SS', 'SR', 'RS', 'RR', 'RC', 'SC', 'CR', 'CS', 'CC'])
  for (const example of fixedQuadraticChainExamples) {
    assert.deepEqual(example.coefficients, coefficients)
    const candidate = construct(example.states, coefficients).allProfiles
      .find(profile => profile.pattern === example.pattern)
    assert.ok(candidate, example.pattern)
    assert.equal(candidateStateGeometry(candidate, coefficients).complete, true, example.pattern)
  }
})

test('the B₂ selectors have fifteen ordered chain examples for each verified parameter pair', () => {
  for (const [locus, presets, count] of [
    ['horizontal', persistentChainExamples.horizontal, 13],
    ['boundary', persistentChainExamples.boundary, 20],
  ]) {
    assert.equal(presets.length, count)
    assert.equal(new Set(presets.map(preset => preset.B2)).size, count)
    for (const {B1, B2, examples} of presets) {
      assert.equal(B1, locus === 'horizontal' ? -1 : -1 - 4 / B2 ** 2)
      assert.deepEqual(examples.map(example => example.pattern),
        ['SS', 'SR', 'RS', 'RR', 'RK', 'SK', 'KR', 'KS', 'KK', 'RC', 'SC', 'CR', 'CS', 'CK', 'KC'])
      for (const {coefficients, states} of examples) {
        assert.deepEqual(coefficients, oldWavePreset({B1, B2}))
        assert.ok([...states.left, ...states.right].every(Number.isFinite))
      }
    }
  }
})

const horizontalVariant = persistentChainExamples.horizontal.find(preset => preset.B2 === -4)
const boundaryVariant = persistentChainExamples.boundary.find(preset => preset.B2 === Math.SQRT2)
for (const [label, B1, B2, examples, scale = 1] of [
  ['Case II', -1, 0, fifteenFixedFluxChainExamples],
  ['I–II boundary', -2, 2, fifteenBoundaryFluxChainExamples],
  ['Case II at B2=-4', horizontalVariant.B1, horizontalVariant.B2, horizontalVariant.examples],
  ['I–II boundary at B2=√2', boundaryVariant.B1, boundaryVariant.B2, boundaryVariant.examples],
  ['doubled Case II', -1, 0, fifteenDoubledFluxChainExamples, 2],
]) {
  test('the fixed ' + label + ' flux reproduces all fifteen patterns other than CC', () => {
    const coefficients = Object.fromEntries(Object.entries(oldWavePreset({B1, B2}))
      .map(([key, value]) => [key, scale * value]))
    assert.deepEqual(examples.map(example => example.pattern),
      ['SS', 'SR', 'RS', 'RR', 'RK', 'SK', 'KR', 'KS', 'KK', 'RC', 'SC', 'CR', 'CS', 'CK', 'KC'])
    for (const {pattern, states, coefficients: exampleCoefficients} of examples) {
      assert.deepEqual(exampleCoefficients, coefficients)
      const result = construct(states, coefficients)
      assert.ok(!result.allProfiles.some(profile => profile.pattern === 'CC'))
      const candidate = result.allProfiles.find(profile => profile.pattern === pattern)
      assert.ok(candidate, pattern)
      assert.equal(candidateStateGeometry(candidate, coefficients).complete, true, pattern)
      for (const segment of candidateSegments(candidate)) {
        if (segment.type === 'rarefaction') {
          assert.ok(segment.speeds.slice(1).every((speed, index) => speed > segment.speeds[index]), pattern)
        } else {
          assert.ok(directShockDiagnostic(segment.from, segment.to, coefficients).rankineHugoniot, pattern)
        }
      }
      if (pattern === 'KK') {
        const [slow, fast] = candidate.shocks.map(shock => directShockDiagnostic(shock.from, shock.to, coefficients))
        assert.ok(fast.speed - slow.speed > 1e-7 * (1 + Math.abs(slow.speed)))
      }
    }
  })
}

test('Every Schaeffer–Shearer subcase of I–III has examples', () => {
  assert.deepEqual(caseIToIIIChainExamples.map(preset => preset.id),
    schaefferShearerExamples.filter(preset => preset.id !== 'iv').map(preset => preset.id))
  for (const {examples} of caseIToIIIChainExamples) {
    assert.ok(examples.length > 0)
    assert.equal(new Set(examples.map(example => example.pattern)).size, examples.length)
  }
})

for (const preset of caseIToIIIChainExamples) {
  for (const {pattern, states, coefficients} of preset.examples) {
    test(`${preset.label} · ${pattern} is reproduced by the state constructor`, () => {
      assert.deepEqual(coefficients, schaefferShearerExamples.find(example => example.id === preset.id).coefficients)
      const candidate = construct(states, coefficients)
        .allProfiles.find(profile => profile.pattern === pattern)
      assert.ok(candidate)
      assert.equal(candidateStateGeometry(candidate, coefficients).complete, true)
      const segments = candidateSegments(candidate)
      assert.deepEqual(segments[0].from, states.left)
      assert.deepEqual(segments.at(-1).to, states.right)
      for (const segment of segments) {
        if (segment.type === 'shock') assert.ok(directShockDiagnostic(segment.from, segment.to, coefficients).rankineHugoniot)
        if (segment.type === 'rarefaction') assert.ok(segment.speeds.slice(1).every((speed, index) => speed > segment.speeds[index]))
      }
    })
  }
}

const rejectedKkExamples = [
  ['iiia', [-0.48158248979598284, 0.11021501489449292], [1.038659244775772, -1.0253484809072688]],
  ['iiib', [-2.3704591339454053, 0.6510719951707868], [2.6142032369971275, -1.2936863461509347]],
  ['iiic', [-2.370613255812786, 0.6484527319367043], [2.478056824952364, -1.0113407779484986]],
]

for (const {region, B1, B2, states, coefficients} of negativeB1KkExamples) {
  test(`${region} · B1=${B1}, B2=${B2} reproduces KK with ordered Rankine–Hugoniot speeds`, () => {
    const candidate = construct(states, coefficients).allProfiles.find(profile => profile.pattern === 'KK')
    assert.ok(candidate)
    assert.equal(candidateStateGeometry(candidate, coefficients).complete, true)
    const [slow, fast] = candidate.shocks.map(shock => directShockDiagnostic(shock.from, shock.to, coefficients))
    assert.ok(slow.rankineHugoniot && fast.rankineHugoniot)
    assert.ok(fast.speed - slow.speed > 1e-7 * (1 + Math.abs(slow.speed)))
  })
}

for (const [id, left, right] of rejectedKkExamples) {
  const {label, coefficients} = schaefferShearerExamples.find(preset => preset.id === id)
  test(`${label} rejects KK when the Rankine–Hugoniot speeds do not confirm ordering`, () => {
    const result = construct({left, right}, coefficients)
    assert.ok(!result.allProfiles.some(profile => profile.pattern === 'KK'))
  })
}

for (const {label, B1, examples} of localContactChainExamples) {
  for (const {pattern, states, coefficients} of examples) {
    test(`${label} · ${pattern} reproduces a local contact chain`, () => {
      const candidate = construct(states, coefficients).allProfiles.find(profile => profile.pattern === pattern)
      assert.ok(candidate)
      assert.equal(candidateStateGeometry(candidate, coefficients).complete, true)
      assert.equal(candidate.contacts.length, 1)
      const [contact] = candidate.contacts
      assert.equal(contact.model.coverage, B1 === -1 ? 'horizontal-line' : 'oblique-line')
      const jump = directShockDiagnostic(contact.from, contact.to, coefficients)
      assert.ok(jump.rankineHugoniot)
      assert.ok(Math.abs(jump.speed - (B1 === -1 ? 0 : .5)) < 1e-9)
    })
  }
  test(`${label} cannot pair the slow and fast portions of one contact line as CC`, () => {
    const {states: slow, coefficients} = examples.find(example => example.pattern === 'CR')
    const {states: fast} = examples.find(example => example.pattern === 'RC')
    const result = construct({left: slow.left, right: fast.right}, coefficients)
    assert.ok(!result.allProfiles.some(profile => profile.pattern === 'CC'))
    assert.ok(result.reports.some(report => report.reasonCounts?.['parallel-contact-lines'] > 0))
  })
}
