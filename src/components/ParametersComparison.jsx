import {MathBlock, MathLabel} from './math/MathLabel.jsx'
import {ParameterMapToolbar} from './ParameterMapControls.jsx'
import {coefficientKeys} from '../math/flux/affineClassification.js'
import {classifyFluxConic} from '../math/flux/conicClassification.js'
import {invariantDirections,quadraticTypeOf} from '../math/flux/coincidenceNormalForms.js'
import {schaefferShearerPoints} from '../math/flux/schaefferShearerNormalization.js'
import {transportRiemannStates} from '../math/flux/changeOfVariables.js'

// Comparisons of the Parâmetros workspace: two fluxes side by side,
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

/** Invariants of a change of variables: type of Δ=0, real invariant directions, case I–IV of the quadratic part. */
export function fluxInvariants(p){
  const cases=[...new Set(schaefferShearerPoints(p).map(point=>point.region))]
  return {type:typeNames[quadraticTypeOf(p,1e-8)],directions:String(invariantDirections(p).length),cases:cases.length?cases.map(region=>/^I/.test(region)?`caso ${region}`:region).join(', '):'—'}
}

function TypeRows({before,after,beforeLabel,afterLabel,preserved=false}){
  const a=fluxInvariants(before),b=fluxInvariants(after)
  const rows=[['type','Tipo de Δ = 0'],['directions','Direções invariantes reais'],['cases','Caso I–IV da parte quadrática']]
  const changed=rows.filter(([key])=>a[key]!==b[key])
  return <>
    <table className="parametersComparisonTable parametersInvariantTable">
      <thead><tr><th scope="col">Invariante</th><th scope="col">{beforeLabel}</th><th scope="col">{afterLabel}</th></tr></thead>
      <tbody>{rows.map(([key,label])=><tr key={key} className={a[key]!==b[key]?'is-changed':''}><th scope="row">{label}</th><td>{a[key]}</td><td>{b[key]}</td></tr>)}</tbody>
    </table>
    {preserved&&<p className="parametersSidebarHint" role={changed.length?'alert':undefined}>{changed.length
      ?`Atenção: ${changed.map(([,label])=>label.toLowerCase()).join(' e ')} mudou. Uma troca invertível preserva os três; confira se o fluxo está perto de uma fronteira.`
      :'Os três invariantes se preservam, como deve ser numa troca invertível.'}</p>}
  </>
}

const ordinal=(history,entry)=>history.entries.indexOf(entry)+1

// History of the shared flux: every section records what it applied, so any
// earlier flux can be restored or compared with the current one.
export function FluxHistoryControls({history,onGo,compareId,onCompare}){
  const {entries,index}=history
  const recent=entries.map((entry,i)=>({entry,i})).reverse().slice(0,8)
  return <details className="workspaceDisclosure fluxHistory">
    <summary>Histórico do fluxo</summary>
    <div className="statePanelSectionBody">
      <div className="fluxHistoryButtons">
        <button type="button" disabled={index===0} onClick={()=>onGo(index-1)} title={index>0?`Voltar para: ${entries[index-1].origin}`:'Nada a desfazer'}>Desfazer</button>
        <button type="button" disabled={index===entries.length-1} onClick={()=>onGo(index+1)} title={index<entries.length-1?`Refazer: ${entries[index+1].origin}`:'Nada a refazer'}>Refazer</button>
      </div>
      <ol className="fluxHistoryList" aria-label="Fluxos aplicados, do mais recente">
        {recent.map(({entry,i})=><li key={entry.id} className={[i===index?'is-current':'',i>index?'is-future':'',entry.id===compareId?'is-compared':''].filter(Boolean).join(' ')}>
          <button type="button" className="fluxHistoryEntry" onClick={()=>onGo(i)} aria-current={i===index?'true':undefined} title={i===index?'Fluxo atual':'Restaurar este fluxo'}>
            <span className="fluxHistoryIndex">{i+1}</span><span>{entry.origin}</span>
          </button>
          {i!==index&&<button type="button" className="fluxHistoryCompare" onClick={()=>onCompare(entry.id)} aria-label={`Comparar ${i+1} com o fluxo atual`} title="Comparar com o fluxo atual">⇄</button>}
        </li>)}
      </ol>
      {entries.length>recent.length&&<small>{entries.length-recent.length} fluxos mais antigos na aba Comparar.</small>}
    </div>
  </details>
}

