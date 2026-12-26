import {useMemo,useState} from 'react'
import {PLOT_MARGIN,PlotAxes,useParameterPlot,usePlotPan,usePlotWheel,zoomedRadius} from './ParameterPlot.jsx'
import {reduceToCoincidenceForms} from '../math/flux/coincidenceNormalForms.js'
import {MapRegionControls,ParameterMapToolbar,zoomView} from './ParameterMapControls.jsx'
import {MathBlock, MathLabel} from './math/MathLabel.jsx'
import {MathText,SvgMathText} from './math/MathText.jsx'
import {MapReadout,useMapReadout} from './ParameterMapReadout.jsx'
import {curveSignature} from '../geometry/state/curveHierarchy.js'
import {MapSummary,PointLegend,currentMarkerShape,placeMarker,previewMarkerShape,representativeMarkerShape} from './ParameterMapMarkers.jsx'
import {schaefferShearerExamples, symmetricSchaefferShearerExamples} from '../experiment/schaefferShearerExamples.js'
import {
  normalizeSchaefferShearer, schaefferShearerFlux, schaefferShearerPoints, schaefferShearerRegion, schaefferShearerUpperBoundary,
} from '../math/flux/schaefferShearerNormalization.js'

const presets = [...schaefferShearerExamples, ...symmetricSchaefferShearerExamples]
  .map(preset => ({...preset, chart:normalizeSchaefferShearer({...preset.coefficients,b10:0})}))
  .filter(preset => preset.chart.status === 'ready')
const colors = {I:'#749be0', II:'#49ae93', III:'#e5ac5c', IV:'#b797df'}
const curveNames = ['U','V','W']
const boundaryValues = b => [.75*b*b,1+b*b,schaefferShearerUpperBoundary(b)]
const messages = {
  center:'Não foi possível calcular o centro pela primeira normalização.',
  linear:'O Jacobiano do fluxo de origem no centro não é escalar.',
  elliptic:'O discriminante é negativo em alguma direção. O fluxo tem um setor elíptico.',
  degenerate:'A positividade estrita do discriminante é inconclusiva na tolerância numérica ou falha por degenerescência.',
  conversion:'O teste de umbílico isolado passou, mas a conversão ficou numericamente inconclusiva.',
}
const fmt = value => String(Number(value.toPrecision(5)))
const mathNumber = value => fmt(value).replace(/e([+-]?\d+)/, (_, exponent) => String.raw`\times10^{${Number(exponent)}}`)
const name = preset => preset.label+(preset.id.endsWith('-symmetric')?' simétrico':'')
const regionLabel = region => ({
  umbilic:'Fronteira II–III · Coincidência em uma reta', 'I–II':'Fronteira I–II', 'III–IV':'Fronteira III–IV',
}[region] ?? 'Caso '+region)

/** Window of the a × b map: a centre on the a axis and two radii; b stays symmetric. */
function schaefferShearerWindow(diagnosis,selected,view) {
  if (view?.span) return {center:view.center??[3.5,0],span:view.span}
  const current = diagnosis?.status === 'ready' ? diagnosis : null
  const points = [current,selected].filter(Boolean)
  const aMin = Math.min(-3, ...points.map(point => Math.floor(point.a-.2)))
  const aMax = Math.max(10, ...points.map(point => Math.ceil(point.a+.2)))
  const bMax = Math.max(1.5, ...points.map(point => Math.ceil(Math.abs(point.b)+.1)))
  return {center:[(aMin+aMax)/2,0],span:[(aMax-aMin)/2,bMax]}
}

