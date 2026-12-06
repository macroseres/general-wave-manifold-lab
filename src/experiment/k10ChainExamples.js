import {oldWavePreset} from '../math/flux/quadraticFlux.js'

const coefficients = oldWavePreset({B1: -1, B2: 10})
const toPresetState = ([x, y]) => [x - 10, y - 1]

const k10CertifiedCkExample = {
  pattern: 'CK', coefficients,
  states: {left: [19.025000000000002, -1], right: [47.16669908870302, 10.03333787372306]},
}

// In G₁₀, the KC seed uses y=0 and sonic speed −0.22.
// CK uses a sonic speed of 2 to keep the Hugoniot arc strictly hyperbolic.
// The KK seed uses the normal intermediate ordinate 0.05
// and sonic speeds near −0.28146 and −0.12509.
export const k10ChainExamples = [
  k10CertifiedCkExample,
  {pattern:'KC', coefficients, states:{
    left:toPresetState([-0.9602877561493116,-0.14782029786736897]),
    right:toPresetState([-0.12136363636363638,0]),
  }},
  {pattern:'KK', coefficients, states:{
    left:[-12.49724403345423,-1.4505117310400013],
    right:[-8.354466153024426,-0.6325983697428826],
  }},
]

// A transported boundary seed keeps SK available in the generated group.
export const k10SkExample = {
  pattern: 'SK', coefficients,
  states: {left: [-13.5, -0.5000000000000002], right: [-15.5, -0.5]},
}
