import {oldWavePreset} from '../math/flux/quadraticFlux.js'
import {signedSwapFlux,signedSwapState} from '../math/flux/signedSwapReflection.js'
import {caseIToIIIChainExamples} from './caseIToIIIChainExamples.js'

export const sonicShockExamples=[
  {left:[.16,-.8], sonicIndex:2, description:'Choque rumo ao infinito'},
  {left:[.05,-.99], sonicIndex:4, description:'Choque com ponto final finito'},
]

const defaultFlux = oldWavePreset()
const compositeFlux = oldWavePreset({B2:0})
const diagonalFlux = {a20:0,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:0,b10:0,b01:0}
const fastContactFlux = {...diagonalFlux,a20:.5,b01:3}
const slowContactFlux = {...diagonalFlux,a10:1,b02:.5,b01:3}

const example = (pattern,left,right,coefficients=defaultFlux)=>({
  pattern,states:{left,right},coefficients,
})
const liuScExample = {
  ...example('SC',[2,0],[1,1],{...fastContactFlux,a11:.25,a01:-.25,b11:.25}),
  label:'SC acoplada · Liu',
}
const liuCsExample = {
  ...example('CS',signedSwapState(liuScExample.states.right),signedSwapState(liuScExample.states.left),
    signedSwapFlux(liuScExample.coefficients)),
  label:'CS acoplada refletida · Liu',
}
const rcExample = {
  ...example('RC',[0,0],[1,1],liuScExample.coefficients),
  label:'RC acoplada · validada',
}
const rrExample = {
  ...example('RR',[0,0],[1,1],{...liuScExample.coefficients,b02:.5}),
  label:'RR acoplada · validada',
}
const crExample = {
  ...example('CR',signedSwapState(rcExample.states.right),signedSwapState(rcExample.states.left),
    signedSwapFlux(rcExample.coefficients)),
  label:'CR acoplada refletida · validada',
}
const krExample = example('KR',[0,-1.05],[1,.25])
const reflectedRkExample = {
  ...example('RK',signedSwapState(krExample.states.right),signedSwapState(krExample.states.left),
    signedSwapFlux(krExample.coefficients)),
  label:'RK refletida · Liu',
}
const liuKsExample = {
  ...example('KS',krExample.states.left,[.3272419634634345,.08959300581975255]),
  label:'KS · Liu',
}
const liuSkExample = {
  ...example('SK',signedSwapState(liuKsExample.states.right),signedSwapState(liuKsExample.states.left),
    signedSwapFlux(liuKsExample.coefficients)),
  label:'SK refletida · Liu',
}
const liuKcExample = {
  ...example('KC',[-.2974425296517031,1.3617357608822491],[-.9024031501270717,0],
    {...diagonalFlux,a11:1.6302737798541784,a02:.40768366772681475,a10:.6012948676943779,
      a01:-.7160791242495179,b11:1.339980462566018,b02:-.07627540733665228,b01:-1.37812514975667}),
  label:'KC · Liu',
}
const liuCkExample = {
  ...example('CK',signedSwapState(liuKcExample.states.right),signedSwapState(liuKcExample.states.left),
    signedSwapFlux(liuKcExample.coefficients)),
  label:'CK refletida · Liu',
}
const liuKkExample = {
  ...example('KK',[-1.8366279243211237,.5384427805765732],[-1.0142178277837175,-.014065897659789203],
    oldWavePreset({B1:-1,B2:-.5})),
  label:'KK · Liu',
}
const liuRsFlux = {...diagonalFlux,a20:.5,b02:.5,b01:3}
const liuRsExample = {...example('RS',[0,1],[1,0],liuRsFlux),label:'RS separável · Liu'}
const liuSrExample = {
  ...example('SR',signedSwapState(liuRsExample.states.right),signedSwapState(liuRsExample.states.left),
    signedSwapFlux(liuRsFlux)),
  label:'SR refletida · Liu',
}
const coupledRsFlux = {...liuRsFlux,a11:.25,a01:-.25,b11:.25,b10:-.25}
const coupledRsExample = {...example('RS',[0,1],[1,0],coupledRsFlux),label:'RS acoplada · Liu'}
const coupledSrExample = {
  ...example('SR',signedSwapState(coupledRsExample.states.right),signedSwapState(coupledRsExample.states.left),
    signedSwapFlux(coupledRsFlux)),
  label:'SR acoplada refletida · Liu',
}
const curvedRsFlux = {...coupledRsFlux,a02:1/16,b10:-3/16}
const curvedRsExample = {...example('RS',[0,1],[1,0],curvedRsFlux),label:'RS com ondas curvas · Liu'}
const curvedSrExample = {
  ...example('SR',signedSwapState(curvedRsExample.states.right),signedSwapState(curvedRsExample.states.left),
    signedSwapFlux(curvedRsFlux)),
  label:'SR com ondas curvas refletida · Liu',
}