function SchaefferShearerMap({current, points, quadraticOnly, selected, onSelect, center, span, onView}) {
  const aMin = center[0]-span[0], aMax = center[0]+span[0], bMax = span[1]
  const [frame, setFrame] = useState(null)
  const plot = useParameterPlot(frame)
  const width = plot.plotWidth, height = plot.plotHeight
  const x = a => (a-aMin)/(aMax-aMin)*width
  const y = b => (bMax-b)/(2*bMax)*height
  // Drag moves the window along a; the wheel zooms about the cursor in a, and
  // about b = 0 in b (the map stays symmetric in b).
  const [svg, setSvg] = useState(null)
  const panTo = (a0, dx) => onView({center:[a0-dx*(aMax-aMin)/width,0],span})
  const pan = usePlotPan({begin:() => center[0], move:panTo, end:panTo})
  usePlotWheel(svg, (factor, px, py) => {
    if (px<0||py<0||px>width||py>height) return false
    const a = aMin+px/width*(aMax-aMin), radius = zoomedRadius(span[0],factor)
    onView({center:[a-(2*px/width-1)*radius,0],span:[radius,zoomedRadius(span[1],factor)]})
    return true
  })
  // Reading under the cursor: the case and the curve hierarchy of the flux.
  const readout = useMapReadout(frame, (px, py) => {
    if (px<0||py<0||px>width||py>height) return null
    const a = aMin+px/width*(aMax-aMin), b = bMax*(1-2*py/height)
    const region = schaefferShearerRegion(a, b)
    return {tex:`a=${fmt(a)},\\ b=${fmt(b)}`, label:regionLabel(region), color:colors[region],
      signature:curveSignature(schaefferShearerFlux(a, b), {bifurcation:false})}
  })
  const levels = Array.from({length:241}, (_,i) => {
    const level = 1-i/120
    const b = bMax*level*Math.abs(level)
    return {b, edges:[aMin,...boundaryValues(b),aMax].map(a=>Math.min(a,aMax))}
  })
  const edge = (i, rows) => rows.map(({b,edges}) => [x(edges[i]),y(b)].join(',')).join(' ')
  const chooseAtPointer = event => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const a = aMin+(event.clientX-bounds.left)/bounds.width*(aMax-aMin)
    const b = bMax*(1-2*(event.clientY-bounds.top)/bounds.height)
    const screenX = value => bounds.left+x(value)*bounds.width/width
    const screenY = value => bounds.top+y(value)*bounds.height/height
    let nearest = null
    let distance = 6
    for(let i=1;i<levels.length;i++){
      const first=levels[i-1], last=levels[i]
      const y0=screenY(first.b), dy=screenY(last.b)-y0
      for(let curve=0;curve<curveNames.length;curve++){
        const a0=first.edges[curve+1], a1=last.edges[curve+1]
        if(a0===aMax&&a1===aMax)continue
        const x0=screenX(a0), dx=screenX(a1)-x0
        const t=Math.max(0,Math.min(1,((event.clientX-x0)*dx+(event.clientY-y0)*dy)/(dx*dx+dy*dy)))
        const gap=Math.hypot(event.clientX-x0-t*dx,event.clientY-y0-t*dy)
        if(gap<distance){
          const boundaryB=first.b+t*(last.b-first.b)
          nearest={a:boundaryValues(boundaryB)[curve],b:boundaryB}
          distance=gap
        }
      }
    }
    if(nearest&&nearest.a<=aMax){
      onSelect(nearest)
      return
    }
    onSelect({a:Number(a.toFixed(4)), b:Number(b.toFixed(4))})
  }
  return <div className="parameterDiagramFrame" ref={setFrame}><svg ref={setSvg} {...pan.handlers} onPointerMove={event => {if (pan.onPointerMove(event)) readout.leave(); else readout.move(event)}} onPointerLeave={readout.leave} className={pan.dragging?'schaefferShearerMap parameterPlot is-dragging':'schaefferShearerMap parameterPlot'} style={{width:plot.width,height:plot.height}} viewBox={`0 0 ${plot.width} ${plot.height}`} role="group" aria-label="Mapa a × b dos casos de Schaeffer–Shearer">
    <g transform={`translate(${PLOT_MARGIN.left} ${PLOT_MARGIN.top})`}>
      <svg width={width} height={height} aria-hidden="true">
        {Object.entries(colors).map(([region,color],i) => <polygon key={region}
          points={edge(i,levels)+' '+edge(i+1,levels.toReversed())} fill={color} fillOpacity=".40"/>)}
        <path d={`M0 ${y(0)}H${width} M${x(0)} 0V${height}`} stroke="currentColor" opacity=".4"/>
        <rect className="parametersMirror" x="0" y={y(0)} width={width} height={height-y(0)}/>
        <SvgMathText className="parametersMirrorLabel" x={width-8} y={height-10} textAnchor="end">{'espelho de $b>0$'}</SvgMathText>
        {[1,2,3].map(i => <polyline key={i} data-curve={curveNames[i-1]} points={edge(i,levels)} fill="none" stroke="currentColor"
          strokeWidth={i===2?1.7:1} strokeDasharray={i===2?'5 3':undefined}/>)}
      </svg>
      <PlotAxes width={width} height={height} x={[aMin,aMax]} y={[-bMax,bMax]} xLabel="a" yLabel="b"/>
      <rect width={width} height={height} fill="transparent" stroke="none" className="schaefferMapTarget"
        onClick={chooseAtPointer} aria-hidden="true"/>
      {presets.map(preset => {
        const {id,chart} = preset
        const description = `${name(preset)} (${fmt(chart.a)}, ${fmt(chart.b)}) · ${regionLabel(chart.region)}`
        return <circle key={id} cx={x(chart.a)} cy={y(chart.b)} r="5" className="schaefferPresetMarker"
          role="button" tabIndex={0} aria-label={description} fill={colors[chart.region]}
          onClick={() => onSelect(chart)} onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onSelect(chart)
            }
          }}><title>{description}</title></circle>
      })}
      {points.filter(point => point.a>=aMin && point.a<=aMax && point.b<=bMax).map(point => placeMarker(x(point.a),y(point.b),
        representativeMarkerShape({index:point.index,numbered:points.length>1,dashed:quadraticOnly,title:`${quadraticOnly?'Parte quadrática':'Fluxo atual'} · ponto ${point.index}: (${fmt(point.a)}, ${fmt(point.b)})`}),point.index))}
      {current&&placeMarker(x(current.a),y(current.b),currentMarkerShape)}
      {selected&&placeMarker(x(selected.a),y(selected.b),previewMarkerShape)}
    </g>
  </svg><MapReadout hover={readout.hover}/></div>
}

