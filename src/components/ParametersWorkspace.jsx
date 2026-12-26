import {useEffect,useMemo,useRef,useState} from 'react'
import CoincidenceFormAnalysis,{FluxInvariants,CoincidenceFormEditor,CoincidenceFormStage} from './CoincidenceNormalForm.jsx'
import {AnalysisColumnContext,MapRegionControls,ParameterMapToolbar} from './ParameterMapControls.jsx'
import NumberField from './NumberField.jsx'
import {useWorkspacePreference} from '../hooks/useWorkspacePreference.js'
import {MapSummary,currentMarkerShape} from './ParameterMapMarkers.jsx'
import {MapReadout} from './ParameterMapReadout.jsx'
import {FluxComparison,FluxHistoryControls,TransformAnalysis,TransformStage} from './ParametersComparison.jsx'
import {changeFlux,transportRiemannStates} from '../math/flux/changeOfVariables.js'
import TransformControls,{hasRiemannStates} from './ParametersTransform.jsx'
import {reduceToCoincidenceForms} from '../math/flux/coincidenceNormalForms.js'
import {coefficientKeys,discriminantPolynomial,classifyState,classifyStateDetailed} from '../math/flux/affineClassification.js'
import {discriminant} from '../math/characteristic/spectrum.js'
import WorkspaceRail from './WorkspaceRail.jsx'
import WorkspaceDrawer from './WorkspaceDrawer.jsx'
import WorkspacePanelBody from './WorkspacePanelBody.jsx'
import { MathLabel, MathBlock } from './math/MathLabel.jsx'
import {MathText,SvgMathText} from './math/MathText.jsx'
import {classifyConic,classifyQuadraticSigns} from '../math/flux/conicClassification.js'
import ParameterClassification from './ParameterClassification.jsx'
import FifteenChainDiagnostic from './FifteenChainDiagnostic.jsx'
import {parameterClassification} from '../math/flux/parameterClassification.js'
import {OUTSIDE,conicCategory,matchesConicTarget,parabolaCurve,parabolaDiskCurve,sampleParameterDiagram,sampleParameterDiskImage,sampleParameterImage,snapToParabola,suggestInformativeSlice} from '../math/flux/parameterDiagram.js'
import {diskChart} from '../geometry/state/curveHierarchySubregions.js'
import TablerNavIcon from './TablerNavIcon.jsx'
import {classifyFluxConic} from '../math/flux/conicClassification.js'
import {PLOT_MARGIN,PlotAxes,useParameterPlot} from './ParameterPlot.jsx'
import {normalizeQuadraticLinearPart} from '../math/flux/linearNormalization.js'
import {normalizeSchaefferShearer} from '../math/flux/schaefferShearerNormalization.js'
import SchaefferShearerAnalysis,{SchaefferShearerControls,SchaefferShearerMapControls,SchaefferShearerPreviewControls,SchaefferShearerStage,useSchaefferShearerSelection} from './SchaefferShearerParameters.jsx'
import PalmeirasAnalysis,{PalmeirasEditor,PalmeirasMapControls,PalmeirasStage} from './PalmeirasParameters.jsx'
import {parameterExamples,parameterFilterOptions,filterParameterExamples,diagnoseParameterExample} from '../math/flux/parameterExamples.js'

const coefficientText = key => String(key).replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)])
const coefficientLatex = (key) => key==='ρ' ? String.raw`\rho` : String(key).replace(/^([ab])(\d)(\d)$/, (_, letter, i, j) => `${letter}_{${i}${j}}`)
/** Rail entries: the id is the panel it opens; icon picks the rail glyph. */
const parameterPanels=new Set(['flux','transform','formElliptic','formHyperbolic','formParabolic','palmeiras','schaefferShearer'])
const formPanels={formElliptic:'elliptic',formHyperbolic:'hyperbolic',formParabolic:'parabolic'}
const formPanelOf=Object.fromEntries(Object.entries(formPanels).map(([panel,kind])=>[kind,panel]))

/** The two axes of the slice, side by side: one menu each, the other axis left out. */
function DiagramAxisSelectors({axes,onSelect}){
 return <div className="parameterAxisSelectors">{['Horizontal','Vertical'].map((label,index)=>
  <label key={label}><span>{label}</span>
   <select aria-label={`Eixo ${label.toLowerCase()} do corte`} value={axes[index]} onChange={event=>onSelect(index,event.target.value)}>
    {coefficientKeys.filter(key=>key!==axes[1-index]).map(key=><option key={key} value={key}>{coefficientText(key)}</option>)}
   </select>
  </label>)}</div>
}

// The coefficients as the table of the two components: a row per monomial.
const monomials=[['20','u^2'],['11','uv'],['02','v^2'],['10','u'],['01','v']]

// Axis values: enough digits to tell the ticks apart, no trailing zeros.
/**
 * The left edge of the analysis column, as in the Físico column of Estados:
 * drag it or use the arrow keys; a double click restores the default width.
 * The column keeps 280 px at least, and the map 420 px.
 */
function AnalysisResizeHandle({width,onWidthChange}){
  const clampWidth=(next,handle)=>{
    const total=handle.closest('.parametersMain')?.getBoundingClientRect().width??1000
    return Math.round(Math.max(280,Math.min(next,total-420,.62*total)))
  }
  const current=handle=>handle.closest('.parametersMain')?.querySelector(':scope > .parametersAnalysis')?.getBoundingClientRect().width??360
  const startResize=event=>{
    if(event.button!==0)return
    const handle=event.currentTarget,main=handle.closest('.parametersMain')
    if(!main)return
    event.preventDefault()
    handle.setPointerCapture?.(event.pointerId)
    const right=main.getBoundingClientRect().right
    const move=moveEvent=>onWidthChange(clampWidth(right-moveEvent.clientX,handle))
    const stop=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop)}
    handle.addEventListener('pointermove',move)
    handle.addEventListener('pointerup',stop)
    handle.addEventListener('pointercancel',stop)
  }
  const resizeByKey=event=>{
    const step=event.shiftKey?60:20,handle=event.currentTarget,from=width??current(handle)
    if(event.key==='ArrowLeft')onWidthChange(clampWidth(from+step,handle))
    else if(event.key==='ArrowRight')onWidthChange(clampWidth(from-step,handle))
    else return
    event.preventDefault()
  }
  return <div className="parametersAnalysisResize" role="separator" aria-orientation="vertical" aria-label="Largura da coluna de análises"
    title="Arraste para ajustar a largura da coluna · duplo clique restaura" aria-valuenow={width??undefined} aria-valuemin={280} tabIndex={0}
    onPointerDown={startResize} onKeyDown={resizeByKey} onDoubleClick={()=>onWidthChange(null)}/>
}

function axisTick(value,range){
  const digits=Math.max(2,Math.min(8,Math.ceil(Math.log10(Math.abs(value)/Math.abs(range)+1))+2))
  const v=Number(value.toPrecision(digits))
  return Math.abs(v)<Math.abs(range)*1e-9?'0':String(v)
}

// Grid step of the disk: a round number near its scale.
const diskStep=span=>{const base=10**Math.floor(Math.log10(span));return [1,2,2.5,5,10].map(n=>n*base).find(n=>n>=span*.75)??10*base}

