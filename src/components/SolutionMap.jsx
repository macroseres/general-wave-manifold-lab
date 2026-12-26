import {useMemo} from 'react'
import {sx,sy} from '../geometry/state/stateSpaceView.js'
import {byChain,mapColor,mapName} from '../config/solutionMap.js'
import InfoHint from './InfoHint.jsx'
import {MathText} from './math/MathText.jsx'
import SceneVisibilityRow from './SceneVisibilityRow.jsx'

const round=x=>Math.round(x*100)/100

/** The regions of the plane by the chain that solves the problem, below every curve. */
export function SolutionMapLayer({map,view}){
  const drawn=useMemo(()=>{
    const x=u=>round(sx({u,v:0},view)),y=v=>round(sy({u:0,v},view))
    return {
      areas:map.regions.filter(({label})=>label!=='none').map(({label,runs})=>({label,
        d:runs.map(([a,b,c,d])=>`M${x(a)} ${y(c)}H${x(b)}V${y(d)}H${x(a)}Z`).join('')})),
      outline:map.outline.map(([a,b,c,d])=>`M${x(a)} ${y(b)}L${x(c)} ${y(d)}`).join(''),
      names:map.regions.filter(({label})=>label!=='none').flatMap(({label,names})=>names.map(([u,v])=>({label,x:x(u),y:y(v)}))),
    }
  },[map,view])
  return <g clipPath="url(#sharedLociClip)" pointerEvents="none" aria-label="Mapa das soluções">
    <g opacity=".34" shapeRendering="crispEdges">{drawn.areas.map(({label,d})=><path key={label} d={d} fill={mapColor(label)} stroke="none"/>)}</g>
    <path d={drawn.outline} fill="none" stroke="var(--gwml-text-secondary)" strokeWidth="1" opacity=".55"/>
    {drawn.names.map(({label,x,y},i)=><text key={i} x={x} y={y+5} textAnchor="middle" className="solutionMapName">{mapName(label)}</text>)}
  </g>
}

/** One legend entry per kind of region on the map. */
export const solutionMapLegend=map=>map.regions.filter(({label})=>label!=='none').sort(byChain).map(({label})=>({
  id:'map-'+label,shape:'region',color:mapColor(label),
  label:label==='undecided'?'Inconclusivo':label==='multiple'?'Mais de uma cadeia':label}))

function MapStatus({map}){
  if(map.status==='failed')return <small role="alert">O mapa não pôde ser calculado.</small>
  const solved=<>{map.solves} problemas resolvidos</>
  if(map.status==='running')return <small role="status">{solved} · etapa {map.level} de {map.levels}, faltam {map.left} ou mais</small>
  return <small role="status">{solved}{map.status==='stopped'?' · parado':''}</small>
}

/** Asks for the map and follows its computation. */
export function SolutionMapPanel({map,window,shown,onShown,onStart,onStop,onResume,onRefine}){
  const running=map?.status==='running'
  const moved=map&&['uMin','uMax','vMin','vMax'].some(key=>map.window[key]!==window[key])
  return <>
    <div className="chainPanelActions">
      <small><MathText>{'Com $U_L$ fixo, pinta cada $U_R$ da janela pela cadeia que resolve o problema.'}</MathText>
        <InfoHint label="Sobre o mapa das soluções">Cada ponto é uma busca completa, com o critério escolhido. O mapa aparece grosso e se refina só nas fronteiras; pode levar alguns minutos. Regiões mais finas que a primeira grade podem não aparecer. Sem cor: a busca não achou cadeia admissível.</InfoHint></small>
      {running?<button type="button" onClick={onStop}>Parar</button>
        :map?.status==='stopped'?<button type="button" onClick={onResume}>Continuar</button>
          :!map&&<button type="button" onClick={onStart}>Calcular mapa</button>}
      {!running&&map&&(moved||map.status==='failed')&&<button type="button" onClick={onStart}>Refazer nesta janela</button>}
      {map?.status==='done'&&!map.fine&&<button type="button" title="Dobra a resolução das fronteiras" onClick={onRefine}>Refinar fronteiras</button>}
      {map&&<MapStatus map={map}/>}
    </div>
    {map&&<SceneVisibilityRow label="Mapa no gráfico" checked={shown} onChange={e=>onShown(e.target.checked)}/>}
  </>
}