export function SchaefferShearerControls({diagnosis}) {
  return <details className="workspaceDisclosure">
    <summary>Teste de umbílico isolado</summary>
    <div className="statePanelSectionBody">
      <p role="status">{diagnosis.status==='ready'?'O fluxo atual tem um umbílico hiperbólico isolado.':messages[diagnosis.status]}</p>
      <details className="workspaceSubsection">
        <summary>Condições do teste</summary>
        <div className="workspaceSubsectionBody">
          <dl className="parametersDiagnosticList">
            <div><dt>Jacobiano escalar no centro</dt><dd><MathLabel>{String.raw`DF(U_0)=dI`}</MathLabel></dd></div>
            <div><dt>Em toda direção não nula</dt><dd><MathLabel>{String.raw`\Delta(u,v)>0`}</MathLabel></dd></div>
          </dl>
        </div>
      </details>
    </div>
  </details>
}

/** Preview state of the canonical (a,b), shared by the drawer, the map and the analysis. */
export function useSchaefferShearerSelection() {
  const [selection, setSelection] = useState(null)
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const selected = a!==''&&b!==''&&Number.isFinite(Number(a))&&Number.isFinite(Number(b))
    ? {a:Number(a),b:Number(b)} : null
  const region = selected && schaefferShearerRegion(selected.a,selected.b)
  const select = point => {
    setSelection(point)
    setA(String(point.a))
    setB(String(point.b))
  }
  const clear = () => {
    setSelection(null)
    setA('')
    setB('')
  }
  return {selection,setSelection,a,setA,b,setB,selected,region,select,clear}
}

