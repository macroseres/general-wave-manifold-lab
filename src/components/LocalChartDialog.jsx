import {useMemo} from 'react'
import {useModalDialog} from '../hooks/useModalDialog.js'
import {infinityRarefactionSeparatrices} from '../math/rarefaction/separatrices.js'
import {infinityRarefactionSingularities} from '../math/rarefaction/singularities.js'
import {reciprocalChartGeometry,reciprocalChartToUnit} from '../geometry/rarefaction/localChart.js'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText,SvgMathText} from './math/MathText.jsx'

const W=760,H=520,P=54
const sx=(q,g)=>P+reciprocalChartToUnit(q,g).x*(W-2*P)
const sy=(q,g)=>H-P-reciprocalChartToUnit(q,g).y*(H-2*P)
const path=(pts,g)=>pts.map((q,i)=>`${i?'L':'M'} ${sx(q,g).toFixed(2)} ${sy(q,g).toFixed(2)}`).join(' ')
const endpoint=(c)=>c.orientedPoints[c.orientedPoints.length-1]

export default function LocalChartDialog({open,onClose,p,showStable=true,showUnstable=true}){
  const dialog=useModalDialog(open,onClose)
  const data=useMemo(()=>{
    if(!open)return null
    const singularity=infinityRarefactionSingularities(p)[0]
    if(!singularity)return null
    const separatrices=infinityRarefactionSeparatrices(p,{steps:1200,ZMax:.6})
    return {singularity,geometry:reciprocalChartGeometry(separatrices,singularity,{etaRadius:.55,ZRadius:.55})}
  },[open,p])
  if(!open)return null
  if(!data?.geometry)return <div className="localChartBackdrop" onPointerDown={onClose}><section ref={dialog} tabIndex={-1} className="localChartDialog" onPointerDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="local-chart-empty-title"><header><div><h2 id="local-chart-empty-title">Carta local da rarefação</h2><p>Nenhuma singularidade isolada em Z=0 para estes parâmetros.</p></div><button onClick={onClose}>Fechar</button></header></section></div>
  const {singularity,g}= {singularity:data.singularity,g:data.geometry}
  const curves=g.curves.filter(c=>c.stable?showStable:showUnstable)
  const zeroY=sy({eta:g.etaMin,Z:0},g),zeroX=sx({eta:singularity.eta,Z:g.ZMin},g)
  return <div className="localChartBackdrop" onPointerDown={onClose}>
    <section ref={dialog} tabIndex={-1} className="localChartDialog" onPointerDown={e=>e.stopPropagation()} aria-modal="true" role="dialog" aria-labelledby="local-chart-title">
      <header><div><h2 id="local-chart-title"><MathText>{'Carta local $(\\eta,Z)$'}</MathText></h2><p>Sela da rarefação no infinito · retrato na carta recíproca</p></div><button onClick={onClose}>Fechar</button></header>
      <div className="localChartBody">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Retrato local da sela no infinito na carta eta Z">
          <defs>
            <marker id="stableArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z" className="stableArrowHead"/></marker>
            <marker id="unstableArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z" className="unstableArrowHead"/></marker>
          </defs>
          <rect x="0" y="0" width={W} height={H} className="chartBg"/>
          <line x1={P} x2={W-P} y1={zeroY} y2={zeroY} className="chartInfinity"/>
          <line x1={zeroX} x2={zeroX} y1={P} y2={H-P} className="chartAxis"/>
          {curves.map(c=><g key={c.id}>
            <path d={path(c.orientedPoints,g)} className={c.stable?'chartStable':'chartUnstable'} markerEnd={`url(#${c.stable?'stableArrow':'unstableArrow'})`}/>
            {endpoint(c)&&<text x={sx(endpoint(c),g)+(c.branch<0?-8:8)} y={sy(endpoint(c),g)-8} textAnchor={c.branch<0?'end':'start'} className="chartBranchLabel">{c.label}</text>}
          </g>)}
          <circle cx={sx(g.singularity,g)} cy={sy(g.singularity,g)} r="6" className="chartSaddle"/>
          <SvgMathText x={sx(g.singularity,g)+10} y={sy(g.singularity,g)-10}>{'$p_\\infty$'}</SvgMathText>
          <SvgMathText x={W-P} y={zeroY-9} textAnchor="end">{'Z=0 · fronteira projetiva'}</SvgMathText>
          <SvgMathText x={W-P} y={H-16} textAnchor="end">η</SvgMathText><SvgMathText x={zeroX+10} y={P+12}>{'$Z$'}</SvgMathText>
        </svg>
        <div className="localChartLegend"><span><i className="stableSwatch"/><MathText>{'$W^s$ · fluxo → sela'}</MathText></span><span><i className="unstableSwatch"/><MathText>{'$W^u$ · fluxo $\\leftarrow$ sela'}</MathText></span><span><MathLabel>{String.raw`p_\infty`}</MathLabel> = ({singularity.eta.toFixed(5)}, 0)</span><span><MathLabel>{String.raw`\lambda`}</MathLabel>: {singularity.eigenvalues?.map(x=>x.toFixed(3)).join(', ')}</span></div>
        <p className="localChartNote"><b>Leitura:</b> <MathText>{'as setas mostram a orientação do campo de rarefação. Os dois ramos estáveis permanecem em Z=0; os instáveis entram em Z>0 e Z<0. A carta global não recebe uma projeção artificial desses ramos de fronteira para z_c=±1.'}</MathText></p>
      </div>
    </section>
  </div>
}
