import {figure5Loci,isaacsonCompositeSource} from '../experiment/isaacsonCompositeFigures.js'
import {scientificCurveStyle} from '../config/scientificCurveRules.js'
import {waveFamilyColors} from '../config/waveColors.js'
import {MathLabel} from './math/MathLabel.jsx'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'

const loci=figure5Loci()
const guides=[
  ['integral','Curva integral lenta por E','var(--gwml-text-secondary)','auxiliary'],
  ['slow','Lugar dos estados D da composta lenta',waveFamilyColors.slow,'composite'],
  ['fast','Fronteira dos estados C da composta rápida',waveFamilyColors.fast,'composite'],
  ['triple','Curva de choque triplo','#a371d2','reference'],
]
const coords=([u,v])=>({u,v})

export function IsaacsonCompositeSummary({study,onNavigate,navigateLabel}){
  const slow=study.family==='slow'
  return <section className="isaacsonCompositeSummary" aria-label="Junção sônica das Figuras 4 e 5">
    <h3>{slow?'Figura 4(a) · Composta lenta':'Figura 4(b) · Composta rápida'}</h3>
    <p><MathLabel>{slow?'U_L\\xrightarrow{R_1}F\\xrightarrow{S_1}D=U_R':'U_L\\xrightarrow{S_2}C\\xrightarrow{R_2}G=U_R'}</MathLabel></p>
    <dl className="stateConstructionMetrics">
      <div><dt>Velocidade do choque</dt><dd data-sonic-speed>{study.shock.speed.toFixed(8)}</dd></div>
      <div><dt>Borda da rarefação</dt><dd data-fan-edge-speed>{study.edgeSpeed.toFixed(8)}</dd></div>
    </dl>
    <p><MathLabel>{slow?'\\sigma(F,D)=\\lambda_1(F)':'\\sigma(U_L,C)=\\lambda_2(C)'}</MathLabel></p>
    <small>Resíduo de Rankine–Hugoniot {study.shock.relativeResidual.toExponential(2)}.</small>
    {onNavigate&&<p><button type="button" onClick={onNavigate}>{navigateLabel}</button></p>}
    <p><a href={isaacsonCompositeSource} target="_blank" rel="noreferrer">Figuras 4 e 5 no artigo</a></p>
  </section>
}

export function IsaacsonFigure5Guide(){
  return <details className="workspaceDisclosure" open>
    <summary>Figura 5 · curvas de referência</summary>
    <ul className="isaacsonFigure5Guide">{guides.map(([id,label,color])=>
      <li key={id}><span style={{background:color}} aria-hidden="true"/>{label}</li>)}</ul>
  </details>
}

export default function IsaacsonFigure5({study,path,point}){
  const color=waveFamilyColors[study.family]
  const junction=point(coords(study.junction))
  const end=point(coords(study.right))
  return <g pointerEvents="none" clipPath="url(#sharedLociClip)" aria-label="Figura 5 · composta no espaço de estados">
    {guides.map(([id,label,ink,kind])=><path key={id} aria-label={label} d={path(loci[id].map(coords))}
      fill="none" stroke={ink} {...scientificCurveStyle(kind)} opacity=".61"/>)}
    <path aria-label="Rarefação da composta" data-article-wave="rarefaction" d={path(study.fanStates.map(coords))}
      fill="none" stroke={color} {...scientificCurveStyle('rarefaction')} strokeWidth="3"/>
    <path aria-label="Arco de Hugoniot do choque sônico" data-article-wave="shock" d={path(study.shockArc.map(coords))}
      fill="none" stroke={color} {...scientificCurveStyle('shock')} strokeWidth="3"/>
    <circle cx={junction.x} cy={junction.y} r="5" fill="#ffd60a" stroke="#151515" aria-label="Junção sônica"/>
    <StateMathAnnotation x={junction.x+10} y={junction.y+(study.family==='slow'?26:-10)} tex={study.family==='slow'?'F':'C'}/>
    <StateMathAnnotation x={end.x+12} y={end.y+23} tex={study.family==='slow'?'D':'G'}/>
  </g>
}