export function FluxComparison({history,p,compareId,onCompare}){
  const {entries,index}=history
  const fallback=entries[index>0?index-1:index]
  const entry=entries.find(item=>item.id===compareId)??fallback
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Histórico</span>
    <h2>Comparar com o fluxo atual</h2>
    <label className="parametersField">Fluxo do histórico
      <select value={entry.id} onChange={e=>onCompare(Number(e.target.value))}>
        {entries.map((item,i)=><option key={item.id} value={item.id}>{i+1} · {item.origin}{i===index?' (atual)':''}</option>)}
      </select>
    </label>
    <FluxComparisonTable before={entry.flux} after={p} beforeLabel={`Nº ${ordinal(history,entry)}`} afterLabel="Atual"/>
    <TypeRows before={entry.flux} after={p} beforeLabel={`nº ${ordinal(history,entry)}`} afterLabel="fluxo atual"/>
    <small>Editar coeficientes pode mudar o tipo da coincidência; uma troca de estados não muda.</small>
  </section>
}

export function TransformStage({p,preview}){
  return <section className="parametersStage parametersComparisonStage" aria-label="Prévia da transformação">
    <ParameterMapToolbar label="comparação" title="Troca de variáveis · coeficientes"/>
    <div className="parametersStageBody">
      <div className="parametersSectionHeading"><h2>Fluxo atual → fluxo transformado</h2></div>
      <p className="parametersMapScope">Os dez coeficientes antes e depois da troca preparada na gaveta. O fluxo só muda ao aplicar.</p>
      {preview
        ?<FluxComparisonTable before={p} after={preview.coefficients} beforeLabel="Fluxo atual" afterLabel="Transformado"/>
        :<p>A matriz <MathLabel>A</MathLabel> não é invertível. Ajuste-a na gaveta para ver a prévia.</p>}
    </div>
  </section>
}

// t' = t/k written plainly: t, −t, or a fraction with the sign in front.
const timeTex=k=>k===1?'t':k===-1?'-t':String.raw`${k<0?'-':''}\tfrac{t}{${texNumber(Math.abs(k))}}`
const stateTex=U=>Array.isArray(U)&&U.every(Number.isFinite)?`(${texNumber(U[0])},\\ ${texNumber(U[1])})`:null

export function TransformAnalysis({p,A,t,preview,states}){
  const speed=preview?.speed??0,scale=preview?.scale??1
  const moved=preview&&states?transportRiemannStates(states,{A,t}):null
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Prévia</span>
    <h2>Troca de variáveis</h2>
    {/* One column of short lines, so the preview fits the narrow analysis column. */}
    <div className="parametersTransformFormulas">
      <MathBlock>{String.raw`\begin{aligned}U&=AV+U_0\\x'&=x${speed===0?'':(speed<0?'+':'-')+texNumber(Math.abs(speed))+String.raw`\,t`}\\t'&=${timeTex(scale)}\end{aligned}`}</MathBlock>
      <MathBlock>{String.raw`A=\begin{pmatrix}${texNumber(A[0][0])}&${texNumber(A[0][1])}\\${texNumber(A[1][0])}&${texNumber(A[1][1])}\end{pmatrix}`}</MathBlock>
      <MathBlock>{String.raw`U_0=\begin{pmatrix}${texNumber(t[0])}\\${texNumber(t[1])}\end{pmatrix}`}</MathBlock>
    </div>
    {preview?<>
      <p className="parametersTransformDeterminant"><MathLabel>{String.raw`\det A=${texNumber(preview.determinant)}`}</MathLabel></p>
      <TypeRows before={p} after={preview.coefficients} beforeLabel="atual" afterLabel="após a troca" preserved/>
      {moved&&<ul className="parametersStateMoves" aria-label="Estados de Riemann">
        {[['left','U_L','V_L'],['right','U_R','V_R']].filter(([side])=>stateTex(states[side])).map(([side,from,to])=>
          <li key={side}><MathLabel>{`${from}=${stateTex(states[side])}`}</MathLabel><span aria-hidden="true">→</span><MathLabel>{`${to}=${stateTex(moved[side])}`}</MathLabel></li>)}
      </ul>}
      <small>A troca de estados conjuga o jacobiano, então <MathLabel>{String.raw`\Delta'(V)=k^2\Delta(AV+U_0)`}</MathLabel> e o tipo da coincidência se preserva. O referencial móvel e a escala do tempo mudam as velocidades para <MathLabel>{String.raw`k(\lambda-d)`}</MathLabel>. O termo constante é descartado: não afeta a lei de conservação.</small>
    </>:<p role="status">Troca não invertível: confira <MathLabel>{String.raw`\det A`}</MathLabel> e <MathLabel>k</MathLabel>.</p>}
  </section>
}
