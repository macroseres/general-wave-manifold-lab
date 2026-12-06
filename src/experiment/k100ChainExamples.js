import {oldWavePreset} from '../math/flux/quadraticFlux.js'

const coefficients = oldWavePreset({B1: -1, B2: 100})

// RC starts from a slow fan ending on the contact line. RK, KR and KS
// join a simple wave to a sonic block at a common intermediate state.
export const k100ChainExamples = [
  ['SS', [-58.50000000000002, -0.5000000000000002], [-60.5, -0.5]],
  ['SR', [-103.5, -0.5000000000000002], [-105.5, -0.5]],
  ['RS', [-98.79612876, 0.6798678599999999], [-102.72556404, -0.040986610000000034]],
  ['RR', [-92.05339004522047, -0.9999393342181933], [-92.36, -1]],
  ['RK', [-95.15965425111004, -0.787644563060533], [-88.20283022888621, -0.7339228747460749]],
  ['SK', [263.04428639975106, 2.771631320785074], [125.28022918933732, 1.2877930786789342]],
  ['KR', [-144.6964181473918, -2.3013697510431776], [-69.12786196907741, 0.10069469326239328]],
  ['KS', [-1.000371137371363, -0.0564562004722111], [1.620261072152175, 0.25]],
  ['KK', [-117.51463262673214, -1.3710893018858086], [-88.20283022888621, -0.7339228747460749]],
  ['RC', [-100.98175079803423, -0.9463275290221842], [-100.5, -1]],
  ['SC', [-100.43351856995822, -1.0038225471215965], [-100.33, -1]],
  ['CR', [-91.67, -1], [-92.26983010041552, -1.0038225471215965]],
  ['CS', [-93.43279003, -1], [50.569507320000014, 0.55477092]],
  ['CK', [-9.775654545454543, -1], [5.08698700390192, 1.1012997399172835]],
  ['KC', [-105.0869870039651, -1.1012997367584558], [-100.22434545454546, -1]],
].map(([pattern, left, right]) => ({pattern, coefficients, states: {left, right}}))

const negativeCoefficients = oldWavePreset({B1: -1, B2: -100})
const reflect = ([u, v]) => [-u, v]
export const negativeK100ChainExamples = k100ChainExamples.map(example => {
  const pattern = [...example.pattern].reverse().join('')
  const states = {
    left: reflect(example.states.right), right: reflect(example.states.left),
  }
  return {pattern, coefficients: negativeCoefficients, states}
})