/** Drawer block: choose a preset or (a,b) and apply the canonical flux. */
export function SchaefferShearerPreviewControls({diagnosis, selection: ss, setP}) {
  const {selection,setSelection,a,setA,b,setB,selected,region,select,clear} = ss
  const current = diagnosis.status === 'ready' ? diagnosis : null
  return <details className="workspaceDisclosure" open>
    <summary>Parâmetros de Schaeffer–Shearer</summary>
    <div className="statePanelSectionBody schaefferSelection">
      {current&&<button type="button" onClick={() => select(current)}>Usar a conversão do fluxo atual</button>}
      <label>Experimento de referência<select aria-describedby="schaefferReferenceNote" value={presets.find(preset => preset.chart===selection)?.id??''}
        onChange={event => {const preset=presets.find(item => item.id===event.target.value);if(preset)select(preset.chart)}}>
        <option value="">Escolher preset</option>
        {Object.keys(colors).map(caseId => <optgroup key={caseId} label={regionLabel(caseId)}>
          {presets.filter(preset => preset.chart.region===caseId).map(preset =>
            <option key={preset.id} value={preset.id}>{name(preset)}</option>)}
        </optgroup>)}
      </select></label>
      <p id="schaefferReferenceNote" className="schaefferReferenceNote">A referência usa a parte quadrática do experimento. As letras A, B e C identificam os subcasos de origem em Palmeiras.</p>
      <div className="parametersCoefficients">
        <label className="sceneNumericRow"><MathLabel>a</MathLabel><input aria-label="a" type="number" step="any" value={a} onChange={event => {setSelection(null);setA(event.target.value)}}/></label>
        <label className="sceneNumericRow"><MathLabel>b</MathLabel><input aria-label="b" type="number" step="any" value={b} onChange={event => {setSelection(null);setB(event.target.value)}}/></label>
      </div>
      <output aria-live="polite">{selected ? <>Prévia · {regionLabel(region)} · <MathLabel>{`(a,b)=(${mathNumber(selected.a)},${mathNumber(selected.b)})`}</MathLabel></> : 'Escolha uma referência, clique no mapa ou informe a e b.'}</output>
      {region==='umbilic'&&<small>A curva V tem coincidência em uma reta. A aplicação exige um umbílico isolado.</small>}
      <div className="parametersInspectionActions">
        <button type="button" className="parametersPrimaryAction gwmlPrimaryAction" disabled={!selected||region==='umbilic'}
          onClick={() => setP(schaefferShearerFlux(selected.a,selected.b))}>Aplicar fluxo canônico</button>
        {(a!==''||b!=='')&&<button type="button" onClick={clear}>Limpar prévia</button>}
      </div>
    </div>
  </details>
}

export function SchaefferShearerMapControls({diagnosis, selection, view, onView}) {
  const {center,span} = schaefferShearerWindow(diagnosis,selection.selected,view)
  return <MapRegionControls axes={['a','b']} center={center} span={span}
    onSpan={next => onView({center,span:next})} onCenter={() => onView(null)}
    note="O eixo b fica simétrico em torno de b = 0."/>
}

/** One line on the current flux: its case, how many (a,b) points it has, and whether only its quadratic part has one. */
function pointsSummary(current, points) {
  if (!points.length) return current
    ? <>Fluxo atual · {regionLabel(current.region)} · <MathLabel>{`(a,b)=(${mathNumber(current.a)},${mathNumber(current.b)})`}</MathLabel></>
    : 'Fluxo atual sem representação canônica no mapa: a parte quadrática não tem coincidência elíptica. Veja o teste de umbílico.'
  const region = regionLabel(points[0].region)
  const several = points.length>1 ? ` · ${points.length} pontos (a, b) para o mesmo fluxo` : ''
  return current
    ? <>Fluxo atual · {region}{several}</>
    : <>Parte quadrática do fluxo atual · {region}{several}. O fluxo não tem umbílico isolado; o caso é o de Palmeiras.</>
}

