import {useEffect,useMemo,useRef,useState} from 'react'
import CoincidenceFormAnalysis,{CoincidenceFormEditor,CoincidenceFormStage} from './CoincidenceNormalForm.jsx'
import {MapRegionControls,ParameterMapToolbar} from './ParameterMapControls.jsx'
import {ReferenceAnalysis,ReferenceStage,TransformAnalysis,TransformStage} from './ParametersComparison.jsx'
import {coefficientKeys,transformQuadraticFlux,discriminantPolynomial,classifyState,classifyStateDetailed} from '../math/flux/affineClassification.js'
import {discriminant} from '../math/characteristic/spectrum.js'
import WorkspaceRail from './WorkspaceRail.jsx'
import WorkspaceDrawer from './WorkspaceDrawer.jsx'
import WorkspacePanelBody from './WorkspacePanelBody.jsx'
import { MathLabel, MathBlock } from './math/MathLabel.jsx'
import {polynomialRow} from './math/formatPolynomial.js'
import {classifyConic,classifyQuadraticSigns} from '../math/flux/conicClassification.js'
import ParameterClassification from './ParameterClassification.jsx'
import FifteenChainDiagnostic from './FifteenChainDiagnostic.jsx'
import {parameterClassification} from '../math/flux/parameterClassification.js'
import {conicTargets,matchesConicTarget,parabolaCurve,sampleParameterDiagram,snapToParabola,suggestInformativeSlice} from '../math/flux/parameterDiagram.js'
import {normalizeQuadraticLinearPart,applyNormalizedFluxParameters,normalizedQuadraticKeys,reconstructNormalizedFlux} from '../math/flux/linearNormalization.js'
import {normalizeSchaefferShearer,schaefferShearerFlux,schaefferShearerRegion} from '../math/flux/schaefferShearerNormalization.js'
import SchaefferShearerAnalysis,{SchaefferShearerControls,SchaefferShearerMapControls,SchaefferShearerPreviewControls,SchaefferShearerStage,useSchaefferShearerSelection} from './SchaefferShearerParameters.jsx'
import PalmeirasAnalysis,{PalmeirasEditor,PalmeirasMapControls,PalmeirasStage} from './PalmeirasParameters.jsx'
import {defaultCoefficients} from '../math/flux/quadraticFlux.js'
import {parameterExamples,parameterFilterOptions,filterParameterExamples,diagnoseParameterExample} from '../math/flux/parameterExamples.js'

const coefficientText = key => String(key).replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)])
const coefficientLatex = (key) => key==='ρ' ? String.raw`\rho` : String(key).replace(/^([ab])(\d)(\d)$/, (_, letter, i, j) => `${letter}_{${i}${j}}`)
const normalizedAxes=['b20','b10']
/** Rail entries: the id is the panel it opens; icon picks the rail glyph. */
const parameterPanels=new Set(['flux','reference','transform','normalization','formElliptic','formHyperbolic','formParabolic','palmeiras','schaefferShearer'])
const formPanels={formElliptic:'elliptic',formHyperbolic:'hyperbolic',formParabolic:'parabolic'}
const formPanelOf=Object.fromEntries(Object.entries(formPanels).map(([panel,kind])=>[kind,panel]))

const canonicalCoefficientLabels={
 a20:'a=2a_{20}',a11:'b=a_{11}',a02:String.raw`a_{02}=\tfrac12`,
 b20:'b=2b_{20}',b11:'b_{11}=1',b02:'b_{02}=0',
 a10:'a_{10}=0',a01:'a_{01}=0',b10:'b_{10}=0',b01:'b_{01}=0',
}
const linearCoefficientKeys=coefficientKeys.filter(key=>!normalizedQuadraticKeys.includes(key))
const canonicalFixedCoefficients={a02:.5,b11:1,b02:0,a10:0,a01:0,b10:0,b01:0}
const canonicalEditableFields={a20:'a',a11:'b'}

function CoefficientInputs({coefficients,label,keys,labels,canonicalEdit,fixedKeys=[]}){
 return <div className="parametersCoefficients">
  {keys.map(key=>{
   const parameter=canonicalEditableFields[key]
   const props=canonicalEdit
    ? parameter
     ? {value:canonicalEdit.values[parameter],onChange:event=>canonicalEdit.update(parameter,event.target.value)}
     : {value:key==='b20'?canonicalEdit.values.b===''?'':Number(canonicalEdit.values.b)/2:coefficients[key],disabled:true}
    : {defaultValue:coefficients[key],disabled:fixedKeys.includes(key)}
   const fieldLabel=canonicalEdit&&parameter?`Parâmetro canônico ${parameter}`:`${label} ${key}`
   return <label className="sceneNumericRow" key={key}>
    <MathLabel>{labels?.[key]??coefficientLatex(key)}</MathLabel>
    <input aria-label={fieldLabel} name={key} type="number" step="any" required {...props}/>
   </label>
  })}
 </div>
}

function readCoefficients(fields,keys){
 return Object.fromEntries(keys.map(key=>[key,Number(fields.get(key))]))
}

function NormalizedFluxFormulas({chart}){
 const q=chart.coefficients
 const first=[[q.a20,'u^2'],[q.a11,'uv'],[q.a02,'v^2']]
 const second=[[q.b20,'u^2'],[q.b11,'uv'],[q.b02,'v^2'],[chart.c,'u']]
 const numeric=String.raw`\widetilde F(u,v)=\begin{pmatrix}
  ${polynomialRow(first)}\\
  ${polynomialRow(second)}
 \end{pmatrix}`
 return <div className="normalizedFluxFormulas">
  <div>
   <h3>Fluxo no referencial móvel · 7 parâmetros</h3>
   <MathBlock>{String.raw`\widetilde F(u,v)=\begin{pmatrix}
    a_{20}u^2+a_{11}uv+a_{02}v^2\\
    b_{20}u^2+b_{11}uv+b_{02}v^2+\rho u
   \end{pmatrix}`}</MathBlock>
   <h4>Valores do fluxo atual</h4>
   <MathBlock>{numeric}</MathBlock>
  </div>
 </div>
}

