import {oldWavePreset} from '../math/flux/quadraticFlux.js'
import statesByLocus from './persistentChainStates.json' with {type: 'json'}

export const persistentChainExamples = Object.fromEntries(
  Object.entries(statesByLocus).map(([locus, groups]) => [locus, groups.map(({B1, B2, states}) => {
    const coefficients = oldWavePreset({B1, B2})
    return {
      B1, B2,
      examples: Object.entries(states).map(([pattern, [left, right]]) => ({
        pattern, coefficients, states: {left, right},
      })),
    }
  })]),
)