export function SchaefferShearerStage({diagnosis, selection: ss, view, onView, p}) {
  const {selected,select} = ss
  const current = diagnosis.status === 'ready' ? diagnosis : null
  const points = useMemo(() => p ? schaefferShearerPoints(p) : [], [p])
  const {center,span} = schaefferShearerWindow(diagnosis,selected,view)
  return <section className="parametersStage" aria-label="Mapa de Schaeffer–Shearer">
    <ParameterMapToolbar label="mapa de Schaeffer–Shearer" onZoom={factor => onView(zoomView({span},center,factor))} onCenter={() => onView(null)}
      title={<>Schaeffer–Shearer · <MathLabel>{String.raw`a\times b`}</MathLabel></>}/>
    <div className="parametersStageBody schaefferMapPanel">
      <div className="parametersSectionHeading"><h2>Schaeffer–Shearer · casos em <MathLabel>{String.raw`(a,b)`}</MathLabel></h2></div>
      <p>Umbílico isolado: o fluxo é o gradiente de uma cúbica, e as curvas <MathLabel>U</MathLabel>, <MathLabel>V</MathLabel> e <MathLabel>W</MathLabel> separam os casos I–IV. A metade <MathLabel>{String.raw`b<0`}</MathLabel> repete <MathLabel>{String.raw`b>0`}</MathLabel>.</p>
      <MapSummary>{pointsSummary(current,points)}</MapSummary>
      <div className="parameterDiagramLegend" aria-label="Regiões do mapa">
        {Object.entries(colors).map(([key,color]) => <span key={key}><i style={{background:color}}/>Caso {key}</span>)}
      </div>
      <SchaefferShearerMap current={current} points={points} quadraticOnly={!current} selected={selected} onSelect={select} center={center} span={span} onView={onView}/>
      <PointLegend current={Boolean(current)} representatives={points.length?{label:current?(points.length>1?'Pontos do fluxo atual':'Ponto do fluxo atual'):'Parte quadrática do fluxo atual',dashed:!current}:null}>
        <span><i className="schaefferPresetKey"/>Referências quadráticas</span>
      </PointLegend>
      <p className="parameterMapHint">Clique no mapa ou numa referência para preencher <MathLabel>a</MathLabel> e <MathLabel>b</MathLabel> na gaveta. O fluxo muda ao aplicar. Arraste para mover a janela em <MathLabel>a</MathLabel>; a rodinha aproxima ou afasta em torno do cursor.</p>
    </div>
  </section>
}

/**
 * The family is the slice b10 = 0 of the elliptic coincidence form: with no
 * linear part Delta is homogeneous and definite, and the ellipse Delta = 0
 * shrinks to the umbilic point. The two families use different bases (an
 * invariant direction against the gradient symmetry), so the link is numerical.
 */
function EllipticFormLink({point}) {
  const representatives = useMemo(() => point
    ? reduceToCoincidenceForms(schaefferShearerFlux(point.a,point.b),1e-8).filter(rep => rep.available)
    : [], [point])
  return <details className="workspaceSubsection" open><summary>Forma normal de coincidência elíptica</summary>
    <div className="workspaceSubsectionBody">
      <p>Esta família é a fatia <MathLabel>{String.raw`b_{10}=0`}</MathLabel><MathText>{' da forma elíptica da seção Δ = 0. Sem parte linear, '}</MathText><MathLabel>{String.raw`\Delta`}</MathLabel> é homogêneo e definido, e a elipse <MathLabel>{String.raw`\Delta=0`}</MathLabel> se reduz ao umbílico. Na fronteira <MathLabel>V</MathLabel>, <MathLabel>{String.raw`a=1+b^2`}</MathLabel>, a coincidência degenera em uma reta.</p>
      <p>As duas famílias usam bases diferentes: a forma elíptica parte de uma direção invariante, Schaeffer–Shearer da simetria do gradiente. A correspondência é calculada pela redução.</p>
      {point ? <>
        <p>Representantes de <MathLabel>{`(a,b)=(${mathNumber(point.a)},${mathNumber(point.b)})`}</MathLabel>:</p>
        {representatives.length ? <ul className="coincidenceRepresentatives">{representatives.map((rep,index) => <li key={index}>
          <MathLabel>{String.raw`a_{20}=${mathNumber(rep.parameters.a20)},\quad b_{02}=${mathNumber(rep.parameters.b02)}`}</MathLabel>
        </li>)}</ul> : <p>Sem representante: o ponto está numa direção excepcional ou na fronteira <MathLabel>V</MathLabel>.</p>}
      </> : <p>Escolha um ponto no mapa para ver o representante na forma elíptica.</p>}
    </div>
  </details>
}

