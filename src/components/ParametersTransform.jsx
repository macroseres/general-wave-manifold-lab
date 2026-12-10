import {useState} from 'react'
import {MathLabel} from './math/MathLabel.jsx'
import {composeMatrices,matrixShortcuts} from '../math/flux/changeOfVariables.js'

const hasState=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
export const hasRiemannStates=states=>hasState(states?.left)||hasState(states?.right)

/** Composes a common change of basis on the right of A: U = A M W + U0. */
function MatrixShortcuts({setA}){
  const [id,setId]=useState('swap')
  const shortcut=matrixShortcuts.find(item=>item.id===id)
  const [values,setValues]=useState(()=>Object.fromEntries(matrixShortcuts.filter(item=>item.parameter).map(item=>[item.id,String(item.initial)])))
  const value=Number(values[id])
  const ready=!shortcut.parameter||(values[id]!==''&&Number.isFinite(value)&&(id!=='scale-u'&&id!=='scale-v'||value!==0))
  return <div className="parametersMatrixShortcuts">
    <label>Atalho<select aria-label="Atalho para a matriz A" value={id} onChange={event=>setId(event.target.value)}>
      {matrixShortcuts.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
    </select></label>
    {shortcut.parameter&&<label className="sceneNumericRow"><span>{shortcut.parameter}</span>
      <input aria-label={`Parâmetro ${shortcut.parameter} do atalho`} type="number" step="any" value={values[id]} onChange={event=>setValues(old=>({...old,[id]:event.target.value}))}/></label>}
    <button type="button" disabled={!ready} onClick={()=>setA(A=>composeMatrices(A,shortcut.matrix(value)))}
      title="Compõe à direita de A: U = A·M·W + U₀">Compor com A</button>
  </div>
}

const formNames={elliptic:'Elíptica',hyperbolic:'Hiperbólica',parabolic:'Parabólica'}
const sub={a20:'a₂₀',b02:'b₀₂',a10:'a₁₀',a01:'a₀₁',b10:'b₁₀',b01:'b₀₁'}
const short=value=>Number(Number(value).toPrecision(4)).toString()
/** Option text of a representative: its form and the parameters that are not fixed by the form. */
export const representativeOption=(rep,index)=>`${formNames[rep.kind]} · ${index+1}: ${Object.entries(rep.parameters).filter(([key])=>key in sub).map(([key,value])=>`${sub[key]} = ${short(value)}`).join(', ')}`

export default function TransformControls({A,setA,t,setT,frameSpeed,setFrameSpeed,timeScale,setTimeScale,preview,canNormalize,onNormalize,representatives=[],onRepresentative,onApply,onReset,error,carryStates,setCarryStates,riemannStates}){
  const setMatrix=(i,j,v)=>setA(old=>old.map((row,k)=>k===i?row.map((x,l)=>l===j?v:x):row))
  const statesPresent=hasRiemannStates(riemannStates)
  return <details className="workspaceDisclosure" open><summary>Troca de variáveis</summary><div className="statePanelSectionBody">
    <p className="parametersChangeSummary"><MathLabel>{String.raw`U=AV+U_0`}</MathLabel><MathLabel>{String.raw`x'=x-dt,\ t'=t/k`}</MathLabel></p>
    <button type="button" disabled={!canNormalize} onClick={onNormalize} aria-describedby="parametersLinearNote" title={canNormalize?'Preenche U₀ e d para anular a parte linear, exceto c·u':'O centro não existe para este fluxo'}>Normalizar parte linear</button>
    <small id="parametersLinearNote" className="parametersSidebarHint">Só <MathLabel>{String.raw`U_0`}</MathLabel> e <MathLabel>d</MathLabel>: anula a parte linear, menos <MathLabel>{String.raw`c\,u`}</MathLabel>, e mantém a base.</small>
    <label className="parametersNormalFormPick">Forma normal<select aria-describedby="parametersNormalFormNote" value="" disabled={!representatives.some(rep=>rep.available)}
      onChange={event=>{const rep=representatives[Number(event.target.value)];if(rep?.available)onRepresentative(rep)}}>
      <option value="">{representatives.some(rep=>rep.available)?'Escolher representante':'Sem representante'}</option>
      {representatives.map((rep,index)=>rep.available&&<option key={index} value={index}>{representativeOption(rep,index)}</option>)}
    </select></label>
    <small id="parametersNormalFormNote" className="parametersSidebarHint">Preenche <MathLabel>A</MathLabel>, <MathLabel>{String.raw`U_0`}</MathLabel>, <MathLabel>d</MathLabel> e <MathLabel>k</MathLabel> com a troca até a forma normal; um representante por direção invariante real.</small>
    <fieldset className="workspaceControlGroup"><legend>Matriz <MathLabel>A</MathLabel> · mudança de base</legend>
      <div className="parametersMatrix">{A.map((row,i)=>row.map((x,j)=><label className="sceneNumericRow" key={`${i}${j}`}><MathLabel>{`A_{${i+1}${j+1}}`}</MathLabel>
        <input aria-label={`Entrada A ${i+1}, ${j+1}`} type="number" step="any" value={x} onChange={e=>setMatrix(i,j,Number(e.target.value))}/></label>))}</div>
      <MatrixShortcuts setA={setA}/>
    </fieldset>
    <fieldset className="workspaceControlGroup"><legend>Vetor <MathLabel>{String.raw`U_0`}</MathLabel> · translação</legend>
      <div className="parametersMatrix">{t.map((x,i)=><label className="sceneNumericRow" key={i}><MathLabel>{`(U_0)_{${i+1}}`}</MathLabel>
        <input aria-label={`Componente ${i+1} da translação`} type="number" step="any" value={x} onChange={e=>setT(old=>old.map((v,j)=>i===j?Number(e.target.value):v))}/></label>)}</div>
    </fieldset>
    <fieldset className="workspaceControlGroup"><legend>Referencial e tempo</legend>
      <div className="parametersMatrix">
        <label className="sceneNumericRow"><MathLabel>d</MathLabel><input aria-label="Velocidade do referencial" type="number" step="any" value={frameSpeed} onChange={e=>setFrameSpeed(Number(e.target.value))}/></label>
        <label className="sceneNumericRow"><MathLabel>k</MathLabel><input aria-label="Escala do tempo k" type="number" step="any" value={timeScale} onChange={e=>setTimeScale(Number(e.target.value))}/></label>
      </div>
      <small className="parametersFormNote"><MathLabel>{String.raw`F'=k\,[A^{-1}F(AV+U_0)-dV]`}</MathLabel>; as velocidades viram <MathLabel>{String.raw`k(\lambda-d)`}</MathLabel>. Com <MathLabel>k=-1</MathLabel>, é a reflexão <MathLabel>{String.raw`x\mapsto-x`}</MathLabel>.</small>
    </fieldset>
    <label className="parametersCheckRow"><input type="checkbox" checked={carryStates} onChange={e=>setCarryStates(e.target.checked)} disabled={!statesPresent}/>
      <span>Levar <MathLabel>{String.raw`U_L,U_R`}</MathLabel> junto: <MathLabel>{String.raw`V=A^{-1}(U-U_0)`}</MathLabel></span></label>
    {!statesPresent&&<small className="parametersFormNote">Não há estados de Riemann definidos em Estados.</small>}
    <p><MathLabel>{String.raw`\det A`}</MathLabel>: {preview?preview.determinant.toPrecision(6):'não invertível'}</p>
    <p className="parametersSidebarHint">A comparação coeficiente por coeficiente aparece no centro antes de aplicar.</p>
    <button className="parametersPrimaryAction gwmlPrimaryAction" disabled={!preview} onClick={onApply}>Aplicar troca de variáveis</button>
    <button onClick={onReset}>Identidade</button>
    {error&&<p role="status">{error}</p>}
  </div></details>
}
