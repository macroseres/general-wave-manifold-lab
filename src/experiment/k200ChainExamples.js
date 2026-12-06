import {oldWavePreset} from '../math/flux/quadraticFlux.js'

const coefficients = oldWavePreset({B1: -1, B2: 200})

// Seeded by transport from k=100 and by attaching local waves to sonic
// junctions in the normal form. The generator reconstructs each pair.
export const k200ChainExamples = [
  ['SS', [-117.00000000000004, -0.5000000000000002], [-121, -0.5]],
  ['SR', [-101.00037113737136, -0.0564562004722111], [-98.37973892784782, 0.25]],
  ['RS', [-197.59225752, 0.6798678599999999], [-205.45112808, -0.040986610000000034]],
  ['RR', [-184.10678009044094, -0.9999393342181933], [-184.72, -1]],
  ['RK', [1.8807561073687011, 0.14499933901200976], [1.216317596501621, 0.04497200088843799]],
  ['SK', [1.881285714285724, 0.050000000000000044], [1.216317596501621, 0.04497200088843799]],
  ['KR', [-289.2853535234834, -2.300951225699313], [-138.21821633837678, 0.10059071855089477]],
  ['KS', [2.0639369182689413, -0.1548304210003915], [-0.38296958120301383, 0.050000000000000044]],
  ['KK', [-206.9301356712739, -1.0746913018874416], [-193.83395494958881, -0.932176643278177]],
  ['RC', [-201.96350159606845, -0.9463275290221842], [-201, -1]],
  ['SC', [-200.86703713991645, -1.0038225471215965], [-200.66, -1]],
  ['CR', [-183.34, -1], [-184.53966020083104, -1.0038225471215965]],
  ['CS', [-186.86558006, -1], [101.13901464000003, 0.55477092]],
  ['CK', [81.286, -1], [300.10499675024374, 4.000649967498213]],
  ['KC', [-210.07599675024582, -1.1006499672928227], [-200.41899090909092, -1]],
].map(([pattern, left, right]) => ({pattern, coefficients, states: {left, right}}))

const negativeCoefficients = oldWavePreset({B1: -1, B2: -200})
const reflect = ([u, v]) => [-u, v]

export const negativeK200ChainExamples = k200ChainExamples.map(({pattern, states}) => ({
  pattern: [...pattern].reverse().join(''),
  coefficients: negativeCoefficients,
  states: {left: reflect(states.right), right: reflect(states.left)},
}))
