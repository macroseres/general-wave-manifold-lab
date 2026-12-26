import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {computePhysicalReference,nearestCandidate} from '../math/solution/physicalReference.js'
import {defaultViscosity} from '../math/solution/viscousReference.js'
import {isIdentity} from '../math/viscous/viscosityMatrix.js'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'

const referenceStyles={
  viscous:{color:'var(--physical-viscous)',dash:'2 3',label:'Viscosa B = I'},
  rusanov:{color:'var(--physical-rusanov)',dash:'8 3 2 3',label:'Volumes finitos (Rusanov)'},
}
const number=(value,digits=4)=>Number.isFinite(value)?Number(value.toPrecision(digits)).toString():'—'
const coordinates=U=>U?.every(Number.isFinite)?'('+U.map(value=>number(value,5)).join(',\u00a0')+')':'—'
const sameState=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1]

/**
 * Numerical references for the current Riemann problem, computed in a worker
 * (synchronously when workers are unavailable). Results are dropped when the
 * problem changes.
 */
export function usePhysicalReferences(problem){
  const [entries,setEntries]=useState({})
  const workers=useRef({})
  const stop=kind=>{workers.current[kind]?.terminate();delete workers.current[kind]}
  useEffect(()=>{
    for(const kind of Object.keys(workers.current))stop(kind)
    setEntries({})
  },[problem])
  useEffect(()=>()=>{for(const kind of Object.keys(workers.current))stop(kind)},[])
  const run=useCallback((kind,epsilon=null)=>{
    if(!problem)return
    stop(kind)
    const request={kind,left:problem.left,right:problem.right,p:problem.p,epsilon}
    const finish=result=>{stop(kind);setEntries(previous=>({...previous,[kind]:{status:'done',result}}))}
    setEntries(previous=>({...previous,[kind]:{status:'running',progress:0}}))
    let worker
    try{
      worker=new Worker(new URL('../math/solution/physicalReference.worker.js',import.meta.url),{type:'module'})
    }catch{
      setTimeout(()=>finish(computePhysicalReference(request)),0)
      return
    }
    workers.current[kind]=worker
    worker.onmessage=({data})=>{
      if(data.result)finish(data.result)
      else setEntries(previous=>previous[kind]?.status==='running'?{...previous,[kind]:{status:'running',progress:data.progress}}:previous)
    }
    worker.onerror=()=>finish(computePhysicalReference(request))
    worker.postMessage({id:kind,request})
  },[problem])
  const cancel=useCallback(kind=>{stop(kind);setEntries(previous=>{const next={...previous};delete next[kind];return next})},[])
  const references=useMemo(()=>Object.entries(entries).flatMap(([kind,entry])=>
    entry.status==='done'&&entry.result.status==='computed'&&problem&&sameState(entry.result.left,problem.left)&&sameState(entry.result.right,problem.right)?
      [{kind,...entry.result,...referenceStyles[kind]}]:[]),[entries,problem])
  return {entries,references,run,cancel}
}

const failure={
  'domain-exceeded':'As ondas alcançaram a borda da janela.',
  'numerical-failure':'O esquema produziu estados não finitos.',
  'invalid-input':'Dados inválidos para a referência.',
}