export default function SchaefferShearerAnalysis({selection: ss, diagnosis}) {
  const {selection} = ss
  const point = ss.selected ?? (diagnosis?.status==='ready' ? {a:diagnosis.a,b:diagnosis.b} : null)
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Forma normal</span>
    <h2>Schaeffer–Shearer</h2>
    <MathBlock>{String.raw`\begin{aligned}F_1&=\tfrac12(au^2+2buv+v^2)\\F_2&=\tfrac12(bu^2+2uv)\end{aligned}`}</MathBlock>
    <details className="workspaceSubsection"><summary>Correspondência com os coeficientes do fluxo</summary>
        <div className="workspaceSubsectionBody">
          <MathBlock>{String.raw`\begin{aligned}
            a_{20}&=a/2, & b_{20}&=b/2\\
            a_{11}&=b, & b_{11}&=1\\
            a_{02}&=1/2, & b_{02}&=0\\
            a_{10}&=0, & b_{10}&=0\\
            a_{01}&=0, & b_{01}&=0
          \end{aligned}`}</MathBlock>
          <p>As igualdades valem nas coordenadas canônicas.</p>
        </div>
      </details>
    <EllipticFormLink point={point}/>
    <details className="workspaceSubsection" open><summary>Casos e pontos do mesmo fluxo</summary>
      <div className="workspaceSubsectionBody">
        <p>O caso I–IV é o da parte quadrática do fluxo e coincide com o algarismo do mapa de Palmeiras: em 2986 formas elípticas comparadas, os dois casos foram iguais.</p>
        <p>Nos casos II, III e IV o ponto <MathLabel>{String.raw`(a,|b|)`}</MathLabel> de um fluxo é único. No caso I há três direções invariantes não equivalentes, e o mesmo fluxo tem três pontos <MathLabel>{String.raw`(a,b)`}</MathLabel> diferentes, todos no caso I. O mapa marca todos.</p>
      </div>
    </details>
    <details className="workspaceSubsection"><summary>Equações das fronteiras U, V e W</summary>
      <div className="workspaceSubsectionBody"><dl className="schaefferBoundaryLegend">
        <div><dt><MathLabel>U</MathLabel> · I–II</dt><dd><MathLabel>{String.raw`a=\tfrac34b^2`}</MathLabel></dd></div>
        <div><dt><i className="schaefferBoundaryDash"/><MathLabel>V</MathLabel> · II–III</dt><dd><MathLabel>a=1+b^2</MathLabel></dd></div>
        <div><dt><MathLabel>W</MathLabel> · III–IV</dt><dd><MathLabel>{String.raw`\begin{aligned}
            &-32b^4+b^2\bigl[27+36(a-2)\\
            &\qquad-4(a-2)^2\bigr]+4(a-2)^3=0
          \end{aligned}`}</MathLabel></dd></div>
      </dl></div>
      </details>
    {selection?.matrix&&<details className="workspaceSubsection"><summary>Mudança de coordenadas</summary>
        <div className="workspaceSubsectionBody">
          <MathBlock>{String.raw`U=AV+U_0,\quad x'=x-dt`}</MathBlock>
          <MathBlock>{String.raw`A=\begin{pmatrix}${selection.matrix.map(row => row.map(mathNumber).join(' & ')).join(String.raw`\\`)}\end{pmatrix}`}</MathBlock>
          <MathBlock>{String.raw`U_0=\begin{pmatrix}${selection.center.map(mathNumber).join(String.raw`\\`)}\end{pmatrix},\quad d=${mathNumber(selection.speed)}`}</MathBlock>
        </div>
      </details>}
  </section>
}
