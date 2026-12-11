import {createContext,useContext} from 'react'
import TablerNavIcon from './TablerNavIcon.jsx'
import WorkspaceToolbar from './WorkspaceToolbar.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import {conicTargets} from '../math/flux/parameterDiagram.js'

/**
 * Shared controls of every map in Parâmetros: the docked toolbar above the
 * plot and the "Mapa" block of the section drawer. Each section owns its view
 * (centre and radii); these components only edit it.
 */
/** Visibility of the analysis column beside every map, shared by all sections: {visible, toggle}. */
export const AnalysisColumnContext=createContext(null)

export function ParameterMapToolbar({label,title,disabled=false,onZoom,onCenter,filter,onFilter,onSuggest,suggestTitle,tools}) {
  const analysis=useContext(AnalysisColumnContext)
  return <WorkspaceToolbar className="workspaceToolbar--docked"><div className="workspaceToolbarActions" role="toolbar" aria-label={`Ferramentas do ${label}`}>
    {onZoom&&<div className="workspaceToolbarGroup" role="group" aria-label="Janela do mapa">
      <button type="button" disabled={disabled} title="Ampliar (+)" aria-label="Ampliar mapa" onClick={()=>onZoom(.8)}><TablerNavIcon name="zoomIn"/></button>
      <button type="button" disabled={disabled} title="Reduzir (−)" aria-label="Reduzir mapa" onClick={()=>onZoom(1.25)}><TablerNavIcon name="zoomOut"/></button>
      <button type="button" disabled={disabled} title="Voltar à janela inicial, centrada no fluxo atual" aria-label="Centralizar mapa" onClick={onCenter}><TablerNavIcon name="point"/></button>
    </div>}
    {onFilter&&<div className="workspaceToolbarGroup" role="group" aria-label="Tipo de Δ = 0">
      <select className="parametersConicTarget" value={filter} title="Mostrar só fluxos cuja curva Δ = 0 é deste tipo" aria-label="Tipo da curva Δ = 0" onChange={event=>onFilter(event.target.value)}>
        {conicTargets.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </div>}
    {onSuggest&&<div className="workspaceToolbarGroup" role="group" aria-label="Corte">
      <button type="button" className="parametersSuggestSlice" title={suggestTitle} onClick={onSuggest}><TablerNavIcon name="charts"/><span>Sugerir corte</span></button>
    </div>}
    {tools}
    {analysis&&<div className="workspaceToolbarGroup" role="group" aria-label="Análises">
      <button type="button" title={analysis.visible?'Ocultar a coluna de análises':'Mostrar a coluna de análises ao lado do mapa'}
        aria-label="Coluna de análises" aria-pressed={analysis.visible} className={analysis.visible?'active':''}
        onClick={analysis.toggle}><TablerNavIcon name="analysisPanel"/></button>
    </div>}
    {title&&<span className="parametersStageTitle">{title}</span>}
  </div></WorkspaceToolbar>
}

const number=value=>Number(Number(value).toPrecision(4))

/**
 * Drawer block for a map: axes (fixed or chosen), window radii and the
 * resulting intervals. linked=true keeps one radius for both axes.
 */
export function MapRegionControls({axes,axisControls,center,span,shownSpan=span,linked=false,onSpan,onCenter,note}) {
  // shownSpan: the radii actually drawn, when the map widens one of them.
  const [sx,sy]=span,[wx,wy]=shownSpan
  const setRadius=(index,value)=>{
    const v=Number(value)
    if(!Number.isFinite(v)||v<=0)return
    onSpan(linked?[v,v]:index===0?[v,sy]:[sx,v])
  }
  return <details className="workspaceDisclosure" open>
    <summary>Mapa</summary>
    <div className="statePanelSectionBody">
      {axisControls??<p className="parametersSidebarHint">Eixos <MathLabel>{`${axes[0]}\\times ${axes[1]}`}</MathLabel></p>}
      <div className="parametersCoefficients">
        {(linked?[0]:[0,1]).map(index=><label className="sceneNumericRow" key={index}>
          <span>{linked?'Raio':index?'Raio vertical':'Raio horizontal'}</span>
          <input type="number" min="0.000001" step="any" aria-label={linked?'Raio da janela em cada eixo':`Raio ${index?'vertical':'horizontal'} da janela`}
            value={number(span[index])} onChange={event=>setRadius(index,event.target.value)}/>
        </label>)}
      </div>
      <p className="parametersSidebarHint">Janela <MathLabel>{`[${number(center[0]-wx)},\\ ${number(center[0]+wx)}]\\times[${number(center[1]-wy)},\\ ${number(center[1]+wy)}]`}</MathLabel></p>
      {note&&<p className="parametersSidebarHint">{note}</p>}
      <button type="button" onClick={onCenter}>Centralizar no fluxo atual</button>
    </div>
  </details>
}

/** View state of one map: a centre (null = follow the flux) and two radii. */
export function zoomView(view,center,factor) {
  const span=view.span.map(value=>Math.max(1e-6,Math.min(1e12,value*factor)))
  return {center:[...center],span}
}
