import {waveColors} from '../../config/waveColors.js'
import {btCharacteristicCurves} from '../../geometry/state/btSaturation.js'
import {hysteresisCharacteristicCurves} from '../../geometry/sonic/hysteresis.js'

/** Curves where the saturations of BT and of the hysteresis cut 𝒞. Each is
 * listed in the panel after the locus `after`. */
export const characteristicTraces=[
  {id:'BT-s',after:'BT+',source:'BT',branch:'slow',tex:String.raw`\mathcal{BT}_s`,
    definition:String.raw`=\mathcal C_s\cap\mathrm{sat}_{\mathrm{back}}(\mathcal{BT}^-)`,
    name:'BT na característica lenta',color:waveColors.btCharacteristicSlow},
  {id:'BT-f',after:'BT+',source:'BT',branch:'fast',tex:String.raw`\mathcal{BT}_f`,
    definition:String.raw`=\mathcal C_f\cap\mathrm{sat}_{\mathrm{back}}(\mathcal{BT}^-)`,
    name:'BT na característica rápida',color:waveColors.btCharacteristicFast},
  {id:'Hys-s',after:'Hys+',source:'Hys',branch:'slow',tex:String.raw`\mathcal{H}\mathrm{ys}_s`,
    definition:String.raw`=\mathcal C_s\cap\mathrm{sat}_{\mathrm{back}}(\mathcal{H}\mathrm{ys}^-)`,
    name:'Histerese na característica lenta',color:waveColors.hysteresisCharacteristicSlow},
  {id:'Hys-f',after:'Hys+',source:'Hys',branch:'fast',tex:String.raw`\mathcal{H}\mathrm{ys}_f`,
    definition:String.raw`=\mathcal C_f\cap\mathrm{sat}_{\mathrm{back}}(\mathcal{H}\mathrm{ys}^-)`,
    name:'Histerese na característica rápida',color:waveColors.hysteresisCharacteristicFast},
]

/** The visible traces with their paths in the window; each source is computed once. */
export function visibleCharacteristicTraces(visibility,p,window){
  const curves={}
  const compute={BT:btCharacteristicCurves,Hys:hysteresisCharacteristicCurves}
  return characteristicTraces.filter(({id})=>visibility[id]).map(trace=>{
    curves[trace.source]??=compute[trace.source](p,window)
    return {...trace,paths:curves[trace.source][trace.branch]}
  })
}