function SourceFluxEditor({coefficients,onApply}){
 const fixedEntries=Object.entries(canonicalFixedCoefficients)
 const fixedKeys=fixedEntries.filter(([key,value])=>coefficients[key]===value).map(([key])=>key)
 const canonical=coefficients.a11===2*coefficients.b20&&fixedKeys.length===fixedEntries.length
 const [values,setValues]=useState(()=>({a:String(2*coefficients.a20),b:String(coefficients.a11)}))
 const canonicalEdit=canonical?{values,update:(key,value)=>setValues(previous=>({...previous,[key]:value}))}:null
 const a=Number(values.a), b=Number(values.b)
 const valid=[values.a,values.b].every(value=>value!==''&&Number.isFinite(Number(value)))
 const excluded=canonical&&valid&&schaefferShearerRegion(a,b)==='umbilic'
 const apply=event=>{
  event.preventDefault()
  if(canonical&&(!valid||excluded))return
  const next=canonical?schaefferShearerFlux(a,b):
   readCoefficients(new FormData(event.currentTarget),coefficientKeys.filter(key=>!fixedKeys.includes(key)))
  if(Object.values(next).every(Number.isFinite))onApply(previous=>({...previous,...next}))
 }
 return <details className="workspaceDisclosure" open>
  <summary>Fluxo de origem</summary>
  <div className="statePanelSectionBody">
   <p>{canonical?'Na forma canônica, a e b são os parâmetros editáveis.':'Edite o fluxo de origem. As igualdades nos rótulos descrevem a forma canônica.'}</p>
   <form onSubmit={apply}>
    <fieldset className="workspaceControlGroup">
     <legend>Coeficientes quadráticos</legend>
     <CoefficientInputs coefficients={coefficients} label="Coeficiente de origem" keys={normalizedQuadraticKeys} labels={canonicalCoefficientLabels} canonicalEdit={canonicalEdit} fixedKeys={fixedKeys}/>
    </fieldset>
    <fieldset className="workspaceControlGroup">
     <legend>Coeficientes lineares</legend>
     <CoefficientInputs coefficients={coefficients} label="Coeficiente de origem" keys={linearCoefficientKeys} labels={canonicalCoefficientLabels} canonicalEdit={canonicalEdit} fixedKeys={fixedKeys}/>
    </fieldset>
    {excluded&&<p role="status">A curva V tem coincidência em uma reta. A aplicação exige um umbílico isolado.</p>}
    <button type="submit" className="parametersPrimaryAction gwmlPrimaryAction" disabled={canonical&&(!valid||excluded)}>Aplicar coeficientes de origem</button>
   </form>
   <small>Ao aplicar, o teste de umbílico e o ponto do fluxo atual são recalculados.</small>
  </div>
 </details>
}

function NormalizedFluxEditor({chart,onApply}){
 const [error,setError]=useState('')
 const apply=event=>{
  event.preventDefault()
  const fields=new FormData(event.currentTarget)
  const coefficients=readCoefficients(fields,normalizedQuadraticKeys)
  const next=reconstructNormalizedFlux(chart.center,coefficients,Number(fields.get('c')),chart.speed)
  if(!next){
   setError('Esses valores tornam a normalização singular ou mal condicionada.')
   return
  }
  onApply(next)
 }
 return <form onSubmit={apply} onChange={()=>setError('')}>
  <fieldset className="workspaceControlGroup">
   <legend>Coeficientes quadráticos</legend>
   <CoefficientInputs coefficients={chart.coefficients} label="Coeficiente normalizado" keys={normalizedQuadraticKeys}/>
  </fieldset>
  <fieldset className="workspaceControlGroup">
   <legend>Coeficientes lineares</legend>
   <div className="parametersCoefficients">
    {linearCoefficientKeys.map(key=>key==='b10'
     ?<label className="sceneNumericRow" key={key}>
       <MathLabel>{String.raw`\rho=b_{10}`}</MathLabel>
       <input aria-label="Coeficiente linear ρ" name="c" type="number" step="any" required defaultValue={chart.c}/>
      </label>
     :<label className="sceneNumericRow" key={key}>
       <MathLabel>{`${coefficientLatex(key)}=0`}</MathLabel>
       <input aria-label={`Coeficiente fixo ${key}`} type="number" value={chart.coefficients[key]} disabled/>
      </label>)}
   </div>
  </fieldset>
  <button type="submit" className="parametersPrimaryAction gwmlPrimaryAction">Aplicar fluxo normalizado</button>
  {error&&<p role="alert">{error}</p>}
 </form>
}

function DiagramAxisSelector({label,value,otherAxis,onSelect}){
 const selector=useRef(null)
 const trigger=useRef(null)
 const close=()=>{
  selector.current.open=false
  trigger.current.focus()
 }
 return <details ref={selector} name="parameter-diagram-axis" className="workspaceSubsection"
  onKeyDown={event=>{if(event.key==='Escape'&&selector.current.open){event.stopPropagation();close()}}}>
  <summary ref={trigger}>{label} · <MathLabel>{coefficientLatex(value)}</MathLabel></summary>
  <div className="workspaceSubsectionBody parameterAxisOptions" role="group" aria-label={label}>
   {coefficientKeys.filter(key=>key!==otherAxis).map(key=><button key={key} type="button"
    aria-label={`Coeficiente ${key}`} aria-pressed={key===value} onClick={()=>{if(key!==value)onSelect(key);close()}}>
    <MathLabel>{coefficientLatex(key)}</MathLabel>
   </button>)}
  </div>
 </details>
}