// The frame of the compact disk: its rim is infinity, the diameters are the
// lines through the centre, and the round values a20 = k·step (and so on)
// are half-ellipses. Labels are kept apart so they never overlap.
function FluxDiskAxes({chart,size,center,span,xLabel,yLabel}){
  const half=size/2,at=(x,y)=>{const f=chart.toDisk(x,y);return f&&[f[0]*size,f[1]*size]}
  const line=point=>{
    const points=[]
    for(let k=-60;k<=60;k++){const q=at(...point(span*Math.sinh(k/6)));if(q)points.push(q)}
    return points.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  }
  const step=diskStep(span)
  const values=c=>{const k0=Math.round(c/step),out=[];for(let k=k0-8;k<=k0+8;k++){const v=Number((k*step).toPrecision(12));if(Math.abs(v-c)>1e-9*step&&Math.abs(v-c)<=3.5*span)out.push(v)}return out}
  const xs=values(center[0]),ys=values(center[1])
  // Labels along each diameter, at least 24 px apart and clear of the centre and the rim.
  const spaced=(list,place)=>{
    const kept=[]
    for(const v of [...list].sort((a,b)=>Math.abs(a-(place===0?center[0]:center[1]))-Math.abs(b-(place===0?center[0]:center[1])))){
      const q=place===0?at(v,center[1]):at(center[0],v)
      if(!q)continue
      const offset=Math.hypot(q[0]-half,q[1]-half)
      if(offset<16||offset>half-12||kept.some(k=>Math.hypot(k.q[0]-q[0],k.q[1]-q[1])<24))continue
      kept.push({v,q})
    }
    return kept
  }
  const isZero=v=>Math.abs(v)<1e-9*step
  return <g className="parametersFluxDisk" pointerEvents="none">
    <g className="coincidenceFormDiskGrid">
      {xs.map(v=><path key={'x'+v} className={isZero(v)?'isZero':undefined} d={line(t=>[v,center[1]+t])}/>)}
      {ys.map(v=><path key={'y'+v} className={isZero(v)?'isZero':undefined} d={line(t=>[center[0]+t,v])}/>)}
      <path className="coincidenceFormDiskAxis" d={`M0 ${half}H${size}M${half} 0V${size}`}/>
    </g>
    <circle cx={half} cy={half} r={half} fill="none" className="parametersFluxDiskRim"/>
    {spaced(xs,0).map(({v,q})=><text key={'x'+v} x={q[0]} y={q[1]+12} textAnchor="middle">{axisTick(v,step)}</text>)}
    {spaced(ys,1).map(({v,q})=><text key={'y'+v} x={q[0]+4} y={q[1]+3}>{axisTick(v,step)}</text>)}
    <text className="parametersFluxDiskInfinity" x={size+3} y={half+4}>∞</text>
    <SvgMathText className="parametersFluxDiskLabel" x={half} y={size+30} textAnchor="middle">{`$${xLabel}$`}</SvgMathText>
    <SvgMathText className="parametersFluxDiskLabel" x={-16} y={half+4} textAnchor="end">{`$${yLabel}$`}</SvgMathText>
  </g>
}

