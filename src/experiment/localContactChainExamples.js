import {oldWavePreset} from '../math/flux/quadraticFlux.js'

export const localContactChainExamples = [
  {
    label: 'Caso II', B1: -1, B2: 0,
    chains: [
      ['RC', [-0.08184423477135283, -1.0038225471215965], [-0.33, -1]],
      ['SC', [-0.05897129714668979, -0.9999393342181933], [-0.36, -1]],
      ['CR', [0.33, -1], [0.08184423477135283, -1.0038225471215965]],
      ['CS', [0.36, -1], [0.058971297146689805, -0.9999393342181933]],
      ['CK', [1.45, -1], [1.3913424624450856, 0.051988379380948455]],
      ['KC', [-1.0013050292239123, 0.05197835097885392], [-1.8, -1]],
    ],
  },
  {
    label: 'Fronteira I–II', B1: -2, B2: 2,
    chains: [
      ['RC', [-0.5214180467150341, 0.030781239380376777], [-0.7333452377915606, -0.23334523779156066]],
      ['SC', [-0.5359645920347605, -0.1532448339045089], [-0.7333452377915606, -0.23334523779156066]],
      ['CR', [-1.2778174593052023, -0.7778174593052023], [-1.1086480220046775, -0.5949366764832642]],
      ['CS', [-1.2778174593052023, -0.7778174593052023], [-1.0618306194803442, -0.5626872411525423]],
      ['CK', [-1.7727922061357855, -1.2727922061357855], [-1.0711388549630165, -1.1410169721632077]],
      ['KC', [0.6834060640026873, -0.3869514076344344], [-0.1464466094067262, 0.3535533905932738]],
    ],
  },
].map(({label, B1, B2, chains}) => {
  const coefficients = oldWavePreset({B1, B2})
  return {
    label, B1, B2,
    examples: chains.map(([pattern, left, right]) => ({pattern, coefficients, states: {left, right}})),
  }
})

const {examples: horizontalContactExamples} = localContactChainExamples[0]
const {coefficients: horizontalContactFlux} = horizontalContactExamples[0]

export const fifteenFixedFluxChainExamples = [
  ...[
    ['SS', [1.20387124, 0.67986786], [-2.72556404, -0.04098661]],
    ['SR', [2, 0], [1, 1]],
    ['RS', [-0.29744253, 1.36173576], [-0.90240315, 0]],
    ['RR', [1, 1], [2, 2]],
    ['RK', [1.31167738, -0.78489776], [1.46698077, 1.57444926]],
    ['SK', [2.345658, 0], [2.257356, -0.880518]],
    ['KR', [-1.43279003, -1], [-0.46941732, 0.55477092]],
    ['KS', [-1.165, -1.05], [-1.05927636, 0.16498963]],
    ['KK', [0.90374555, -0.27250857], [0.91311523, -0.26678984]],
  ].map(([pattern, left, right]) => ({pattern, coefficients: horizontalContactFlux, states: {left, right}})),
  ...horizontalContactExamples,
]

const doubledHorizontalContactFlux = Object.fromEntries(
  Object.entries(horizontalContactFlux).map(([key, value]) => [key, 2 * value]),
)

export const fifteenDoubledFluxChainExamples = fifteenFixedFluxChainExamples.map(example => ({
  ...example, coefficients: doubledHorizontalContactFlux,
}))

const {examples: obliqueContactExamples} = localContactChainExamples[1]
const {coefficients: obliqueContactFlux} = obliqueContactExamples[0]

export const fifteenBoundaryFluxChainExamples = [
  ...[
    ['SS', [0.313332, -0.420643], [0.580212, 0.216331]],
    ['SR', [1.158950, 0.321903], [0, 1.772784]],
    ['RS', [1.31167738, -0.78489776], [1.46698077, 1.57444926]],
    ['RR', [-0.29744253, 1.36173576], [-0.90240315, 0]],
    ['RK', [1, 1], [2, 2]],
    ['SK', [0.60797628, 0.18133113], [0.66777374, 0.55344331]],
    ['KR', [0.38, -0.39], [0.15, 0.43]],
    ['KS', [0, 1], [1, 0]],
    ['KK', [0.23934026, -0.17421712], [0.18635384, -0.01628445]],
  ].map(([pattern, left, right]) => ({pattern, coefficients: obliqueContactFlux, states: {left, right}})),
  ...obliqueContactExamples,
]