function ReferenceResult({reference,candidates,selected,solutionIndex,onSelect,candidateName}){
  const nearest=useMemo(()=>nearestCandidate(reference,candidates),[reference,candidates])
  const best=nearest.index
  const bestRow=nearest.rows.find(row=>row.index===best)
  // A plateau farther than 1% of |U_R-U_L| from every constant state of a chain is a different solution.
  const unmatched=bestRow?.plateau!=null&&bestRow.plateau>1e-2
  const decisive=nearest.margin===null||nearest.margin>=2
  return <>
    <dl className="physicalMetricGrid">
      <div><dt>Padrão lido no perfil</dt><dd>{reference.pattern||'—'}</dd></div>
      <div><dt>Platôs intermediários</dt><dd>{reference.states.slice(1,-1).map(coordinates).join('; ')||'nenhum'}</dd></div>
      {reference.kind==='viscous'?<>
        <div><dt><MathLabel>{'\\varepsilon'}</MathLabel> · células</dt><dd>{number(reference.epsilon,3)} · {reference.cells}</dd></div>
        <div><dt>Camadas resolvidas</dt><dd><MathText>{reference.resolved?'Sim (Péclet de célula ≤ 2)':'Não: aumente ε'}</MathText></dd></div>
      </>:<div><dt>Resolução</dt><dd>{reference.cells} células · {reference.resolution?.patternStable?'padrão estável na malha grossa':'padrão muda na malha grossa'}</dd></div>}
      {reference.hyperbolicityLoss&&<div><dt>Hiperbolicidade</dt><dd>Perfil entra na região elíptica em {reference.hyperbolicityLoss.cells} células</dd></div>}
    </dl>
    {candidates.length>0&&<div className="physicalComparisonTable" tabIndex={0} role="region" aria-label={'Distância de '+referenceStyles[reference.kind].label+' às cadeias'}>
      <table>
        <thead><tr><th scope="col">Cadeia</th><th scope="col">Desvio dos platôs</th><th scope="col">Desvio médio do perfil</th></tr></thead>
        <tbody>{nearest.rows.map(row=><tr key={row.index} data-selected={row.index===selected}>
          <th scope="row"><button className="physicalComparisonSelect" type="button" aria-pressed={row.index===selected}
            onClick={()=>onSelect?.(row.index)}>{row.index+1} · {candidateName(candidates[row.index])}</button>
            {row.index===best&&<small>mais próxima</small>}{row.index===solutionIndex&&<small>solução selecionada</small>}</th>
          <td>{row.plateau===null?'—':row.plateau.toExponential(2)}</td>
          <td>{row.profile===null?'—':row.profile.toExponential(2)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    {best>=0&&unmatched&&<p className="physicalReferenceVerdict" data-agrees={solutionIndex===null||solutionIndex===undefined?undefined:false}>
      Nenhuma cadeia encontrada reproduz os platôs deste perfil (menor desvio {bestRow.plateau.toExponential(2)}, na cadeia {best+1}): o limite desta referência é outra solução.
    </p>}
    {best>=0&&!unmatched&&<p className="physicalReferenceVerdict" data-agrees={solutionIndex===null||solutionIndex===undefined?undefined:best===solutionIndex}>
      {decisive?`O perfil se aproxima da cadeia ${best+1} · ${candidateName(candidates[best])}`:
        `Cadeias ${nearest.rows.filter(row=>row.plateau!==null).length>1?'próximas demais':'sem platôs'} para decidir nesta resolução; a mais próxima é a ${best+1}`}
      {nearest.margin!==null&&` (segunda colocada ${number(nearest.margin,3)}× mais distante)`}.
      {solutionIndex!==null&&solutionIndex!==undefined&&(best===solutionIndex?' Coincide com a solução selecionada pelo critério.':' Difere da solução selecionada pelo critério.')}
    </p>}
  </>
}

/** `profileViscosity` is the matrix B of the shock profile drawn in Ondas, or null when none is drawn. */
export function PhysicalReferencePanel({profileViscosity,problem,entries,run,cancel,candidates,selected,solutionIndex,onSelect,candidateName}){
  const defaultEpsilon=useMemo(()=>problem?defaultViscosity(problem.left,problem.right,problem.p):null,[problem])
  const [epsilonText,setEpsilonText]=useState('')
  useEffect(()=>setEpsilonText(''),[problem])
  const epsilon=epsilonText===''?defaultEpsilon:Number(epsilonText)
  const validEpsilon=Number.isFinite(epsilon)&&epsilon>0
  if(!problem)return null
  const row=(kind,controls,description)=>{
    const entry=entries[kind]
    return <section className="physicalReferenceRow" data-kind={kind} aria-label={referenceStyles[kind].label}>
      <div className="physicalReferenceHead">
        <h4><i style={{borderColor:referenceStyles[kind].color}} aria-hidden="true"/><MathText>{referenceStyles[kind].label}</MathText></h4>
        <div className="physicalReferenceActions">
          {controls}
          {entry?.status==='running'?<>
            <progress max="1" value={entry.progress??0} aria-label={'Progresso · '+referenceStyles[kind].label}/>
            <button type="button" onClick={()=>cancel(kind)}>Cancelar</button>
          </>:<button type="button" disabled={kind==='viscous'&&!validEpsilon}
            className={entry?undefined:'gwmlPrimaryAction'} onClick={()=>run(kind,kind==='viscous'?epsilon:null)}>{entry?'Recalcular':'Calcular'}</button>}
        </div>
      </div>
      <small><MathText>{description}</MathText></small>
      {kind==='viscous'&&profileViscosity&&!isIdentity(profileViscosity)&&<p className="physicalReferenceNote" data-viscosity-notice="" role="note">
        O perfil desenhado em Ondas usa outra matriz <MathLabel>B</MathLabel>. Esta referência continua com <MathLabel>B=I</MathLabel>, e as duas respostas podem diferir.
      </p>}
      {entry?.status==='done'&&(entry.result.status==='computed'?
        <ReferenceResult reference={{...entry.result,kind}} candidates={candidates} selected={selected}
          solutionIndex={solutionIndex} onSelect={onSelect} candidateName={candidateName}/>:
        <p role="status"><MathText>{entry.result.reason==='elliptic-instability'?
          'O perfil entrou na região elíptica, onde o problema com B = I amplifica perturbações: não há limite de viscosidade evanescente por este caminho.':
          failure[entry.result.status]??'Cálculo interrompido.'}</MathText></p>)}
    </section>
  }
  return <section className="physicalCard physicalReferences" aria-label="Referências numéricas">
    <h3>Referências numéricas</h3>
    <p className="physicalReferenceNote">
      Perfis em <MathLabel>{'\\xi=x/t'}</MathLabel> calculados a partir dos dados <MathLabel>{'U_L, U_R'}</MathLabel>, sem usar as cadeias.
      A viscosa resolve <MathLabel>{'U_t+F(U)_x=\\varepsilon U_{xx}'}</MathLabel>: o seu limite <MathLabel>{'\\varepsilon\\to 0'}</MathLabel> é a solução escolhida pelo critério de perfil viscoso. O esquema de Rusanov seleciona segundo a sua própria viscosidade numérica, que pode diferir.
    </p>
    {row('viscous',<label className="physicalReferenceEpsilon">
      <MathLabel>{'\\varepsilon'}</MathLabel>
      <input type="number" aria-label="Viscosidade epsilon" min="0" step="any" placeholder={number(defaultEpsilon,3)}
        value={epsilonText} onChange={event=>setEpsilonText(event.target.value)}/>
    </label>,'Esquema central conservativo com difusão física; a malha resolve as camadas viscosas. Ao lado de um leque, os platôs têm um pequeno desvio, que diminui com ε.')}
    {row('rusanov',null,'MUSCL com fluxo de Rusanov, em duas resoluções.')}
  </section>
}
