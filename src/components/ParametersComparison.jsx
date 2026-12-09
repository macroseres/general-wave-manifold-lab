import {MathBlock, MathLabel} from './math/MathLabel.jsx'
import {coefficientKeys} from '../math/flux/affineClassification.js'
import {classifyFluxConic} from '../math/flux/conicClassification.js'
import {quadraticTypeOf} from '../math/flux/coincidenceNormalForms.js'

// Centre of the Referência and Transformar sections: two fluxes side by side,
// coefficient by coefficient, with the type of their coincidence locus Δ=0.
const coefficientLatex=key=>key.replace(/^([ab])(\d)(\d)$/,(_,letter,i,j)=>`${letter}_{${i}${j}}`)
const typeNames={elliptic:'elíptica',hyperbolic:'hiperbólica',parabolic:'parabólica'}
const show=value=>Number.isFinite(value)?Number(value.toPrecision(6)).toString():'—'
const texNumber=value=>Number(Number(value).toPrecision(5)).toString().replace(/e([+-]?\d+)/,(_,e)=>String.raw`\times10^{${Number(e)}}`)

export function fluxSummary(p){
  return {type:quadraticTypeOf(p,1e-8),conic:classifyFluxConic(p).type}
}

function FluxComparisonTable({before,after,beforeLabel,afterLabel}){
  // Numerical transforms leave rounding residue; compare with a relative tolerance.
  const changed=coefficientKeys.filter(key=>Math.abs(before[key]-after[key])>1e-12*Math.max(1,Math.abs(before[key]),Math.abs(after[key])))
  return <>
    <table className="parametersComparisonTable">
      <thead><tr><th scope="col">Coeficiente</th><th scope="col">{beforeLabel}</th><th scope="col">{afterLabel}</th></tr></thead>
      <tbody>{coefficientKeys.map(key=><tr key={key} className={changed.includes(key)?'is-changed':''}>
        <th scope="row"><MathLabel>{coefficientLatex(key)}</MathLabel></th>
        <td>{show(before[key])}</td>
        <td>{show(after[key])}</td>
      </tr>)}</tbody>
    </table>
    <p className="parametersSidebarHint">{changed.length?`${changed.length} de 10 coeficientes diferentes, destacados.`:'Os dez coeficientes são iguais.'}</p>
  </>
}

function TypeRows({before,after,beforeLabel,afterLabel}){
  const a=fluxSummary(before),b=fluxSummary(after)
  return <dl className="parametersDiagnosticList">
    <div><dt>Coincidência · {beforeLabel}</dt><dd>{typeNames[a.type]} · {a.conic}</dd></div>
    <div><dt>Coincidência · {afterLabel}</dt><dd>{typeNames[b.type]} · {b.conic}</dd></div>
  </dl>
}

export function ReferenceStage({reference,p}){
  return <section className="parametersStage parametersComparisonStage" aria-label="Comparação com a referência">
    <div className="parametersStageBody">
      <div className="parametersSectionHeading"><span className="parametersEyebrow">Referência</span><h2>Referência → fluxo atual</h2></div>
      {reference
        ?<FluxComparisonTable before={reference} after={p} beforeLabel="Referência" afterLabel="Fluxo atual"/>
        :<p>Nenhuma referência guardada. Use “Definir fluxo atual como referência” na gaveta para começar a comparação.</p>}
    </div>
  </section>
}

export function ReferenceAnalysis({reference,p}){
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Tipo de Δ = 0</span>
    <h2>O que a edição mudou</h2>
    {reference?<>
      <TypeRows before={reference} after={p} beforeLabel="referência" afterLabel="fluxo atual"/>
      <small>Editar coeficientes pode mudar o tipo da coincidência; uma troca de estados não muda.</small>
    </>:<p>Sem referência guardada.</p>}
  </section>
}

export function TransformStage({p,preview}){
  return <section className="parametersStage parametersComparisonStage" aria-label="Prévia da transformação">
    <div className="parametersStageBody">
      <div className="parametersSectionHeading"><span className="parametersEyebrow">Transformação afim</span><h2>Fluxo atual → fluxo transformado</h2></div>
      {preview
        ?<FluxComparisonTable before={p} after={preview.coefficients} beforeLabel="Fluxo atual" afterLabel="Transformado"/>
        :<p>A matriz <MathLabel>A</MathLabel> não é invertível. Ajuste-a na gaveta para ver a prévia.</p>}
    </div>
  </section>
}

export function TransformAnalysis({p,A,t,preview}){
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Prévia</span>
    <h2>Troca de estados</h2>
    <MathBlock>{String.raw`U=AV+U_0`}</MathBlock>
    <MathBlock>{String.raw`A=\begin{pmatrix}${texNumber(A[0][0])}&${texNumber(A[0][1])}\\${texNumber(A[1][0])}&${texNumber(A[1][1])}\end{pmatrix},\quad U_0=\begin{pmatrix}${texNumber(t[0])}\\${texNumber(t[1])}\end{pmatrix}`}</MathBlock>
    {preview?<>
      <p><MathLabel>{String.raw`\det A=${texNumber(preview.determinant)}`}</MathLabel></p>
      <TypeRows before={p} after={preview.coefficients} beforeLabel="fluxo atual" afterLabel="transformado"/>
      <small>A troca de estados conjuga o jacobiano, então <MathLabel>{String.raw`\Delta'(V)=\Delta(AV+U_0)`}</MathLabel> e o tipo da coincidência se preserva. O termo constante é descartado: não afeta a lei de conservação.</small>
    </>:<p role="status">Transformação não invertível.</p>}
  </section>
}