export default function ParametersWorkspace({p,setP,riemannStates,history,onHistory}){
  // The analysis column beside the map can be hidden, like the physical column in Estados.
  const [showAnalysis,setShowAnalysis]=useWorkspacePreference('parameters.showAnalysis',true)
  // Width of the analysis column, set by dragging its left edge (null: the default).
  const [analysisWidth,setAnalysisWidth]=useWorkspacePreference('parameters.analysisWidth',null)
  const analysisColumn=useMemo(()=>({visible:showAnalysis,toggle:()=>setShowAnalysis(value=>!value)}),[showAnalysis,setShowAnalysis])
 // Each section names its changes, so the history says where every flux came from.
 const setFrom=(origin,coalesce)=>next=>setP(next,origin,coalesce)
 const [compareId,setCompareId]=useState(null)
 const [activePanel,setActivePanel]=useState('flux')
 const [exampleFilter,setExampleFilter]=useState('all')
 const [selectedExampleId,setSelectedExampleId]=useState('')
 const [exampleMessage,setExampleMessage]=useState('')
 const [sidebarOpen,setSidebarOpen]=useState(true)
 const [palmeirasEdits,setPalmeirasEdits]=useState(null)
 const palmeirasDraft=palmeirasEdits?.source===p?palmeirasEdits.values:null
 const editPalmeiras=values=>setPalmeirasEdits(previous=>({
  source:p,
  values:{...(previous?.source===p?previous.values:null),...values},
 }))
 // Drafts of the coincidence normal forms, discarded when the flux changes.
 const [formEdits,setFormEdits]=useState(null)
 const formKind=formPanels[activePanel]??null
 const formDraft=formKind&&formEdits?.source===p?formEdits.values[formKind]??null:null
 const editForm=values=>setFormEdits(previous=>{
  const kept=previous?.source===p?previous.values:{}
  return {source:p,values:{...kept,[formKind]:{...kept[formKind],...values}}}
 })
 const [A,setA]=useState([[1,0],[0,1]])
 const [t,setT]=useState([0,0])
 // Speed of the moving frame x'=x-dt, the third piece of a change of variables.
 const [frameSpeed,setFrameSpeed]=useState(0)
 // Time scale t'=t/k: multiplies the flux by k.
 const [timeScale,setTimeScale]=useState(1)
 const [carryStates,setCarryStates]=useState(true)
 const [sample,setSample]=useState([0,0])
 const [error,setError]=useState('')
 // Open on the slice around the current flux that shows the most conic types.
 const [generalAxes,setAxes]=useState(()=>suggestInformativeSlice(p,coefficientKeys)?.axes??['a20','b20'])
 // Analysis level: the current flux, one state (u,v), or the inspected slice point.
 const [analysisLevel,setAnalysisLevel]=useState('flux')
 const [sliceMessage,setSliceMessage]=useState('')
 // Highlight one category of the legend (click it; again to clear): other
 // cells are dimmed, and the parabola, which has codimension one, is drawn as
 // the curve δ=0 of the slice.
 const [conicTarget,setConicTarget]=useState('all')
 // Each section keeps its own map window ({center,span}); switching sections and
 // coming back restores it. A missing view means the section's default window.
 const [views,setViews]=useState({})
 const setView=(id,view)=>setViews(previous=>({...previous,[id]:view}))
 const ss=useSchaefferShearerSelection()
 const [inspectedCell,setInspectedCell]=useState(null)
 // State rather than a ref, so the wheel listener follows the map when it is remounted.
 const [mapElement,setMapElement]=useState(null)
 const mapGesture=useRef(null)
 const [mapDragging,setMapDragging]=useState(false)
 const mapId='flux'
 const span=views[mapId]?.span?.[0]??2
 const diagramCenter=views[mapId]?.center??null
 const setSpan=value=>setViews(previous=>({...previous,[mapId]:{center:previous[mapId]?.center??null,span:[value,value]}}))
 const setDiagramCenter=value=>setViews(previous=>({...previous,[mapId]:{span:previous[mapId]?.span??[span,span],center:value}}))
 const schaefferShearer=activePanel==='schaefferShearer'
 const umbilic=useMemo(()=>schaefferShearer?normalizeSchaefferShearer(p):null,[p,schaefferShearer])
 const chart=useMemo(()=>normalizeQuadraticLinearPart(p),[p])
 const mapFlux=p
 const axes=generalAxes
 const currentX=mapFlux?.[axes[0]]??0,currentY=mapFlux?.[axes[1]]??0
 const colors={compacto:'#56b68c',vazio:'#7d8796',hiperbólico:'#e8aa62',parabólico:'#77b9e9',retas:'#c79adf',degenerado:'#e17d88'}
 const categoryLabels={compacto:'Elipse / ponto',vazio:'Sem pontos reais',hiperbólico:'Hipérbole / retas concorrentes',parabólico:'Parábola',retas:'Retas paralelas / reta',degenerado:'Outras degenerações'}
 const center=diagramCenter??[currentX,currentY]
 // The common map frame: the plot fills the free room; the window keeps its
 // vertical radius and widens with the plot, so the scale stays equal.
 const [fluxFrame,setFluxFrame]=useState(null)
 // The slice can also be drawn whole, compactified in a disk (rim = infinity).
 const [fluxDisk,setFluxDisk]=useWorkspacePreference('parameters.fluxDisk',false)
 const fluxPlot=useParameterPlot(fluxFrame,{square:fluxDisk})
 const pw=fluxPlot.plotWidth,ph=fluxPlot.plotHeight,aspect=pw/ph
 const xMin=center[0]-span*aspect,xMax=center[0]+span*aspect,yMin=center[1]-span,yMax=center[1]+span
 const [cx,cy]=center
 const diskMap=useMemo(()=>fluxDisk?diskChart({center:cx,centerY:cy,scale:span}):null,[fluxDisk,cx,cy,span])
 const resolution=41
 const diagram=useMemo(()=>mapFlux?sampleParameterDiagram(mapFlux,axes[0],axes[1],xMin,xMax,yMin,yMax,resolution):[],[mapFlux,axes,xMin,xMax,yMin,yMax])
 // The picture is sampled about six times finer than the inspection cells and
 // drawn as an image, smoothed by the browser: the boundaries are no longer steps.
 const columns=Math.min(480,Math.round(240*aspect))
 // The disk picture is sampled at about the device resolution of the disk.
 const diskPixels=Math.min(420,Math.max(240,Math.round(pw*(typeof window==='undefined'?1:window.devicePixelRatio||1)/20)*20))
 const fine=useMemo(()=>!mapFlux?null:diskMap?sampleParameterDiskImage(mapFlux,axes[0],axes[1],diskMap.toPlane,diskPixels)
  :sampleParameterImage(mapFlux,axes[0],axes[1],xMin,xMax,yMin,yMax,columns,240),[mapFlux,axes,xMin,xMax,yMin,yMax,columns,diskMap,diskPixels])
 const mapImage=useMemo(()=>{
  if(!fine||typeof document==='undefined')return null
  const canvas=document.createElement('canvas'),n=fine.resolution,rows=fine.rows
  canvas.width=n;canvas.height=rows
  const context=canvas.getContext('2d')
  if(!context)return null
  const rgba=fine.types.map(type=>{
    const hex=colors[conicCategory(type)]
    return [1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)).concat(conicTarget==='all'||matchesConicTarget(type,conicTarget)?255:41)
  })
  const image=context.createImageData(n,rows)
  // Outside the disk the picture stays transparent.
  for(let k=0;k<fine.pixels.length;k++)if(fine.pixels[k]!==OUTSIDE)image.data.set(rgba[fine.pixels[k]],4*k)
  context.putImageData(image,0,0)
  return canvas.toDataURL()
 // colors is a constant table.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[fine,conicTarget])
 // Reading under the cursor: the exact point and its conic.
 const [mapHover,setMapHover]=useState(null)
 const hoverFrame=useRef(0)
 useEffect(()=>()=>cancelAnimationFrame(hoverFrame.current),[])
 const suggestSlice=()=>{
  const best=suggestInformativeSlice(p,coefficientKeys,span,17,conicTarget)
  const targetLabel=categoryLabels[conicTarget]?.toLowerCase()
  if(!best){setSliceMessage(`Nenhum corte desta janela contém ${targetLabel}; amplie o raio ou mude o fluxo.`);return}
  setAxes(best.axes);setDiagramCenter(null);setInspectedCell(null)
  const name=`Corte ${coefficientText(best.axes[0])} × ${coefficientText(best.axes[1])}`
  setSliceMessage(conicTarget==='all'
    ?(best.types>1?`${name}: ${best.types} tipos de cônica nesta janela.`:'Nenhum corte desta janela mostra mais de um tipo de cônica; amplie o raio.')
    :conicTarget==='parabólico'?`${name}: a curva δ = 0 de parábolas cruza esta janela.`
    :`${name}: ${Math.round(best.share*100)}% da janela é ${targetLabel}.`)
 }
 const zoomMap=factor=>moveMap([...center],Math.max(1e-6,Math.min(1e12,span*factor)))
 const curve=useMemo(()=>mapFlux&&conicTarget==='parabólico'&&!diskMap?parabolaCurve(mapFlux,axes[0],axes[1],xMin,xMax,yMin,yMax):null,[mapFlux,axes,xMin,xMax,yMin,yMax,conicTarget,diskMap])
 const diskCurve=useMemo(()=>mapFlux&&conicTarget==='parabólico'&&diskMap?parabolaDiskCurve(mapFlux,axes[0],axes[1],diskMap.toPlane):null,[mapFlux,axes,conicTarget,diskMap])
 const shownCurve=diskCurve??curve
 // Share of the highlighted type: of the window, or of the disk picture.
 const diskShare=()=>{let inside=0,hit=0;const match=fine.types.map(type=>matchesConicTarget(type,conicTarget));for(const k of fine.pixels)if(k!==OUTSIDE){inside++;if(match[k])hit++}return inside?hit/inside:null}
 const targetShare=conicTarget==='all'||conicTarget==='parabólico'||!diagram.length?null:diskMap&&fine?diskShare():diagram.filter(cell=>matchesConicTarget(cell.type,conicTarget)).length/diagram.length
 const selectAxis=(index,value)=>{setAxes(old=>old.map((v,i)=>i===index?value:v));setDiagramCenter(null);setInspectedCell(null)}
 const mapPoint=(svg,event)=>{
  const matrix=svg.getScreenCTM()
  if(!matrix)return null
  const q=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
  return {x:(q.x-PLOT_MARGIN.left)/pw,y:(q.y-PLOT_MARGIN.top)/ph}
 }
 const inPlot=q=>q&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1
 const inspectMapCell=(i,j,fraction)=>{
  // In the disk a cell is read at its centre (or the click) through the chart.
  if(diskMap){
   const at=fraction??[(i+.5)/41,(j+.5)/41],point=diskMap.toPlane(...at)
   if(!point)return
   setDiagramCenter([...center]);setInspectedCell({x:point[0],y:point[1],i,j,exact:at});setAnalysisLevel('slice');return
  }
  // With the parabola filter a click lands on the exact curve δ=0 next to it.
  const snap=fraction&&curve?.segments.length?snapToParabola(mapFlux,axes[0],axes[1],[xMin,xMax,yMin,yMax],curve.segments,fraction):null
  if(snap){
   const si=Math.min(40,Math.floor(snap.fraction[0]*41)),sj=Math.min(40,Math.floor(snap.fraction[1]*41))
   setDiagramCenter([...center]);setInspectedCell({x:snap.x,y:snap.y,i:si,j:sj,exact:snap.fraction});setAnalysisLevel('slice');return
  }
  if(fraction){
   // A click inspects the exact point under it, not the centre of its cell.
   setDiagramCenter([...center]);setInspectedCell({x:xMin+fraction[0]*(xMax-xMin),y:yMax-fraction[1]*(yMax-yMin),i,j,exact:fraction});setAnalysisLevel('slice');return
  }
  const cell=diagram[j*41+i]
  setDiagramCenter([...center]);setInspectedCell({x:cell.x,y:cell.y,i,j});setAnalysisLevel('slice')
 }
 const moveMap=(nextCenter,nextSpan=span)=>{
  if(!nextCenter.every(Number.isFinite)||!Number.isFinite(nextSpan)||nextSpan<=0||
    nextCenter.some(c=>c-nextSpan>=c+nextSpan))return
  setDiagramCenter(nextCenter);setSpan(nextSpan);setInspectedCell(null)
 }
 const startMapGesture=event=>{
  if(event.button!==0||mapGesture.current)return
  const q=mapPoint(event.currentTarget,event)
  if(!inPlot(q))return
  event.preventDefault()
  event.currentTarget.focus({preventScroll:true})
  mapGesture.current={id:event.pointerId,q,client:[event.clientX,event.clientY],center:[...center],span,chart:diskMap,moved:false}
  event.currentTarget.setPointerCapture(event.pointerId)
 }
 const dragMap=event=>{
  const g=mapGesture.current
  if(!g){hoverMap(event);return}
  if(g.id!==event.pointerId)return
  const q=mapPoint(event.currentTarget,event)
  if(!q)return
  setMapHover(null)
  if(!g.moved&&Math.hypot(event.clientX-g.client[0],event.clientY-g.client[1])<4)return
  g.moved=true;setMapDragging(true)
  // In the disk the grabbed point of the plane stays under the cursor.
  if(g.chart){const a=g.chart.toPlane(g.q.x,g.q.y),b=g.chart.toPlane(q.x,q.y);if(a&&b)moveMap([g.center[0]-(b[0]-a[0]),g.center[1]-(b[1]-a[1])],g.span);return}
  moveMap([g.center[0]-(q.x-g.q.x)*2*g.span*aspect,g.center[1]+(q.y-g.q.y)*2*g.span],g.span)
 }
 const endMapGesture=event=>{
  const g=mapGesture.current
  if(!g||g.id!==event.pointerId)return
  const q=mapPoint(event.currentTarget,event)
  if(event.type==='pointerup'&&!g.moved&&inPlot(q)){
    inspectMapCell(Math.min(40,Math.floor(q.x*41)),Math.min(40,Math.floor(q.y*41)),[q.x,q.y])
  }
  mapGesture.current=null;setMapDragging(false)
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)
 }
 // A non-passive wheel listener prevents page scrolling only over the plot.
 useEffect(()=>{
  const svg=mapElement
  if(!svg)return
  const wheel=event=>{
    const q=mapPoint(svg,event)
    if(!inPlot(q))return
    event.preventDefault()
    if(mapGesture.current)return
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?ph:1)
    const nextSpan=Math.max(1e-6,Math.min(1e12,span*Math.exp(Math.max(-1.4,Math.min(1.4,delta*.0015)))))
    // The disk keeps its centre: the wheel changes its scale.
    const nextCenter=diskMap?[...center]:[xMin+(xMax-xMin)*q.x-nextSpan*aspect*(2*q.x-1),yMax-2*span*q.y-nextSpan*(1-2*q.y)]
    if(nextCenter.every(Number.isFinite)&&nextCenter.every(c=>c-nextSpan<c+nextSpan)){
      setViews(previous=>({...previous,[mapId]:{center:nextCenter,span:[nextSpan,nextSpan]}}));setInspectedCell(null)
    }
  }
  svg.addEventListener('wheel',wheel,{passive:false})
  return ()=>svg.removeEventListener('wheel',wheel)
 // mapPoint follows pw and ph, which are listed.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[span,xMin,xMax,yMax,aspect,pw,ph,mapId,mapElement,diskMap])
 const hoverMap=event=>{
  const svg=event.currentTarget,{clientX,clientY}=event
  cancelAnimationFrame(hoverFrame.current)
  hoverFrame.current=requestAnimationFrame(()=>{
    const q=mapPoint(svg,{clientX,clientY}),frame=svg.parentElement?.getBoundingClientRect()
    if(!inPlot(q)||!frame||!mapFlux){setMapHover(null);return}
    const point=diskMap?diskMap.toPlane(q.x,q.y):[xMin+q.x*(xMax-xMin),yMax-q.y*(yMax-yMin)]
    if(!point){setMapHover(null);return}
    const [x,y]=point
    const type=classifyFluxConic({...mapFlux,[axes[0]]:x,[axes[1]]:y}).type
    setMapHover({x,y,type,category:conicCategory(type),left:clientX-frame.left,top:clientY-frame.top,width:frame.width,height:frame.height})
  })
 }
 const leaveMap=()=>{cancelAnimationFrame(hoverFrame.current);setMapHover(null)}
 const centerMapAtPointer=event=>{
  const q=mapPoint(event.currentTarget,event)
  if(!inPlot(q))return
  event.preventDefault()
  const point=diskMap?diskMap.toPlane(q.x,q.y):[xMin+(xMax-xMin)*q.x,yMax-2*span*q.y]
  if(point)moveMap(point)
 }
 const mapKey=event=>{
  const shifts={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
  const direction=shifts[event.key]
  if(direction){
   event.preventDefault()
   if(event.shiftKey)moveMap([center[0]+direction[0]*.2*span,center[1]-direction[1]*.2*span])
   else inspectMapCell(Math.max(0,Math.min(40,(inspectedCell?.i??20)+direction[0])),Math.max(0,Math.min(40,(inspectedCell?.j??20)+direction[1])))
  }
  else if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!inspectedCell)inspectMapCell(20,20)}
  else if(event.key==='Escape'&&inspectedCell){event.preventDefault();setInspectedCell(null)}
  else if(['+','=','-'].includes(event.key)){event.preventDefault();moveMap([...center],Math.max(1e-6,Math.min(1e12,span*(event.key==='-'?1.25:.8))))}
 }

 const applyInspectedCell=()=>{if(!inspectedCell)return;setP(old=>({...old,[axes[0]]:inspectedCell.x,[axes[1]]:inspectedCell.y}),`Mapa · ${coefficientText(axes[0])} × ${coefficientText(axes[1])}`)}
 const inspectedFlux=useMemo(()=>inspectedCell&&mapFlux?{...mapFlux,[axes[0]]:inspectedCell.x,[axes[1]]:inspectedCell.y}:null,[mapFlux,axes,inspectedCell])
 const currentClassification=useMemo(()=>parameterClassification(p),[p])
 const inspectedClassification=useMemo(()=>inspectedFlux?parameterClassification(inspectedFlux):null,[inspectedFlux])
 const inspectedConic=useMemo(()=>inspectedFlux?classifyConic(discriminantPolynomial(inspectedFlux)):null,[inspectedFlux])
 const inspectedState=sample
 const inspectedDelta=inspectedFlux?discriminant(inspectedState,inspectedFlux):null
 const polynomial=useMemo(()=>discriminantPolynomial(p),[p])
 const preview=useMemo(()=>{try{return changeFlux(p,{A,t,speed:frameSpeed,scale:timeScale})}catch{return null}},[p,A,t,frameSpeed,timeScale])
 const resetTransform=()=>{setA([[1,0],[0,1]]);setT([0,0]);setFrameSpeed(0);setTimeScale(1)}
 // A change of variables moves the Riemann states with the flux unless the user opts out.
 const commitChange=(next,origin,change)=>{
  const states=carryStates&&hasRiemannStates(riemannStates)?{before:riemannStates,after:transportRiemannStates(riemannStates,change)}:undefined
  setP(next,origin,false,states)
 }
 const applyRepresentative=(rep,origin)=>commitChange(rep.flux,origin,{A:rep.A,t:rep.translation})
 const transformRepresentatives=useMemo(()=>reduceToCoincidenceForms(p,1e-8),[p])
 const previewRepresentative=rep=>{setA(rep.A.map(row=>[...row]));setT([...rep.translation]);setFrameSpeed(rep.speed);setTimeScale(rep.scale??1);setError('');setActivePanel('transform')}
 // U0 and d that leave the linear part as rho*u in the second component (f_v = f_u - g_v = 0).
 const normalizeLinearPart=()=>{if(!chart)return;setA([[1,0],[0,1]]);setT([...chart.center]);setFrameSpeed(chart.speed);setError('')}
 const apply=()=>{try{if(!preview)throw new Error('Transformação afim não invertível ou não finita');commitChange(preview.coefficients,'Transformar',{A,t});resetTransform();setError('Transformação aplicada; termo constante removido (não afeta a lei de conservação).')}catch(e){setError(e.message)}}
 const q=polynomial
 const latexNumber=(value,digits=4)=>{const n=Number(value);return Number.isFinite(n)?n.toPrecision(digits).replace(/e([+-]?\d+)/,(_,exponent)=>String.raw`\times 10^{${Number(exponent)}}`):String(value)}
 const deltaLatex=String.raw`\Delta(u,v) = ` + [
  `${latexNumber(q.u2)}u^{2}`, `${latexNumber(q.uv)}uv`, `${latexNumber(q.v2)}v^{2}`,
  `${latexNumber(q.u)}u`, `${latexNumber(q.v)}v`, latexNumber(q.c)
 ].map((term,i)=>i===0?term:term.startsWith('-')?` - ${term.slice(1)}`:` + ${term}`).join('')
 const conic=useMemo(()=>classifyConic(polynomial),[polynomial])
 const globalSigns=useMemo(()=>classifyQuadraticSigns(polynomial),[polynomial])
 const localSpectral=useMemo(()=>classifyStateDetailed(sample,p),[sample,p])
 const truth=value=>value===null?'Inconclusivo':value?'Sim':'Não'
 const matchingExamples=useMemo(()=>filterParameterExamples(exampleFilter),[exampleFilter])
 const selectedExample=parameterExamples.find(example=>example.id===selectedExampleId)
 const selectedExampleDiagnosis=selectedExample?diagnoseParameterExample(selectedExample):null
 const applyExample=()=>{if(!selectedExample||!selectedExampleDiagnosis?.verified)return;setP({...selectedExample.coefficients},`Exemplo · ${selectedExample.label}`);setExampleMessage(`Exemplo aplicado: ${selectedExample.label}. Os dez coeficientes foram substituídos após confirmação.`);setSelectedExampleId('')}

 const spectralLabel={'strictly-hyperbolic':'Hiperbólico estrito',elliptic:'Elíptico','coincidence-near':'Próximo da coincidência'}
 const selectPanel=id=>{
  if(!parameterPanels.has(id))return
  const next=id
  setActivePanel(next);setSidebarOpen(true)
 }
 const positionOnMap=(x,y)=>{
  if(!diskMap)return [(x-xMin)/(xMax-xMin)*pw,(yMax-y)/(yMax-yMin)*ph]
  const f=diskMap.toDisk(x,y);return f?[f[0]*pw,f[1]*ph]:[0,0]
 }
 const pointInMap=(x,y)=>diskMap?Number.isFinite(x)&&Number.isFinite(y):x>=xMin&&x<=xMax&&y>=yMin&&y<=yMax
 return <div className="parametersWorkspace parametersWorkspace--unified workspaceLayout workspaceLayout--parameters">
  <div className="parametersUnifiedLayout">
   <WorkspaceRail
    items={[
     {id:'flux',icon:'settings',label:'Fluxo',group:'Editar',description:'Editar os coeficientes e o mapa geral'},
     {id:'transform',icon:'geometry',label:'Transformar',group:'Editar',description:'Preparar e aplicar uma transformação afim'},
     {id:'formElliptic',icon:'ellipse',label:'Elíptica',group:'Δ = 0',description:'Forma normal com coincidência elíptica'},
     {id:'formHyperbolic',icon:'hyperbola',label:'Hiperbólica',group:'Δ = 0',description:'Forma normal com coincidência hiperbólica'},
     {id:'formParabolic',icon:'parabola',label:'Parabólica',group:'Δ = 0',description:'Forma normal com coincidência parabólica'},
     {id:'palmeiras',label:'Palmeiras',group:'Famílias',description:'Forma normal de Palmeiras'},
     {id:'schaefferShearer',icon:'singular',label:'Schaeffer–Shearer',group:'Famílias',description:'Segunda normalização e mapa dos casos I–IV'},
    ]}
    active={activePanel}
    expanded={sidebarOpen}
    onSelect={selectPanel}
    onCollapse={()=>setSidebarOpen(v=>!v)}
    ariaLabel="Seções dos parâmetros"
   />
   {sidebarOpen&&<WorkspaceDrawer as="aside" scrollBody className="parametersControlSidebar" aria-label="Controles dos parâmetros">
    <WorkspacePanelBody className="parametersSidebarBody" key={activePanel}>
     {activePanel==='flux'&&<>
      {/* In the order of the work: the flux, the slice the map shows, then history,
          examples and the written expressions. */}
      <details className="workspaceDisclosure" open><summary>Coeficientes do fluxo</summary><div className="statePanelSectionBody">
       <table className="parametersCoefficientTable">
        <thead><tr><th scope="col" aria-label="Monômio"/><th scope="col"><MathLabel>{'f'}</MathLabel></th><th scope="col"><MathLabel>{'g'}</MathLabel></th></tr></thead>
        <tbody>{monomials.map(([ij,monomial])=><tr key={ij}><th scope="row"><MathLabel>{monomial}</MathLabel></th>
         {['a','b'].map(letter=>{const key=letter+ij;return <td key={key}><NumberField step="any" aria-label={`Coeficiente ${key}`} title={coefficientText(key)}
          value={p[key]} onValue={n=>setP({...p,[key]:n},'Edição de coeficientes',true)}/></td>})}</tr>)}</tbody>
       </table>
       <p className="parametersSidebarHint">Coluna <MathLabel>{'f'}</MathLabel>: <MathLabel>{'a_{ij}'}</MathLabel>; coluna <MathLabel>{'g'}</MathLabel>: <MathLabel>{'b_{ij}'}</MathLabel>. Compartilhados entre os ambientes.</p>
      </div></details>
      <MapRegionControls title="Corte do mapa" linked disk={fluxDisk} center={center} span={[span,span]} shownSpan={[span*aspect,span]} note={fluxDisk?<MathText>{'A escala é a distância ao centro que aparece a 71% do raio do disco ($1/\\sqrt2$); o bordo é o infinito.'}</MathText>:'O raio vale na vertical; na horizontal a janela acompanha a largura do mapa.'} onSpan={([value])=>{setSpan(value);setInspectedCell(null)}} onCenter={()=>{setView(mapId,null);setInspectedCell(null)}}
       axisControls={<DiagramAxisSelectors axes={axes} onSelect={selectAxis}/>}/>
      <FluxHistoryControls history={history} onGo={onHistory} compareId={compareId} onCompare={id=>{setCompareId(id);setAnalysisLevel('compare')}}/>
      <details className="workspaceDisclosure"><summary>Exemplos classificados</summary><div className="statePanelSectionBody">
       <label>Geometria procurada<select aria-label="Filtrar exemplos por geometria" value={exampleFilter} onChange={e=>{setExampleFilter(e.target.value);setSelectedExampleId('');setExampleMessage('')}}>{parameterFilterOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
       <p className="parametersSidebarHint">{matchingExamples.length} exemplo(s) verificado(s) no catálogo finito. A ausência de exemplos não demonstra impossibilidade matemática.</p>
       <details className="workspaceSubsection"><summary>Lista de exemplos</summary><div className="workspaceSubsectionBody">
        {matchingExamples.length===0?<p>Nenhum exemplo verificado para este filtro. Nenhum fluxo será aplicado.</p>:matchingExamples.map(example=><button type="button" key={example.id} onClick={()=>{setSelectedExampleId(example.id);setExampleMessage('')}} aria-pressed={selectedExampleId===example.id}>{example.label}</button>)}
       </div></details>
       {selectedExample&&selectedExampleDiagnosis?.verified&&<div className="parametersExamplePreview">
        <strong>Prévia: {selectedExample.label}</strong>
        <p><MathText>{selectedExample.description}</MathText></p>
        <p>Geometria verificada: {selectedExampleDiagnosis.conic.type}. Evidência: classificação algébrica com tolerância numérica, não prova de completude.</p>
        <dl className="parametersDiagnosticList">{coefficientKeys.map(key=><div key={key}><dt><MathLabel>{coefficientLatex(key)}</MathLabel></dt><dd>{selectedExample.coefficients[key]}</dd></div>)}</dl>
        <p>Os dez coeficientes atuais serão substituídos. Esta prévia não altera o fluxo.</p>
        <button type="button" className="parametersPrimaryAction gwmlPrimaryAction" onClick={applyExample}>Confirmar e aplicar os dez coeficientes</button>
        <button type="button" onClick={()=>setSelectedExampleId('')}>Cancelar</button>
       </div>}
       {exampleMessage&&<p role="status">{exampleMessage}</p>}
      </div></details>
      <details className="workspaceDisclosure">
       <summary>Expressões do fluxo</summary>
       <div className="statePanelSectionBody">
        <MathBlock>{String.raw`\begin{aligned}f(u,v)&=a_{20}u^2+a_{11}uv+a_{02}v^2\\&\quad+a_{10}u+a_{01}v\end{aligned}`}</MathBlock>
        <MathBlock>{String.raw`\begin{aligned}g(u,v)&=b_{20}u^2+b_{11}uv+b_{02}v^2\\&\quad+b_{10}u+b_{01}v\end{aligned}`}</MathBlock>
       </div>
      </details>
     </>}
     {formKind&&<CoincidenceFormEditor key={formKind} kind={formKind} p={p} draft={formDraft} onEdit={editForm} setP={setFrom(`Forma ${{elliptic:'elíptica',hyperbolic:'hiperbólica',parabolic:'parabólica'}[formKind]}`)} view={views[activePanel]} onView={view=>setView(activePanel,view)}/>}
     {activePanel==='palmeiras'&&<>
      <PalmeirasEditor p={p} draft={palmeirasDraft} onEdit={editPalmeiras} setP={setFrom('Palmeiras')}/>
      <PalmeirasMapControls p={p} view={views.palmeiras} onView={view=>setView('palmeiras',view)}/>
     </>}
     {schaefferShearer&&<>
      <SchaefferShearerPreviewControls diagnosis={umbilic} selection={ss} setP={setFrom('Schaeffer–Shearer · fluxo canônico')}/>
      <SchaefferShearerControls diagnosis={umbilic}/>
      <SchaefferShearerMapControls diagnosis={umbilic} selection={ss} view={views.schaefferShearer} onView={view=>setView('schaefferShearer',view)}/>
     </>}
     {activePanel==='transform'&&<>
      <TransformControls representatives={transformRepresentatives} onRepresentative={previewRepresentative} A={A} setA={setA} t={t} setT={setT} frameSpeed={frameSpeed} setFrameSpeed={setFrameSpeed} timeScale={timeScale} setTimeScale={setTimeScale}
       preview={preview} canNormalize={Boolean(chart)} onNormalize={normalizeLinearPart} onApply={apply} onReset={resetTransform} error={error}
       carryStates={carryStates} setCarryStates={setCarryStates} riemannStates={riemannStates}/>
     </>}
    </WorkspacePanelBody>
   </WorkspaceDrawer>}
   <AnalysisColumnContext.Provider value={analysisColumn}>
   <main className="parametersMain parametersMain--map" aria-label="Análise dos parâmetros" data-analysis={showAnalysis?undefined:'hidden'}
    style={analysisWidth?{'--parameters-analysis-width':analysisWidth+'px'}:undefined}>
    {/* Every section: its plot or comparison in the centre, its analyses beside it. */}
    {formKind?<>
     <CoincidenceFormStage kind={formKind} p={p} draft={formDraft} view={views[activePanel]} onView={view=>setView(activePanel,view)} onPick={values=>{editForm(values);setSidebarOpen(true)}}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><CoincidenceFormAnalysis kind={formKind} p={p} onApply={rep=>applyRepresentative(rep,`Forma ${{elliptic:'elíptica',hyperbolic:'hiperbólica',parabolic:'parabólica'}[formKind]} · representante`)} onPreview={previewRepresentative} onSelectKind={kind=>setActivePanel(formPanelOf[kind])} onOpenUmbilic={()=>setActivePanel('schaefferShearer')}/></div></aside>
    </>:activePanel==='palmeiras'?<>
     <PalmeirasStage p={p} draft={palmeirasDraft} view={views.palmeiras} onView={view=>setView('palmeiras',view)} onPick={values=>{editPalmeiras(values);setSidebarOpen(true)}}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><PalmeirasAnalysis p={p}/></div></aside>
    </>:schaefferShearer?<>
     <SchaefferShearerStage p={p} diagnosis={umbilic} selection={ss} view={views.schaefferShearer} onView={view=>setView('schaefferShearer',view)}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><SchaefferShearerAnalysis selection={ss} diagnosis={umbilic}/></div></aside>
    </>:activePanel==='transform'?<>
     <TransformStage p={p} preview={preview}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><TransformAnalysis p={p} A={A} t={t} preview={preview} states={carryStates&&hasRiemannStates(riemannStates)?riemannStates:null}/></div></aside>
    </>:<>
    {/* The map is the fixed plot, as in Estados and Variedade: a docked toolbar above,
        the analyses beside it. */}
    <section className="parametersStage" aria-label="Mapa de parâmetros">
     <ParameterMapToolbar label="mapa de parâmetros" disabled={!mapFlux} onZoom={zoomMap} onCenter={()=>{setView(mapId,null);setInspectedCell(null)}}
      onSuggest={suggestSlice}
      tools={<div className="workspaceToolbarGroup" role="group" aria-label="Forma do mapa">
        <button type="button" disabled={!mapFlux} title={fluxDisk?'Voltar à janela retangular':'Compactificar o corte num disco: o bordo é o infinito'}
          aria-label="Corte compactificado no disco" aria-pressed={fluxDisk} className={fluxDisk?'active':''}
          onClick={()=>{setFluxDisk(value=>!value);setInspectedCell(null)}}><TablerNavIcon name="disk"/></button></div>}
      suggestTitle={conicTarget==='all'?'Escolher o par de coeficientes cujo corte mostra mais tipos de cônica nesta janela':`Escolher o par de coeficientes cujo corte mostra melhor: ${categoryLabels[conicTarget]}`}
      title={<>Fluxo · corte <MathLabel>{String.raw`${coefficientLatex(axes[0])} \times ${coefficientLatex(axes[1])}`}</MathLabel></>}/>
     {!mapFlux?<section className="parametersPanel" role="status"><h2>Mapa normalizado indisponível</h2><p>O centro desta carta não pode ser calculado para o fluxo atual.</p></section>:<div className="parametersStageBody">
      <div className="parametersSectionHeading"><h2>Explore a geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel></h2></div>
      <MapSummary>Fluxo atual · <MathLabel>{String.raw`${coefficientLatex(axes[0])}=${Number(currentX.toPrecision(4))}, ${coefficientLatex(axes[1])}=${Number(currentY.toPrecision(4))}`}</MathLabel> · {conic.type}</MapSummary>
      {sliceMessage&&<p className="parametersSliceMessage" role="status">{sliceMessage}</p>}
      {conicTarget!=='all'&&mapFlux&&<p className="parametersTargetStatus" role="status">{conicTarget==='parabólico'
        ?(shownCurve?.identical?<MathText>{'δ = 0 em todo este corte: os seis coeficientes quadráticos não variam nele. Escolha um corte com coeficiente quadrático.'}</MathText>
          :shownCurve?.segments.length?<>Parábolas ficam só sobre a curva <MathLabel>{String.raw`\delta=0`}</MathLabel>, onde <MathLabel>{String.raw`\delta=B^2-4AC`}</MathLabel>. Clique perto dela para inspecionar um ponto exato.</>
          :<>A curva <MathLabel>{String.raw`\delta=0`}</MathLabel> não cruza esta janela. Use Sugerir corte ou amplie o raio.</>)
        :targetShare>0?`${categoryLabels[conicTarget]}: ${Math.round(targetShare*100)}% da janela; o resto está apagado. Clique de novo na legenda para mostrar tudo.`
        :'Nenhuma célula desta janela tem esse tipo. Use Sugerir corte ou amplie o raio.'}</p>}
      {/* The legend is the filter: a category clicked is highlighted, the others dimmed. */}
      <div className="parameterDiagramLegend parameterDiagramLegend--toggles" role="group" aria-label="Destacar um tipo de Δ = 0">{Object.entries(colors).map(([key,color])=><button type="button" key={key}
        aria-pressed={conicTarget===key} title={conicTarget===key?'Mostrar todos os tipos':`Destacar: ${categoryLabels[key]}`}
        className={[mapHover?.category===key&&'isHighlighted',conicTarget!=='all'&&conicTarget!==key&&'isDimmed'].filter(Boolean).join(' ')||undefined}
        onClick={()=>{setConicTarget(conicTarget===key?'all':key);setSliceMessage('');setInspectedCell(null)}}><i style={{background:color}}/>{categoryLabels[key]}</button>)}</div>
      <div className="parameterDiagramFrame" ref={setFluxFrame}>
      <svg ref={setMapElement} className={`parameterDiagram parameterPlot ${mapDragging?'is-dragging':''}`} style={{width:fluxPlot.width,height:fluxPlot.height}} tabIndex={0} aria-describedby="parameter-map-help" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Escape" onPointerDown={startMapGesture} onPointerMove={dragMap} onPointerUp={endMapGesture} onPointerCancel={endMapGesture} onLostPointerCapture={endMapGesture} onPointerLeave={leaveMap} onKeyDown={mapKey} onDoubleClick={centerMapAtPointer} viewBox={`0 0 ${fluxPlot.width} ${fluxPlot.height}`} role="img" aria-label={`Diagrama de classificação de Δ=0 nos parâmetros ${axes[0]} e ${axes[1]}`}>
      <g transform={`translate(${PLOT_MARGIN.left} ${PLOT_MARGIN.top})`}>
        {diskMap&&<clipPath id="parametersFluxDiskClip"><circle cx={pw/2} cy={ph/2} r={pw/2}/></clipPath>}
        {mapImage&&<image href={mapImage} width={pw} height={ph} preserveAspectRatio="none" clipPath={diskMap?'url(#parametersFluxDiskClip)':undefined}/>}
        {diskMap?<FluxDiskAxes chart={diskMap} size={pw} center={center} span={span} xLabel={coefficientLatex(axes[0])} yLabel={coefficientLatex(axes[1])}/>
          :<PlotAxes width={pw} height={ph} x={[xMin,xMax]} y={[yMin,yMax]} xLabel={coefficientLatex(axes[0])} yLabel={coefficientLatex(axes[1])}/>}
        {shownCurve?.segments.length>0&&<g className="parameterParabolaCurve" pointerEvents="none" fill="none" strokeLinecap="round">
          <path d={shownCurve.segments.map(([a,b])=>`M${(a[0]*pw).toFixed(1)} ${(a[1]*ph).toFixed(1)}L${(b[0]*pw).toFixed(1)} ${(b[1]*ph).toFixed(1)}`).join('')} stroke="#14252b" strokeWidth="5"/>
          <path d={shownCurve.segments.map(([a,b])=>`M${(a[0]*pw).toFixed(1)} ${(a[1]*ph).toFixed(1)}L${(b[0]*pw).toFixed(1)} ${(b[1]*ph).toFixed(1)}`).join('')} stroke={colors.parabólico} strokeWidth="2.5"/>
        </g>}
        {inspectedCell?.exact&&<g pointerEvents="none" transform={`translate(${inspectedCell.exact[0]*pw} ${inspectedCell.exact[1]*ph})`}><rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#14252b" strokeWidth="5"/><rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#fff" strokeWidth="2"/></g>}
        {inspectedCell&&!inspectedCell.exact&&<g pointerEvents="none"><rect x={inspectedCell.i*pw/41-1} y={inspectedCell.j*ph/41-1} width={pw/41+2} height={ph/41+2} fill="none" stroke="#14252b" strokeWidth="5"/><rect x={inspectedCell.i*pw/41-1} y={inspectedCell.j*ph/41-1} width={pw/41+2} height={ph/41+2} fill="none" stroke="#fff" strokeWidth="2"/></g>}
        {pointInMap(currentX,currentY)&&<g transform={`translate(${positionOnMap(currentX,currentY).join(' ')})`} role="img" aria-label={`Fluxo atual: (${currentX}, ${currentY})`} pointerEvents="none">{currentMarkerShape}</g>}
      </g>
    </svg>
      <MapReadout hover={mapHover&&{...mapHover,
        tex:String.raw`${coefficientLatex(axes[0])}=${axisTick(mapHover.x,diskMap?span/50:(xMax-xMin)/100)},\ ${coefficientLatex(axes[1])}=${axisTick(mapHover.y,diskMap?span/50:(yMax-yMin)/100)}`,
        label:mapHover.type,color:colors[mapHover.category],rows:[['Δ = 0',categoryLabels[mapHover.category]]]}}/>
      </div>
      <div className="parametersPointLegend" aria-label="Identificação dos pontos"><span><i className="palmeirasAppliedKey"/>Fluxo atual</span><span><i className="parametersPointLegendInspected"/>Ponto inspecionado</span></div>
      <p className="parameterMapHint" id="parameter-map-help">{diskMap
        ?'O corte inteiro, com o infinito no bordo. Clique para inspecionar um ponto (aba Corte); arraste para mover o centro e use a rodinha para mudar a escala.'
        :'Dois coeficientes variam, os outros oito ficam fixos. Clique ou use as setas para inspecionar um ponto (aba Corte); o fluxo não muda.'}</p>
      <details className="workspaceSubsection parametersMapNotes"><summary>Como ler o mapa</summary><div className="workspaceSubsectionBody">
       <p>O corte é nos coeficientes brutos: a maioria das direções é removível por troca de variáveis. As direções essenciais estão nos mapas das seções <MathLabel>{String.raw`\Delta=0`}</MathLabel> (Elíptica, Hiperbólica, Parabólica).</p>
       <p>Teclado: setas inspecionam, Enter seleciona o centro, Shift + setas move o mapa, + e − ampliam e reduzem.</p>
       <small>As cores classificam a geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel>, não a hiperbolicidade de um estado. Imagem amostrada em <MathLabel>{String.raw`240\times240`}</MathLabel> pontos; o teclado inspeciona uma malha de <MathLabel>{String.raw`41\times41`}</MathLabel> células e o clique, o ponto exato. Fronteiras e degenerações podem ser mais finas que a malha; cores indicam tipos de cônicas, não uma classificação completa de bifurcações do fluxo.</small>
      </div></details>
     </div>}
    </section>
    <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises">
     <div className="parametersLevelSwitch" role="tablist" aria-label="Nível da análise">
      {[['flux','Fluxo','Classificação do fluxo atual'],['state','Estado','Hiperbolicidade em um estado (u,v)'],['slice','Corte','Ponto inspecionado no corte do mapa'],['compare','Comparar','Comparar um fluxo do histórico com o atual']].map(([id,label,title])=><button key={id} type="button" role="tab" title={title} aria-selected={analysisLevel===id} aria-pressed={analysisLevel===id} onClick={()=>setAnalysisLevel(id)}>{label}</button>)}
     </div>
     <div className="parametersAnalysisBody workspaceDrawerScroll">
      {analysisLevel==='flux'&&<>
       {/* What the map shows first (Δ = 0 here), then the flux up to a change of variables, its stratum and chains. */}
       <section className="parametersPanel parametersClassificationPanel"><div className="parametersSectionHeading"><span className="parametersEyebrow">Fluxo atual</span><h2>Geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel></h2></div><p className="parametersConicResult"><strong>{conic.type}</strong><span>{conic.realLocus}</span></p><small>Classificação numérica com tolerância relativa de <MathLabel>{String.raw`10^{-9}`}</MathLabel>.</small><details className="workspaceSubsection"><summary>Expressão e detalhes da cônica</summary><div className="workspaceSubsectionBody"><div className="parametersEquation"><MathBlock>{deltaLatex}</MathBlock></div><p>Posto da parte quadrática: {conic.rank}; discriminante da parte quadrática: {conic.quadraticDiscriminant.toPrecision(6)}.</p>{conic.center&&<p>Centro: ({conic.center.map(x=>Number.isFinite(x)?x.toPrecision(6):String(x)).join(', ')}).</p>}<small>Perto de degenerações, confira com álgebra exata.</small></div></details></section>
       <FluxInvariants p={p} onOpenForm={kind=>setActivePanel(formPanelOf[kind])} onOpenUmbilic={()=>setActivePanel('schaefferShearer')}/>
       <ParameterClassification classification={currentClassification}/>
       <FifteenChainDiagnostic p={p}/>
      <section className="parametersPanel"><span className="parametersEyebrow"><MathText>{'Fluxo atual · sinais de Δ em todo o plano'}</MathText></span><h2>Diagnóstico global</h2><div>
       <dl className="parametersDiagnosticList">
        <div><dt>Existe <MathLabel>{String.raw`\Delta>0`}</MathLabel>?</dt><dd>{truth(globalSigns.positive)}</dd></div>
        <div><dt>Existe <MathLabel>{String.raw`\Delta=0`}</MathLabel>?</dt><dd>{truth(globalSigns.zero)}</dd></div>
        <div><dt>Existe <MathLabel>{String.raw`\Delta<0`}</MathLabel>?</dt><dd>{truth(globalSigns.negative)}</dd></div>
        <div><dt>Hiperbólico em todo <MathLabel>{String.raw`\mathbb R^2`}</MathLabel>?</dt><dd>{truth(globalSigns.hyperbolicEverywhere)}</dd></div>
        <div><dt>Estritamente hiperbólico em todo <MathLabel>{String.raw`\mathbb R^2`}</MathLabel>?</dt><dd>{truth(globalSigns.strictlyHyperbolicEverywhere)}</dd></div>
       </dl>
       <details className="workspaceSubsection"><summary>Critério e evidência</summary><div className="workspaceSubsectionBody">
        <p>Análise algébrica dos sinais de <MathLabel>{String.raw`\Delta(u,v)`}</MathLabel>: {globalSigns.reason}.</p>
        <small>{globalSigns.evidence==='numerically-inconclusive'?'Inconclusivo perto de degenerações.':'Classificação algébrica com tolerância numérica; não é certificação simbólica.'}</small>
       </div></details>
      </div></section>
      </>}
      {analysisLevel==='state'&&<><section className="parametersPanel parametersStateProbe"><div className="parametersSectionHeading"><span className="parametersEyebrow">Estado <MathLabel>{String.raw`(u,v)`}</MathLabel> · fluxo atual</span><h2>Testar hiperbolicidade</h2></div><p>Escolha um estado para avaliar <MathLabel>{String.raw`\Delta`}</MathLabel>. Estas coordenadas não são os eixos do mapa de parâmetros.</p><div className="parametersMatrix">{sample.map((x,i)=><label key={i}><MathLabel>{i?'v':'u'}</MathLabel><NumberField aria-label={`Estado de teste ${i?'v':'u'}`} step="any" value={x} onValue={n=>setSample(old=>old.map((v,j)=>j===i?n:v))}/></label>)}</div><div className="parametersProbeResult"><span><MathLabel>{String.raw`\Delta(${sample.join(', ')}) = ${latexNumber(discriminant(sample,p),7)}`}</MathLabel></span><strong>{classifyState(sample,p)}</strong></div><details className="workspaceSubsection"><summary>Como interpretar <MathLabel>{String.raw`\Delta`}</MathLabel></summary><div className="workspaceSubsectionBody"><span><MathLabel>{String.raw`\Delta>0`}</MathLabel> · hiperbólico estrito</span><span><MathLabel>{String.raw`\Delta=0`}</MathLabel> · parabólico</span><span><MathLabel>{String.raw`\Delta<0`}</MathLabel> · elíptico</span><small>A classificação de um estado é diferente do tipo geométrico do conjunto <MathLabel>{String.raw`\Delta=0`}</MathLabel>.</small></div></details></section>
      <section className="parametersPanel"><span className="parametersEyebrow"><MathText>{'Estado (u,v) · espectro'}</MathText></span><h2>Diagnóstico local</h2><div>
       <dl className="parametersDiagnosticList">
        <div><dt>Estado <MathLabel>(u,v)</MathLabel></dt><dd>({sample.join(', ')})</dd></div>
        <div><dt>Regime espectral</dt><dd>{spectralLabel[localSpectral.regime]}</dd></div>
        <div><dt><MathLabel>{String.raw`\Delta(u,v)`}</MathLabel></dt><dd>{Number.isFinite(localSpectral.discriminant)?localSpectral.discriminant.toPrecision(7):'Não finito'}</dd></div>
        <div><dt>Limiar numérico</dt><dd>{localSpectral.threshold.toExponential(2)}</dd></div>
        <div><dt>Multiplicidade algébrica</dt><dd>{localSpectral.eigenvalueMultiplicity==='distinct'?'Autovalores distintos':localSpectral.eigenvalueMultiplicity==='double-computed'?'Duplo no cálculo numérico':'Inconclusiva'}</dd></div>
        <div><dt>Multiplicidade geométrica</dt><dd>{localSpectral.geometricMultiplicity??'Inconclusiva'}</dd></div>
       </dl>
       <details className="workspaceSubsection"><summary>Critério e evidência</summary><div className="workspaceSubsectionBody">
        <small>{localSpectral.evidence==='floating-point-equality'?'Igualdade em ponto flutuante; não é prova simbólica.':'Diagnóstico numérico com tolerância.'} A proximidade de <MathLabel>{String.raw`\Delta=0`}</MathLabel> não certifica coincidência. Edite o estado na área de análise.</small>
       </div></details>
      </div></section>
      </>}
      {analysisLevel==='compare'&&<FluxComparison history={history} p={p} compareId={compareId} onCompare={setCompareId}/>}
      {analysisLevel==='slice'&&<>
       <section className="parametersPanel parametersInspectionPanel" aria-live="polite"><div className="parametersInspectionHeading"><h2>Ponto inspecionado no mapa</h2></div>{!inspectedFlux?<p className="parametersInspectionHint">Selecione uma célula para ver os valores e a classificação antes de aplicá-los.</p>:<><div className="parametersInspectionValues"><div><small><MathLabel>{coefficientLatex(axes[0])}</MathLabel> · horizontal</small><strong>{inspectedCell.x.toPrecision(7)}</strong></div><div><small><MathLabel>{coefficientLatex(axes[1])}</MathLabel> · vertical</small><strong>{inspectedCell.y.toPrecision(7)}</strong></div></div><div className="parametersInspectionSummary"><div><span>Lugar <MathLabel>{String.raw`\Delta(u,v)=0`}</MathLabel></span><strong>{inspectedConic.type} — {inspectedConic.realLocus}</strong></div><div><span>Posto quadrático</span><strong>{inspectedConic.rank}</strong></div><div><span><MathLabel>{String.raw`\Delta(${inspectedState.join(', ')})`}</MathLabel></span><strong>{Number.isFinite(inspectedDelta)?inspectedDelta.toPrecision(7):String(inspectedDelta)}</strong></div><div><span>Classificação local</span><strong>{classifyState(inspectedState,inspectedFlux)}</strong></div></div><div className="parametersInspectionActions"><button className="parametersInspectionApply gwmlPrimaryAction" type="button" onClick={applyInspectedCell}>Aplicar parâmetros inspecionados</button><button type="button" onClick={()=>setInspectedCell(null)}>Limpar seleção</button></div><small>Os outros oito coeficientes não mudam. Esta inspeção não certifica bifurcações dinâmicas.</small></>}</section>
       {inspectedClassification&&<details className="parametersInspectedClassification"><summary>Estrato e direções do ponto inspecionado</summary><ParameterClassification classification={inspectedClassification} context="Ponto inspecionado"/></details>}
      </>}
     </div>
    </aside>
    </>}
    {showAnalysis&&<AnalysisResizeHandle width={analysisWidth} onWidthChange={setAnalysisWidth}/>}
   </main>
   </AnalysisColumnContext.Provider>
  </div>
 </div>
}
