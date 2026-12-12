import {k1000ChainExamples, negativeK1000ChainExamples} from '../src/experiment/k1000ChainExamples.js'
import {presetChainTests} from './helpers/presetChainExamples.js'

// At k=±200, ±500 and ±1000 the KS/SK pair is near-tangent: the K curve and the
// Hugoniot locus through the middle state almost touch and the sampled chords
// cross where the exact curves do not. compositeBlockChainCandidates resolves
// it with the scalar Hugoniot function along the exact K curve.
presetChainTests([[1000, k1000ChainExamples], [-1000, negativeK1000ChainExamples]])
