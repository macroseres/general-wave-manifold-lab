import { MathLabel } from './math/MathLabel.jsx'
import {scientificCurveStyle} from '../config/scientificCurveRules.js'
import {legendGroupOf,legendGroups,legendWaves} from '../config/legendGroups.js'

const waveNames={shock:'Choque',rarefaction:'Rarefação',composite:'Composta'}
const shapeClass={diamond:'isDiamond',square:'isSquare',region:'isSquare',surface:'isSurface',ring:'isRing',line:'isLine',cross:'isCross'}

function CurveSample({kind,colors}){
  const height=colors.length>1?12:10
  return <svg width="28" height={height} viewBox={`0 0 28 ${height}`} aria-hidden="true">
    {colors.map((color,i)=><path key={i} d={`M1 ${colors.length>1?3+6*i:5}h26`} stroke={color} strokeLinecap={colors.length>1?undefined:'round'} {...scientificCurveStyle(kind)}/>)}
  </svg>
}

/**
 * Legenda comum aos ambientes científicos. Somente objetos efetivamente exibidos.
 * `waves` são os arcos de onda desenhados, {kind,family,color}.
 */
export default function ScientificLegend({items=[],chain=null,environment='2d',waves=[]}) {
  const wavePatterns=legendWaves(waves)
  const visible=items.filter(item=>item?.visible!==false&&!wavePatterns.some(({kind})=>kind===item.kind))
  if (!visible.length && !chain && !wavePatterns.length) return null
  const slow=wavePatterns.some(wave=>wave.slow),fast=wavePatterns.some(wave=>wave.fast)
  return <div className="scientificLegend" role="group" aria-label={`Legenda científica ${environment}`}>
    {wavePatterns.length>0&&<div className="scientificLegendGroup" role="group" aria-label="Ondas">
      <span className="scientificLegendTitle">{slow&&fast?'Ondas':slow?'Onda lenta':'Onda rápida'}</span>
      {slow&&fast&&<span className="scientificLegendNote">Lenta acima, rápida abaixo</span>}
      {wavePatterns.map(wave=><span className="scientificLegendItem" key={wave.kind}>
        <CurveSample kind={wave.kind} colors={[wave.slow,wave.fast].filter(Boolean)}/>
        {waveNames[wave.kind]}
      </span>)}
    </div>}
    {legendGroups.map(([id,title])=>{
      const own=visible.filter(item=>legendGroupOf(item)===id)
      return own.length>0&&<div className="scientificLegendGroup" role="group" aria-label={title} key={id}>
        <span className="scientificLegendTitle">{title}</span>
        {own.map(item=><span className="scientificLegendItem" key={item.id} title={item.description||undefined}>
          {item.kind?<CurveSample kind={item.kind} colors={[item.color||'currentColor']}/>
            :<span className={`scientificLegendSymbol ${shapeClass[item.shape]??''}`}
              style={{'--legend-color':item.color||'#94a3b8','--legend-color-fast':item.fastColor}} aria-hidden="true"/>}
          {environment==='3d'&&item.kind==='intermediateHugoniot'?'Conexão intermediária':item.label??<MathLabel>{item.tex}</MathLabel>}
        </span>)}
      </div>
    })}
    {chain&&<span className="scientificLegendChain" title={chain.certified?'Solução validada pelo critério de Liu':'Cadeia candidata: admissibilidade não certificada'}>
      <span className="scientificLegendStatus">{chain.certified?'Admissível':'Candidata'}</span>
      <MathLabel>{chain.tex}</MathLabel>
    </span>}
  </div>
}
