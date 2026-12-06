import {oldWavePreset} from '../math/flux/quadraticFlux.js'

// Fixed Schaeffer–Shearer IV flux. These are reproducible bounded candidates,
// not certificates of Liu admissibility or entropy.
export const caseIvChainExamples=[
  {pattern:'SS',left:[.38,-.39],right:[.15,.43]},
  {pattern:'SR',left:[.313332,-.420643],right:[.580212,.216331]},
  {pattern:'RS',left:[.58,.21],right:[.31,-.42]},
  {pattern:'RR',left:[0,1],right:[1,0]},
  {pattern:'RK',left:[-2.3770859856158495,.20751368193887165],right:[-.5045992797240615,-.39648241861723355]},
  {pattern:'SK',left:[1.2038712445646524,.6798678619321434],right:[-2.7255640430375934,-.040986610716208904]},
  {pattern:'KR',left:[0,-1.05],right:[1,.25]},
  {pattern:'KS',left:[-.7580747567117214,-1.6818710532505066],right:[.3312693675979972,.8842883728910238]},
].map(({pattern,left,right})=>({
  pattern,label:`IV · ${pattern}`,caseId:'iv',coefficients:oldWavePreset({B1:8,B2:.2}),
  states:{left,right},entropyCertified:false,
}))
