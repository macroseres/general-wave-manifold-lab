import assert from 'node:assert/strict'
import test from 'node:test'
import {persistentChainExamples} from '../src/experiment/persistentChainExamples.js'
import {coefficientKeys, transformQuadraticFlux} from '../src/math/flux/affineClassification.js'
import {classifyFifteenChains} from '../src/math/flux/fifteenChainClassification.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `Esperado ${expected}, obtido ${actual}`)
}

test('classifica todos os parâmetros com 15 cadeias validadas', () => {
  for (const {B1, B2, examples} of Object.values(persistentChainExamples).flat()) {
    const result = classifyFifteenChains(examples[0].coefficients)
    assert.equal(result.status, 'admitted', `B1=${B1}, B2=${B2}`)
    close(result.k, B1 === -1 ? B2 : 2/B2 - B2)
    close(result.rho, 1)
  }
})

test('recupera a forma normal de um fluxo com contato oblíquo e velocidade deslocada', () => {
  const preset = oldWavePreset({B1: -1, B2: 1.25})
  const {coefficients: flux} = transformQuadraticFlux(preset, [[1, 3], [-2, -1]], [0.2, -0.3])
  for (const key of coefficientKeys) flux[key] *= 2
  flux.a10 += 0.75
  flux.b01 += 0.75

  const result = classifyFifteenChains(flux)
  assert.equal(result.status, 'admitted')
  close(result.k, 1.25)
  close(result.rho, 4)
  close(result.contactSpeed, 0.75)
  const {coefficients: normal} = transformQuadraticFlux(flux, result.basis, result.origin)
  normal.a10 -= result.contactSpeed
  normal.b01 -= result.contactSpeed
  const expected = {a02: 1, a01: -2, b11: 2, b02: -1.25}
  for (const key of coefficientKeys) close(normal[key], expected[key] ?? 0)
})

test('identifica obstruções por direção de contato, homogeneidade e ordem de velocidades', () => {
  const zero = Object.fromEntries(coefficientKeys.map(key => [key, 0]))
  const cases = [
    [oldWavePreset(), 'no-contact-direction'],
    [oldWavePreset({B1: -1, c: 0}), 'homogeneous-kk'],
    [{...zero, a11: 1, b11: 1}, 'two-contact-directions'],
    [{...zero, a01: 1, a11: 1, b02: 1}, 'triangular'],
    [{...zero, a01: 1, a02: -1, b11: 1}, 'sonic-contact-order'],
  ]
  for (const [coefficients, reason] of cases) {
    assert.deepEqual(classifyFifteenChains(coefficients), {status: 'excluded', reason})
  }
})
