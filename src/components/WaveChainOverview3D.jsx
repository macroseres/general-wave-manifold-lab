import {MathLabel} from './math/MathLabel.jsx'

const stages=[
  ['wave3d-slow','slow','Onda lenta',String.raw`P_s\to P_{M,s}`],
  ['wave3d-middle','middle','Conexão intermediária',String.raw`P_{M,s}\to P_M`],
  ['wave3d-reflected','fast','Onda rápida refletida',String.raw`P_M\to P_f`],
]

function openStage(id){
  const section=document.getElementById(id)
  if(!section)return
  const disclosure=section.closest('details')
  if(disclosure)disclosure.open=true
  const target=section===disclosure?section.querySelector('summary'):section
  target?.focus({preventScroll:true})
  section.scrollIntoView({block:'nearest'})
}

export default function WaveChainOverview3D({pattern,geometry,hasStates,onOpenChains,onEditStates,onFit,onPreviewStage}){
  return <div className="waveChainOverview3D">
    {pattern&&<>
      <p className="waveChainOverviewHeading" role="status">
        <strong>{pattern}</strong><span>{geometry?.status??'Cadeia selecionada'}</span>
      </p>
      {geometry?.diagnostic&&<ol aria-label="Percurso na variedade">
        {stages.map(([id,key,label,tex])=><li key={id}>
          <button type="button" aria-controls={id} onClick={()=>openStage(id)}
            onPointerEnter={()=>onPreviewStage?.(key)} onPointerLeave={()=>onPreviewStage?.(null)}
            onFocus={()=>onPreviewStage?.(key)} onBlur={()=>onPreviewStage?.(null)}>
            <span>{label}</span>
            <MathLabel>{geometry.diagnostic[key]||geometry.diagnostic.fromMiddle?.[key]?tex:tex.replace('\\to','\\;\\cdots\\;')}</MathLabel>
            <small className="waveChainStageStatus" data-confirmed={Boolean(!geometry.diagnostic.fromMiddle?.[key]&&geometry.diagnostic[key]&&!geometry.diagnostic.hidden[key])}>{geometry.diagnostic.fromMiddle?.[key]?'Trecho ligado ao estado intermediário':geometry.diagnostic[key]
              ?geometry.diagnostic.hidden[key]?'Trecho encontrado · visibilidade reduzida':'Trecho encontrado'
              :key==='middle'&&geometry.diagnostic.apart?'Sem ligação: ramos separados'
              :key==='middle'&&geometry.middle?'Ligação aberta nesta carta':'Trecho ainda não confirmado'}</small>
          </button>
        </li>)}
      </ol>}
    </>}
    <div className="waveChainOverviewActions">
      {pattern&&geometry?.diagnostic?.bounds&&<button type="button" onClick={onFit}>Enquadrar cadeia 3D</button>}
      <button type="button" onClick={hasStates?onOpenChains:onEditStates}>
        {hasStates?'Abrir cadeias candidatas':'Definir estados de Riemann'}
      </button>
    </div>
  </div>
}