const quadraticCcFlux = {...diagonalFlux,a10:1,a11:.5,b01:3,b11:.5}
const quadraticCcExample = {...example('CC',[-1,0],[0,1],quadraticCcFlux),label:'CC quadrático'}

const certifiedSsExample = caseIToIIIChainExamples.find(preset=>preset.id==='ia').examples
  .find(example=>example.pattern==='SS')

export const certifiedChainExamples = [
  {...certifiedSsExample,label:'SS · preset I–A'},
  liuSrExample,liuSkExample,liuScExample,
  liuRsExample,rrExample,reflectedRkExample,rcExample,
  liuKsExample,krExample,liuKkExample,liuKcExample,
  liuCsExample,crExample,liuCkExample,quadraticCcExample,
]

export const fixedQuadraticChainExamples = [
  example('SS',[0,1],[1,0],quadraticCcFlux),
  example('SR',[.38,-.39],[.15,.43],quadraticCcFlux),
  example('RS',[.58,.21],[.31,-.42],quadraticCcFlux),
  example('RR',[.313332,-.420643],[.580212,.216331],quadraticCcFlux),
  example('RC',[1.158950,.321903],[0,1.772784],quadraticCcFlux),
  example('SC',[.785599,-.818526],[0,.119854],quadraticCcFlux),
  example('CR',[1,0],[2,1],quadraticCcFlux),
  example('CS',[2.345658,0],[2.257356,-.880518],quadraticCcFlux),
  quadraticCcExample,
]

const contactExamples = [
    {
      pattern:'CK', left:[-.6129929586244884,0], right:[.5485618514812421,1.45321442089179],
      flux:{a11:-.9381385911256075,a02:1.805878539569676,a10:-1.0796508938074112,
        a01:-.959742889739573,b11:.9107281286269426,b02:-1.3174253469333053,b01:1.5186677314341068},
    },
  ]

export const chainExamples = [
  example('SS',[.38,-.39],[.15,.43]),
  example('SR',[.313332,-.420643],[.580212,.216331]),
  example('RS',[.58,.21],[.31,-.42]),
  liuRsExample,
  liuSrExample,
  coupledRsExample,
  coupledSrExample,
  curvedRsExample,
  curvedSrExample,
  liuScExample,
  liuCsExample,
  rcExample,
  rrExample,
  crExample,
  example('RR',[0,-1.05],[1,.25],{...diagonalFlux,a20:.5,b02:.5,b10:.75}),
  example('RC',[1,0],[2,1],fastContactFlux),
  example('SC',[2,0],[1,1],fastContactFlux),
  example('CR',[0,0],[1,1],slowContactFlux),
  example('CS',[0,1],[1,0],slowContactFlux),
  example('CC',[0,0],[1,1],{...diagonalFlux,a10:1,b01:2}),
  quadraticCcExample,
  {
    ...example('CC',[1,1],[2,2],{...diagonalFlux,a10:2,a01:-2,a11:1,b10:-1,b01:5,b11:1}),
    label:'CC deslocado',
  },
  {
    ...example('CC',[-1,-1],[1,-1],{...diagonalFlux,a10:2,a01:-1,a20:.25,a02:-.25,b10:-1,b01:2}),
    label:'CC oblíquo',
  },
  {
    ...example('CC',[0,1],[1,2],{...diagonalFlux,a10:1,a01:-1,a11:1,b01:4}),
    label:'CC triangular',
  },
  example('RK',[-1.165,-1.05],[-1.0592763587750538,.1649896298949678],compositeFlux),
  example('SK',[-.8,-1.05],[-1.0592763587750538,.1649896298949678],compositeFlux),
  krExample,
  reflectedRkExample,
  liuKsExample,
  liuSkExample,
  liuKkExample,
  liuKcExample,
  liuCkExample,
  example('KS',[.9776785705503095,-1.1634795636533988],[.9292035398230089,.9823008849557522],compositeFlux),
  ...contactExamples.map(({pattern,left,right,flux})=>({
    pattern, states:{left,right}, coefficients:{a20:0,b20:0,b10:0,...flux},
  })),
  {
    pattern:'KK',
    states:{left:[-1.7331369230523705,-.7925718557089567],right:[1.276147940196097,1.0944267995655537]},
    coefficients:{
      a20:-1.4230026928707957,a11:1.3869211301207542,a02:1.838386139832437,
      a10:.633676478639245,a01:-.7151211192831397,b20:-.036802876740694046,
      b11:1.635865087620914,b02:-.7207559067755938,b10:.7185462461784482,b01:-.8653079271316528,
    },
  },
]