export default function ParametersWorkspace({p,setP}){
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
 const [sample,setSample]=useState([0,0])
 const [error,setError]=useState('')
 const [original,setOriginal]=useState(null)
 const [referenceMessage,setReferenceMessage]=useState('')
 const saveReference=()=>{setOriginal({...p});setReferenceMessage('Fluxo atual guardado como referência nesta sessão.')}
 const restoreReference=()=>{if(original){setP({...original});setReferenceMessage('Fluxo de referência restaurado.')}}
 // Open on the slice around the current flux that shows the most conic types.
 const [generalAxes,setAxes]=useState(()=>suggestInformativeSlice(p,coefficientKeys)?.axes??['a20','b20'])
 // Analysis level: the current flux, one state (u,v), or the inspected slice point.
 const [analysisLevel,setAnalysisLevel]=useState('flux')
 const [sliceMessage,setSliceMessage]=useState('')
 // Restrict the map to one type of Δ=0: other cells are dimmed, and the parabola,
 // which has codimension one, is drawn as the curve δ=0 of the slice.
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
 const normalized=activePanel==='normalization'
 const mapId=normalized?'normalization':'flux'
 const span=views[mapId]?.span?.[0]??(normalized?3:2)
 const diagramCenter=views[mapId]?.center??null
 const setSpan=value=>setViews(previous=>({...previous,[mapId]:{center:previous[mapId]?.center??null,span:[value,value]}}))
 const setDiagramCenter=value=>setViews(previous=>({...previous,[mapId]:{span:previous[mapId]?.span??[span,span],center:value}}))
 const schaefferShearer=activePanel==='schaefferShearer'
 const umbilic=useMemo(()=>schaefferShearer?normalizeSchaefferShearer(p):null,[p,schaefferShearer])
 const chart=useMemo(()=>normalizeQuadraticLinearPart(p),[p])
 const mapFlux=normalized?chart?.coefficients:p
 const axes=normalized?normalizedAxes:generalAxes
 const mapAxis=key=>normalized&&key==='b10'?'ρ':key
 const hasPresetSlice=normalized&&mapFlux&&['a20','a11','a02','b11','b02'].every(key=>mapFlux[key]===defaultCoefficients[key])
 const currentX=mapFlux?.[axes[0]]??0,currentY=mapFlux?.[axes[1]]??0
 const colors={compacto:'#56b68c',vazio:'#7d8796',hiperbólico:'#e8aa62',parabólico:'#77b9e9',retas:'#c79adf',degenerado:'#e17d88'}
 const categoryLabels={compacto:'Elipse / ponto',vazio:'Sem pontos reais',hiperbólico:'Hipérbole / retas concorrentes',parabólico:'Parábola',retas:'Retas paralelas / reta',degenerado:'Outras degenerações'}
 const center=diagramCenter??(hasPresetSlice&&currentX>=-1&&currentX<=5&&currentY>=-2&&currentY<=4?[2,1]:[currentX,currentY])
 const xMin=center[0]-span,xMax=center[0]+span,yMin=center[1]-span,yMax=center[1]+span
 const resolution=41
 const diagram=useMemo(()=>mapFlux?sampleParameterDiagram(mapFlux,axes[0],axes[1],xMin,xMax,yMin,yMax,resolution):[],[mapFlux,axes,xMin,xMax,yMin,yMax])
 const suggestSlice=()=>{
  const best=suggestInformativeSlice(p,coefficientKeys,span,17,conicTarget)
  const targetLabel=conicTargets.find(option=>option.id===conicTarget)?.label.toLowerCase()
  if(!best){setSliceMessage(`Nenhum corte desta janela contém ${targetLabel}; amplie o raio ou mude o fluxo.`);return}
  setAxes(best.axes);setDiagramCenter(null);setInspectedCell(null)
  const name=`Corte ${coefficientText(best.axes[0])} × ${coefficientText(best.axes[1])}`
  setSliceMessage(conicTarget==='all'
    ?(best.types>1?`${name}: ${best.types} tipos de cônica nesta janela.`:'Nenhum corte desta janela mostra mais de um tipo de cônica; amplie o raio.')
    :conicTarget==='parábola'?`${name}: a curva δ = 0 de parábolas cruza esta janela.`
    :`${name}: ${Math.round(best.share*100)}% da janela é ${targetLabel}.`)
 }
 const zoomMap=factor=>moveMap([...center],Math.max(1e-6,Math.min(1e12,span*factor)))
 const curve=useMemo(()=>mapFlux&&conicTarget==='parábola'?parabolaCurve(mapFlux,axes[0],axes[1],xMin,xMax,yMin,yMax):null,[mapFlux,axes,xMin,xMax,yMin,yMax,conicTarget])
 const targetShare=conicTarget==='all'||conicTarget==='parábola'||!diagram.length?null:diagram.filter(cell=>matchesConicTarget(cell.type,conicTarget)).length/diagram.length
 const selectAxis=(index,value)=>{setAxes(old=>old.map((v,i)=>i===index?value:v));setDiagramCenter(null);setInspectedCell(null)}
 const mapPoint=(svg,event)=>{
  const matrix=svg.getScreenCTM()
  if(!matrix)return null
  const q=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
  return {x:(q.x-50)/369,y:(q.y-16)/369}
 }
 const inPlot=q=>q&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1
 const inspectMapCell=(i,j,fraction)=>{
  // With the parabola filter a click lands on the exact curve δ=0 next to it.
  const snap=fraction&&curve?.segments.length?snapToParabola(mapFlux,axes[0],axes[1],[xMin,xMax,yMin,yMax],curve.segments,fraction):null
  if(snap){
   const si=Math.min(40,Math.floor(snap.fraction[0]*41)),sj=Math.min(40,Math.floor(snap.fraction[1]*41))
   setDiagramCenter([...center]);setInspectedCell({x:snap.x,y:snap.y,i:si,j:sj,exact:snap.fraction});setAnalysisLevel('slice');return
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
  mapGesture.current={id:event.pointerId,q,client:[event.clientX,event.clientY],center:[...center],span,moved:false}
  event.currentTarget.setPointerCapture(event.pointerId)
 }
 const dragMap=event=>{
  const g=mapGesture.current
  if(!g||g.id!==event.pointerId)return
  const q=mapPoint(event.currentTarget,event)
  if(!q)return
  if(!g.moved&&Math.hypot(event.clientX-g.client[0],event.clientY-g.client[1])<4)return
  g.moved=true;setMapDragging(true)
  moveMap([g.center[0]-(q.x-g.q.x)*2*g.span,g.center[1]+(q.y-g.q.y)*2*g.span],g.span)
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
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?369:1)
    const nextSpan=Math.max(1e-6,Math.min(1e12,span*Math.exp(Math.max(-1.4,Math.min(1.4,delta*.0015)))))
    const nextCenter=[xMin+2*span*q.x-nextSpan*(2*q.x-1),yMax-2*span*q.y-nextSpan*(1-2*q.y)]
    if(nextCenter.every(Number.isFinite)&&nextCenter.every(c=>c-nextSpan<c+nextSpan)){
      setViews(previous=>({...previous,[mapId]:{center:nextCenter,span:[nextSpan,nextSpan]}}));setInspectedCell(null)
    }
  }
  svg.addEventListener('wheel',wheel,{passive:false})
  return ()=>svg.removeEventListener('wheel',wheel)
 },[span,xMin,yMax,mapId,mapElement])
 const centerMapAtPointer=event=>{
  const q=mapPoint(event.currentTarget,event)
  if(!inPlot(q))return
  event.preventDefault()
  moveMap([xMin+2*span*q.x,yMax-2*span*q.y])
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

 const applyInspectedCell=()=>{if(!inspectedCell)return;setP(old=>normalized
  ?applyNormalizedFluxParameters(old,inspectedCell.x,inspectedCell.y)
  :({...old,[axes[0]]:inspectedCell.x,[axes[1]]:inspectedCell.y}))}
 const inspectedFlux=useMemo(()=>inspectedCell&&mapFlux?{...mapFlux,[axes[0]]:inspectedCell.x,[axes[1]]:inspectedCell.y}:null,[mapFlux,axes,inspectedCell])
 const currentClassification=useMemo(()=>parameterClassification(p),[p])
 const inspectedClassification=useMemo(()=>inspectedFlux?parameterClassification(inspectedFlux):null,[inspectedFlux])
 const inspectedConic=useMemo(()=>inspectedFlux?classifyConic(discriminantPolynomial(inspectedFlux)):null,[inspectedFlux])
 const inspectedState=normalized&&chart?sample.map((value,index)=>value-chart.center[index]):sample
 const inspectedDelta=inspectedFlux?discriminant(inspectedState,inspectedFlux):null
 const polynomial=useMemo(()=>discriminantPolynomial(p),[p])
 const preview=useMemo(()=>{try{return transformQuadraticFlux(p,A,t)}catch{return null}},[p,A,t])
 const setMatrix=(i,j,v)=>setA(old=>old.map((r,k)=>k===i?r.map((x,l)=>l===j?v:x):r))
 const apply=()=>{try{const next=transformQuadraticFlux(p,A,t);setOriginal(old=>old??{...p});setP(next.coefficients);setA([[1,0],[0,1]]);setT([0,0]);setError('Transformação aplicada; termo constante removido (não afeta a lei de conservação).')}catch(e){setError(e.message)}}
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
 const applyExample=()=>{if(!selectedExample||!selectedExampleDiagnosis?.verified)return;setOriginal(old=>old??{...p});setP({...selectedExample.coefficients});setExampleMessage(`Exemplo aplicado: ${selectedExample.label}. Os dez coeficientes foram substituídos após confirmação.`);setSelectedExampleId('')}

 const spectralLabel={'strictly-hyperbolic':'Hiperbólico estrito',elliptic:'Elíptico','coincidence-near':'Próximo da coincidência'}
 const selectPanel=id=>{
  if(!parameterPanels.has(id))return
  const next=id
  if((next==='normalization')!==normalized)setInspectedCell(null)
  setActivePanel(next);setSidebarOpen(true)
 }
 const positionOnMap=(x,y)=>[(x-xMin)/(xMax-xMin)*369,(yMax-y)/(yMax-yMin)*369]
 const pointInMap=(x,y)=>x>=xMin&&x<=xMax&&y>=yMin&&y<=yMax
 const inspectHomogeneousFlux=()=>{
  const x=inspectedCell?.x??currentX
  const [px,py]=positionOnMap(x,0)
  setInspectedCell({x,y:0,i:Math.min(resolution-1,Math.floor(px*resolution/369)),j:Math.min(resolution-1,Math.floor(py*resolution/369))});setAnalysisLevel('slice')
 }
 return <div className="parametersWorkspace parametersWorkspace--unified workspaceLayout workspaceLayout--parameters">
  <div className="parametersUnifiedLayout">
   <WorkspaceRail
    items={[
     {id:'flux',icon:'settings',label:'Fluxo',group:'Editar',description:'Editar os coeficientes e o mapa geral'},
     {id:'reference',icon:'reference',label:'Referência',group:'Editar',description:'Guardar, comparar e restaurar o fluxo'},
     {id:'transform',icon:'geometry',label:'Transformar',group:'Editar',description:'Preparar e aplicar uma transformação afim'},
     {id:'normalization',icon:'arcs',label:'Normalizar',group:'Editar',description:'Normalização da parte linear'},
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
      {['a','b'].map((prefix,i)=><details className="workspaceDisclosure" open key={prefix}><summary><span>Componente {i+1} · <MathLabel>{i===0?'f(u,v)':'g(u,v)'}</MathLabel></span></summary><div className="statePanelSectionBody"><div className="parametersCoefficients">{coefficientKeys.filter(k=>k.startsWith(prefix)).map(k=><label className="sceneNumericRow" key={k}><MathLabel>{coefficientLatex(k)}</MathLabel><input type="number" aria-label={`Coeficiente ${k}`} step="any" value={p[k]} onChange={e=>setP({...p,[k]:Number(e.target.value)})}/></label>)}</div></div></details>)}
      <details className="workspaceDisclosure">
       <summary>Expressões do fluxo</summary>
       <div className="statePanelSectionBody">
        <MathBlock>{String.raw`\begin{aligned}f(u,v)&=a_{20}u^2+a_{11}uv+a_{02}v^2\\&\quad+a_{10}u+a_{01}v\end{aligned}`}</MathBlock>
        <MathBlock>{String.raw`\begin{aligned}g(u,v)&=b_{20}u^2+b_{11}uv+b_{02}v^2\\&\quad+b_{10}u+b_{01}v\end{aligned}`}</MathBlock>
       </div>
      </details>
      <p className="parametersSidebarHint">Coeficientes compartilhados entre os ambientes.</p>
      <MapRegionControls linked center={center} span={[span,span]} onSpan={([value])=>{setSpan(value);setInspectedCell(null)}} onCenter={()=>{setView(mapId,null);setInspectedCell(null)}}
       axes={normalized?['b_{20}','\\rho']:undefined}
       axisControls={normalized?undefined:<>
        <DiagramAxisSelector label="Eixo horizontal" value={axes[0]} otherAxis={axes[1]} onSelect={key=>selectAxis(0,key)}/>
        <DiagramAxisSelector label="Eixo vertical" value={axes[1]} otherAxis={axes[0]} onSelect={key=>selectAxis(1,key)}/>
       </>}/>
      <details className="workspaceDisclosure"><summary>Exemplos classificados</summary><div className="statePanelSectionBody">
       <label>Geometria procurada<select aria-label="Filtrar exemplos por geometria" value={exampleFilter} onChange={e=>{setExampleFilter(e.target.value);setSelectedExampleId('');setExampleMessage('')}}>{parameterFilterOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
       <p className="parametersSidebarHint">{matchingExamples.length} exemplo(s) verificado(s) no catálogo finito. A ausência de exemplos não demonstra impossibilidade matemática.</p>
       <details className="workspaceSubsection"><summary>Lista de exemplos</summary><div className="workspaceSubsectionBody">
        {matchingExamples.length===0?<p>Nenhum exemplo verificado para este filtro. Nenhum fluxo será aplicado.</p>:matchingExamples.map(example=><button type="button" key={example.id} onClick={()=>{setSelectedExampleId(example.id);setExampleMessage('')}} aria-pressed={selectedExampleId===example.id}>{example.label}</button>)}
       </div></details>
       {selectedExample&&selectedExampleDiagnosis?.verified&&<div className="parametersExamplePreview">
        <strong>Prévia: {selectedExample.label}</strong>
        <p>{selectedExample.description}</p>
        <p>Geometria verificada: {selectedExampleDiagnosis.conic.type}. Evidência: classificação algébrica com tolerância numérica, não prova de completude.</p>
        <dl className="parametersDiagnosticList">{coefficientKeys.map(key=><div key={key}><dt><MathLabel>{coefficientLatex(key)}</MathLabel></dt><dd>{selectedExample.coefficients[key]}</dd></div>)}</dl>
        <p>Os dez coeficientes atuais serão substituídos. Esta prévia não altera o fluxo.</p>
        <button type="button" className="parametersPrimaryAction gwmlPrimaryAction" onClick={applyExample}>Confirmar e aplicar os dez coeficientes</button>
        <button type="button" onClick={()=>setSelectedExampleId('')}>Cancelar</button>
       </div>}
       {exampleMessage&&<p role="status">{exampleMessage}</p>}
      </div></details>
     </>}
     {formKind&&<CoincidenceFormEditor key={formKind} kind={formKind} p={p} draft={formDraft} onEdit={editForm} setP={setP} view={views[activePanel]} onView={view=>setView(activePanel,view)}/>}
     {activePanel==='palmeiras'&&<>
      <PalmeirasEditor p={p} draft={palmeirasDraft} onEdit={editPalmeiras} setP={setP}/>
      <PalmeirasMapControls p={p} view={views.palmeiras} onView={view=>setView('palmeiras',view)}/>
     </>}
     {schaefferShearer&&<>
      <SchaefferShearerControls diagnosis={umbilic}/>
      <SchaefferShearerPreviewControls diagnosis={umbilic} selection={ss} setP={setP}/>
      <SourceFluxEditor key={JSON.stringify(p)} coefficients={p} onApply={setP}/>
      <SchaefferShearerMapControls diagnosis={umbilic} selection={ss} view={views.schaefferShearer} onView={view=>setView('schaefferShearer',view)}/>
     </>}
     {normalized&&<details className="workspaceDisclosure" open><summary>Normalização da parte linear</summary>
      <div className="statePanelSectionBody">
       <p><MathLabel>{String.raw`f_v(U_0)=0,\quad f_u(U_0)=g_v(U_0)`}</MathLabel></p>
       {chart?<>
        <p><MathLabel>{String.raw`U_0=(${chart.center.map(value=>latexNumber(value)).join(', ')})`}</MathLabel></p>
        <NormalizedFluxEditor key={JSON.stringify(p)} chart={chart} onApply={next=>{setP(next);setInspectedCell(null)}}/>
        <dl className="parametersDiagnosticList" aria-label="Fluxo atual">
         <div><dt>Fluxo atual</dt><dd><MathLabel>{String.raw`\rho=g_u(U_0)=${latexNumber(chart.c,5)}`}</MathLabel></dd></div>
         {inspectedCell&&<div><dt>Prévia do mapa</dt><dd><MathLabel>{String.raw`\rho=${latexNumber(inspectedCell.y,5)}`}</MathLabel></dd></div>}
        </dl>
        <small>A prévia só altera o fluxo ao aplicar os parâmetros inspecionados.</small>
        <small>Ao escolher um ponto no mapa, os cinco coeficientes quadráticos fora dos eixos permanecem fixos.</small>
        <button type="button" disabled={!pointInMap(inspectedCell?.x??currentX,0)} onClick={inspectHomogeneousFlux}>Preparar prévia com <MathLabel>{String.raw`\rho=0`}</MathLabel></button>
       </>:<p>Esta carta está indisponível para o fluxo atual. As equações que definem o centro são singulares ou mal condicionadas.</p>}
      </div>
     </details>}
     {normalized&&chart&&<>
      <MapRegionControls linked center={center} span={[span,span]} onSpan={([value])=>{setSpan(value);setInspectedCell(null)}} onCenter={()=>{setView(mapId,null);setInspectedCell(null)}}
       axes={normalized?['b_{20}','\\rho']:undefined}
       axisControls={normalized?undefined:<>
        <DiagramAxisSelector label="Eixo horizontal" value={axes[0]} otherAxis={axes[1]} onSelect={key=>selectAxis(0,key)}/>
        <DiagramAxisSelector label="Eixo vertical" value={axes[1]} otherAxis={axes[0]} onSelect={key=>selectAxis(1,key)}/>
       </>}/>
     </>}
     {activePanel==='transform'&&<>
      <details className="workspaceDisclosure" open><summary>Transformação afim</summary><div className="statePanelSectionBody"><p><MathLabel>{String.raw`U=AV+U_0,\quad\det A\ne0`}</MathLabel></p><fieldset className="workspaceControlGroup"><legend>Matriz <MathLabel>A</MathLabel> · mudança de base</legend><div className="parametersMatrix">{A.map((row,i)=>row.map((x,j)=><label className="sceneNumericRow" key={`${i}${j}`}><MathLabel>{`A_{${i+1}${j+1}}`}</MathLabel><input aria-label={`Entrada A ${i+1}, ${j+1}`} type="number" step="any" value={x} onChange={e=>setMatrix(i,j,Number(e.target.value))}/></label>))}</div></fieldset><fieldset className="workspaceControlGroup"><legend>Vetor <MathLabel>{String.raw`U_0`}</MathLabel> · translação</legend><div className="parametersMatrix">{t.map((x,i)=><label className="sceneNumericRow" key={i}><MathLabel>{`(U_0)_{${i+1}}`}</MathLabel><input aria-label={`Componente ${i+1} da translação`} type="number" step="any" value={x} onChange={e=>setT(old=>old.map((v,j)=>i===j?Number(e.target.value):v))}/></label>)}</div></fieldset><p><MathLabel>{String.raw`\det A`}</MathLabel>: {preview?preview.determinant.toPrecision(6):'não invertível'}</p><p className="parametersSidebarHint">A comparação coeficiente por coeficiente aparece no centro antes de aplicar.</p><button className="parametersPrimaryAction gwmlPrimaryAction" disabled={!preview} onClick={apply}>Aplicar transformação</button><button onClick={()=>{setA([[1,0],[0,1]]);setT([0,0])}}>Identidade</button>{error&&<p role="status">{error}</p>}</div></details>
     </>}
     {activePanel==='reference'&&<>
      <details className="workspaceDisclosure" open><summary>Guardar e restaurar</summary><div className="statePanelSectionBody"><p>Guarde uma cópia antes de editar ou transformar. A referência fica disponível enquanto este ambiente permanecer aberto.</p><button type="button" className="parametersPrimaryAction gwmlPrimaryAction" onClick={saveReference}>{original?'Substituir pela configuração atual':'Definir fluxo atual como referência'}</button><button type="button" disabled={!original} onClick={restoreReference}>Restaurar fluxo de referência</button>{referenceMessage&&<p role="status">{referenceMessage}</p>}</div></details>
     </>}
    </WorkspacePanelBody>
   </WorkspaceDrawer>}
   <main className="parametersMain parametersMain--map" aria-label="Análise dos parâmetros">
    {/* Every section: its plot or comparison in the centre, its analyses beside it. */}
    {formKind?<>
     <CoincidenceFormStage kind={formKind} p={p} draft={formDraft} view={views[activePanel]} onView={view=>setView(activePanel,view)} filter={conicTarget} onFilter={setConicTarget} onPick={values=>{editForm(values);setSidebarOpen(true)}}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><CoincidenceFormAnalysis kind={formKind} p={p} setP={setP} onSelectKind={kind=>setActivePanel(formPanelOf[kind])}/></div></aside>
    </>:activePanel==='palmeiras'?<>
     <PalmeirasStage p={p} draft={palmeirasDraft} view={views.palmeiras} onView={view=>setView('palmeiras',view)} onPick={values=>{editPalmeiras(values);setSidebarOpen(true)}}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><PalmeirasAnalysis p={p}/></div></aside>
    </>:schaefferShearer?<>
     <SchaefferShearerStage diagnosis={umbilic} selection={ss} view={views.schaefferShearer} onView={view=>setView('schaefferShearer',view)}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><SchaefferShearerAnalysis selection={ss}/></div></aside>
    </>:activePanel==='reference'?<>
     <ReferenceStage reference={original} p={p}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><ReferenceAnalysis reference={original} p={p}/></div></aside>
    </>:activePanel==='transform'?<>
     <TransformStage p={p} preview={preview}/>
     <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises"><div className="parametersAnalysisBody workspaceDrawerScroll"><TransformAnalysis p={p} A={A} t={t} preview={preview}/></div></aside>
    </>:<>
    {/* The map is the fixed plot, as in Estados and Variedade: a docked toolbar above,
        the analyses beside it. */}
    <section className="parametersStage" aria-label="Mapa de parâmetros">
     <ParameterMapToolbar label="mapa de parâmetros" disabled={!mapFlux} onZoom={zoomMap} onCenter={()=>{setView(mapId,null);setInspectedCell(null)}}
      filter={conicTarget} onFilter={value=>{setConicTarget(value);setSliceMessage('');setInspectedCell(null)}}
      onSuggest={normalized?undefined:suggestSlice}
      suggestTitle={conicTarget==='all'?'Escolher o par de coeficientes cujo corte mostra mais tipos de cônica nesta janela':'Escolher o par de coeficientes cujo corte mostra melhor o tipo escolhido'}
      title={<>Corte <MathLabel>{String.raw`${coefficientLatex(mapAxis(axes[0]))} \times ${coefficientLatex(mapAxis(axes[1]))}`}</MathLabel></>}/>
     {!mapFlux?<section className="parametersPanel" role="status"><h2>Mapa normalizado indisponível</h2><p>O centro desta carta não pode ser calculado para o fluxo atual.</p></section>:<div className="parametersStageBody">
      <div className="parametersSectionHeading"><h2>Explore a geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel></h2></div>
      {normalized?<><NormalizedFluxFormulas chart={chart}/><output aria-label="Coordenadas no mapa normalizado"><MathLabel>{String.raw`(b_{20},\rho)=(${currentX},\ ${currentY})`}</MathLabel></output></>:null}
      {sliceMessage&&!normalized&&<p className="parametersSliceMessage" role="status">{sliceMessage}</p>}
      {conicTarget!=='all'&&mapFlux&&<p className="parametersTargetStatus" role="status">{conicTarget==='parábola'
        ?(curve?.identical?'δ = 0 em todo este corte: os seis coeficientes quadráticos não variam nele. Escolha um corte com coeficiente quadrático.'
          :curve?.segments.length?<>Parábolas ficam só sobre a curva <MathLabel>{String.raw`\delta=0`}</MathLabel>, onde <MathLabel>{String.raw`\delta=B^2-4AC`}</MathLabel>. Clique perto dela para inspecionar um ponto exato.</>
          :<>A curva <MathLabel>{String.raw`\delta=0`}</MathLabel> não cruza esta janela. Use Sugerir corte ou amplie o raio.</>)
        :targetShare>0?`${Math.round(targetShare*100)}% das células são ${conicTarget==='elipse'?'elipse real':'hipérbole ou retas concorrentes'}; as demais estão apagadas.`
        :'Nenhuma célula desta janela tem esse tipo. Use Sugerir corte ou amplie o raio.'}</p>}
      <div className="parametersMapLegends"><div className="parameterDiagramLegend">{Object.entries(colors).map(([key,color])=><span key={key}><i style={{background:color}}/>{categoryLabels[key]}</span>)}</div><div className="parametersPointLegend" aria-label="Identificação dos pontos"><span><i className="parametersPointLegendCurrent"/>Parâmetros atuais</span><span><i className="parametersPointLegendInspected"/>Ponto inspecionado</span></div></div>
      <svg ref={setMapElement} className={`parameterDiagram ${mapDragging?'is-dragging':''}`} tabIndex={0} aria-describedby="parameter-map-help" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Escape" onPointerDown={startMapGesture} onPointerMove={dragMap} onPointerUp={endMapGesture} onPointerCancel={endMapGesture} onLostPointerCapture={endMapGesture} onKeyDown={mapKey} onDoubleClick={centerMapAtPointer} viewBox="0 0 440 440" role="img" aria-label={`Diagrama de classificação de Δ=0 nos parâmetros ${mapAxis(axes[0])} e ${mapAxis(axes[1])}`}>
      <g transform="translate(50 16)">
        <g shapeRendering="crispEdges">{diagram.map(cell=><rect key={`${cell.i}-${cell.j}`} x={cell.i*9} y={cell.j*9} width="9" height="9" fill={colors[cell.category]} fillOpacity={conicTarget==='all'||matchesConicTarget(cell.type,conicTarget)?1:.16} stroke="none"><title>{`${coefficientText(mapAxis(axes[0]))}=${cell.x.toPrecision(4)}, ${coefficientText(mapAxis(axes[1]))}=${cell.y.toPrecision(4)}: ${cell.type}. Clique para inspecionar.`}</title></rect>)}</g>
        <g className="parameterMajorGrid" pointerEvents="none">{[.25,.5,.75].map(f=><g key={f}><path d={`M${369*f} 0V369`}/><path d={`M0 ${369*f}H369`}/></g>)}</g>
        <rect width="369" height="369" fill="none" stroke="#b5c9d5" strokeWidth="1" pointerEvents="none"/>
        {curve?.segments.length>0&&<g className="parameterParabolaCurve" pointerEvents="none" fill="none" strokeLinecap="round">
          <path d={curve.segments.map(([a,b])=>`M${(a[0]*369).toFixed(1)} ${(a[1]*369).toFixed(1)}L${(b[0]*369).toFixed(1)} ${(b[1]*369).toFixed(1)}`).join('')} stroke="#14252b" strokeWidth="5"/>
          <path d={curve.segments.map(([a,b])=>`M${(a[0]*369).toFixed(1)} ${(a[1]*369).toFixed(1)}L${(b[0]*369).toFixed(1)} ${(b[1]*369).toFixed(1)}`).join('')} stroke={colors.parabólico} strokeWidth="2.5"/>
        </g>}
        {inspectedCell?.exact&&<g pointerEvents="none" transform={`translate(${inspectedCell.exact[0]*369} ${inspectedCell.exact[1]*369})`}><rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#14252b" strokeWidth="5"/><rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#fff" strokeWidth="2"/></g>}
        {inspectedCell&&!inspectedCell.exact&&<g pointerEvents="none"><rect x={inspectedCell.i*9-1} y={inspectedCell.j*9-1} width="11" height="11" fill="none" stroke="#14252b" strokeWidth="5"/><rect x={inspectedCell.i*9-1} y={inspectedCell.j*9-1} width="11" height="11" fill="none" stroke="#fff" strokeWidth="2"/></g>}
        {normalized&&pointInMap(xMin,0)&&<g className="parameterNormalizedGuide" pointerEvents="none">
          <line x1="0" x2="369" y1={positionOnMap(xMin,0)[1]} y2={positionOnMap(xMin,0)[1]} strokeDasharray="4 4"/>
          <text x="6" y={positionOnMap(xMin,0)[1]-5}>ρ = 0</text>
        </g>}
        {hasPresetSlice&&[[0,'Preset padrão'],[4,'BT com polos reais']].filter(([x])=>pointInMap(x,1)).map(([x,label])=>
          <g key={label} transform={`translate(${positionOnMap(x,1).join(' ')})`} role="img" aria-label={`${label}: (${x}, 1)`} pointerEvents="none" className="parameterNormalizedReference">
            <path d="M0 -9L9 0L0 9L-9 0Z" fill="none"/>
            <text x={x===4?-13:13} y="-10" textAnchor={x===4?'end':'start'}>{label}</text>
          </g>)}
        {pointInMap(currentX,currentY)&&<g transform={`translate(${positionOnMap(currentX,currentY).join(' ')})`} role="img" aria-label={`Parâmetros atuais: (${currentX}, ${currentY})`} pointerEvents="none"><circle r="6" fill="none" stroke="#14252b" strokeWidth="5"/><circle r="6" fill="none" stroke="#fff" strokeWidth="2"/><circle r="1.5" fill="#fff"/></g>}
      </g>
      <g className="parameterAxisTicks" fill="currentColor" fontSize="10">{[0,.25,.5,.75,1].map(f=><g key={f}><path d={`M${50+369*f} 385v5M45 ${16+369*f}h5`} stroke="currentColor"/><text x={50+369*f} y="403" textAnchor="middle">{(xMin+(xMax-xMin)*f).toPrecision(3)}</text><text x="41" y={20+369*f} textAnchor="end">{(yMax-(yMax-yMin)*f).toPrecision(3)}</text></g>)}</g>
      <foreignObject x="194" y="411" width="80" height="28"><div className="parameterAxisLabel"><MathLabel>{coefficientLatex(mapAxis(axes[0]))}</MathLabel></div></foreignObject>
      <g transform="translate(12 200) rotate(-90)"><foreignObject x="-40" y="-14" width="80" height="28"><div className="parameterAxisLabel"><MathLabel>{coefficientLatex(mapAxis(axes[1]))}</MathLabel></div></foreignObject></g>
    </svg>
      
      <details className="workspaceSubsection parametersMapNotes"><summary>Como ler o mapa</summary><div className="workspaceSubsectionBody">
       {!normalized&&<p>Varie dois coeficientes mantendo os outros oito fixos. Clique em uma célula para inspecionar.</p>}
       <p className="parameterMapHint" id="parameter-map-help">Clique ou use as setas para inspecionar. Enter seleciona o centro. Shift + setas move o mapa. Use + e − para ampliar e reduzir.</p>
       <small>As cores classificam a geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel>, não a hiperbolicidade de um estado. Mapa amostrado em <MathLabel>{String.raw`41\times41`}</MathLabel> células. Fronteiras e degenerações podem ser mais finas que a malha; cores indicam tipos de cônicas, não uma classificação completa de bifurcações do fluxo.</small>
      </div></details>
     </div>}
    </section>
    <aside className="parametersAnalysis workspacePanelDrawer" aria-label="Análises">
     <div className="parametersLevelSwitch" role="tablist" aria-label="Nível da análise">
      {[['flux','Fluxo','Classificação do fluxo atual'],['state','Estado (u,v)','Hiperbolicidade em um estado'],['slice','Corte','Ponto inspecionado no corte do mapa']].map(([id,label,title])=><button key={id} type="button" role="tab" title={title} aria-selected={analysisLevel===id} aria-pressed={analysisLevel===id} onClick={()=>setAnalysisLevel(id)}>{label}</button>)}
     </div>
     <div className="parametersAnalysisBody workspaceDrawerScroll">
      {analysisLevel==='flux'&&<>
       <section className="parametersPanel parametersClassificationPanel"><div className="parametersSectionHeading"><span className="parametersEyebrow">Fluxo atual</span><h2>Geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel></h2></div><p className="parametersConicResult"><strong>{conic.type}</strong><span>{conic.realLocus}</span></p><small>Classificação numérica com tolerância relativa de <MathLabel>{String.raw`10^{-9}`}</MathLabel>.</small><details className="workspaceSubsection"><summary>Expressão e detalhes da cônica</summary><div className="workspaceSubsectionBody"><div className="parametersEquation"><MathBlock>{deltaLatex}</MathBlock></div><p>Posto da parte quadrática: {conic.rank}; discriminante da parte quadrática: {conic.quadraticDiscriminant.toPrecision(6)}.</p>{conic.center&&<p>Centro: ({conic.center.map(x=>Number.isFinite(x)?x.toPrecision(6):String(x)).join(', ')}).</p>}<small>Perto de degenerações, confira com álgebra exata.</small></div></details></section>
       <ParameterClassification classification={currentClassification}/>
       <FifteenChainDiagnostic p={p}/>
      <section className="parametersPanel"><span className="parametersEyebrow">Fluxo atual · sinais de Δ em todo o plano</span><h2>Diagnóstico global</h2><div>
       <dl className="parametersDiagnosticList">
        <div><dt>Geometria de <MathLabel>{String.raw`\Delta=0`}</MathLabel></dt><dd>{conic.type} — {conic.realLocus}</dd></div>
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
       {normalized&&chart&&<section className="parametersPanel">
     <details className="workspaceSubsection">
      <summary>Mudança de referencial</summary>
      <div className="workspaceSubsectionBody">
       <p>Velocidade de referência calculada <MathLabel>{`d=f_u(U_0)=g_v(U_0)=${latexNumber(chart.speed,7)}`}</MathLabel></p>
       <MathBlock>{String.raw`\begin{aligned}
        d&=2a_{20}u_0+a_{11}v_0+a_{10}\\
         &=b_{11}u_0+2b_{02}v_0+b_{01}
       \end{aligned}`}</MathBlock>
       <MathBlock>{String.raw`x'=x-dt`}</MathBlock>
       <MathBlock>{String.raw`\begin{aligned}
        \widetilde F(U)&=F(U_0+U)\\
          &\quad-F(U_0)-dU
       \end{aligned}`}</MathBlock>
      </div>
     </details>
    </section>}
      </>}
      {analysisLevel==='state'&&<><section className="parametersPanel parametersStateProbe"><div className="parametersSectionHeading"><span className="parametersEyebrow">Estado <MathLabel>{String.raw`(u,v)`}</MathLabel> · fluxo atual</span><h2>Testar hiperbolicidade</h2></div><p>Escolha um estado para avaliar <MathLabel>{String.raw`\Delta`}</MathLabel>. Estas coordenadas não são os eixos do mapa de parâmetros.</p><div className="parametersMatrix">{sample.map((x,i)=><label key={i}><MathLabel>{i?'v':'u'}</MathLabel><input aria-label={`Estado de teste ${i?'v':'u'}`} type="number" step="any" value={x} onChange={e=>setSample(old=>old.map((v,j)=>j===i?Number(e.target.value):v))}/></label>)}</div><div className="parametersProbeResult"><span><MathLabel>{String.raw`\Delta(${sample.join(', ')}) = ${latexNumber(discriminant(sample,p),7)}`}</MathLabel></span><strong>{classifyState(sample,p)}</strong></div><details className="workspaceSubsection"><summary>Como interpretar <MathLabel>{String.raw`\Delta`}</MathLabel></summary><div className="workspaceSubsectionBody"><span><MathLabel>{String.raw`\Delta>0`}</MathLabel> · hiperbólico estrito</span><span><MathLabel>{String.raw`\Delta=0`}</MathLabel> · parabólico</span><span><MathLabel>{String.raw`\Delta<0`}</MathLabel> · elíptico</span><small>A classificação de um estado é diferente do tipo geométrico do conjunto <MathLabel>{String.raw`\Delta=0`}</MathLabel>.</small></div></details></section>
      <section className="parametersPanel"><span className="parametersEyebrow">Estado (u,v) · espectro</span><h2>Diagnóstico local</h2><div>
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
      {analysisLevel==='slice'&&<>
       <section className="parametersPanel parametersInspectionPanel" aria-live="polite"><div className="parametersInspectionHeading"><h2>Ponto inspecionado no mapa</h2></div>{!inspectedFlux?<p className="parametersInspectionHint">Selecione uma célula para ver os valores e a classificação antes de aplicá-los.</p>:<><div className="parametersInspectionValues"><div><small><MathLabel>{coefficientLatex(mapAxis(axes[0]))}</MathLabel> · horizontal</small><strong>{inspectedCell.x.toPrecision(7)}</strong></div><div><small><MathLabel>{coefficientLatex(mapAxis(axes[1]))}</MathLabel> · vertical</small><strong>{inspectedCell.y.toPrecision(7)}</strong></div></div><div className="parametersInspectionSummary"><div><span>Lugar <MathLabel>{String.raw`\Delta(u,v)=0`}</MathLabel></span><strong>{inspectedConic.type} — {inspectedConic.realLocus}</strong></div><div><span>Posto quadrático</span><strong>{inspectedConic.rank}</strong></div><div><span><MathLabel>{String.raw`\Delta(${inspectedState.join(', ')})`}</MathLabel></span><strong>{Number.isFinite(inspectedDelta)?inspectedDelta.toPrecision(7):String(inspectedDelta)}</strong></div><div><span>Classificação local</span><strong>{classifyState(inspectedState,inspectedFlux)}</strong></div></div><div className="parametersInspectionActions"><button className="parametersInspectionApply gwmlPrimaryAction" type="button" onClick={applyInspectedCell}>Aplicar parâmetros inspecionados</button><button type="button" onClick={()=>setInspectedCell(null)}>Limpar seleção</button></div><small>{normalized?"A aplicação reconstrói o fluxo no referencial original.":"Os outros oito coeficientes não mudam."} Esta inspeção não certifica bifurcações dinâmicas.</small></>}</section>
       {inspectedClassification&&<details className="parametersInspectedClassification"><summary>Estrato e direções do ponto inspecionado</summary><ParameterClassification classification={inspectedClassification} context="Ponto inspecionado"/></details>}
      </>}
     </div>
    </aside>
    </>}
   </main>
  </div>
 </div>
}
