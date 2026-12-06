import {figure6Source} from '../experiment/isaacsonFigure6.js'
import {scientificCurveStyle} from '../config/scientificCurveRules.js'
import {waveFamilyColors} from '../config/waveColors.js'
import {MathLabel} from './math/MathLabel.jsx'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'

const labels={shock:'Choque',rarefaction:'Rarefação',composite:'Composta'}
const families={slow:'Onda lenta',fast:'Onda rápida'}

export function IsaacsonWaveCurvesSummary({data,visibility,onVisibility,onSelect}){
  const second=data.figure==='b'
  return <section className="isaacsonCompositeSummary" aria-label="Curvas de onda da Figura 6">
    <h3>{second?'Figura 6(b) · Setor 2':'Figura 6(a) · Setor 1'}</h3>
    <div className="figure3SectorButtons" role="group" aria-label="Setores da Figura 6">
      <button type="button" aria-pressed={!second} onClick={()=>onSelect('a')}>Figura 6(a)</button>
      <button type="button" aria-pressed={second} onClick={()=>onSelect('b')}>Figura 6(b)</button>
    </div>
    <p><MathLabel>{String.raw`\lambda_1(U_L)=${data.eigenvalue.toFixed(6)}`}</MathLabel></p>
    {Object.entries(families).map(([family,title])=><fieldset key={family} className="figure6WaveControls">
      <legend>{title}</legend>
      {Object.entries(labels).map(([kind,label])=>{
        const available=data.segments.some(segment=>segment.family===family&&segment.kind===kind)
        const key=`${family}-${kind}`
        return <label key={key}>
          <svg width="27" height="9" viewBox="0 0 27 9" aria-hidden="true">
            <path d="M1 4.5h25" stroke={waveFamilyColors[family]} {...scientificCurveStyle(kind)}/>
          </svg>
          <span>{label}</span>
          <input type="checkbox" aria-label={`${title} · ${label}`} checked={available&&visibility[key]!==false}
            disabled={!available} onChange={event=>onVisibility(key,event.target.checked)}/>
        </label>
      })}
      {family==='slow'&&<small>{second?'A rarefação passa pela fronteira antes de gerar a composta. Resta um ramo de choque lento.':
        'Dois ramos de choque lento aparecem. O isolado encontra o lugar composto em Dₗ.'}</small>}
      {family==='fast'&&<small>{second?'Após o choque até C, a rarefação gera a continuação composta.':
        'Neste setor aparecem o choque rápido e a rarefação pura por Uₗ.'}</small>}
      {family==='fast'&&data.fastSonicSpeed!==null&&<p><MathLabel>{String.raw`\sigma(U_L,C)=\lambda_2(C)=${data.fastSonicSpeed.toFixed(6)}`}</MathLabel></p>}
    </fieldset>)}
    <small>Os trechos amostrados mostram estados finais das ondas a partir de <MathLabel>U_L</MathLabel>. A composta lenta mostra o lugar dos estados após o choque.</small>
    <p><a href={figure6Source} target="_blank" rel="noreferrer">Figura 6 no artigo</a></p>
  </section>
}

const coords=([u,v])=>({u,v})

export default function IsaacsonWaveCurves({segments,data,path,point}){
  const slowComposite=segments.find(segment=>segment.family==='slow'&&segment.kind==='composite')
  const labelAt=(state,tex,dx=8,dy=-8)=>{
    const q=point(coords(state))
    return <>
      <circle cx={q.x} cy={q.y} r="3.5" className="sectorBoundaryPoint"/>
      <StateMathAnnotation x={q.x+dx} y={q.y+dy} tex={tex}/>
    </>
  }
  return <g pointerEvents="none" clipPath="url(#sharedLociClip)" aria-label="Curvas de onda lenta e rápida da Figura 6">
    {segments.map(({id,family,kind,points})=><path key={id} data-figure6-wave={`${family}-${kind}`}
      aria-label={`${families[family]} · ${labels[kind]}`}
      d={path(points.map(coords))} fill="none" stroke={waveFamilyColors[family]}
      {...scientificCurveStyle(kind)} strokeWidth={2.8}/>)}
    {segments.some(segment=>segment.family==='slow'&&segment.kind!=='shock')&&labelAt([1,0],'E')}
    {slowComposite&&labelAt(slowComposite.points.at(-1),data.figure==='a'?'D_L':'C_*',-27,-8)}
    {data.fastJunction&&segments.some(s=>s.family==='fast'&&s.kind!=='rarefaction')&&labelAt(data.fastJunction,'C',-17,22)}
  </g>
}
