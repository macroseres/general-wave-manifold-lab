import {withMathText} from './math/MathText.jsx'
/**
 * Point markers shared by the parameter maps, drawn around (0, 0) so each map
 * places them with its own transform: the current flux is a filled dot, the
 * preview a square ring and a representative of the current flux a diamond.
 */
export const currentMarkerShape = <circle className="palmeirasMapPoint" r="5"><title>Fluxo atual</title></circle>

export const previewMarkerShape = <g pointerEvents="none">
  <rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#14252b" strokeWidth="5"/>
  <rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#fff" strokeWidth="2"/>
  <title>Prévia</title>
</g>

/** Diamond of a representative; numbered when the flux has more than one, dashed for a quadratic part only. */
export function representativeMarkerShape({index,numbered,dashed=false,title}){
  return <g pointerEvents="none">
    <path d="M0 -8 L8 0 L0 8 L-8 0 Z" fill="none" stroke="#f2c14e" strokeWidth="2.5" strokeDasharray={dashed?'3 2':undefined}/>
    {numbered&&<text x="10" y="-8" className="coincidenceRepresentativeIndex">{index}</text>}
    {title&&<title>{title}</title>}
  </g>
}

/** Places a marker shape at (x, y). */
export const placeMarker = (x,y,shape,key) => <g key={key} transform={`translate(${x} ${y})`} pointerEvents="none">{shape}</g>

/** Legend of the point markers; extra items (presets, references) follow. */
export function PointLegend({current=true,representatives=null,children}){
  return <div className="parametersPointLegend" aria-label="Identificação dos pontos">
    {current&&<span><i className="palmeirasAppliedKey"/>Fluxo atual</span>}
    {representatives&&<span><i className={`coincidenceRepresentativeKey${representatives.dashed?' isDashed':''}`}/>{representatives.label}</span>}
    <span><i className="parametersPointLegendInspected"/>Prévia</span>
    {children}
  </div>
}

/** "Representante(s) do fluxo atual", by count. */
export const representativesLabel = count => count>1 ? 'Representantes do fluxo atual' : 'Representante do fluxo atual'

/** One status line on the current flux, at the top of every parameter map. */
export function MapSummary({children}){
  return <p className="parametersMapSummary" aria-live="polite">{withMathText(children)}</p>
}
