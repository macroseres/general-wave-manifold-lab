import { MathLabel } from './math/MathLabel.jsx'
import {scientificCurveStyle} from '../config/scientificCurveRules.js'
import {reflectedFastArcColors,slowWaveArcColors,waveFamilyColors} from '../config/waveColors.js'

const wavePatterns3D=[
  ['shock','Choque',slowWaveArcColors.localShock,reflectedFastArcColors['local-shock']],
  ['rarefaction','Rarefação',slowWaveArcColors.rarefaction,reflectedFastArcColors.rarefaction],
  ['composite','Composta',slowWaveArcColors.composite,reflectedFastArcColors.composite],
]

/** Legenda comum aos ambientes científicos. Somente objetos efetivamente exibidos. */
export default function ScientificLegend({items=[],chain=null,environment='2d',showWavePatterns=false,showCompositePattern=false}) {
  const is3D=environment==='3d'
  const visible=items.filter(item=>item?.visible!==false&&
    !(is3D&&showWavePatterns&&wavePatterns3D.some(([kind])=>kind===item.kind)))
  const wavePatterns=is3D?wavePatterns3D:[
    ['shock','Choque'],['rarefaction','Rarefação'],...(showCompositePattern?[['composite','Composta']]:[]),
  ]
  if (!visible.length && !chain && !showWavePatterns) return null
  return <div className="scientificLegend" role="group" aria-label={`Legenda científica ${environment}`}>
    <span className="scientificLegendTitle">Legenda</span>
    {showWavePatterns&&!is3D&&[['slow','Lenta'],['fast','Rápida']].map(([family,label])=>
      <span className="scientificLegendItem" key={family}>
        <span className="scientificLegendSymbol" style={{'--legend-color':waveFamilyColors[family]}} aria-hidden="true"/>
        {label}
      </span>)}
    {showWavePatterns&&wavePatterns.map(([kind,label,slowColor,fastColor])=>
      <span className="scientificLegendItem" key={kind} title={is3D?'Lenta / Rápida':undefined}>
        {is3D?<svg width="28" height="12" viewBox="0 0 28 12" aria-label="Lenta acima, rápida abaixo">
          <path d="M1 3h26" stroke={slowColor} {...scientificCurveStyle(kind)}/>
          <path d="M1 9h26" stroke={fastColor} {...scientificCurveStyle(kind)}/>
        </svg>:<svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true"><path d="M1 5h26" stroke="currentColor" {...scientificCurveStyle(kind)}/></svg>}
        {label}
      </span>)}
    {visible.map(item=><span className="scientificLegendItem" key={item.id} title={item.description||undefined}>
      {item.kind?<svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true">
        <path d="M1 5h26" stroke={item.color||'currentColor'} strokeLinecap="round" {...scientificCurveStyle(item.kind)}/>
      </svg>:<span className={`scientificLegendSymbol ${item.shape==='diamond'?'isDiamond':item.shape==='square'?'isSquare':item.shape==='ring'?'isRing':item.shape==='line'?'isLine':''}`} style={{'--legend-color':item.color||'#94a3b8'}} aria-hidden="true"/>}
      {is3D&&item.kind==='intermediateHugoniot'?'Conexão intermediária':<MathLabel>{item.tex}</MathLabel>}
    </span>)}
    {chain&&<span className="scientificLegendChain" title={chain.certified?'Solução validada pelo critério de Liu':'Cadeia candidata: admissibilidade não certificada'}>
      <span className="scientificLegendStatus">{chain.certified?'Admissível':'Candidata'}</span>
      <MathLabel>{chain.tex}</MathLabel>
    </span>}
  </div>
}
