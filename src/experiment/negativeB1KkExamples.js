import {oldWavePreset} from '../math/flux/quadraticFlux.js'

export const negativeB1KkExamples = [
  ['I', -2, 1.95, [-1.3614045108, -0.8846076323], [-0.7663943436, -0.2659704754]],
  ['Fronteira I–II', -2, 2, [0.2393402636, -0.1742171215], [0.1863538382, -0.0162844463]],
  ['II', -2, 2.05, [0.3087832592, -0.2145160702], [0.2335249996, -0.2263823612]],
  ['II', -0.1, 0, [10.0147668351, -0.5020558203], [9.9808604513, -0.4677860741]],
].map(([region, B1, B2, left, right]) => ({
  region, B1, B2, pattern: 'KK',
  coefficients: oldWavePreset({B1, B2, a: 0, c: 1}),
  states: {left, right},
}))
