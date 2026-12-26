import {lociIntersections} from './geometry/lociIntersections.js'
import {figure7Cases} from './experiment/isaacsonFigure7.js'
import InfoIcon from './components/InfoIcon.jsx'
import {isaacsonCompositeFigures} from './experiment/isaacsonCompositeFigures.js'
import {isIsaacsonFigure3Flux} from './experiment/isaacsonFigure3a.js'
import WaveChainOverview3D from './components/WaveChainOverview3D.jsx'
import SimilarityXiControl3D from './components/SimilarityXiControl3D.jsx'
import {similarityWavePointAtXi} from './geometry/physical/similarityWavePoint.js'
import {useSeededWaves3D} from './hooks/useSeededWaves3D.js'
import {useNativeRiemannConstruction,useRiemannComparison} from './hooks/useRiemannProblem.js'
import {nativeSceneCandidate} from './geometry/state/nativeRiemannConstruction.js'
import {NativeComparisonSection,NativeConstructionSection} from './components/NativeConstructionPanel.jsx'
import {fastWave,middleBackwardArc,reflectedSSNonlocalPath,twoShockFibreArc,twoShockMiddleLift} from './geometry/state/reflectedFastWave.js'
import {ksCompositeTailToJunction,nativeKSConnection} from './geometry/state/nativeKSConnection.js'
import {trimShockAtLift} from './geometry/state/seededNonlocalShock.js'
import {decreasingForwardShockArcs,localSlowShockToMiddle} from './geometry/state/fibreGeometry.js'
import {sonicEndIds} from './components/scene/waveIsolation.js'
import {useWorkspacePreference} from './hooks/useWorkspacePreference.js'
import {selectedHugoniotCharacteristicMarkers} from './geometry/state/fibreCharacteristicMarkers.js'
import {certifiedChainExamples,chainExamples,fixedQuadraticChainExamples,sonicShockExamples} from './experiment/chainExamples.js'
import {caseIvChainExamples} from './experiment/caseIvChainExamples.js'
import {caseIToIIIChainExamples} from './experiment/caseIToIIIChainExamples.js'
import {negativeB1KkExamples} from './experiment/negativeB1KkExamples.js'
import {fifteenDoubledFluxChainExamples,localContactChainExamples} from './experiment/localContactChainExamples.js'
import {persistentChainExamples} from './experiment/persistentChainExamples.js'
import {k10ChainExamples} from './experiment/k10ChainExamples.js'
import FifteenChainExamplesMenu from './components/FifteenChainExamplesMenu.jsx'
import CurrentFluxChainExamplesMenu from './components/CurrentFluxChainExamplesMenu.jsx'
import {useCurrentFluxChainExamples} from './hooks/useCurrentFluxChainExamples.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from './experiment/schaefferShearerExamples.js'
import SceneVisibilityRow from './components/SceneVisibilityRow.jsx'
import {characteristicSurfaceColors,intermediateHugoniotColor,reflectedFastArcColors,slowWaveArcColors,lociIntersectionColors,waveColors} from './config/waveColors.js'
import {notation,sonicConstructionEnds,sonicConstructionPresence,sonicConstructionNotation} from './config/scientificNotation.js'
import WorkspaceDrawer from './components/WorkspaceDrawer.jsx'
import {integralOrbitIntersections,slowChainConstruction} from './geometry/state/seededRarefactionCurves.js'
import {IntegralIntersectionVisibility,StateHugoniotVisibility,HugoniotCharacteristicPointVisibility,WaveJunctionPointVisibility,SonicIntersectionVisibility,SonicConstructionVisibility,sonicConstructionRows,sonicFibreFamily,sonicFibreKinds,SeededRarefactionVisibility,KSWaveSections} from './components/SharedStateVisibility.jsx'
import AppBrandLogo from './components/AppBrandLogo.jsx'
import HeaderHoverMenu from './components/HeaderHoverMenu.jsx'
import ParametersWorkspace from './components/ParametersWorkspace.jsx'
import {characteristicTraces,visibleCharacteristicTraces} from './components/scene/characteristicTraces.js'
import {locusGroups,locusPresentation,sharedProjectedLoci} from './geometry/sharedProjectedLoci.js';
import ContinuousSidebarPanel from './components/ContinuousSidebarPanel.jsx'
import {GraphVisibilityHeading} from './components/WorkspacePanelHeader.jsx'
import WorkspaceLayout from './components/WorkspaceLayout.jsx'
import PhysicalColumn from './components/PhysicalColumn.jsx'
import WorkspaceRail from './components/WorkspaceRail.jsx'
import SelectedPointChartDiagnostic from './components/SelectedPointChartDiagnostic.jsx'
import HopfReciprocalDiagnostic from './components/HopfReciprocalDiagnostic.jsx'
import {secondaryBifurcationPaths} from './geometry/state/secondaryBifurcation.js'
import {useLanguage} from './localization/language.js'
import PointInspection3D from './components/PointInspection3D.jsx'
import { MathLabel } from './components/math/MathLabel.jsx'
import {MathText} from './components/math/MathText.jsx'
import {buildCompositeSceneData,compositeSceneDiagnostics,finiteMinusCompositeEquilibria,infinityMinusCompositeEquilibria,minusCompositeSeparatrixGeometry} from './geometry/composite/compositeSceneData.js';import metadata from '../package.json'
import ContinuationAuditPanel from './components/ContinuationAuditPanel.jsx'
import {Activity,lazy,startTransition,Suspense,useCallback,useEffect,useEffectEvent,useLayoutEffect,useMemo,useReducer,useRef,useState} from 'react';import {createFluxState,fluxReducer} from './state/fluxHistory.js';import StateSpaceDialog from './components/StateSpaceDialog';import {chartCoordinates,fiber,zFromZc} from './math/charts/zChart.js';
import {defaultCoefficients} from './math/flux/quadraticFlux.js';
import {backwardSonicIntersections,forwardSonicIntersections,reflectedBackwardSonicIntersections,reflectedForwardSonicIntersections,sonicJunctionTex,sonicIntersectionTex} from './geometry/state/forwardSonicIntersections.js'
import {discriminant} from './math/characteristic/spectrum.js';
import {waveState} from './math/manifold/waveState.js';
import {rarefactionField} from './math/rarefaction/field.js';
import {rarefactionSingularities,infinityRarefactionSingularities} from './math/rarefaction/singularities.js';
import {sonicData} from './math/sonic/sonic.js';
import TablerNavIcon from './components/TablerNavIcon.jsx'
import NumberField from './components/NumberField.jsx'
import {readStored,writeStored} from './state/safeStorage.js'
import {inflectionCoincidenceStatePoints,isBtRealPolesFlow} from './geometry/sonic/btDiskProjection.js'
import {hugoniotSpectralDiagnostic} from './math/state/hugoniotSpectrum.js';import {createExperiment,parseExperiment,serializeExperiment} from './experiment/schema';import {forgetLinkedProblem,isSameProblem,linkedProblem,problemHash} from './experiment/problemLink.js';import {LAYER_IDS} from './experiment/layers.js';import {btRealPolesEntry,chainEntry,compositeEntry,currentFluxChainExperiment,figure3Entry,figure7Entry,schaefferShearerEntry,sonicShockEntry} from './experiment/catalog.js';import {convertStoredExperiments,curatedExperimentMap,savedMenuExperiments,storedExperiment,storedExperimentKey} from './experiment/storedExperiments.js';import {DEFAULT_STATE_WINDOW} from './geometry/state/stateSpaceView.js';import ExperimentLoadDialog from './components/ExperimentLoadDialog.jsx';import './styles/tokens.css';import './style.css';import './styles/scientific-ui.css';import './styles/workspace-layout.css';import './styles/workspace-toolbar.css';import './styles/workspace-panel-content.css'

// Heavy or rarely used views load on demand, so the initial bundle excludes Three.js and the documentation.
const emptyCompositeScene=buildCompositeSceneData(null,0,0,{showMinus:false,showPlus:false})
function restoreCompositeView(){
  try{return sessionStorage.getItem('wave-lab-composite-view')==='visible'}
  catch{return false}
}
const Scene=lazy(()=>import('./components/Scene'))
// The experiment admin exists only under `npm run dev`: in the published
// build this is null and the component is not even bundled.
const ExperimentAdmin=import.meta.env.DEV?lazy(()=>import('./components/ExperimentAdmin.jsx')):null
const DocumentationWorkspace=lazy(()=>import('./components/DocumentationWorkspace.jsx'))
const UserManualDialog=lazy(()=>import('./components/UserManualDialog.jsx'))
const PhysicalSpaceDialog=lazy(()=>import('./components/PhysicalSpaceDialog.jsx'))
const LocalChartDialog=lazy(()=>import('./components/LocalChartDialog'))
function LazyFallback(){return <div role="status" style={{padding:'1rem'}}>Carregando…</div>}
// Mounts a lazy dialog on first open and keeps it mounted afterwards, preserving its internal state.
function OnDemand({open,children}){const [seen,setSeen]=useState(open);if(open&&!seen)setSeen(true);return seen?<Suspense fallback={null}>{children}</Suspense>:null}
function fmtResidual(x){return Number.isFinite(x)?x.toExponential(2):"—"}
function CompositeDiagnostic({label,data}){return <div className="compositeDiagnostic"><small><b>{label}</b>: fontes {data.sourcePoints} · candidatos {data.candidates} · certificados {data.certifiedPoints} · válidos {data.validPoints}</small><small>ramos {data.branches} · unitários {data.singletonBranches}</small><small>✓sônica/✓fibra {data.classes.both} · ✓sônica/✗fibra {data.classes.sonicOnly} · ✗sônica/✓fibra {data.classes.fibreOnly} · ✗sônica/✗fibra {data.classes.neither}</small><small>r_sônico: min {fmtResidual(data.sonic.min)} · max {fmtResidual(data.sonic.max)} · finitos {data.sonic.finite} · não finitos {data.sonic.nonFinite}</small><small>r_fibra: min {fmtResidual(data.fibre.min)} · max {fmtResidual(data.fibre.max)} · finitos {data.fibre.finite} · não finitos {data.fibre.nonFinite}</small><small>auditoria geométrica: dentro {data.audit.insideWindow} · fora da janela {data.audit.outsideWindow} · segmentos {data.audit.segments} · trocas de carta {data.audit.crossChartSegments}</small><small>saltos máximos: Δτ {fmtResidual(data.audit.maxDeltaTau)} · ΔY {fmtResidual(data.audit.maxDeltaY)} · Δz_c {fmtResidual(data.audit.maxDeltaZc)}</small><small>extremos dos ramos: rarefação {data.topology?.["rarefaction-end"]??0} · fora da janela {data.topology?.["outside-window"]??0} · fronteira projetiva {data.topology?.["projective-boundary"]??0} · dupla sônica {data.topology?.["double-sonic"]??0} · desaparecimento de raiz {data.topology?.["root-disappearance"]??0} · não classificados {data.topology?.unclassified??0}</small>{data.symmetry&&<small>simetria K₋↔K₊: {data.symmetry.matched}/{data.symmetry.minusPoints} · resíduo espelho máx {fmtResidual(data.symmetry.maxMirrorResidual)} · {data.symmetry.exactMirror?"confirmada":"não confirmada"}</small>}{data.example&&<details><summary>melhor candidato P → Q + certificado</summary><pre>{JSON.stringify(data.example,null,2)}</pre></details>}</div>}
const sonicMeshMode='original'
const sonicRenderMode='transparent'

const threeDTools=[
 {id:'waves',label:'Ondas',group:'Riemann',description:'Ramos, junções e cadeias candidatas'},
 {id:'surfaces',label:'Superfícies',group:'Geometria'},
 {id:'curves',label:'Curvas',group:'Geometria'},
 {id:'points',label:'Pontos',group:'Geometria'},
 {id:'physical',label:'Físico',group:'Análise',description:'Solução física (x, t): expressão e análises'},
 {id:'point',label:'Inspeção',group:'Análise',description:'Estado, espectro e resíduos do ponto selecionado'},
 {id:'fields',label:'Campos',group:'Análise'},
 {id:'singular',label:'Singularidades',group:'Análise'},
 {id:'charts',label:'Cartas',group:'Análise'},
 {id:'view',label:'Vista',group:'Vista'},
]

export default function App({initialLoad=null,onRestart=null}){
 const importRef=useRef(null); const [experimentStatus,setExperimentStatus]=useState('');
 const [editingSource,setEditingSource]=useState(null)
 const locale=useLanguage()
 const [theme,setTheme]=useState(()=>{
   const saved=readStored('gwml-theme')
   return saved==='light'||saved==='dark'?saved:'auto'
 })
 const [systemDark,setSystemDark]=useState(()=>window.matchMedia('(prefers-color-scheme: dark)').matches)
 const resolvedTheme=theme==='auto'?(systemDark?'dark':'light'):theme
 useEffect(()=>{
   const preference=window.matchMedia('(prefers-color-scheme: dark)')
   const update=()=>setSystemDark(preference.matches)
   update()
   preference.addEventListener('change',update)
   return ()=>preference.removeEventListener('change',update)
 },[])
 useLayoutEffect(()=>{
   document.documentElement.dataset.theme=resolvedTheme
   writeStored('gwml-theme',theme)
 },[resolvedTheme,theme])
 // Compact density: smaller controls and gaps, for laptop screens.
 const [density,setDensity]=useState(()=>readStored('gwml-density')==='compact'?'compact':'comfortable')
 useLayoutEffect(()=>{
   document.documentElement.dataset.density=density
   writeStored('gwml-density',density)
 },[density])
 const [openHeaderMenu,setOpenHeaderMenu]=useState(null);
 const [showCharacteristicSlow,setShowCharacteristicSlow]=useState(true);const [showCharacteristicFast,setShowCharacteristicFast]=useState(true);const [showCoincidence,setShowCoincidence]=useState(true);const [profileSnapshot,setProfileSnapshot]=useState(null);const [solutionSnapshot,setSolutionSnapshot]=useState(null);const [sharedXi,setSharedXi]=useState(null);const [selectedRiemannCandidate,setSelectedRiemannCandidate]=useState(-1);const [riemannStates,setRiemannStates]=useState({left:null,right:null});const changeRiemannState=(side,coords)=>{if(!['left','right'].includes(side)||!Array.isArray(coords)||coords.length!==2||!coords.every(Number.isFinite))return;setRiemannStates(prev=>({...prev,[side]:[...coords]}))};const [activeWorkspace,setActiveWorkspace]=useState(()=>restoreCompositeView()?'3d':'states');useEffect(()=>{setOpenHeaderMenu(null)},[activeWorkspace]);const [liftedInspection,setLiftedInspection]=useState(null);const [projectionRequest,setProjectionRequest]=useState(null);const inspectProjection=(side)=>{if(state.kind!=='regular')return;const coords=side==='minus'?state.Um:state.Up;if(!Array.isArray(coords)||!coords.every(Number.isFinite))return;setProjectionRequest(previous=>({side,coords:[...coords],minus:[...state.Um],plus:[...state.Up],nonce:(previous?.nonce??0)+1}));setActiveWorkspace('states')};const [activity3dLeft,setActivity3dLeft]=useState('waves');const [desktop3dControls,setDesktop3dControls]=useState(true);const [inspectionPicking,setInspectionPicking]=useState(false);const [inspectedSceneSelection,setInspectedSceneSelection]=useState(null);const [desktop3dInspection,setDesktop3dInspection]=useState(true);const [exploration3d,setExploration3d]=useState(false);const [selectedCurve3d,setSelectedCurve3d]=useState(null);const [manualOpen,setManualOpen]=useState(false),[localChartOpen,setLocalChartOpen]=useState(false),[fluxState,dispatchFlux]=useReducer(fluxReducer,defaultCoefficients,createFluxState),[point,setPoint]=useState({tau:0,Y:0,zc:0}),[tauMin,setTauMin]=useState(-1),[tauMax,setTauMax]=useState(1),[YMin,setYMin]=useState(-6),[YMax,setYMax]=useState(6),[showSMinus,setShowSMinus]=useState(restoreCompositeView),[showSPlus,setShowSPlus]=useState(false),[showDS,setShowDS]=useState(false),[showJ,setShowJ]=useState(false),[showKMinus,setShowKMinus]=useState(restoreCompositeView),[showKPlus,setShowKPlus]=useState(false),[showRarefaction,setShowRarefaction]=useState(false),[showRareCurves,setShowRareCurves]=useState(false),[showFiniteStable,setShowFiniteStable]=useState(false),[showFiniteUnstable,setShowFiniteUnstable]=useState(false),[showInfinityStable,setShowInfinityStable]=useState(false),[showInfinityUnstable,setShowInfinityUnstable]=useState(false),[selectedSingularity,setSelectedSingularity]=useState(null),[axisScale,setAxisScale]=useState({tau:1.75,Y:.25,zc:2.55})
 // The shared flux and its history; setP(next, origin, coalesce, states) records where a change came from.
 // A change of variables passes states={before, after} and moves the Riemann states with the flux.
 const p=fluxState.p
 const setP=useCallback((next,origin,coalesce,states)=>{dispatchFlux({type:'set',next,origin,coalesce,states});if(states)setRiemannStates(states.after)},[])
 const statePointViewRef=useRef(undefined)
 const [restoredStatePointView,setRestoredStatePointView]=useState(null)
 const profileInputs=useMemo(()=>({p,riemannStates}),[p,riemannStates]);
 const [constructionInputs,setConstructionInputs]=useState(null);
 const [constructionRevision,setConstructionRevision]=useState(0);
 const [statePanelRequest,setStatePanelRequest]=useState(null);
 const [stateProjection,setStateProjection]=useState('plus')
 const [radial,setRadial]=useState(false)
 const [stateSphere,setStateSphere]=useState(false)
 const figure7Id=statePanelRequest?.figure7
 const figure7Active=Boolean(figure7Id&&isIsaacsonFigure3Flux(p)&&riemannStates.right&&
   riemannStates.left?.every((value,index)=>value===figure7Cases[figure7Id].left[index]))
 const constructionRequested=constructionInputs===profileInputs||figure7Active;
 const openStatePanel=panel=>{setStatePanelRequest({panel});setActiveWorkspace('states')}
 const buildCandidates=()=>{
   setSelectedRiemannCandidate(-1)
   setConstructionInputs(profileInputs)
   setConstructionRevision(n=>n+1)
 }
 useEffect(()=>{
   setSelectedRiemannCandidate(-1)
 },[profileInputs]);
 const [loadedChainExample,setLoadedChainExample]=useState(null)
 const [chainPresetId,setChainPresetId]=useState('ia')
 const [horizontalExampleB2,setHorizontalExampleB2]=useState(0)
 const [boundaryExampleB2,setBoundaryExampleB2]=useState(2)
 const chainPreset=caseIToIIIChainExamples.find(preset=>preset.id===chainPresetId)
 const chainExample=loadedChainExample?.p===p&&loadedChainExample?.riemannStates===riemannStates
   ?loadedChainExample:null
 const currentFluxExamples=useCurrentFluxChainExamples(p,openHeaderMenu==='experiment')
 useEffect(()=>{
   if(chainExample)setConstructionInputs(profileInputs)
 },[chainExample,profileInputs])
 const candidatesStale=Boolean(profileSnapshot&&profileSnapshot.inputs!==profileInputs);
 const profileCandidates=profileSnapshot?.inputs===profileInputs?profileSnapshot.candidates:[];
 const displayedCandidateIndex=figure7Active&&selectedRiemannCandidate<0&&profileCandidates.length?0:selectedRiemannCandidate
 // ξ=x/t shared by Estados and the Variedade (Plohr, §6): it belongs to the displayed chain.
 const xiCandidate=profileCandidates[displayedCandidateIndex]??null
 const activeXi=xiCandidate&&sharedXi?.profile===xiCandidate?sharedXi:null
 const setManifoldXi=value=>setSharedXi(value&&xiCandidate?{...value,profile:xiCandidate}:null)
 const xiWavePoint=useMemo(()=>activeXi?similarityWavePointAtXi(xiCandidate,activeXi.xi,p,{toleranceXi:activeXi.toleranceXi??0}):null,[activeXi,xiCandidate,p])
 // Chain selected in Estados: it drives the 2D drawing and the comparison only.
 const stateCandidate=profileCandidates[displayedCandidateIndex]
 // Each space builds on its own request; the comparison is a separate later step.
 const [nativeInputs,setNativeInputs]=useState(null)
 const [comparisonInputs,setComparisonInputs]=useState(null)
 const [showNativeHits,setShowNativeHits]=useState(true)
 // Loaded examples build in both spaces at once, each from the same data only.
 const nativeConstruction=useNativeRiemannConstruction(profileInputs,nativeInputs===profileInputs||figure7Active||Boolean(chainExample))
 const [nativeHitIndex,setNativeHitIndex]=useState(0)
 const nativeHits=nativeConstruction.data?.hits??[]
 const nativeHit=nativeHits[nativeHitIndex]??nativeHits[0]??null
 // The 3D draws the wave of its own construction: pattern and U_M come from the selected
 // manifold hit, never from a state-space chain.
 const builtSceneCandidate=useMemo(()=>nativeSceneCandidate(riemannStates,nativeHit),[riemannStates,nativeHit])
 // With the waves not joined at P_M the scene has no selected solution: both are drawn whole.
 const [joinAtMiddle,setJoinAtMiddle]=useState(true)
 const selectedSceneCandidate=joinAtMiddle?builtSceneCandidate:null
 const selectedSS=selectedSceneCandidate?.kind==='two-shock'
 const selectedSK=selectedSceneCandidate?.pattern==='SK'
 const selectedSR=selectedSceneCandidate?.pattern==='SR'
 const selectedKK=selectedSceneCandidate?.pattern==='KK'
 const autoNativeConnection=selectedSK||selectedSR||selectedKK
 const ksConnection=useMemo(()=>activeWorkspace==='3d'?nativeKSConnection(riemannStates,selectedSceneCandidate,p):null,
   [activeWorkspace,riemannStates,selectedSceneCandidate,p])
 const ksStateConnection=useMemo(()=>activeWorkspace==='states'?nativeKSConnection(riemannStates,stateCandidate,p):null,
   [activeWorkspace,riemannStates,stateCandidate,p])
 const [ksArcPreferences,setKSArcPreferences]=useState(null)
 // Arc 1, H^forw(U_K)[P_K,P_{M,s}], is auxiliary: hidden until asked for.
 const ksArcVisibility={1:false,...(ksArcPreferences?.candidate===selectedSceneCandidate?ksArcPreferences?.values:null)}
 const setKSArc=(index,visible)=>setKSArcPreferences(old=>({candidate:selectedSceneCandidate,
   values:{...(old?.candidate===selectedSceneCandidate?old?.values:{}),[index]:visible}}))
 const [trimmedWaveNotation,setTrimmedWaveNotation]=useState({})
 const [chainFitRequest,setChainFitRequest]=useState(null)
 const [previewWaveStage,setPreviewWaveStage]=useState(null)
 const [nativeGeneratorProjection,setNativeGeneratorProjection]=useState(null)
 const onTrimmedWaveNotation=useMemo(()=> (notation,source)=>{
   setTrimmedWaveNotation(previous=>JSON.stringify(previous)===JSON.stringify(notation)?previous:notation)
   setNativeGeneratorProjection(source?{candidate:selectedSceneCandidate,p,source}:null)
 },[selectedSceneCandidate,p])
 const selectRiemannCandidate=setSelectedRiemannCandidate
 const stateSolution=profileSnapshot?.inputs===profileInputs?profileSnapshot:null
 const nativeComparison=useRiemannComparison(profileInputs,comparisonInputs===profileInputs,nativeConstruction.data,stateSolution)
 const nativeHitMarkers=useMemo(()=>!joinAtMiddle||!showNativeHits||!nativeConstruction.data?[]:
   nativeConstruction.data.hits.flatMap((hit,index)=>[
     {position:hit.position,id:`native-pm-${index}`,label:String.raw`P_M^{(${index+1})}`,color:'#f59e0b'},
     {position:hit.slowPosition,id:`native-pms-${index}`,label:String.raw`P_{M,s}^{(${index+1})}`,color:'#fbbf24'},
   ].filter(q=>q.position).map(({position:[tau,Y,zc],...q})=>({...q,tau,Y,zc,kind:'nativeMiddle',shape:'square',
     visible:true,inspectionLabel:'Encontro da construção na Variedade'}))),[joinAtMiddle,showNativeHits,nativeConstruction.data])

 const updateProfileCandidates=useMemo(()=>candidates=>{
   setProfileSnapshot({inputs:profileInputs,candidates})
 },[profileInputs]);
 const [forwardPlusPointVisibility,setForwardPlusPointVisibility]=useState({})
 // The slow wave keeps its points by role, not by index k: they follow it when U_L or the flux changes.
 const [showSlowShockEnd,setShowSlowShockEnd]=useState(false)
 const [slowNonlocalStartVisibility,setSlowNonlocalStartVisibility]=useState(null)
 // The construction from Q_k^{forw,+} is part of the slow wave only when S_s ends there: each case has its choices.
 const [freeConstructionVisibility,setFreeConstructionVisibility]=useState({})
 const [continuationVisibility,setContinuationVisibility]=useState({})
 const [sonicConstructionSeedId,setSonicConstructionSeedId]=useState(null)
 const {curves:seededCurves3D,forwardPlus:forwardPlusReport,forwardMinus:forwardSonicReport,
   seed:sonicConstructionSeed,sonicGeometry:sonicConstructionGeometry,rightJunctions,pending:seededWavesPending}=
   useSeededWaves3D(activeWorkspace==='3d',riemannStates,p,tauMin,tauMax,sonicConstructionSeedId)
 const terminalNonlocalEndpoint=sonicConstructionGeometry?.nonlocalShock?.endpoint
 const terminalForwardPlusPoint=terminalNonlocalEndpoint&&forwardPlusReport.points.find(q=>
   Math.hypot(q.tau-terminalNonlocalEndpoint.tau,q.Y-terminalNonlocalEndpoint.Y,q.zc-terminalNonlocalEndpoint.zc)<1e-7)
 // Where the slow local shock S_s ends on S^+ (Bethe–Wendroff): Q_k^{forw,+}. It needs only U_L.
 const slowShockSonicEndIds=useMemo(()=>{
   const seed=riemannStates.left?selectedHugoniotCharacteristicMarkers(riemannStates,p).forward.find(q=>q.branch==='slow'):null
   return seed?sonicEndIds(decreasingForwardShockArcs(riemannStates.left,seed,p),forwardPlusReport?.points):[]
 },[riemannStates,p,forwardPlusReport])
 // The slow wave continues from Q_k^{forw,+} when S_s ends there and the construction starts at it.
 const slowSonicContinuation=Boolean(sonicConstructionSeed&&slowShockSonicEndIds.includes(sonicConstructionSeed.id)&&
   slowChainConstruction(seededCurves3D.find(curve=>curve.family==='slow'&&!curve.kind))==='sonic-shock')
 // The selected solution jumps past the sonic end: its slow shock reaches P_{M,s} on the nonlocal arc.
 const slowShockPastSonicEnd=slowSonicContinuation&&selectedSceneCandidate?.pattern==='SS'&&
   selectedSceneCandidate.native?.slowKind==='nonlocal-shock'
 const shownContinuation=useMemo(()=>slowShockPastSonicEnd
   ?{forwardLead:true,terminalNonlocalShock:true,...continuationVisibility}:continuationVisibility,
 [slowShockPastSonicEnd,continuationVisibility])
 const [sonicConstructionVisibility,setSonicConstructionVisibility]=slowSonicContinuation
   ?[shownContinuation,setContinuationVisibility]:[freeConstructionVisibility,setFreeConstructionVisibility]
 const visibleForwardPlusPoints={...forwardPlusPointVisibility,
   ...Object.fromEntries(slowShockSonicEndIds.map(id=>[id,showSlowShockEnd])),
   ...(terminalForwardPlusPoint?{[terminalForwardPlusPoint.id]:
     sonicConstructionVisibility.terminalNonlocalShockEnd??forwardPlusPointVisibility[terminalForwardPlusPoint.id]}:{})}
 const changeForwardPlusPoint=(id,visible)=>{
   if(slowShockSonicEndIds.includes(id))setShowSlowShockEnd(visible)
   else setForwardPlusPointVisibility(old=>({...old,[id]:visible}))
   if(id===terminalForwardPlusPoint?.id)
     setSonicConstructionVisibility(old=>({...old,terminalNonlocalShockEnd:visible}))
 }
 const changeSonicConstructionVisibility=(id,visible)=>{
   setSonicConstructionVisibility(old=>({...old,[id]:visible}))
   if(id==='terminalNonlocalShockEnd'&&terminalForwardPlusPoint)
     setForwardPlusPointVisibility(old=>({...old,[terminalForwardPlusPoint.id]:visible}))
 }
 const [reflectedSonicVisibility,setReflectedSonicVisibility]=useState({})
 const reflectedSonicReports=useMemo(()=>['plus','minus'].map(side=>
   reflectedBackwardSonicIntersections(riemannStates.right,p,side)),[riemannStates.right,p])
 // H^back(U_R) ∩ S^± and (H^forw(U_L))^† ∩ S^±: fibre ∩ sonic points outside the constructions.
 const [fibreSonicVisibility,setFibreSonicVisibility]=useState({})
 const changeFibreSonicPoint=(id,visible)=>setFibreSonicVisibility(old=>({...old,[id]:visible}))
 const fibreSonicReports=useMemo(()=>[
   ...['minus','plus'].map(side=>({...backwardSonicIntersections(riemannStates.right,p,side),kind:'backward'})),
   ...['minus','plus'].map(side=>({...reflectedForwardSonicIntersections(riemannStates.left,p,side),kind:'reflected-forward'})),
 ],[riemannStates.left,riemannStates.right,p])
 const fibreSonicMarkers=useMemo(()=>fibreSonicReports.flatMap(report=>report.points
   .filter(q=>fibreSonicVisibility[q.id]===true).map(q=>{
     const label=sonicIntersectionTex(q,report.sonicSide,report.kind),{fibre,color}=sonicFibreKinds[report.kind]
     return {...q,label,color,visible:true,kind:'fibreSonic',inspectionLabel:sonicFibreFamily(report.kind,report.sonicSide),
       fullTex:String.raw`${label}=${fibre}\cap\mathcal S^{${report.sonicSide==='plus'?'+':'-'}}`}
   })),[fibreSonicReports,fibreSonicVisibility])
 const reflectedWaveJunctions=useMemo(()=>{
   if(activeWorkspace!=='3d'||!riemannStates.right)return {}
   const seed=selectedHugoniotCharacteristicMarkers(riemannStates,p).backward[0]
   const arcs=fastWave(riemannStates.right,seed,p,rightJunctions.backwardMinus)
   const reflect=q=>q&&({...q,Y:-q.Y})
   const localEnd=arcs.find(arc=>arc.kind==='local-shock'&&arc.junction)?.junction
   const nonlocalStart=arcs.find(arc=>arc.kind==='nonlocal-shock')?.points[0]
   return {
     // Arcs of the fast wave and of its reflection that exist for this U_R: only these are listed.
     hasSeed:Boolean(seed),kinds:arcs.map(({kind})=>kind),
     hasLocal:arcs.some(arc=>arc.kind==='local-shock'&&arc.junction),hasNonlocal:arcs.some(arc=>arc.kind==='nonlocal-shock'),
     hasDoubleSonic:arcs.some(arc=>arc.doubleSonicPoints?.length>0),
     local:sonicJunctionTex(reflect(localEnd),reflectedSonicReports[0],String.raw`(J_{f,S})^\dagger`),
     nonlocal:sonicJunctionTex(reflect(nonlocalStart),reflectedSonicReports[1],String.raw`(J_{f,K})^\dagger`),
     // The same two points on the fast wave, named by their index on H^back(U_R) ∩ S^∓.
     fastLocal:sonicJunctionTex(localEnd,fibreSonicReports[0],'Q^-','backward'),
     fastNonlocal:sonicJunctionTex(nonlocalStart,fibreSonicReports[1],'Q^+','backward'),
   }
 },[activeWorkspace,riemannStates,p,rightJunctions.backwardMinus,reflectedSonicReports,fibreSonicReports])
 const [forwardSonicPointPreference,setForwardSonicPointVisibility]=useState({})
 // The sonic points Q_k are kept by index k, which a new state or flux gives to other
 // points: the choices made for the old data are dropped, so no stale Q_k stays on.
 // Q^forw and its reflection belong to U_L; Q^back and its reflection to U_R.
 const sonicPointsKey={left:JSON.stringify([riemannStates.left,p]),right:JSON.stringify([riemannStates.right,p])}
 const [sonicPointsData,setSonicPointsData]=useState(sonicPointsKey)
 const leftChanged=sonicPointsData.left!==sonicPointsKey.left,rightChanged=sonicPointsData.right!==sonicPointsKey.right
 if(leftChanged||rightChanged){
   setSonicPointsData(sonicPointsKey)
   if(leftChanged){setForwardSonicPointVisibility({});setForwardPlusPointVisibility({})}
   if(rightChanged)setReflectedSonicVisibility({})
   setFibreSonicVisibility(old=>Object.fromEntries(Object.entries(old).filter(([id])=>
     id.startsWith('backward-')?!rightChanged:!leftChanged)))
 }
 const [showKsDs,setShowKsDs]=useState(false)
 const [showFastDs,setShowFastDs]=useState(false)
 const [showReflectedDs,setShowReflectedDs]=useState(false)
 const [showFullSlowComposite,setShowFullSlowComposite]=useState(false)
 const [showFullReflectedComposite,setShowFullReflectedComposite]=useState(false)
 const [showFullFastComposite,setShowFullFastComposite]=useState(false)
 const [showReflectedLeftFibre,setShowReflectedLeftFibre]=useState(false)
 const [showReflectedRightFibre,setShowReflectedRightFibre]=useState(false)
 const hasFullSlowComposite=seededCurves3D.some(curve=>curve.family==='slow'&&curve.kind==='composite'&&curve.points.length>1)
 const hasFullReflectedComposite=Boolean(trimmedWaveNotation.fullReflectedComposite)
 const hasKsDs=Boolean(seededCurves3D.find(curve=>curve.kind==='composite')?.doubleSonicPoints?.length)
 const slowNonlocalShock=seededCurves3D.find(curve=>curve.kind==='nonlocal')
 const slowNonlocalEndpoint=slowNonlocalShock?.endpoint
 const slowNonlocalSonicPoint=slowNonlocalEndpoint&&forwardPlusReport.points.find(q=>
   Math.hypot(q.tau-slowNonlocalEndpoint.tau,q.Y-slowNonlocalEndpoint.Y,q.zc-slowNonlocalEndpoint.zc)<1e-7)
 // The shock ends where its speed is extremal, on S^+ (Bethe-Wendroff): a point Q_k^{forw,+}.
 const slowNonlocalEndTex=slowNonlocalSonicPoint?sonicIntersectionTex(slowNonlocalSonicPoint,'plus'):String.raw`Q^{\mathrm{forw},+}`
 const slowArc3D=seededCurves3D.find(curve=>curve.family==='slow'&&!curve.kind)
 const slowConstruction=slowChainConstruction(slowArc3D)
 const showShockConstruction=slowConstruction==='sonic-shock'
 const showInflectionConstruction=slowConstruction==='inflection'
 const ssMiddleLift=useMemo(()=>twoShockMiddleLift(selectedSceneCandidate,p),[selectedSceneCandidate,p])
 const ssHasMiddleArc=useMemo(()=>middleBackwardArc(ssMiddleLift,p).length>1,[ssMiddleLift,p])
 const autoSSSlow=useMemo(()=>showInflectionConstruction&&slowNonlocalShock&&ssMiddleLift&&
   trimShockAtLift(slowNonlocalShock,ssMiddleLift.slowPosition,p)!==slowNonlocalShock,
 [showInflectionConstruction,slowNonlocalShock,ssMiddleLift,p])
 const ssLocalShock=useMemo(()=>{
   if(!ssMiddleLift)return null
   const seed=selectedHugoniotCharacteristicMarkers(riemannStates,p).forward[0]
   return localSlowShockToMiddle(riemannStates.left,seed,ssMiddleLift.slowPosition,p)
 },[ssMiddleLift,riemannStates,p])
 const nonlocalStart=slowNonlocalShock?.junction
 const slowNonlocalSonicStart=nonlocalStart&&forwardSonicReport.points.find(point=>
   Math.hypot(point.tau-nonlocalStart.tau,point.Y-nonlocalStart.Y,point.zc-nonlocalStart.zc)<1e-7)
 const ksSceneConnection=useMemo(()=>{
   const composite=seededCurves3D.find(curve=>curve.kind==='composite'&&curve.family==='slow')
   const junction=slowNonlocalSonicStart
   const continuation=ksCompositeTailToJunction(ksConnection,composite,junction)
   return continuation?{...ksConnection,compositeRemainder:continuation}:ksConnection
 },[ksConnection,seededCurves3D,slowNonlocalSonicStart])
 const ksCompositeEnd=ksSceneConnection?.compositeRemainder.at(-1)
 const ksCompositeEndSonic=ksCompositeEnd&&[forwardSonicReport,forwardPlusReport].find(report=>
   report.points.some(point=>Math.hypot(point.tau-ksCompositeEnd[0],point.Y-ksCompositeEnd[1],point.zc-ksCompositeEnd[2])<1e-7))
 const ksCompositeEndPoint=ksCompositeEndSonic?.points.find(point=>
   Math.hypot(point.tau-ksCompositeEnd[0],point.Y-ksCompositeEnd[1],point.zc-ksCompositeEnd[2])<1e-7)
 const ksCompositeEndTex=ksCompositeEndPoint?sonicIntersectionTex(ksCompositeEndPoint,ksCompositeEndSonic.sonicSide):
   String.raw`P_{s,K}^{\mathrm{fim}}`
 const ssSonicJunction=(autoSSSlow||selectedSK)&&slowNonlocalSonicStart
 const forwardSonicPointVisibility=slowNonlocalSonicStart?{...forwardSonicPointPreference,
   [slowNonlocalSonicStart.id]:slowNonlocalStartVisibility??Boolean(ssSonicJunction)}:forwardSonicPointPreference
 const changeForwardSonicPoint=(id,visible)=>{
   if(id===slowNonlocalSonicStart?.id)setSlowNonlocalStartVisibility(visible)
   else setForwardSonicPointVisibility(old=>({...old,[id]:visible}))
 }
 const ssReflectedNonlocal=useMemo(()=>ssMiddleLift
   ?reflectedSSNonlocalPath(riemannStates.right,selectedHugoniotCharacteristicMarkers(riemannStates,p).backward[0],
     ssMiddleLift,p,rightJunctions.backwardMinus):null,
 [ssMiddleLift,riemannStates,p,rightJunctions.backwardMinus])
 const autoSSReflected=useMemo(()=>{
   if(!ssMiddleLift)return false
   const seed=selectedHugoniotCharacteristicMarkers(riemannStates,p).backward[0]
   return twoShockFibreArc(riemannStates.right,seed,ssMiddleLift.position,p).length>1
 },[ssMiddleLift,riemannStates,p])
 const [showFastInflectionJunction,setShowFastInflectionJunction]=useState(false);const [reflectedInflectionPreference,setReflectedInflectionPreference]=useState(false);const [showBackwardMinusJunction,setShowBackwardMinusJunction]=useState(false);const [inflectionJunctionVisibility,setShowInflectionJunction]=useState(null);const [nonlocalShockVisibility,setStoredShowNonlocalShock]=useState(null);const [showSlowNonlocalEnd,setShowSlowNonlocalEnd]=useState(false);const [forwardShockArcVisibility,setStoredForwardShockArc]=useState(null);const [showIntermediateSurface,setShowIntermediateSurface]=useState(false);const [middleFibreVisibility,setStoredShowMiddleFibre]=useState(null);const [showCompositeForwardArc,setShowCompositeForwardArc]=useState(false);const [showCurveArrows,setShowCurveArrows]=useState(false);const [showRarefactionJoin,setShowRarefactionJoin]=useState(false);const [slowMiddlePointVisibility,setStoredShowSlowMiddlePoint]=useState(null);const [reflectedFastWaveVisibility,setStoredShowReflectedFastWave]=useState(null);const [seededKsVisibility,setShowSeededKs]=useState(null);const [showFullPsRarefaction,setShowFullPsRarefaction]=useState(false);const [leftSeededRarefactionVisibility,setShowLeftSeededRarefaction]=useState(null);const [showSlowRarefactionCoincidence,setShowSlowRarefactionCoincidence]=useState(false)
 const showInflectionJunction=inflectionJunctionVisibility??Boolean(autoSSSlow)
 const [skVisibility,setSKVisibility]=useState(null)
 const skOverride=skVisibility&&skVisibility.candidate===selectedSceneCandidate?skVisibility.values:{}
 const setSKControl=(key,value)=>setSKVisibility(previous=>{
   const values=previous&&previous.candidate===selectedSceneCandidate?previous.values:{}
   return {candidate:selectedSceneCandidate,values:{...values,[key]:value}}
 })
 const hasSSSlowSegment=Boolean(ssLocalShock&&!autoSSSlow)
 const showForwardShockArc=selectedSS||selectedKK?(skOverride.slowShock??(selectedKK||hasSSSlowSegment||slowShockPastSonicEnd)):forwardShockArcVisibility??selectedSR
 const setShowForwardShockArc=selectedSS||selectedKK?value=>setSKControl('slowShock',value):setStoredForwardShockArc
 const showNonlocalShock=ksConnection?(ksArcVisibility.nonlocalShock??false):
   selectedSK?(skOverride.nonlocal??true):nonlocalShockVisibility??Boolean(autoSSSlow)
 const [forwardLeadVisibility,setForwardLeadVisibility]=useState(null)
 const showForwardNonlocalLead=selectedSK?(skOverride.forwardLead??true):forwardLeadVisibility??Boolean(autoSSSlow)
 const setShowForwardNonlocalLead=selectedSK?value=>setSKControl('forwardLead',value):setForwardLeadVisibility
 const useCandidateReflectedVisibility=autoNativeConnection||selectedSS
 const showReflectedFastWave=useCandidateReflectedVisibility?(skOverride.reflected??(!selectedSS||Boolean(ssReflectedNonlocal)||autoSSReflected)):reflectedFastWaveVisibility??autoSSReflected
 const showSlowGenerators=Boolean(autoSSSlow||(selectedSK&&showInflectionConstruction&&slowNonlocalShock?.points.length>1))
 const showSeededKs=seededKsVisibility??showSlowGenerators
 const showLeftSeededRarefaction=leftSeededRarefactionVisibility??(showSlowGenerators||selectedKK)
 const [middlePointVisibility,setStoredShowMiddlePoint]=useState(null)
 const showMiddlePoint=joinAtMiddle&&(autoNativeConnection?(skOverride.middle??true):middlePointVisibility??selectedSS)
 const showSlowMiddlePoint=joinAtMiddle&&(autoNativeConnection?(skOverride.slowMiddle??true):slowMiddlePointVisibility??selectedSS)
 const trimSSSlowShock=hasSSSlowSegment&&(showMiddlePoint||showSlowMiddlePoint)
 const showMiddleFibre=joinAtMiddle&&(autoNativeConnection?(skOverride.fibre??true):middleFibreVisibility??selectedSS)
 const middleFibreSeparated=selectedKK&&trimmedWaveNotation.diagnostic?.separated
 const setShowNonlocalShock=ksConnection?value=>setKSArc('nonlocalShock',value):
   selectedSK?value=>setSKControl('nonlocal',value):setStoredShowNonlocalShock
 const setShowReflectedFastWave=useCandidateReflectedVisibility?value=>setSKControl('reflected',value):setStoredShowReflectedFastWave
 const setShowMiddlePoint=autoNativeConnection?value=>setSKControl('middle',value):setStoredShowMiddlePoint
 const setShowSlowMiddlePoint=autoNativeConnection?value=>setSKControl('slowMiddle',value):setStoredShowSlowMiddlePoint
 const setShowMiddleFibre=autoNativeConnection?value=>setSKControl('fibre',value):setStoredShowMiddleFibre
 const changeMiddleFibreVisibility=visible=>{
   if(ksConnection)setKSArc(2,visible)
   else setShowMiddleFibre(visible)
   if(visible){
     setShowMiddlePoint(true)
     setShowSlowMiddlePoint(true)
   }
 }
 const [showFastMinus,setShowFastMinus]=useState(false)
 const [showFastPlus,setShowFastPlus]=useState(false)
 const [showInfinityMarkers,setShowInfinityMarkers]=useState(false)
 const [visibleFastArcs,setVisibleFastArcs]=useState({})
 const [hiddenReflectedArcPreference,setStoredHiddenReflectedArcs]=useState(null)
 const hiddenReflectedArcs=useCandidateReflectedVisibility?(skOverride.hidden??{'local-shock':!selectedSS||!autoSSReflected||Boolean(ssReflectedNonlocal),rarefaction:selectedSS&&!ssReflectedNonlocal,composite:!selectedSK&&!ssReflectedNonlocal,'nonlocal-shock':!ssReflectedNonlocal,'sonic-shock':!(selectedSK||selectedKK)}):
   hiddenReflectedArcPreference??{'local-shock':!autoSSReflected,rarefaction:true,composite:true,'nonlocal-shock':true}
 const setHiddenReflectedArcs=useCandidateReflectedVisibility?value=>setSKControl('hidden',typeof value==='function'?value(hiddenReflectedArcs):value):setStoredHiddenReflectedArcs
 const [showReflectedMinus,setShowReflectedMinus]=useState(false)
 const [reflectedPlusPreference,setReflectedPlusPreference]=useState(false)
 const showReflectedPlus=ssReflectedNonlocal?(skOverride.reflectedPlus??true):reflectedPlusPreference
 const setShowReflectedPlus=ssReflectedNonlocal?value=>setSKControl('reflectedPlus',value):setReflectedPlusPreference
 const [localReflectedIntersection,nonlocalReflectedIntersection]=reflectedSonicReports.map((report,index)=>
   report.points.find(point=>sonicIntersectionTex(point,report.sonicSide,true)===
     reflectedWaveJunctions[index===0?'local':'nonlocal'])?.id)
 const reflectedPointControls={
   ...(localReflectedIntersection?{[localReflectedIntersection]:[showReflectedMinus,setShowReflectedMinus]}:{}),
   ...(nonlocalReflectedIntersection?{[nonlocalReflectedIntersection]:[showReflectedPlus,setShowReflectedPlus]}:{}),
 }
 const visibleReflectedSonicPoints={...reflectedSonicVisibility,
   ...Object.fromEntries(Object.entries(reflectedPointControls).map(([id,[visible]])=>[id,visible]))}
 const changeReflectedSonicPoint=(id,visible)=>{
   const control=reflectedPointControls[id]
   if(control)control[1](visible)
   else setReflectedSonicVisibility(old=>({...old,[id]:visible}))
 }
 const showReflectedInflectionJunction=ssReflectedNonlocal?(skOverride.reflectedInflection??true):reflectedInflectionPreference
 const setShowReflectedInflectionJunction=ssReflectedNonlocal?value=>setSKControl('reflectedInflection',value):setReflectedInflectionPreference
 const [showRightSeededRarefaction,setShowRightSeededRarefaction]=useState(false)
 const [showForwardFastCharacteristicPoint,setShowForwardFastCharacteristicPoint]=useState(false)
 const [showBackwardSlowCharacteristicPoint,setShowBackwardSlowCharacteristicPoint]=useState(false)
 const [showForwardCharacteristicPoint,setShowForwardCharacteristicPoint]=useState(true)
 // While the slow wave shows its continuation, the construction starts where S_s ends.
 const continuationSeedId=continuationVisibility.rarefaction&&!seededWavesPending&&slowConstruction==='sonic-shock'&&
   !(slowSonicContinuation&&sonicConstructionSeedId)?slowShockSonicEndIds[0]:undefined
 if(continuationSeedId&&continuationSeedId!==sonicConstructionSeedId)setSonicConstructionSeedId(continuationSeedId)
 // Isolating a wave in the 3D turns on its arcs and points in the panel, so the checkboxes show what is drawn.
 const revealIsolatedWave=mode=>{
   if(mode==='slow'){
     for(const show of [setShowForwardShockArc,setShowLeftSeededRarefaction,setShowNonlocalShock,
       setShowSeededKs,setShowForwardCharacteristicPoint,setShowInflectionJunction,setShowSlowRarefactionCoincidence,
       setShowKsDs,setShowSlowNonlocalEnd])show(true)
     // Sonic points of the slow wave: where S_s ends and where the nonlocal shock starts.
     // Exactly the ones of this wave: the other sonic points are turned off.
     setForwardPlusPointVisibility({});setShowSlowShockEnd(true)
     // When S_s ends on S^+ at Q_k^{forw,+}, the slow wave continues from there: R_s^nl, K_s and the
     // nonlocal shock, with their points. The Hugoniot arcs of the construction are auxiliary and
     // stay off. Otherwise the construction is not part of the slow wave.
     if(slowConstruction==='sonic-shock'&&slowShockSonicEndIds.length)setSonicConstructionSeedId(slowShockSonicEndIds[0])
     setContinuationVisibility({backwardArc:false,characteristicPoint:true,rarefaction:true,inflectionPoint:true,
       composite:true,compositeIntersection:true,forwardArc:false,backwardFromComposite:false,
       backwardFromCompositeEnd:true,terminalNonlocalShock:true,terminalNonlocalShockEnd:true,forwardLead:false})
     setFreeConstructionVisibility({})
     // S_s ends on S^+ (Bethe–Wendroff). The composite K_s ends on S^- at Q_k^-, where its speed reaches
     // lambda_s(U_L), and the nonlocal shock starts there: Q_k^- is the junction K_s -> S_s^nl and is shown.
     // The forward Hugoniot from P_s to that Q_k^- is an auxiliary arc, not a wave: its speed rises and falls.
     setShowForwardNonlocalLead(false)
     setForwardSonicPointVisibility({});setSlowNonlocalStartVisibility(true)
   }
   if(mode==='fast'){
     setVisibleFastArcs({'local-shock':true,rarefaction:true,composite:true,'nonlocal-shock':true})
     // Its points: P_f, the inflection J_f, DS_f and the sonic junctions where S_f ends and where
     // S_f^nl starts. The other points of H^back(U_R) ∩ S^- are not on the wave and are turned off.
     setShowBackwardMinusJunction(false)
     for(const show of [setShowBackwardCharacteristicPoint,setShowFastInflectionJunction,setShowFastMinus,
       setShowFastPlus,setShowFastDs])show(true)
   }
   if(mode==='reflected'){
     setHiddenReflectedArcs({});setShowReflectedFastWave(true)
     // Its points: P_f, the inflection (J_f)^†, (DS_f)^† and its sonic junctions. Other sonic
     // points left on by an earlier U_R (kept by index) are turned off.
     setReflectedSonicVisibility({})
     for(const show of [setShowBackwardCharacteristicPoint,setShowReflectedInflectionJunction,setShowReflectedMinus,
       setShowReflectedPlus,setShowReflectedDs])show(true)
   }
 }
 // Without the junction at P_M every arc of the slow and of the reflected fast wave is shown.
 // Joining them again brings back the arcs that were shown before.
 const arcsBeforeWholeWaves=useRef(null)
 const changeJoinAtMiddle=joined=>{
   if(joined){
     arcsBeforeWholeWaves.current?.forEach(([value,restore])=>restore(value))
     arcsBeforeWholeWaves.current=null
   }else{
     arcsBeforeWholeWaves.current=[
       [forwardShockArcVisibility,setStoredForwardShockArc],[leftSeededRarefactionVisibility,setShowLeftSeededRarefaction],
       [nonlocalShockVisibility,setStoredShowNonlocalShock],[seededKsVisibility,setShowSeededKs],
       [continuationVisibility,setContinuationVisibility],
       [hiddenReflectedArcPreference,setStoredHiddenReflectedArcs],[reflectedFastWaveVisibility,setStoredShowReflectedFastWave],
     ]
     for(const show of [setStoredForwardShockArc,setShowLeftSeededRarefaction,setStoredShowNonlocalShock,
       setShowSeededKs,setStoredShowReflectedFastWave])show(true)
     setStoredHiddenReflectedArcs({})
     setContinuationVisibility(old=>({...old,rarefaction:true,composite:true,terminalNonlocalShock:true}))
   }
   setJoinAtMiddle(joined)
 }
 const joinAtMiddleRow=<SceneVisibilityRow label="Ligar as ondas em P_M" checked={joinAtMiddle&&Boolean(builtSceneCandidate)} disabled={!builtSceneCandidate}
   description={builtSceneCandidate?'Desligado, a onda lenta e a rápida refletida aparecem completas, sem corte no ponto intermediário.':
     'Disponível depois de Construir na Variedade, quando há um encontro.'}
   onChange={event=>changeJoinAtMiddle(event.target.checked)}>
   Ligar as ondas em <MathLabel>P_M</MathLabel>
 </SceneVisibilityRow>
 // Points of the slow wave, listed in its panel: P_s, where S_s ends on S^+ and where the
 // nonlocal shock starts on S^-.
 // The slow wave continued from Q_k^{forw,+}, the end of S_s: its arcs join the slow wave's arcs
 // (the Hugoniot arcs as auxiliary ones) and its points the slow wave's points.
 const continuationNotation=slowSonicContinuation
   ?sonicConstructionNotation(sonicConstructionSeed.index,sonicConstructionEnds(sonicConstructionGeometry)):null
 const continuationRow=([id,label])=>{
   const [,panelLabel,color]=sonicConstructionRows.find(([rowId])=>rowId===id)
   return {id:`continuation-${id}`,tex:continuationNotation[id],label:label??panelLabel,color,
     checked:sonicConstructionVisibility[id]===true,onChange:event=>changeSonicConstructionVisibility(id,event.target.checked)}
 }
 const constructionPresence=sonicConstructionPresence(sonicConstructionGeometry)
 const continuationRows=rows=>continuationNotation?rows.filter(([id])=>constructionPresence[id]).map(continuationRow):[]
 const continuationArcs=continuationRows([['backwardArc'],['rarefaction','Rarefação não local'],['composite','Composta não local'],
   ['forwardArc'],['backwardFromComposite'],['forwardLead'],['terminalNonlocalShock','Choque não local']])
 const continuationPoints=continuationRows([
   ['characteristicPoint','Início da rarefação não local'],
   ['inflectionPoint','Inflexão da rarefação não local'],
   ['compositeIntersection',sonicConstructionGeometry?.composite?.intersection==='double-sonic'?'Composta não local na dupla sônica':'Fim da composta não local'],
   ['backwardFromCompositeEnd',sonicConstructionGeometry?.compositeBackward?.end?.intersection==='double-sonic'?'Hugoniot backward na dupla sônica':'Início do choque não local'],
 ])
   .map(({id,tex,label,color,checked,onChange})=>[id,tex,label,color,checked,visible=>onChange({target:{checked:visible}})])
 const slowWavePointRows=slowArc3D||selectedSS||showShockConstruction?[
   ['Ps','P_s','Início da onda lenta','#ff9f0a',showForwardCharacteristicPoint,setShowForwardCharacteristicPoint],
   ...slowShockSonicEndIds.flatMap(id=>{
     const point=forwardPlusReport?.points.find(q=>q.id===id)
     return point?[[id,sonicIntersectionTex(point,forwardPlusReport.sonicSide,forwardPlusReport.kind),'Fim do choque local lento',
       sonicFibreKinds.forward.color,Boolean(visibleForwardPlusPoints[id]),visible=>changeForwardPlusPoint(id,visible)]]:[]
   }),
   ...(slowNonlocalSonicStart?[[slowNonlocalSonicStart.id,sonicIntersectionTex(slowNonlocalSonicStart,forwardSonicReport.sonicSide,forwardSonicReport.kind),
     'Início do choque não local lento',sonicFibreKinds.forward.color,Boolean(forwardSonicPointVisibility[slowNonlocalSonicStart.id]),
     visible=>changeForwardSonicPoint(slowNonlocalSonicStart.id,visible)]]:[]),
   ...(slowArc3D?.points.length>1&&slowArc3D.coincidence?[['slow-coincidence','E_{1,s}','Ponto final na coincidência',
     slowWaveArcColors.rarefaction,showSlowRarefactionCoincidence,setShowSlowRarefactionCoincidence]]:[]),
   ...(showInflectionConstruction&&slowNonlocalEndpoint?[['slow-nonlocal-end',slowNonlocalEndTex,'Fim do choque não local lento',
     slowWaveArcColors.nonlocalShock,showSlowNonlocalEnd,setShowSlowNonlocalEnd]]:[]),
   ...continuationPoints,
   ...(continuationNotation&&terminalForwardPlusPoint?[[`continuation-end`,
     sonicIntersectionTex(terminalForwardPlusPoint,forwardPlusReport.sonicSide,forwardPlusReport.kind),'Fim do choque não local',
     slowWaveArcColors.nonlocalShock,sonicConstructionVisibility.terminalNonlocalShockEnd===true,
     visible=>changeSonicConstructionVisibility('terminalNonlocalShockEnd',visible)]]:[]),
 ]:[]
 // The isolated wave is turned on again whenever the data or its construction change.
 const [waveIsolation,setWaveIsolation]=useWorkspacePreference('scene.waveIsolation','all')
 // Físico beside the scene, as beside the (u,v) plane in Estados.
 const [show3dPhysical,setShow3dPhysical]=useWorkspacePreference('3d.showPhysical',false)
 const [physical3dWidth,setPhysical3dWidth]=useWorkspacePreference('3d.physicalWidth',520)
 const physical3dVisible=activeWorkspace==='3d'&&show3dPhysical&&!exploration3d
 const isolationKey=JSON.stringify([waveIsolation,p,riemannStates.left,riemannStates.right,slowConstruction,seededWavesPending,
   forwardPlusReport?.points?.map(q=>q.id),sonicConstructionSeed?.id??null,slowNonlocalSonicStart?.id??null])
 const revealRef=useRef(revealIsolatedWave)
 revealRef.current=revealIsolatedWave
 useEffect(()=>{
   if(waveIsolation!=='all'&&!seededWavesPending)revealRef.current(waveIsolation)
 },[isolationKey,waveIsolation,seededWavesPending])
 const [showBackwardCharacteristicPoint,setShowBackwardCharacteristicPoint]=useState(true)
 const [showLeftRiemannHugoniot,setShowLeftRiemannHugoniot]=useState(false)
 const [showRightRiemannHugoniot,setShowRightRiemannHugoniot]=useState(false)
 const [pointVisibility,setPointVisibility]=useState({left:true,right:true,middle:true})
 const togglePointVisibility=id=>setPointVisibility(previous=>({...previous,[id]:!previous[id]}))
 const [showBTMinus,setShowBTMinus]=useState(false)
 const [showSecondaryLeft,setShowSecondaryLeft]=useState(false)
 const [showSecondaryRight,setShowSecondaryRight]=useState(false)
 const secondaryBifurcations=useMemo(()=>secondaryBifurcationPaths(p,{tauMin,tauMax,YMin,YMax}),[p,tauMin,tauMax,YMin,YMax])
 const [showHysteresisMinus,setShowHysteresisMinus]=useState(false)
 const [showHysteresisPlus,setShowHysteresisPlus]=useState(false)
 const [showBTPlus,setShowBTPlus]=useState(false)
 const [showHopfMinus,setShowHopfMinus]=useState(false)
 const [showHopfPlus,setShowHopfPlus]=useState(false);const [showCoincidenceSaturationForward,setShowCoincidenceSaturationForward]=useState(false);const [showCoincidenceSaturationBackward,setShowCoincidenceSaturationBackward]=useState(false);const [showBtMinusSaturation,setShowBtMinusSaturation]=useState(false);const [traceVisibility,setTraceVisibility]=useState({});const shownTraces=useMemo(()=>visibleCharacteristicTraces(traceVisibility,p,{tauMin,tauMax}),[traceVisibility,p,tauMin,tauMax]);const [showBtPlusSaturation,setShowBtPlusSaturation]=useState(false);const [showHysteresisSaturationForward,setShowHysteresisSaturationForward]=useState(false);const [showHysteresisSaturationBackward,setShowHysteresisSaturationBackward]=useState(false);const [showHysteresisPlusSaturationForward,setShowHysteresisPlusSaturationForward]=useState(false);const [showHysteresisPlusSaturationBackward,setShowHysteresisPlusSaturationBackward]=useState(false)
 const characteristicVisibilitySnapshot=useRef(null)
 const toggleCharacteristicGroup=()=>{
   if(characteristicVisibilitySnapshot.current){
     const previous=characteristicVisibilitySnapshot.current
     characteristicVisibilitySnapshot.current=null
     setShowCharacteristicSlow(previous.slow)
     setShowCharacteristicFast(previous.fast)
   }else if(!showCharacteristicSlow&&!showCharacteristicFast){
     setShowCharacteristicSlow(true)
     setShowCharacteristicFast(true)
   }else{
     characteristicVisibilitySnapshot.current={slow:showCharacteristicSlow,fast:showCharacteristicFast}
     setShowCharacteristicSlow(false)
     setShowCharacteristicFast(false)
   }
 }
 const selectSingularity=q=>{setSelectedCurve3d(null);setSelectedSingularity(q);if(q?.kind==='infinity')setLocalChartOpen(true)}
 const fit3DView=()=>{const clampScale=x=>Math.max(.05,Math.min(4,x));setAxisScale({tau:clampScale(8/Math.max(.25,tauMax-tauMin)),Y:clampScale(5/Math.max(.25,YMax-YMin)),zc:1.8})}
 const openPointInspection=()=>{
   setActivity3dLeft('point')
   setDesktop3dControls(true)
   setDesktop3dInspection(true)
   setExploration3d(false)
   
 }
 const togglePointInspection=()=>{
   setInspectionPicking(!inspectionPicking)
   setInspectedSceneSelection(null)

   if(!inspectionPicking)openPointInspection()
   else if(activity3dLeft==='point')setActivity3dLeft('points')
 }
 const inspectSceneSample=(sample,curveName=null,curveId=null,note=null)=>{
   setPoint(sample)
   setSelectedCurve3d(null)
   setSelectedSingularity(null)
   setInspectedSceneSelection(inspectionPicking?{label:curveName,sample,curveId,note}:null)
   if(inspectionPicking)openPointInspection()

 }
 const [intersectionPointVisibility,setIntersectionPointVisibility]=useState({})
 const inspectWavePoint3D=q=>{if(!q||![q.tau,q.Y,q.zc].every(Number.isFinite))return;setPoint(q);setLiftedInspection(previous=>({point:q,serial:(previous?.serial??0)+1}));setActiveWorkspace('3d')}
 const fitSamplingWindow3D=({tauMin,tauMax,YMin,YMax})=>{
   setChainFitRequest({min:[tauMin,YMin,-1],max:[tauMax,YMax,1]})
 }
 // The layers an experiment can name, each with its value and its setter.
 const experimentLayers={
   E:[showCoincidence,setShowCoincidence],J:[showJ,setShowJ],
   'B-':[showSecondaryLeft,setShowSecondaryLeft],'B+':[showSecondaryRight,setShowSecondaryRight],
   'BT-':[showBTMinus,setShowBTMinus],'BT+':[showBTPlus,setShowBTPlus],
   'Hys-':[showHysteresisMinus,setShowHysteresisMinus],'Hys+':[showHysteresisPlus,setShowHysteresisPlus],
   DS:[showDS,setShowDS],
   'C-slow':[showCharacteristicSlow,setShowCharacteristicSlow],'C-fast':[showCharacteristicFast,setShowCharacteristicFast],
   'S-':[showSMinus,setShowSMinus],'S+':[showSPlus,setShowSPlus],
   'K-':[showKMinus,setShowKMinus],'K+':[showKPlus,setShowKPlus],
   'H-left':[showLeftRiemannHugoniot,setShowLeftRiemannHugoniot],'H-right':[showRightRiemannHugoniot,setShowRightRiemannHugoniot],
 }
 // A built-in study adds to its experiment what the article figure needs
 // besides its layers: the panel that reads it, the domain and the scale.
 // It turns nothing on or off: what is shown is the experiment's layers and
 // what the user has on. It returns the workspace where the study is shown.
 const showStudy=(study,experiment)=>{
   const left=experiment.states.left
   if(study==='bt-real-poles'){
     setStatePanelRequest({panel:'curves'})
     setTauMin(-1)
     setTauMax(12)
     setAxisScale({tau:.16,Y:.25,zc:1.8})
     setPoint({tau:0,Y:0,zc:0})
     return 'states'
   }
   const figure3=study.match(/^isaacson-figure-(a|3bd|e|f|6a|6b)$/)?.[1]
   if(figure3){
     const waveFigure=figure3==='6a'?'a':figure3==='6b'?'b':null
     setStatePanelRequest({panel:'inspection',hugoniotStudy:figure3,waveFigure,selectWaveFigure:figure=>openStudy(figure3Entry(`6${figure}`))})
     return 'states'
   }
   const figure7=study.match(/^isaacson-figure-7(.+)$/)?.[1]
   if(figure7&&figure7Cases[figure7]){
     setStatePanelRequest({panel:'chains',figure7,selectFigure7:id=>openStudy(figure7Entry(id))})
     return 'states'
   }
   const composite=isaacsonCompositeFigures[study.match(/^isaacson-composite-(slow|fast)$/)?.[1]]
   if(composite){
     setStatePanelRequest({panel:'inspection',compositeStudy:composite})
     return 'states'
   }
   const sonicIndex=Number(study.match(/^sonic-shock-(\d+)$/)?.[1])
   if(sonicIndex&&left){
     const seed=forwardSonicIntersections(left,experiment.flux,'plus').points.find(point=>point.index===sonicIndex)
     if(seed)setSonicConstructionSeedId(seed.id)
     setExploration3d(false)
     setDesktop3dInspection(true)
     setDesktop3dControls(true)
     setActivity3dLeft('waves')
     return '3d'
   }
   const schaeffer=[...schaefferShearerExamples,...symmetricSchaefferShearerExamples]
     .find(example=>study===`schaeffer-shearer-${example.id}`)
   if(schaeffer){
     if(['iia','iib','iic'].includes(schaeffer.id))fitSamplingWindow3D(schaeffer.domain)
     setTauMin(schaeffer.domain.tauMin)
     setTauMax(schaeffer.domain.tauMax)
     setYMin(schaeffer.domain.YMin)
     setYMax(schaeffer.domain.YMax)
     setAxisScale({...schaeffer.axisScale})
     setPoint({tau:0,Y:0,zc:0})
     setActivity3dLeft('surfaces')
     setDesktop3dControls(true)
     return '3d'
   }
   return null
 }
 // Every experiment, from the menu or from a file, is opened here: the flux,
 // the states, the construction and the window of the plane it names, and
 // the study it shows. Its layers are applied only when asked (after the
 // defaults are restored); otherwise the layers on now are left as they are.
 const openExperiment=(experiment,source=null,{layers:applyLayers=false}={})=>{
   const flux={...experiment.flux}
   const states={left:experiment.states.left&&[...experiment.states.left],right:experiment.states.right&&[...experiment.states.right]}
   setChainFitRequest(null)
   setConstructionInputs(null)
   setProfileSnapshot(null)
   setSelectedRiemannCandidate(-1)
   setSonicConstructionSeedId(null)
   setP(flux,'Experimento · '+experiment.title)
   setRiemannStates(states)
   setLoadedChainExample(experiment.construction
     ?{pattern:experiment.construction.pattern,p:flux,riemannStates:states,fit:!experiment.stateWindow}:null)
   if(experiment.stateWindow){
     const view={window:{...experiment.stateWindow},tangencyVisibility:statePointViewRef.current?.tangencyVisibility??{}}
     statePointViewRef.current=view
     setRestoredStatePointView({view})
   }
   if(applyLayers&&experiment.layers){
     characteristicVisibilitySnapshot.current=null
     for(const id of LAYER_IDS)experimentLayers[id][1](experiment.layers.includes(id))
   }
   const workspace=experiment.study?showStudy(experiment.study,experiment):'states'
   // The 3D view saved with the experiment replaces the one its study sets.
   const saved3d=experiment.view3d
   if(saved3d?.axisScale)setAxisScale({...saved3d.axisScale})
   if(saved3d?.samplingWindow){
     const window=saved3d.samplingWindow
     setTauMin(window.tauMin);setTauMax(window.tauMax);setYMin(window.YMin);setYMax(window.YMax)
   }
   setLoadedStudy(experiment.study&&workspace?{id:experiment.study,p:flux,riemannStates:states}:null)
   setEditingSource(source)
   setExperimentStatus((experiment.study&&!workspace?'Estudo desconhecido; abertos o fluxo e os estados · ':'Experimento aberto · ')+experiment.title)
   setActiveWorkspace(workspace??'states')
   setOpenHeaderMenu(null)
 }
 const [loadedStudy,setLoadedStudy]=useState(null)
 const [pendingLoad,setPendingLoad]=useState(null)
 const [showExperimentAdmin,setShowExperimentAdmin]=useState(false)
 const closeExperimentAdmin=useCallback(()=>setShowExperimentAdmin(false),[])
 // Opening asks whether the layers and the view now active stay as they are
 // or go back to their defaults first.
 const requestExperiment=(experiment,source=null)=>{setOpenHeaderMenu(null);setPendingLoad({experiment,source})}
 const presetSource=entry=>({kind:'preset',key:storedExperimentKey(entry),name:entry.title,title:entry.title})
 const openEntry=entry=>requestExperiment(storedExperiment(entry),presetSource(entry))
 // Moving between the figures of one study keeps everything else.
 const openStudy=entry=>openExperiment(storedExperiment(entry),presetSource(entry))
 const cancelLoad=useCallback(()=>{setPendingLoad(null);forgetLinkedProblem()},[])
 const keepAndOpen=()=>{const load=pendingLoad;setPendingLoad(null);if(load)openExperiment(load.experiment,load.source)}
 const resetAndOpen=()=>{const load=pendingLoad;setPendingLoad(null);if(load)onRestart?onRestart(load):openExperiment(load.experiment,load.source,{layers:true})}
 const openedInitialLoad=useRef(false)
 const openInitialLoad=useEffectEvent(load=>{
   if(load.experiment)openExperiment(load.experiment,load.source,{layers:true})
   else setExperimentStatus('O link do problema está incompleto ou danificado.')
 })
 // A link pasted over the address of an open app asks like any experiment.
 const openPastedLink=useEffectEvent(()=>{
   const load=linkedProblem()
   if(load?.experiment)requestExperiment(load.experiment)
   else if(load)setExperimentStatus('O link do problema está incompleto ou danificado.')
 })
 useEffect(()=>{
   const listen=()=>openPastedLink()
   window.addEventListener('hashchange',listen)
   return ()=>window.removeEventListener('hashchange',listen)
 },[])
 // The address keeps the linked problem, so that reloading opens it again,
 // until the flux or the states are changed.
 const linkOnScreen=useRef(false)
 useEffect(()=>{
   const linked=linkedProblem()?.experiment
   if(!linked)return
   if(isSameProblem(linked,p,riemannStates))linkOnScreen.current=true
   else if(linkOnScreen.current){linkOnScreen.current=false;forgetLinkedProblem()}
 },[p,riemannStates])
 const copyProblemLink=async()=>{
   const hash=problemHash(captureExperiment())
   setOpenHeaderMenu(null)
   try{
     await navigator.clipboard.writeText(window.location.href.split('#')[0]+hash)
     setExperimentStatus('Link do problema copiado.')
   }catch{
     // Without access to the clipboard the address bar holds the link.
     window.history.replaceState(null,'',hash)
     linkOnScreen.current=true
     setExperimentStatus('O link do problema está na barra de endereço.')
   }
 }
 useEffect(()=>{
   if(!initialLoad||openedInitialLoad.current)return
   openedInitialLoad.current=true
   openInitialLoad(initialLoad)
 },[initialLoad])
 useEffect(()=>{
   // Blocked site data makes even reading localStorage throw.
   try{convertStoredExperiments(globalThis.localStorage)}catch{/* nothing to convert */}
 },[])
 const requestedComposite=statePanelRequest?.compositeStudy
 const articleComposite=requestedComposite&&isIsaacsonFigure3Flux(p)&&['left','right'].every(side=>
   riemannStates[side]?.every((value,index)=>value===requestedComposite[side][index]))?requestedComposite:null
 // The experiment of what is open now: the flux and the states, the
 // construction if one was asked for, the window of the plane if it is not
 // the default one, the study if it still matches them, the layers, and the
 // 3D view (visual scale and sampling window).
 const captureExperiment=()=>{
   const candidate=profileCandidates[selectedRiemannCandidate]
   const window=statePointViewRef.current?.window
   const defaultWindow=!window||Object.keys(DEFAULT_STATE_WINDOW).every(key=>window[key]===DEFAULT_STATE_WINDOW[key])
   const study=loadedStudy?.p===p&&loadedStudy.riemannStates===riemannStates?loadedStudy.id:undefined
   return createExperiment({
     title:editingSource?.title??'Experimento',flux:p,states:riemannStates,
     construction:constructionRequested&&riemannStates.left&&riemannStates.right?{pattern:candidate?.pattern??candidate?.kind??null}:undefined,
     stateWindow:defaultWindow?undefined:{...window},
     study,
     layers:LAYER_IDS.filter(id=>experimentLayers[id][0]),
     view3d:{axisScale:{...axisScale},samplingWindow:{tauMin,tauMax,YMin,YMax}},
   })
 }
 const saveOpenedExperiment=async()=>{
   try{
     const json=serializeExperiment(captureExperiment())
     if(editingSource.kind==='preset')localStorage.setItem(editingSource.key,json)
     else{
       const file=await editingSource.handle.getFile()
       if(file.lastModified!==editingSource.lastModified){
         throw new Error('O arquivo mudou fora do app. Reabra-o antes de salvar.')
       }
       const writable=await editingSource.handle.createWritable()
       try{
         await writable.write(json)
         await writable.close()
       }catch(error){
         await writable.abort().catch(()=>{})
         throw error
       }
       const updated=await editingSource.handle.getFile()
       setEditingSource(previous=>previous===editingSource?{...previous,lastModified:updated.lastModified}:previous)
     }
     setExperimentStatus('Alterações salvas · '+editingSource.name)
     setOpenHeaderMenu(null)
   }catch(error){setExperimentStatus('Falha ao salvar o experimento: '+error.message)}
 }
 const saveExperimentLabel='Salvar alterações no experimento aberto'
 const experimentReadOnly=editingSource?.kind==='read-only-file'
 const experimentReadOnlyMessage='Este navegador abriu o arquivo apenas para leitura. Para editar o original, abra o app em localhost ou HTTPS num navegador compatível e reabra o arquivo.'
 const experimentSaveTool=(
   <div className="workspaceToolbarGroup">
     <button type="button" aria-label={saveExperimentLabel}
       title={experimentReadOnly?experimentReadOnlyMessage:saveExperimentLabel}
       disabled={!editingSource||experimentReadOnly}
       onClick={saveOpenedExperiment}>
       <TablerNavIcon name="save"/>
     </button>
   </div>
 )
 const fileSource=(experiment,name,handle=null,lastModified=null)=>({kind:handle?'file':'read-only-file',name,title:experiment.title,handle,lastModified})
 const openExperimentFile=async()=>{
   if(typeof window.showOpenFilePicker!=='function'){
     importRef.current?.click()
     return
   }
   try{
     const [handle]=await window.showOpenFilePicker({types:[{description:'JSON',accept:{'application/json':['.json']}}]})
     const file=await handle.getFile()
     const experiment=parseExperiment(await file.text())
     requestExperiment(experiment,fileSource(experiment,file.name,handle,file.lastModified))
   }catch(error){if(error.name!=='AbortError')setExperimentStatus('Falha ao abrir o experimento: '+error.message)}
 }
 const exportExperiment=()=>{
   try{
     const blob=new Blob([serializeExperiment(captureExperiment())],{type:'application/json'})
     const url=URL.createObjectURL(blob)
     const a=document.createElement('a')
     a.href=url
     a.download=`wave-experiment-v${metadata.version}.json`
     a.click()
     URL.revokeObjectURL(url)
     setExperimentStatus('Experimento exportado.')
   }catch(error){setExperimentStatus('Falha ao exportar: '+error.message)}
 }
 // The published experiments with the ones saved in this browser on top, in one
 // file that can replace src/experiment/curatedExperiments.json without losing
 // the published entries this browser never saved.
 const exportSavedExperiments=()=>{
   try{
     const saved=savedMenuExperiments(globalThis.localStorage)
     const count=Object.keys(saved).length
     if(!count){setExperimentStatus('Nenhum experimento do menu foi salvo neste navegador.');return}
     const merged={...curatedExperimentMap(),...saved}
     const file=Object.fromEntries(Object.keys(merged).sort().map(id=>[id,merged[id]]))
     const blob=new Blob([JSON.stringify(file,null,2)+'\n'],{type:'application/json'})
     const url=URL.createObjectURL(blob)
     const a=document.createElement('a')
     a.href=url
     a.download='curatedExperiments.json'
     a.click()
     URL.revokeObjectURL(url)
     setExperimentStatus(`Exportados ${count} experimentos salvos.`)
     setOpenHeaderMenu(null)
   }catch(error){setExperimentStatus('Falha ao exportar: '+error.message)}
 }
 const importExperiment=async event=>{
   const file=event.target.files?.[0]
   event.target.value=''
   if(!file)return
   try{
     const experiment=parseExperiment(await file.text())
     requestExperiment(experiment,fileSource(experiment,file.name))
   }catch(error){setExperimentStatus('Falha ao importar: '+error.message)}
 }

 const z=useMemo(()=>zFromZc(point.zc),[point.zc]),state=useMemo(()=>waveState(point.tau,point.Y,z,p),[point,z,p]),hugoniotSpectrum=useMemo(()=>hugoniotSpectralDiagnostic(state,p),[state,p]),charts=chartCoordinates(z),delta=state.kind==='regular'?discriminant(state.Ubar,p):NaN,sonic=useMemo(()=>sonicData(point.tau,z,p),[point.tau,z,p]),rare=useMemo(()=>rarefactionField(point.tau,z,p),[point.tau,z,p])
 const stateSpaceActive=activeWorkspace==='states'
 const rareSingularities=useMemo(()=>rarefactionSingularities(p,tauMin,tauMax),[p,tauMin,tauMax])
 const infinityRare=useMemo(()=>infinityRarefactionSingularities(p),[p])
 const nearestRare=useMemo(()=>rareSingularities.length?rareSingularities.reduce((a,b)=>Math.hypot(b.tau-point.tau,b.zc-point.zc)<Math.hypot(a.tau-point.tau,a.zc-point.zc)?b:a):null,[rareSingularities,point.tau,point.zc])
 const selectedRare=selectedSingularity?.kind==='finite'?rareSingularities[selectedSingularity.index]??null:selectedSingularity?.kind==='infinity'?infinityRare[0]??null:null
 const degeneracies=useMemo(()=>{const out=[];for(let i=0;i<=720;i++){const zh=-.999+1.998*i/720,zz=zFromZc(zh),f=fiber(zz,0,p);if(f.D<1e-6)out.push({zh,kind:f.kind})}return out},[p])
 const sharedLoci=useMemo(()=>sharedProjectedLoci(p,{tauMin,tauMax,YMin,YMax}),[p,tauMin,tauMax,YMin,YMax]);
 const stateLocusWindow=useMemo(()=>({tauMin,tauMax,YMin,YMax}),[tauMin,tauMax,YMin,YMax]);
 const inflectionCoincidence=useMemo(()=>YMin<=0&&YMax>=0
   ?inflectionCoincidenceStatePoints(p).filter(({tau})=>tau>=tauMin&&tau<=tauMax):[],[p,tauMin,tauMax,YMin,YMax])
 // On the whole manifold: the plane projects all of them, the scene shows those in its window.
 const curveIntersections=useMemo(()=>lociIntersections(p).map(point=>({...point,
   color:lociIntersectionColors[point.kind]??(resolvedTheme==='light'?'#253748':'#f1f5f9')})),[p,resolvedTheme])
 const intersectionPoints=useMemo(()=>{
   return [
     ...curveIntersections.filter(({tau,Y})=>tau>=tauMin&&tau<=tauMax&&Y>=YMin&&Y<=YMax)
       .map(point=>({...point,shape:'square'})),
     ...inflectionCoincidence.map(({tau,Y,zc,index,tex})=>({tau,Y,zc,id:`j-e-${index-1}`,kind:'inflectionCoincidence',
       shape:'square',color:'#bd95b0',inspectionLabel:'Cruzamento da inflexão com a coincidência, onde chegam as bifurcações secundárias. Em Y=0, o traço e o determinante se anulam dos dois lados (condições de Bogdanov–Takens).',
       inspectionNote:index===1&&isBtRealPolesFlow(p)
         ?'Na Variedade 3D, a inflexão e a coincidência se cruzam com um ângulo muito pequeno. Elas são tangentes apenas na projeção 2D.':null,
       label:tex })),
     ...[
       [seededCurves3D.find(curve=>curve.family==='slow'&&curve.kind==='full'),'s',slowWaveArcColors.rarefaction],
       [seededCurves3D.find(curve=>curve.family==='fast'&&!curve.kind),'f',reflectedFastArcColors.rarefaction],
     ].flatMap(([orbit,family,color])=>{
       const {inflections,coincidences}=integralOrbitIntersections(orbit,p,{inflection:true,coincidence:true})
       return [
         ...inflections.map((point,index)=>({...point,Y:0,id:`j-${family}-${index}`,family,kind:'inflection',
           shape:'circle',color,label:`J_{${index+1},${family}}`})),
         ...coincidences.map((point,index)=>({...point,Y:0,id:`e-${family}-${index}`,family,kind:'coincidence',
           shape:'circle',color,label:`E_{${index+1},${family}}`})),
       ]
     }),
   ]
 },[tauMin,tauMax,YMin,YMax,curveIntersections,inflectionCoincidence,seededCurves3D,p])
 const stateLocusVisibility={E:[showCoincidence,setShowCoincidence],DS:[showDS,setShowDS],J:[showJ,setShowJ],'BT-':[showBTMinus,setShowBTMinus],'BT+':[showBTPlus,setShowBTPlus],'B-':[showSecondaryLeft,setShowSecondaryLeft],'B+':[showSecondaryRight,setShowSecondaryRight],'Hys-':[showHysteresisMinus,setShowHysteresisMinus],'Hys+':[showHysteresisPlus,setShowHysteresisPlus]};
 // E_{1,s} where the slow rarefaction ends on the coincidence is also the end point of the
 // slow wave: one point, one switch. Its marker is the wave's, so it is not drawn twice.
 const slowEnd=slowArc3D?.coincidence
 const slowEndIntersectionId=slowEnd&&intersectionPoints.find(q=>q.kind==='coincidence'&&q.family==='s'&&
   Math.hypot(q.tau-slowEnd.tau,q.zc-slowEnd.zc)<1e-4)?.id
 const isIntersectionVisible=point=>point.id===slowEndIntersectionId?showSlowRarefactionCoincidence:intersectionPointVisibility[point.id]??(point.loci?point.loci.every(id=>stateLocusVisibility[id][0]):
   point.kind==='inflectionCoincidence'?false:
   (point.family==='s'?showFullPsRarefaction:showRightSeededRarefaction)&&(point.kind==='inflection'?showJ:showCoincidence))
 const sceneIntersectionPoints=intersectionPoints.filter(point=>point.id!==slowEndIntersectionId)
   .map(point=>({...point,visible:isIntersectionVisible(point),explicitlyHidden:intersectionPointVisibility[point.id]===false}))
 const planeIntersections=curveIntersections.map(point=>({...point,visible:isIntersectionVisible(point)}))
 const setIntersectionVisible=(id,checked)=>setIntersectionPointVisibility(previous=>({...previous,[id]:checked}))
 const visibleSharedLoci=useMemo(()=>sharedLoci.filter(item=>item.id==='E'?showCoincidence:item.id==='DS'?showDS:showJ),[sharedLoci,showCoincidence,showDS,showJ]);
 const [showKMinusArrows,setShowKMinusArrows]=useState(false)
 const [showKMinusEquilibria,setShowKMinusEquilibria]=useState(false)
 const [showKMinusInfinityEquilibria,setShowKMinusInfinityEquilibria]=useState(false)
 const [showKMinusEvents,setShowKMinusEvents]=useState(false)
 const [plusFieldVisibility,setPlusFieldVisibility]=useState({})
 const [compositeAuditOpen,setCompositeAuditOpen]=useState({})
 const [compositeSeparatrixVisibility,setCompositeSeparatrixVisibility]=useState({})
 const compositeSeparatrices=useMemo(()=>[
   ...minusCompositeSeparatrixGeometry(p,{tauMin,tauMax,YMin,YMax},compositeSeparatrixVisibility),
   ...minusCompositeSeparatrixGeometry(p,{tauMin,tauMax,YMin:-YMax,YMax:-YMin},plusFieldVisibility)
     .map(branch=>({...branch,side:'plus',segments:branch.segments.map(segment=>
       segment.map(point=>({...point,y:-point.y})))})),
 ],[p,tauMin,tauMax,YMin,YMax,compositeSeparatrixVisibility,plusFieldVisibility])
 const plusEquilibria=useMemo(()=>[
   ...(plusFieldVisibility.finite?finiteMinusCompositeEquilibria(p,tauMin,tauMax,-YMax,-YMin)
     .map((point,i)=>({...point,Y:-point.Y,tex:String.raw`\Sigma_{+,${i+1}}`})):[]),
   ...(plusFieldVisibility.infinity?infinityMinusCompositeEquilibria(p)
     .map(point=>({...point,tex:point.tex.replace('\\Sigma_{-,','\\Sigma_{+,')})):[]),
 ],[p,tauMin,tauMax,YMin,YMax,plusFieldVisibility])
 const compositeEquilibria=useMemo(()=>showKMinusEquilibria?finiteMinusCompositeEquilibria(p,tauMin,tauMax,YMin,YMax):[],[showKMinusEquilibria,p,tauMin,tauMax,YMin,YMax])
 useEffect(()=>{
   try{
     if(activeWorkspace==='3d'&&showKMinus&&showSMinus&&p===defaultCoefficients&&
       tauMin===-1&&tauMax===1&&YMin===-6&&YMax===6){
       sessionStorage.setItem('wave-lab-composite-view','visible')
     }else sessionStorage.removeItem('wave-lab-composite-view')
   }catch{/* Storage may be unavailable. */}
 },[activeWorkspace,showKMinus,showSMinus,p,tauMin,tauMax,YMin,YMax])
 const prepareKMinus=activeWorkspace==='3d'&&(showKMinus||showKMinusArrows||showKMinusEvents)
 const auditComposite=showKMinusEvents||Boolean(compositeAuditOpen.minus||compositeAuditOpen.plus)
 const prepareKPlus=activeWorkspace==='3d'&&showKPlus
 const compositeRequest=useMemo(()=>({p,tauMin,tauMax,options:{
   showMinus:prepareKMinus,showPlus:prepareKPlus,YMin,YMax,auditContinuation:auditComposite,
 }}),[p,tauMin,tauMax,prepareKMinus,prepareKPlus,YMin,YMax,auditComposite])
 const compositeGeometryKey=JSON.stringify([p,tauMin,tauMax,YMin,YMax])
 const [compositeResult,setCompositeResult]=useState(null)
 const lastCompositeResult=useRef(null)
 useEffect(()=>{
   const {p,tauMin,tauMax,options}=compositeRequest
   if(!options.showMinus&&!options.showPlus)return
   const cached=lastCompositeResult.current
   if(cached?.key===compositeGeometryKey&&
     (!options.showMinus||cached.options.showMinus)&&(!options.showPlus||cached.options.showPlus)&&
     (!options.auditContinuation||cached.options.auditContinuation))return
   let worker
   const publish=geometry=>{
     const result={key:compositeGeometryKey,options,geometry}
     lastCompositeResult.current=result
     startTransition(()=>setCompositeResult(result))
   }
   const fallback=()=>{
     // A failure leaves the composite layers empty instead of throwing again.
     try{publish(buildCompositeSceneData(p,tauMin,tauMax,options))}
     catch(error){console.error(error);publish(null)}
   }
   try{
     worker=new Worker(new URL('./geometry/composite/composite.worker.js',import.meta.url),{type:'module'})
     worker.onmessage=({data})=>publish(data)
     worker.onerror=()=>{
       worker.terminate()
       fallback()
     }
     worker.postMessage(compositeRequest)
   }catch{
     worker?.terminate()
     fallback()
   }
   return ()=>worker?.terminate()
 },[compositeRequest,compositeGeometryKey])
 const currentCompositeResult=compositeResult?.key===compositeGeometryKey?compositeResult:null
 const compositeSceneGeometry=currentCompositeResult?.geometry??emptyCompositeScene
 const compositeDiagnostics=useMemo(()=>compositeSceneDiagnostics(compositeSceneGeometry),[compositeSceneGeometry])
 const waveJunctionVisibility={middleConnectionAvailability:{middle:Boolean(riemannStates.left&&riemannStates.right&&trimmedWaveNotation.middle),forward:Boolean(riemannStates.left&&riemannStates.right&&trimmedWaveNotation.hasForwardConnection)},reflectedWaveJunctions,showKsDs,setShowKsDs,hasKsDs,showFastDs,setShowFastDs,showReflectedDs,setShowReflectedDs,showFastMinus,setShowFastMinus,showFastPlus,setShowFastPlus,showRarefactionJoin,setShowRarefactionJoin,showMiddlePoint,setShowMiddlePoint,showSlowMiddlePoint,setShowSlowMiddlePoint,showReflectedMinus,setShowReflectedMinus,showReflectedPlus,setShowReflectedPlus,showFastInflectionJunction,setShowFastInflectionJunction,showReflectedInflectionJunction,setShowReflectedInflectionJunction,hasFastInflection:rightJunctions.fastInflection?.length>0,hasFastInflectionEnd:Boolean(rightJunctions.fastInflectionEnd),hasBackwardMinus:rightJunctions.backwardMinus?.length>0,showBackwardMinusJunction,setShowBackwardMinusJunction,showInflectionJunction,setShowInflectionJunction}
 // Keep the hidden workspace mounted without recomputing its geometry on 3D edits.
 const lastStateSpacePanel=useRef(null)
 // Physical solution (x–t and profiles) of the chain selected in Cadeias, shown beside the plane.
 const physicalPanel={figure7Id:figure7Active?figure7Id:null,articleComposite,p,tauMin,tauMax,point,onSelectWavePoint:setPoint,
   hasRiemannStates:Boolean(riemannStates.left&&riemannStates.right),constructionRequested,profileCandidates,
   solution:solutionSnapshot?.candidates===profileCandidates?solutionSnapshot:null,riemannStates,candidatesStale,
   candidateIndex:displayedCandidateIndex,onSelectCandidate:selectRiemannCandidate}
 const stateSpacePanel=stateSpaceActive?(
   <StateSpaceDialog sphere={stateSphere} setSphere={setStateSphere} lightTheme={resolvedTheme==='light'} sharedXiState={sharedXi} onSharedXiChange={setSharedXi} physical={physicalPanel} statePointViewRef={statePointViewRef} restoredStatePointView={restoredStatePointView} onRestoreStatePointView={setRestoredStatePointView} radial={radial} setRadial={setRadial} stateProjection={stateProjection} setStateProjection={setStateProjection} experimentSaveTool={experimentSaveTool} figure7Active={figure7Active} articleComposite={articleComposite} nativeGenerators={nativeGeneratorProjection?.candidate===stateCandidate&&nativeGeneratorProjection?.p===p?nativeGeneratorProjection.source:null} ksConnection={ksStateConnection} showJ={showJ} curveIntersections={planeIntersections} onCurveIntersectionVisibility={setIntersectionVisible} sharedLoci={visibleSharedLoci} locusVisibility={stateLocusVisibility} locusWindow={activeWorkspace==='states'?stateLocusWindow:null} sonicMeshMode={sonicMeshMode} chainExample={chainExample} constructionRevision={constructionRevision} constructionRequested={constructionRequested} onBuildCandidates={buildCandidates} inline open onClose={()=>setActiveWorkspace('3d')} statePanelRequest={statePanelRequest} state={state} projectionRequest={projectionRequest} onInspectWavePoint3D={inspectWavePoint3D} pointVisibility={pointVisibility} onTogglePointVisibility={togglePointVisibility} showLeftRiemannHugoniot={showLeftRiemannHugoniot} setShowLeftRiemannHugoniot={setShowLeftRiemannHugoniot} showRightRiemannHugoniot={showRightRiemannHugoniot} setShowRightRiemannHugoniot={setShowRightRiemannHugoniot} p={p} tauMin={tauMin} tauMax={tauMax} showRarefaction={showRareCurves} riemannStates={riemannStates} onChangeRiemannState={figure7Active?(side,coords)=>{if(side==='right')changeRiemannState(side,coords)}:changeRiemannState} onProfileCandidates={updateProfileCandidates} onSolutionSelection={setSolutionSnapshot} selectedCandidateIndex={displayedCandidateIndex} onSelectCandidate={selectRiemannCandidate}/>
 ):lastStateSpacePanel.current
 // The panel element is new on every render, so this runs after every render while active.
 useLayoutEffect(()=>{
   if(stateSpaceActive)lastStateSpacePanel.current=stateSpacePanel
 })
 return <div className="app"><a className="skipToWorkspace" href="#scientific-workspace">Ir para o ambiente científico</a><header className="gwmlTopbar"><div className="gwmlTopbarBrand"><AppBrandLogo /><strong>Wave Manifold Lab</strong><HeaderHoverMenu id="info" label="Informações técnicas do laboratório" symbol={<InfoIcon/>} openId={openHeaderMenu} setOpenId={setOpenHeaderMenu} align="left"><div className="gwmlVersionPopover">
  <div className="gwmlVersionHeading"><strong>General Wave Manifold Lab</strong><small translate="no">{locale.translate('Versão')} {metadata.version}</small></div>
  <p translate="no">{locale.translate('Fluxo quadrático geral')}</p>
  <dl>
    <div><dt translate="no">{locale.translate('Carta finita')}</dt><dd><MathLabel>z</MathLabel></dd></div>
    <div><dt translate="no">{locale.translate('Carta recíproca')}</dt><dd><MathLabel>Z=1/z</MathLabel></dd></div>
    <div><dt translate="no">{locale.translate('Direção compactificada')}</dt><dd><MathLabel>z_c</MathLabel></dd></div>
  </dl>
</div></HeaderHoverMenu></div><nav className="headerActions" aria-label="Navegação científica principal">
  <div className="primaryNavigation" role="group" aria-label="Ambientes científicos">
    <button type="button" className={activeWorkspace==='states'?'currentEnvironment':''} aria-current={activeWorkspace==='states'?'page':undefined} onClick={()=>setActiveWorkspace('states')}>Estados</button>
    <button type="button" className={activeWorkspace==='3d'?'currentEnvironment':''} aria-current={activeWorkspace==='3d'?'page':undefined} onClick={()=>setActiveWorkspace('3d')}>Variedade</button>
    <button type="button" className={activeWorkspace==='parameters'?'currentEnvironment':''} aria-current={activeWorkspace==='parameters'?'page':undefined} onClick={()=>setActiveWorkspace('parameters')}>Parâmetros</button>
    <button type="button" className={activeWorkspace==='docs'?'currentEnvironment':''} aria-current={activeWorkspace==='docs'?'page':undefined} onClick={()=>setActiveWorkspace('docs')}>Documentação</button>
  </div>
  <div className="gwmlTopbarUtilities" role="group" aria-label="Ferramentas gerais">
    <span className="experimentStatus" role="status" title={experimentStatus||undefined}>{experimentStatus}</span>
    <HeaderHoverMenu id="experiment" label="Experimento" symbol={<TablerNavIcon name="experiment"/>} openId={openHeaderMenu} setOpenId={setOpenHeaderMenu} openOnHover={false}><div className="headerMenuItems experimentMenuItems">
      {experimentReadOnly
        ?<p className="workspaceSectionStatus">{experimentReadOnlyMessage}</p>
        :editingSource&&<button type="button" onClick={saveOpenedExperiment}>{saveExperimentLabel}</button>}
      <div className="experimentFileActions">
        <button type="button" onClick={openExperimentFile}>Abrir arquivo…</button>
        <button type="button" onClick={exportExperiment}>Salvar em arquivo…</button>
        <button type="button" onClick={copyProblemLink}
          title="Quem abrir o link vê o mesmo fluxo, U_L e U_R, com a cadeia e a janela do plano escolhidas">Copiar link do problema</button>
        {ExperimentAdmin&&<button type="button" onClick={()=>{setOpenHeaderMenu(null);setShowExperimentAdmin(true)}}
          title="Só em desenvolvimento: edita o padrão de cada experimento do menu">Admin dos experimentos…</button>}
        <button type="button" onClick={exportSavedExperiments}
          title="Baixa num só arquivo os experimentos do menu salvos neste navegador, para publicá-los no código">Exportar experimentos salvos…</button>
      </div>

      <fieldset className="chainExampleMenu">
        <legend>16 cadeias certificadas · Espaço de Estados</legend>
        {certifiedChainExamples.map(example=><button key={example.pattern} type="button"
          aria-label={`Cadeia certificada ${example.pattern}`} title={example.label??example.pattern}
          onClick={()=>openEntry(chainEntry(example,'certified'))}>{example.pattern}</button>)}
      </fieldset>
      <button type="button" onClick={()=>openEntry(btRealPolesEntry)}>Bogdanov–Takens com polos reais</button>
      {currentFluxExamples&&<details className="experimentSection">
        <summary>Fluxo atual</summary>
        <div className="experimentSectionContent">
          <CurrentFluxChainExamplesMenu result={currentFluxExamples} onLoadExample={example=>requestExperiment(currentFluxChainExperiment(example,p))}/>
        </div>
      </details>}
      <details className="experimentSection">
        <summary>Outros exemplos de cadeias</summary>
        <div className="experimentSectionContent">
          <fieldset className="chainExampleMenu">
            <legend>Exemplos de cadeias</legend>
            {chainExamples.map(example=>{
              const label=example.label??example.pattern
              return <button key={label} type="button" className={label.length>4?'chainExampleWide':undefined}
                aria-label={`Exemplo ${label}`} onClick={()=>openEntry(chainEntry(example,'examples'))}>
                {label}
              </button>
            })}
          </fieldset>
        </div>
      </details>
      <details className="experimentSection">
        <summary>Cadeias em fluxos fixos</summary>
        <div className="experimentSectionContent">
          <fieldset className="chainExampleMenu">
            <legend>Nove cadeias · fluxo quadrático fixo</legend>
            <p className="chainExampleNote"><MathLabel>{String.raw`F(u,v)=\left(u+\tfrac{uv}2,\,3v+\tfrac{uv}2\right)`}</MathLabel></p>
            {fixedQuadraticChainExamples.map(example=><button key={example.pattern} type="button"
              aria-label={`Fluxo quadrático fixo · ${example.pattern}`}
              onClick={()=>openEntry(chainEntry(example,'fixed-quadratic'))}>{example.pattern}</button>)}
          </fieldset>
          <FifteenChainExamplesMenu label="fluxo fixo do Caso II" presets={persistentChainExamples.horizontal}
            B2={horizontalExampleB2} onChangeB2={setHorizontalExampleB2} onLoadExample={example=>openEntry(chainEntry(example,'persistent-horizontal'))}/>
          <FifteenChainExamplesMenu label="fluxo fixo da fronteira I–II" presets={persistentChainExamples.boundary}
            B2={boundaryExampleB2} onChangeB2={setBoundaryExampleB2} onLoadExample={example=>openEntry(chainEntry(example,'persistent-boundary'))}/>
          <fieldset className="chainExampleMenu">
            <legend>15 cadeias · fluxo duplicado</legend>
            <p className="chainExampleNote"><MathLabel>{String.raw`F(u,v)=\left(v^2,\,2u(v+1)\right)`}</MathLabel></p>
            {fifteenDoubledFluxChainExamples.map(example=><button key={example.pattern} type="button"
              aria-label={`Fluxo duplicado · ${example.pattern}`}
              onClick={()=>openEntry(chainEntry(example,'doubled'))}>{example.pattern}</button>)}
          </fieldset>
        </div>
      </details>
      <details className="experimentSection">
        <summary>Artigos clássicos</summary>
        <div className="experimentSectionContent">
          <button type="button" onClick={()=>openEntry(figure3Entry('a'))}>Figura 3(a) · Hugoniot na Região IV</button>
          <button type="button" onClick={()=>openEntry(figure3Entry('3bd'))}>Figuras 3(b–d) · Transição entre setores</button>
          <button type="button" onClick={()=>openEntry(figure3Entry('e'))}>Figura 3(e) · Eixo negativo</button>
          <button type="button" onClick={()=>openEntry(figure3Entry('f'))}>Figura 3(f) · Origem</button>
          <button type="button" onClick={()=>openEntry(compositeEntry('slow'))}>Figuras 4(a) e 5 · Composta lenta</button>
          <button type="button" onClick={()=>openEntry(compositeEntry('fast'))}>Figuras 4(b) e 5 · Composta rápida</button>
          <button type="button" onClick={()=>openEntry(figure3Entry('6a'))}>Figura 6(a) · Curvas de onda no setor 1</button>
          <button type="button" onClick={()=>openEntry(figure3Entry('6b'))}>Figura 6(b) · Curvas de onda no setor 2</button>
          <details>
            <summary>Figura 7 · Problemas de Riemann</summary>
            {Object.entries(figure7Cases).map(([id,example])=><button type="button" key={id} onClick={()=>openEntry(figure7Entry(id))}>
              {`Figura 7(${id}) · ${example.label}`}
            </button>)}
          </details>
        </div>
      </details>
      <details className="experimentSection">
        <summary>Casos de Schaeffer–Shearer</summary>
        <div className="experimentSectionContent">
          {[
            ['Schaeffer–Shearer',schaefferShearerExamples],
            ['Variantes simétricas',symmetricSchaefferShearerExamples],
          ].map(([title,examples])=><fieldset className="chainExampleMenu" key={title}>
            <legend>{title}{examples===symmetricSchaefferShearerExamples?<MathText>{' · B₂=0'}</MathText>:''}</legend>
            {examples.map(example=><button key={example.id} type="button"
              aria-label={`Schaeffer–Shearer ${example.label}${example.B2===0?' · B₂=0':''}`}
              title={`B₁=${example.B1} · B₂=${example.B2}`}
              onClick={()=>openEntry(schaefferShearerEntry(example))}>{example.label}</button>)}
          </fieldset>)}
          <fieldset className="chainExampleMenu">
            <legend>Casos I–III · cadeias encontradas</legend>
            <select className="chainPresetSelect" aria-label="Subcaso das cadeias"
              value={chainPresetId} onChange={event=>setChainPresetId(event.target.value)}>
              {caseIToIIIChainExamples.map(preset=><option key={preset.id} value={preset.id}>
                {preset.label}
              </option>)}
            </select>
            {chainPreset.examples.map(example=><button key={example.pattern} type="button"
              aria-label={`Caso ${chainPreset.label} · ${example.pattern}`}
              title={`B₁=${chainPreset.B1} · B₂=${chainPreset.B2} · candidato numérico`}
              onClick={()=>openEntry(chainEntry(example,`case-${chainPreset.id}`))}>{example.pattern}</button>)}
            {chainPreset.id.startsWith('iii')&&<p className="chainExampleNote">
              <strong>KK excluída em todo o Caso III</strong><br />
              <MathLabel>{String.raw`0<B_1<1+B_2^2/4`}</MathLabel><br />
              {chainPreset.label} · <MathText>{`B₁=${chainPreset.B1.toLocaleString('pt-BR')} · B₂=${chainPreset.B2.toLocaleString('pt-BR')}`}</MathText><br />
              O choque sônico rápido tem velocidade menor que a do lento.
            </p>}
          </fieldset>
          <fieldset className="chainExampleMenu negativeKkMenu">
            <legend><MathText>{'KK para B₁ < 0'}</MathText></legend>
            {negativeB1KkExamples.map(example=><button key={`${example.B1},${example.B2}`} type="button"
              onClick={()=>openEntry(chainEntry(example,'negative-b1-kk'))}>
              {example.region}<br />
              <MathText>{`B₁=${example.B1.toLocaleString('pt-BR')} · B₂=${example.B2.toLocaleString('pt-BR')}`}</MathText>
            </button>)}
          </fieldset>
          {localContactChainExamples.map(({label,B1,B2,examples})=><fieldset key={label} className="chainExampleMenu">
            <legend>Contatos locais · {label}</legend>
            <p className="chainExampleNote"><MathText>{`B₁=${B1} · B₂=${B2}`}</MathText></p>
            {examples.map(example=><button key={example.pattern} type="button"
              aria-label={`Contato local · ${label} · ${example.pattern}`}
              onClick={()=>openEntry(chainEntry(example,`local-contact-${label}`))}>{example.pattern}</button>)}
          </fieldset>)}
          <fieldset className="chainExampleMenu">
            <legend>Caso IV · cadeias encontradas</legend>
            {caseIvChainExamples.map(example=><button key={example.pattern} type="button"
              aria-label={`Caso IV · ${example.pattern}`} title="B₁=8 · B₂=0,2 · candidato numérico"
              onClick={()=>openEntry(chainEntry(example,'case-iv'))}>{example.pattern}</button>)}
            <p className="chainExampleNote"><strong>KK excluída em todo o Caso IV</strong><br />
              <MathLabel>{String.raw`B_2^2<4(B_1-1)`}</MathLabel>. O choque sônico rápido tem velocidade menor que a do lento.
            </p>
          </fieldset>
        </div>
      </details>
      <details className="experimentSection">
        <summary>Choques sônicos</summary>
        <div className="experimentSectionContent">
          <div className="experimentSonicExamples">
            {sonicShockExamples.map(example=><button key={example.sonicIndex} type="button"
              onClick={()=>openEntry(sonicShockEntry(example))}>
              <MathLabel>{String.raw`Q_{${example.sonicIndex}}^{\mathrm{forw},+}`}</MathLabel> · {example.description}
            </button>)}
          </div>
          <fieldset className="chainExampleMenu">
            <legend>Choques sônicos · <MathLabel>k=10</MathLabel></legend>
            <p className="chainExampleNote"><MathText>{'B₁=−1 · B₂=10'}</MathText></p>
            {k10ChainExamples.map(example=><button key={example.pattern} type="button"
              aria-label={`k=10 · ${example.pattern}`}
              onClick={()=>openEntry(chainEntry(example,'k10'))}>{example.pattern}</button>)}
          </fieldset>
        </div>
      </details>
    </div></HeaderHoverMenu>
    <HeaderHoverMenu id="preferences" label="Preferências" symbol={<TablerNavIcon name="settings"/>} openId={openHeaderMenu} setOpenId={setOpenHeaderMenu} openOnHover={false}><div className="headerMenuItems">


      <div className="themeOptions" role="group" aria-label="Tema">
        <span className="preferenceGroupTitle">Tema</span>
        {[['light','Claro'],['dark','Escuro'],['auto','Automático']].map(([value,label])=><button key={value}
          type="button" role="menuitemradio" aria-checked={theme===value} onClick={()=>setTheme(value)}>{label}</button>)}
      </div>
      <div className="themeOptions" role="group" aria-label="Densidade">
        <span className="preferenceGroupTitle">Densidade</span>
        {[['comfortable','Confortável'],['compact','Compacta']].map(([value,label])=><button key={value}
          type="button" role="menuitemradio" aria-checked={density===value} onClick={()=>setDensity(value)}>{label}</button>)}
      </div>
      <div className="themeOptions" role="group" aria-label="Idioma">
        <span className="preferenceGroupTitle">Idioma</span>
        {[['auto','Automático'],['pt','Português'],['en','English']].map(([value,label])=><button key={value}
          type="button" role="menuitemradio" aria-checked={locale.preference===value} onClick={()=>locale.setPreference(value)}>{label}</button>)}
      </div>
      <button type="button" onClick={()=>setManualOpen(true)}>Manual do usuário</button>
    </div></HeaderHoverMenu>
  </div>
  <input ref={importRef} className="experimentFileInput" type="file" accept="application/json,.json" onChange={importExperiment}/>
  <ExperimentLoadDialog experiment={pendingLoad?.experiment} onKeep={keepAndOpen} onReset={resetAndOpen} onCancel={cancelLoad}/>
  {ExperimentAdmin&&showExperimentAdmin&&<Suspense fallback={null}><ExperimentAdmin captureCurrent={captureExperiment}
    onOpenEntry={entry=>{setShowExperimentAdmin(false);openEntry(entry)}} onClose={closeExperimentAdmin}/></Suspense>}
</nav></header><WorkspaceLayout as="main" kind={activeWorkspace} expanded={desktop3dControls} id="scientific-workspace" tabIndex={-1} data-physical={physical3dVisible?'true':undefined} style={physical3dVisible?{'--state-physical-width':physical3dWidth+'px'}:undefined} className={activeWorkspace==='3d'?`threeDMain ${exploration3d?'exploration3d':''} ${!desktop3dControls?'controlsCollapsed':''} ${!desktop3dInspection?'inspectionCollapsed':''} ${['point','waves','singular','charts'].includes(activity3dLeft)?'leftInspectActive':'leftControlsActive'}`:'workspaceMain'}>{activeWorkspace==='3d'&&<aside id="three-d-controls" className="scientificSidebar unifiedSidebar" data-activity={activity3dLeft} aria-label="Controles da variedade tridimensional"><WorkspaceRail className="gwmlActivityRail" ariaLabel="Categorias dos controles 3D"
 items={threeDTools}
 active={activity3dLeft} expanded={desktop3dControls}
 onSelect={id=>{setActivity3dLeft(id);if(id==='physical')setShow3dPhysical(true);if(['point','waves','singular','charts'].includes(id)){setDesktop3dInspection(true)}setDesktop3dControls(true)}}
 onCollapse={()=>setDesktop3dControls(v=>!v)}/>
 <ContinuousSidebarPanel className="workspacePanelDrawer">{['surfaces','curves','points','fields','view','states'].includes(activity3dLeft)&&<GraphVisibilityHeading/>}{activity3dLeft==='physical'&&<div className="statePanelSection statePhysicalDetails" data-activity-section="physical"><Suspense fallback={null}><PhysicalSpaceDialog view="details" {...physicalPanel} onOpenChains={()=>openStatePanel('chains')}/></Suspense></div>}<details className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="view"><summary>Enquadramento</summary><div className="sidebarSectionBody"><div className="scaleActions"><button className="scaleReset" onClick={()=>setAxisScale({tau:1.75,Y:.25,zc:2.55})}>Restaurar escala padrão</button><button className="scaleReset" onClick={()=>setAxisScale({tau:1,Y:1,zc:1})}>Escala 1:1</button><button className="scaleReset" onClick={fit3DView}>Ajustar vista 3D</button></div><small>Ajustar vista 3D enquadra os objetos visíveis. Use Escala 1:1 para dar o mesmo peso aos três eixos.</small><SceneVisibilityRow label="Setas nas curvas 3D" checked={showCurveArrows} onChange={e=>setShowCurveArrows(e.target.checked)}/></div></details><details open className="sidebarSection workspacePanelSection workspaceDisclosure" data-panel-category="view"><summary>Escala visual</summary><div className="sidebarSectionBody"><label className="sceneNumericRow"><MathLabel>{String.raw`\tau`}</MathLabel><NumberField aria-label="Escala τ" min="0.05" step="0.1" value={axisScale.tau} onValue={n=>setAxisScale(s=>({...s,tau:Math.max(.05,n)}))}/></label><label className="sceneNumericRow"><MathLabel>{String.raw`Y`}</MathLabel><NumberField aria-label="Escala Y" min="0.05" step="0.1" value={axisScale.Y} onValue={n=>setAxisScale(s=>({...s,Y:Math.max(.05,n)}))}/></label><label className="sceneNumericRow"><MathLabel>{String.raw`z_c`}</MathLabel><NumberField aria-label="Escala z_c" min="0.05" step="0.1" value={axisScale.zc} onValue={n=>setAxisScale(s=>({...s,zc:Math.max(.05,n)}))}/></label></div></details><details open className="sidebarSection workspacePanelSection workspaceDisclosure" data-panel-category="view"><summary>Janela de amostragem</summary><div className="sidebarSectionBody"><small>Limites de amostragem em <MathLabel>{String.raw`(\tau,Y)`}</MathLabel>.</small><label className="sceneNumericRow"><MathLabel>{String.raw`\tau_{\min}`}</MathLabel><NumberField aria-label="τ min" value={tauMin} onValue={setTauMin}/></label><label className="sceneNumericRow"><MathLabel>{String.raw`\tau_{\max}`}</MathLabel><NumberField aria-label="τ max" value={tauMax} onValue={setTauMax}/></label><label className="sceneNumericRow"><MathLabel>{String.raw`Y_{\min}`}</MathLabel><NumberField aria-label="Y min" value={YMin} onValue={setYMin}/></label><label className="sceneNumericRow"><MathLabel>{String.raw`Y_{\max}`}</MathLabel><NumberField aria-label="Y max" value={YMax} onValue={setYMax}/></label></div></details><details className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="surfaces"><summary>Superfícies</summary><div className="sidebarSectionBody surfaceControls">
<div className="surfaceControlGroup"><div className="surfaceControlHeading">Característica <span><MathLabel>{String.raw`\mathcal C`}</MathLabel></span></div><SceneVisibilityRow tex={String.raw`\mathcal C_s`} label="Característica lenta" color={characteristicSurfaceColors.slow} checked={showCharacteristicSlow} onChange={e=>{if(characteristicVisibilitySnapshot.current){const old=characteristicVisibilitySnapshot.current;characteristicVisibilitySnapshot.current=null;setShowCharacteristicSlow(old.slow);setShowCharacteristicFast(old.fast);}setShowCharacteristicSlow(e.target.checked)}}/><SceneVisibilityRow tex={String.raw`\mathcal C_f`} label="Característica rápida" color={characteristicSurfaceColors.fast} checked={showCharacteristicFast} onChange={e=>{if(characteristicVisibilitySnapshot.current){const old=characteristicVisibilitySnapshot.current;characteristicVisibilitySnapshot.current=null;setShowCharacteristicSlow(old.slow);setShowCharacteristicFast(old.fast);}setShowCharacteristicFast(e.target.checked)}}/><SceneVisibilityRow tex={String.raw`\mathcal C`} label="Superfície característica" checked={showCharacteristicSlow||showCharacteristicFast} onChange={toggleCharacteristicGroup}/></div><div className="surfaceControlGroup"><div className="surfaceControlHeading">Sônicas <span><MathLabel>{String.raw`\mathcal S^- \cdot \mathcal S^+`}</MathLabel></span></div><SceneVisibilityRow tex={String.raw`\mathcal S^-`} label="Sônica à esquerda" checked={showSMinus} onChange={e=>setShowSMinus(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathcal S^+`} label="Sônica à direita" checked={showSPlus} onChange={e=>setShowSPlus(e.target.checked)}/></div><div className="surfaceControlGroup"><div className="surfaceControlHeading">Hopf</div><SceneVisibilityRow tex={String.raw`\mathrm{Hopf}^-`} label="Superfície de Hopf à esquerda" checked={showHopfMinus} onChange={e=>setShowHopfMinus(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{Hopf}^+`} label="Superfície de Hopf à direita" checked={showHopfPlus} onChange={e=>setShowHopfPlus(e.target.checked)}/></div><div className="surfaceControlGroup"><div className="surfaceControlHeading">Saturadas <span><MathLabel>{String.raw`\mathrm{sat}_{\mathrm{forw}} \cdot \mathrm{sat}_{\mathrm{back}}`}</MathLabel></span></div><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal E)`} label="Saturação forward da coincidência" color={waveColors.saturatedCoincidence} checked={showCoincidenceSaturationForward} onChange={e=>setShowCoincidenceSaturationForward(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal E)`} label="Saturação backward da coincidência" color={waveColors.saturatedCoincidencePlus} checked={showCoincidenceSaturationBackward} onChange={e=>setShowCoincidenceSaturationBackward(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal{BT}^-)`} label="Saturação backward da Bogdanov–Takens à esquerda" color={waveColors.saturatedBtMinusBackward} checked={showBtMinusSaturation} onChange={e=>setShowBtMinusSaturation(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal{BT}^+)`} label="Saturação forward da Bogdanov–Takens à direita" color={waveColors.saturatedBtPlusForward} checked={showBtPlusSaturation} onChange={e=>setShowBtPlusSaturation(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal{H}\mathrm{ys}^-)`} label="Saturação forward da histerese à esquerda" color={waveColors.saturatedHysteresisMinusForward} checked={showHysteresisSaturationForward} onChange={e=>setShowHysteresisSaturationForward(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal{H}\mathrm{ys}^-)`} label="Saturação backward da histerese à esquerda" color={waveColors.saturatedHysteresisMinusBackward} checked={showHysteresisSaturationBackward} onChange={e=>setShowHysteresisSaturationBackward(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal{H}\mathrm{ys}^+)`} label="Saturação forward da histerese à direita" color={waveColors.saturatedHysteresisPlusForward} checked={showHysteresisPlusSaturationForward} onChange={e=>setShowHysteresisPlusSaturationForward(e.target.checked)}/><SceneVisibilityRow tex={String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal{H}\mathrm{ys}^+)`} label="Saturação backward da histerese à direita" color={waveColors.saturatedHysteresisPlusBackward} checked={showHysteresisPlusSaturationBackward} onChange={e=>setShowHysteresisPlusSaturationBackward(e.target.checked)}/></div>
<div className="surfaceControlGroup">
  <div className="surfaceControlHeading">Construção de ondas</div>
  <SceneVisibilityRow tex={String.raw`\mathcal M_{\mathrm{int}}`} label="Superfície intermediária" checked={showIntermediateSurface} onChange={e=>setShowIntermediateSurface(e.target.checked)}/>
</div>
</div></details>{locusGroups.map(({title,ids})=><details key={title} className="sidebarSection workspacePanelSection workspaceDisclosure"
  data-panel-category="curves" open>
  <summary>{title}</summary>
  <div className="sidebarSectionBody">
    {ids.map(id=>{
      const {tex,definition='',name,color}=locusPresentation[id]
      const [checked,setVisible]=stateLocusVisibility[id]
      const missingBifurcation=(id==='B-'&&!secondaryBifurcations.left.length)||(id==='B+'&&!secondaryBifurcations.right.length)
      return <SceneVisibilityRow key={id} tex={tex+definition} label={name} color={color} checked={checked}
        description={checked&&missingBifurcation?'Sem traçado na carta finita e na janela atuais.':undefined}
        onChange={event=>{
          if(id==='E'&&characteristicVisibilitySnapshot.current){
            const {slow,fast}=characteristicVisibilitySnapshot.current
            characteristicVisibilitySnapshot.current=null
            setShowCharacteristicSlow(slow)
            setShowCharacteristicFast(fast)
          }
          setVisible(event.target.checked)
        }}/>
    })}
    {characteristicTraces.filter(({after})=>ids.includes(after)).map(({id,tex,definition,name,color})=>
      <SceneVisibilityRow key={id} tex={tex+definition} label={name} color={color} checked={Boolean(traceVisibility[id])}
        description={shownTraces.some(trace=>trace.id===id&&!trace.paths.length)?'Sem traçado na carta finita e na janela atuais.':undefined}
        onChange={event=>setTraceVisibility({...traceVisibility,[id]:event.target.checked})}/>)}
  </div>
</details>)}

<details className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="curves"><summary>Hugoniot</summary><div className="sidebarSectionBody"><StateHugoniotVisibility {...{showLeftRiemannHugoniot,setShowLeftRiemannHugoniot,showRightRiemannHugoniot,setShowRightRiemannHugoniot}} reflected={{showReflectedLeftFibre,setShowReflectedLeftFibre,showReflectedRightFibre,setShowReflectedRightFibre}}/></div></details><details className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="curves"><summary>Curvas integrais</summary><div className="sidebarSectionBody"><SeededRarefactionVisibility section="curves" slowArc={slowArc3D} slowConstruction={slowConstruction} {...{showNonlocalShock,setShowNonlocalShock,showSeededKs,setShowSeededKs,showFullPsRarefaction,setShowFullPsRarefaction,showLeftSeededRarefaction,setShowLeftSeededRarefaction,showRightSeededRarefaction,setShowRightSeededRarefaction}}/></div></details><details className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="curves">
  <summary>Curvas compostas</summary>
  <div className="sidebarSectionBody">
    <SceneVisibilityRow tex={notation.slowCompositeCurve} label="Composta lenta completa" color={slowWaveArcColors.composite}
      checked={hasFullSlowComposite&&showFullSlowComposite} disabled={!hasFullSlowComposite}
      onChange={event=>setShowFullSlowComposite(event.target.checked)}/>
    <SceneVisibilityRow tex={notation.fastCompositeCurve} label="Composta rápida completa" color={reflectedFastArcColors.composite}
      checked={hasFullReflectedComposite&&showFullFastComposite} disabled={!hasFullReflectedComposite}
      onChange={event=>setShowFullFastComposite(event.target.checked)}/>
    <SceneVisibilityRow tex={notation.reflectedFastCompositeCurve} label="Composta rápida refletida completa" color={reflectedFastArcColors.composite}
      checked={hasFullReflectedComposite&&showFullReflectedComposite} disabled={!hasFullReflectedComposite}
      onChange={event=>setShowFullReflectedComposite(event.target.checked)}/>
  </div>
</details><HugoniotCharacteristicPointVisibility {...{showForwardFastCharacteristicPoint,setShowForwardFastCharacteristicPoint,showBackwardSlowCharacteristicPoint,setShowBackwardSlowCharacteristicPoint,showForwardCharacteristicPoint,setShowForwardCharacteristicPoint,showBackwardCharacteristicPoint,setShowBackwardCharacteristicPoint}}/>
<IntegralIntersectionVisibility points={intersectionPoints} states={riemannStates} pending={seededWavesPending} isVisible={isIntersectionVisible}
  onChange={(id,checked)=>id===slowEndIntersectionId?setShowSlowRarefactionCoincidence(checked):setIntersectionVisible(id,checked)}/>
<SonicIntersectionVisibility pending={seededWavesPending&&Boolean(riemannStates.left)} report={forwardSonicReport} visibility={forwardSonicPointVisibility} defaultVisible={false} onChange={changeForwardSonicPoint} junction={seededCurves3D.find(q=>q.kind==='nonlocal')?.junction}/><SonicIntersectionVisibility pending={seededWavesPending&&Boolean(riemannStates.left)} report={forwardPlusReport} visibility={visibleForwardPlusPoints} defaultVisible={false} onChange={changeForwardPlusPoint}/>{reflectedSonicReports.toReversed().map(report=><SonicIntersectionVisibility key={report.sonicSide} reflected report={report}
  defaultVisible={false} visibility={visibleReflectedSonicPoints}
  onChange={changeReflectedSonicPoint}/>)}
{fibreSonicReports.map(report=><SonicIntersectionVisibility key={report.kind+report.sonicSide} kind={report.kind} report={report}
  defaultVisible={false} visibility={fibreSonicVisibility} onChange={changeFibreSonicPoint}/>)}
<details className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="fields"><summary>Campo de rarefação</summary><div className="sidebarSectionBody fieldObjectList">
<div className="fieldObjectGroupTitle">Retrato de fase na característica · <MathLabel>{String.raw`Y=0`}</MathLabel></div>
<SceneVisibilityRow label="Singularidades finitas" color="var(--gwml-text-primary)" checked={showRarefaction} onChange={e=>setShowRarefaction(e.target.checked)}/>
<SceneVisibilityRow label="Singularidades no infinito" color="var(--gwml-text-primary)" checked={showInfinityMarkers} onChange={e=>setShowInfinityMarkers(e.target.checked)}/>
<SceneVisibilityRow tex={String.raw`\mathcal R`} label="Curvas integrais nas folhas lenta e rápida" checked={showRareCurves} onChange={e=>setShowRareCurves(e.target.checked)}/>

<SceneVisibilityRow tex={String.raw`W^s`} label="Separatrizes estáveis das selas finitas" color={waveColors.rarefactionSlow} checked={showFiniteStable} onChange={e=>setShowFiniteStable(e.target.checked)}/>
<SceneVisibilityRow tex={String.raw`W^u`} label="Separatrizes instáveis das selas finitas" color={waveColors.rarefactionFast} checked={showFiniteUnstable} onChange={e=>setShowFiniteUnstable(e.target.checked)}/>
<SceneVisibilityRow tex={String.raw`W^s_\infty`} label="Separatriz estável no infinito" color={waveColors.rarefactionSlow} checked={showInfinityStable} onChange={e=>setShowInfinityStable(e.target.checked)}/>
<SceneVisibilityRow tex={String.raw`W^u_\infty`} label="Separatriz instável no infinito" color={waveColors.rarefactionFast} checked={showInfinityUnstable} onChange={e=>setShowInfinityUnstable(e.target.checked)}/>
</div></details>{[
  {side:'minus',sign:'-',name:'negativa',visible:showKMinus,setVisible:setShowKMinus},
  {side:'plus',sign:'+',name:'positiva',visible:showKPlus,setVisible:setShowKPlus},
].map(({side,sign,name,visible,setVisible})=>{
  const tex=String.raw`\mathcal K_{${sign}}`
  return <details key={side} className="sidebarSection workspacePanelSection workspaceDisclosure" open data-panel-category="fields">
    <summary>Campo composto <MathLabel>{tex}</MathLabel></summary>
    <div className="sidebarSectionBody fieldObjectList">
      <SceneVisibilityRow tex={tex} label={side==='minus'?'Curvas integrais certificadas':`Campo composto na sônica ${name}`} color={side==='minus'?waveColors.compositeSlow:waveColors.compositeFast} checked={visible} onChange={e=>setVisible(e.target.checked)}/>
      {visible&&!(side==='minus'?currentCompositeResult?.options.showMinus:currentCompositeResult?.options.showPlus)&&<small role="status">Calculando curvas integrais…</small>}
      {side==='minus'&&<SceneVisibilityRow label="Setas do campo regular" color={waveColors.compositeSlow} checked={showKMinusArrows} onChange={e=>setShowKMinusArrows(e.target.checked)}/>}
      {side==='minus'&&<>
        <SceneVisibilityRow label="Singularidades finitas do campo composto" color="var(--gwml-text-primary)" checked={showKMinusEquilibria} onChange={e=>setShowKMinusEquilibria(e.target.checked)}/>
        <SceneVisibilityRow label="Singularidades no infinito do campo composto" color="var(--gwml-text-primary)" checked={showKMinusInfinityEquilibria} onChange={e=>setShowKMinusInfinityEquilibria(e.target.checked)}/>

        {[
          ['finiteStable','W^s_-','Separatrizes compostas estáveis finitas',waveColors.rarefactionSlow],
          ['finiteUnstable','W^u_-','Separatrizes compostas instáveis finitas',waveColors.rarefactionFast],
          ['infinityStable',String.raw`W^s_{-,\infty}`,'Separatrizes compostas estáveis no infinito',waveColors.rarefactionSlow],
          ['infinityUnstable',String.raw`W^u_{-,\infty}`,'Separatrizes compostas instáveis no infinito',waveColors.rarefactionFast],
        ].map(([key,tex,label,color])=><SceneVisibilityRow key={key} {...{tex,label,color}}
          checked={Boolean(compositeSeparatrixVisibility[key])}
          onChange={e=>{const visible=e.target.checked;setCompositeSeparatrixVisibility(old=>({...old,[key]:visible}))}}/>)}
      </>}
      {side==='plus'&&[
        ['finite','Singularidades finitas do campo composto','var(--gwml-text-primary)'],
        ['infinity','Singularidades no infinito do campo composto','var(--gwml-text-primary)'],
        ['finiteStable','Separatrizes compostas estáveis finitas',waveColors.rarefactionSlow,'W^s_+'],
        ['finiteUnstable','Separatrizes compostas instáveis finitas',waveColors.rarefactionFast,'W^u_+'],
        ['infinityStable','Separatrizes compostas estáveis no infinito',waveColors.rarefactionSlow,String.raw`W^s_{+,\infty}`],
        ['infinityUnstable','Separatrizes compostas instáveis no infinito',waveColors.rarefactionFast,String.raw`W^u_{+,\infty}`],
      ].map(([key,label,color,tex])=><SceneVisibilityRow key={key} {...{label,color,tex}}
        checked={Boolean(plusFieldVisibility[key])} onChange={e=>{
          const checked=e.target.checked
          setPlusFieldVisibility(previous=>({...previous,[key]:checked}))
        }}/>)}
      {(side==="minus"||visible)&&<details className="workspaceSubsection" onToggle={e=>{
        const open=e.currentTarget.open
        setCompositeAuditOpen(previous=>previous[side]===open?previous:{...previous,[side]:open})
      }}><summary className="advancedSummary">Avançado · diagnóstico</summary><div className="workspaceSubsectionBody">
        {side==="minus"&&<SceneVisibilityRow label="Eventos de continuação do campo composto" color="#fbbf24" checked={showKMinusEvents} onChange={e=>setShowKMinusEvents(e.target.checked)}/>}
        {visible&&<ContinuationAuditPanel minus={compositeDiagnostics.minus} plus={compositeDiagnostics.plus} showMinus={side==='minus'} showPlus={side==='plus'}>
          <CompositeDiagnostic label={<MathLabel>{tex}</MathLabel>} data={compositeDiagnostics[side]}/>
        </ContinuationAuditPanel>}
      </div></details>}
    </div>
  </details>
})}</ContinuousSidebarPanel><WorkspaceDrawer as="aside" id="three-d-inspection" scrollBody className="info inspectorPanel workspacePanelDrawer" data-activity={activity3dLeft} aria-label="Inspeção da variedade tridimensional no painel esquerdo">{activity3dLeft==='waves'&&<GraphVisibilityHeading/>}<PointInspection3D note={inspectedSceneSelection?.note} curveName={inspectionPicking&&inspectedSceneSelection?.sample===point?inspectedSceneSelection.label:null} picking={inspectionPicking} hasSelection={inspectionPicking&&inspectedSceneSelection?.sample===point} {...{point,z,p,state,delta,sonic,rare,inspectProjection}} spectrum={hugoniotSpectrum}/><details className="inspectorSection" data-panel-category="waves" open><summary>Percurso da cadeia</summary><div className="inspectorSectionBody">
  <WaveChainOverview3D pattern={selectedSceneCandidate?.pattern??selectedSceneCandidate?.kind}
    hasStates={Boolean(riemannStates.left&&riemannStates.right)}
    geometry={{middle:trimmedWaveNotation.middle,connected:trimmedWaveNotation.connected,diagnostic:trimmedWaveNotation.diagnostic,status:
      trimmedWaveNotation.connected?'Ligação intermediária encontrada.':
      trimmedWaveNotation.diagnostic?.separated||trimmedWaveNotation.diagnostic?.apart?'Os pontos intermediários estão em ramos separados da fibra de Hugoniot.':
      trimmedWaveNotation.middle?'Ligação intermediária aberta nesta carta.':
      'Ligação intermediária ainda indisponível.'}}
    onPreviewStage={setPreviewWaveStage} onFit={()=>setChainFitRequest({...trimmedWaveNotation.diagnostic.bounds})}
    onOpenChains={()=>openStatePanel('chains')} onEditStates={()=>openStatePanel('states')}/>
  <SimilarityXiControl3D candidate={xiCandidate} xi={activeXi} wave={xiWavePoint} onChange={setManifoldXi}/>
 </div></details>
{ksSceneConnection?<KSWaveSections joinControl={joinAtMiddleRow} connection={ksSceneConnection} reflectedArcs={trimmedWaveNotation.ksReflected??[]} visibility={ksArcVisibility} onToggle={setKSArc}
  compositeEndTex={ksCompositeEndTex} middleColor={intermediateHugoniotColor(resolvedTheme==='light')}
  nonlocalShock={slowNonlocalShock} nonlocalSonicStart={slowNonlocalSonicStart}
  {...{showNonlocalShock,setShowNonlocalShock,showIntermediateSurface,setShowIntermediateSurface}}
  junctionVisibility={waveJunctionVisibility}/>:<>
<NativeConstructionSection ready={Boolean(riemannStates.left&&riemannStates.right)} construction={nativeConstruction} selectedHit={nativeHitIndex} onSelectHit={setNativeHitIndex} onBuild={()=>{if(!joinAtMiddle)changeJoinAtMiddle(true);setNativeInputs(profileInputs);setComparisonInputs(null);setNativeHitIndex(0)}} showHits={showNativeHits} onShowHits={joinAtMiddle?setShowNativeHits:undefined}/><NativeComparisonSection nativeDone={nativeConstruction.status==='done'} solutionReady={Boolean(stateSolution)} comparison={nativeComparison} requested={comparisonInputs===profileInputs} onCompare={()=>setComparisonInputs(profileInputs)}/>{(selectedSS||slowArc3D||showShockConstruction)&&<details id="wave3d-slow" className="inspectorSection" data-panel-category="waves" open><summary>Onda lenta</summary><div className="inspectorSectionBody"><SeededRarefactionVisibility continuationArcs={continuationArcs} selectedSS={selectedSS} hasSSSlowSegment={trimSSSlowShock} trimmedNotation={trimmedWaveNotation.slow} {...{showForwardNonlocalLead,setShowForwardNonlocalLead}} slowNonlocalShock={slowNonlocalShock} slowNonlocalSonicStart={slowNonlocalSonicStart} showForwardShockArc={showForwardShockArc} setShowForwardShockArc={setShowForwardShockArc} slowArc={slowArc3D} slowConstruction={slowConstruction} {...{showNonlocalShock,setShowNonlocalShock,showSeededKs,setShowSeededKs,showFullPsRarefaction,setShowFullPsRarefaction,showLeftSeededRarefaction,setShowLeftSeededRarefaction,showRightSeededRarefaction,setShowRightSeededRarefaction}}/>{showInflectionConstruction&&<WaveJunctionPointVisibility section="slow" {...waveJunctionVisibility}/>}{slowWavePointRows.length>0&&<fieldset className="workspaceControlGroup"><legend>Pontos da onda lenta</legend>{slowWavePointRows.map(([id,tex,label,color,checked,setChecked])=><SceneVisibilityRow key={id} {...{tex,label,color,checked}} onChange={event=>setChecked(event.target.checked)}/>)}</fieldset>}
</div></details>}
{showShockConstruction&&waveIsolation==='all'&&!slowSonicContinuation&&<SonicConstructionVisibility present={constructionPresence} ends={sonicConstructionEnds(sonicConstructionGeometry)} nonlocalShock={sonicConstructionGeometry?.nonlocalShock} slowConstruction={slowConstruction} points={forwardPlusReport.points} seed={sonicConstructionSeed}
  onSelect={setSonicConstructionSeedId} visibility={sonicConstructionVisibility}
  onChange={changeSonicConstructionVisibility} initiallyOpen={!selectedSceneCandidate}/>}
{reflectedWaveJunctions.hasSeed&&<details id="wave3d-reflected" className="inspectorSection" data-panel-category="waves"><summary>Onda rápida refletida</summary><div className="inspectorSectionBody"><SceneVisibilityRow label="Onda rápida refletida" checked={showReflectedFastWave} onChange={e=>{const visible=e.target.checked;if(visible&&Object.values(hiddenReflectedArcs).every(Boolean))setHiddenReflectedArcs({});setShowReflectedFastWave(visible)}}/><fieldset className="workspaceControlGroup"><legend>{trimmedWaveNotation.reflected?.sonic?<><MathLabel>{String.raw`K_f^\dagger`}</MathLabel> · Composta rápida refletida</>:<>Arcos da onda rápida refletida</>}</legend>{[
  ["local-shock","Choque local",String.raw`(S_f)^\dagger`],
  ["rarefaction","Rarefação",String.raw`(R_f[P_f,J_f])^\dagger`],
  ["composite","Composta",String.raw`(K_f[J_f])^\dagger`],
  ["nonlocal-shock","Choque não local",String.raw`(S_f^{\mathrm{nl}})^\dagger`],
].filter(([kind])=>reflectedWaveJunctions.kinds.includes(kind)).map(([kind,label,tex])=><SceneVisibilityRow key={kind} tex={trimmedWaveNotation.reflected?.[kind]??tex} label={trimmedWaveNotation.reflected?.sonic?(kind==='rarefaction'?'Rarefação rápida refletida':kind==='composite'?'Curva composta geradora':label):label} color={reflectedFastArcColors[kind==='ss-chain-shock'?'local-shock':kind]} checked={showReflectedFastWave&&!hiddenReflectedArcs[kind]} onChange={e=>{
  const visible=e.target.checked
  setHiddenReflectedArcs(current=>({
    ...(showReflectedFastWave?current??hiddenReflectedArcs:Object.fromEntries([...Object.keys(reflectedFastArcColors),'sonic-shock'].map(id=>[id,true]))),
    [kind]:!visible,
  }))
  if(visible)setShowReflectedFastWave(true)
}}/>)}
{trimmedWaveNotation.reflected?.sonic&&<SceneVisibilityRow tex={trimmedWaveNotation.reflected.sonic}
  label="Choque sônico rápido refletido" color={reflectedFastArcColors['local-shock']}
  checked={showReflectedFastWave&&!(hiddenReflectedArcs['sonic-shock']??hiddenReflectedArcs.composite)} onChange={e=>{
    const visible=e.target.checked
    setHiddenReflectedArcs(current=>({
      ...(showReflectedFastWave?current??hiddenReflectedArcs:Object.fromEntries(Object.keys(reflectedFastArcColors).map(id=>[id,true]))),
      'sonic-shock':!visible,
    }))
    if(visible)setShowReflectedFastWave(true)
  }}/>}
{trimmedWaveNotation.reflected?.sonic&&<small>Na Inspeção, passe o mouse sobre o choque sônico para ver os arcos de construção. Use Ctrl+clique para mantê-los visíveis.</small>}
</fieldset><WaveJunctionPointVisibility section="reflected" {...waveJunctionVisibility}/><fieldset className="workspaceControlGroup"><legend>Pontos da onda rápida refletida</legend><SceneVisibilityRow tex="P_f" label="Início da onda rápida refletida" color="#30d158" checked={showBackwardCharacteristicPoint} onChange={e=>setShowBackwardCharacteristicPoint(e.target.checked)}/></fieldset></div></details>}
<details id="wave3d-middle" className="inspectorSection" data-panel-category="waves" open={!joinAtMiddle}><summary>Conexão intermediária</summary><div className="inspectorSectionBody">{!riemannStates.left||!riemannStates.right?<p className="workspaceSectionStatus">Defina os dois estados de Riemann para procurar a conexão intermediária.</p>:nativeConstruction.status==='done'&&!builtSceneCandidate&&!trimmedWaveNotation.middle?<p className="workspaceSectionStatus">Nenhuma conexão intermediária encontrada.</p>:joinAtMiddleRow}{(trimmedWaveNotation.connected||trimmedWaveNotation.hasIntermediateSurface||trimmedWaveNotation.hasForwardConnection)&&riemannStates.left&&<fieldset className="workspaceControlGroup"><legend>Arcos e superfície</legend>{riemannStates.right&&trimmedWaveNotation.connected&&<SceneVisibilityRow tex={autoNativeConnection?String.raw`\mathcal H^{\mathrm{back}}(U_M)[P_{M,s},P_M]`:String.raw`\mathcal H^{\mathrm{back}}(U_M)[P_M,P_{M,s}]`} label="Trecho da Hugoniot backward" color={intermediateHugoniotColor(resolvedTheme==='light')} description={middleFibreSeparated?'Os extremos pertencem a ramos separados.':selectedSS&&!ssHasMiddleArc?'Ligação indisponível nesta carta.':undefined} disabled={middleFibreSeparated||(selectedSS&&!ssHasMiddleArc)} checked={showMiddleFibre&&!middleFibreSeparated&&(!selectedSS||ssHasMiddleArc)} onChange={e=>changeMiddleFibreVisibility(e.target.checked)}/>}
{trimmedWaveNotation.hasIntermediateSurface&&<SceneVisibilityRow tex={String.raw`\mathcal M_{\mathrm{int}}`} label="Superfície intermediária" checked={showIntermediateSurface} onChange={e=>setShowIntermediateSurface(e.target.checked)}/>}
{riemannStates.right&&showInflectionConstruction&&trimmedWaveNotation.hasForwardConnection&&<SceneVisibilityRow tex={String.raw`\mathcal H^{\mathrm{forw}}(P_s)[P_{M,s},P_{r,K}]`} label="Arco de Hugoniot forward" disabled={!showInflectionConstruction} checked={showInflectionConstruction&&showCompositeForwardArc} onChange={e=>setShowCompositeForwardArc(e.target.checked)}/>}</fieldset>}<WaveJunctionPointVisibility section="connection" {...waveJunctionVisibility}/>
</div></details>
</>}
{reflectedWaveJunctions.hasSeed&&<details className="inspectorSection" data-panel-category="waves"><summary>{ksSceneConnection?'Onda rápida de origem':'Onda rápida'}</summary><div className="inspectorSectionBody"><fieldset className="workspaceControlGroup"><legend>Arcos da onda rápida</legend>{[
  ["local-shock","Choque local",String.raw`S_f`],
  ["rarefaction","Rarefação",String.raw`R_f[P_f,J_f]`],
  ["composite","Composta",String.raw`K_f[J_f]`],
  ["nonlocal-shock","Choque não local",String.raw`S_f^{\mathrm{nl}}`],
].filter(([kind])=>reflectedWaveJunctions.kinds.includes(kind)).map(([kind,label,tex])=><SceneVisibilityRow key={kind} tex={tex} label={label} color={reflectedFastArcColors[kind]} checked={Boolean(visibleFastArcs[kind])} onChange={e=>{
  const visible=e.target.checked
  setVisibleFastArcs(current=>({...current,[kind]:visible}))
}}/>)}</fieldset><WaveJunctionPointVisibility section="fast" {...waveJunctionVisibility}/><fieldset className="workspaceControlGroup"><legend>Pontos da onda rápida</legend><SceneVisibilityRow tex="P_f" label="Início da onda rápida" color="#30d158" checked={showBackwardCharacteristicPoint} onChange={e=>setShowBackwardCharacteristicPoint(e.target.checked)}/></fieldset>
</div></details>}
<details id="curve-inspection-details" className="inspectorSection" data-panel-category="singular" open><summary>Separatriz selecionada</summary><div className="inspectorSectionBody">{selectedCurve3d?<><p><b>Tipo:</b> {selectedCurve3d.stable?"estável":"instável"}</p><p><b>Origem:</b> {selectedCurve3d.origin==="finite"?"singularidade finita":"singularidade no infinito"}</p><p><b>Ramo:</b> {selectedCurve3d.branch+1}</p><p><b><MathLabel>{String.raw`\tau`}</MathLabel></b> {selectedCurve3d.point.tau.toFixed(5)} · <b><MathLabel>{String.raw`z_c`}</MathLabel></b> {selectedCurve3d.point.zc.toFixed(5)}</p></>:<p>Selecione uma separatriz na cena.</p>}</div></details><details id="singularity-inspection-details" className="inspectorSection" data-panel-category="singular" open><summary>Singularidade selecionada</summary><div className="inspectorSectionBody">{!selectedRare?<p>Clique em uma singularidade no retrato do campo de rarefação.</p>:selectedSingularity.kind==='finite'?<><p><b>carta:</b> <MathText>{'$z$ (finita)'}</MathText></p><p><b><MathLabel>{String.raw`(\tau,z_c)`}</MathLabel></b> ({selectedRare.tau.toFixed(5)}, {selectedRare.zc.toFixed(5)})</p><p><b><MathLabel>{String.raw`z`}</MathLabel></b> {selectedRare.z.toFixed(5)}</p><p><b>tipo:</b> {selectedRare.type}</p><p><b><MathLabel>{String.raw`J`}</MathLabel></b> [[{selectedRare.J[0][0].toExponential(3)}, {selectedRare.J[0][1].toExponential(3)}], [{selectedRare.J[1][0].toExponential(3)}, {selectedRare.J[1][1].toExponential(3)}]]</p>{selectedRare.eigenvalues&&<p><b><MathLabel>{String.raw`\lambda`}</MathLabel></b> {selectedRare.eigenvalues.map(x=>x.toExponential(4)).join(', ')}</p>}{selectedRare.eigenvectors&&<p><b>autovetores:</b> {selectedRare.eigenvectors.map(v=>`(${v[0].toFixed(4)}, ${v[1].toFixed(4)})`).join(' ; ')}</p>}</>:<><p><b>Carta</b> <MathLabel>{String.raw`Z=1/z`}</MathLabel></p><p><b><MathLabel>{String.raw`(\eta,Z)`}</MathLabel></b> ({selectedRare.eta.toFixed(5)}, 0)</p><p><b>tipo:</b> {selectedRare.type}</p><p><b><MathLabel>{String.raw`J`}</MathLabel></b> [[{selectedRare.J[0][0].toExponential(3)}, {selectedRare.J[0][1].toExponential(3)}], [{selectedRare.J[1][0].toExponential(3)}, {selectedRare.J[1][1].toExponential(3)}]]</p>{selectedRare.eigenvalues&&<p><b><MathLabel>{String.raw`\lambda`}</MathLabel></b> {selectedRare.eigenvalues.map(x=>x.toExponential(4)).join(', ')}</p>}{selectedRare.eigenvectors&&<p><b>autovetores:</b> {selectedRare.eigenvectors.map(v=>`(${v[0].toFixed(4)}, ${v[1].toFixed(4)})`).join(' ; ')}</p>}</>}</div></details><details className="inspectorSection" data-panel-category="singular" open><summary>Singularidades finitas da rarefação</summary><div className="inspectorSectionBody"><p>{rareSingularities.length===0?<>nenhuma no domínio finito <MathLabel>{String.raw`\tau\times z`}</MathLabel></>:<><b>detectadas:</b> {rareSingularities.length}</>}</p>{nearestRare&&<><p><b>mais próxima:</b> <MathLabel>{String.raw`\tau`}</MathLabel>={nearestRare.tau.toFixed(5)}, <MathLabel>z_c</MathLabel>={nearestRare.zc.toFixed(5)}</p><p><b>tipo:</b> {nearestRare.type}</p><p><b>tr:</b> {nearestRare.trace.toExponential(3)} · <b>det:</b> {nearestRare.det.toExponential(3)}</p>{nearestRare.eigenvalues&&<p><b><MathLabel>{String.raw`\lambda`}</MathLabel></b> {nearestRare.eigenvalues.map(x=>x.toExponential(3)).join(', ')}</p>}</>}</div></details><details className="inspectorSection" data-panel-category="singular" open><summary>Singularidade no infinito</summary><div className="inspectorSectionBody"><p>{infinityRare.length===0?<MathText>{'nenhuma singularidade isolada em Z=0'}</MathText>:<><b>detectada:</b> <MathLabel>{String.raw`\eta`}</MathLabel> = {infinityRare[0].eta.toFixed(5)} · <b>tipo:</b> {infinityRare[0].type}</>}</p>{infinityRare[0]?.eigenvalues&&<p><b><MathLabel>{String.raw`\lambda`}</MathLabel> na carta <MathLabel>Z</MathLabel></b> {infinityRare[0].eigenvalues.map(x=>x.toExponential(3)).join(', ')}</p>}</div></details><SelectedPointChartDiagnostic point={point} p={p}/><HopfReciprocalDiagnostic p={p}/><details className="inspectorSection" data-panel-category="charts" open><summary>Cartas</summary><div className="inspectorSectionBody"><p><b>carta ativa:</b> <MathText>{Math.abs(point.zc)>=.90?'Z=1/z (vizinhança do infinito)':'$z$ (finita)'}</MathText></p><p><MathLabel>z</MathLabel> = {Math.abs(charts.z)<1e5?charts.z.toFixed(5):<MathText>∞</MathText>}</p><p><MathLabel>z_c</MathLabel> = {charts.zc.toFixed(5)}</p><p><MathLabel>Z=1/z</MathLabel> = {charts.Z===null?<MathText>∞</MathText>:charts.Z.toFixed(5)}</p></div></details><details className="inspectorSection" data-panel-category="charts" open><summary>Degenerações</summary><div className="inspectorSectionBody"><p><MathText>{degeneracies.length?`${degeneracies.length} amostras próximas de D=0`:'nenhuma detectada na amostragem'}</MathText></p><small><b><MathLabel>{String.raw`\mathcal C`}</MathLabel>:</b> <MathLabel>Y=0</MathLabel> é a superfície característica de salto nulo. <b><MathLabel>{String.raw`\mathcal E`}</MathLabel>:</b> coincidência exige também <MathLabel>{String.raw`\Delta(\bar U)=0`}</MathLabel>.</small></div></details></WorkspaceDrawer></aside>}<section className={activeWorkspace==='3d'?'view':'view workspaceView'}>{activeWorkspace==='3d'&&<><Suspense fallback={<LazyFallback/>}><Scene experimentSaveTool={experimentSaveTool} physicalTool={<button type="button" title={physical3dVisible?'Ocultar a solução física (x, t)':'Mostrar a solução física (x, t) ao lado da cena'} aria-label="Solução física (x, t)" aria-pressed={physical3dVisible} className={physical3dVisible?'active':''} onClick={()=>setShow3dPhysical(value=>!value)}><TablerNavIcon name="physical"/></button>} waveIsolation={waveIsolation} onWaveIsolationChange={setWaveIsolation} intersectionPoints={nativeHitMarkers.length||fibreSonicMarkers.length?[...sceneIntersectionPoints,...nativeHitMarkers,...fibreSonicMarkers]:sceneIntersectionPoints} lightTheme={resolvedTheme==='light'} {...{showFullSlowComposite,showFullFastComposite,showFullReflectedComposite,showReflectedLeftFibre,showReflectedRightFibre}} loadReflectedComposite={activity3dLeft==='curves'} fullReflectedCompositeAvailable={hasFullReflectedComposite} middleFibreConnected={trimmedWaveNotation.connected} secondaryBifurcations={{left:showSecondaryLeft?secondaryBifurcations.left:[],right:showSecondaryRight?secondaryBifurcations.right:[]}} inspectionCurveId={inspectedSceneSelection?.curveId} onClearInspection={()=>setInspectedSceneSelection(null)} inspectionPicking={inspectionPicking} inspectionPoint={inspectionPicking&&inspectedSceneSelection?.sample===point?point:null} onInspectCurve={inspectSceneSample} onOpenInspection={togglePointInspection} ssLocalShock={ssLocalShock} hasSSSlowSegment={trimSSSlowShock} ssReflectedNonlocal={ssReflectedNonlocal} reflectedSonicReports={reflectedSonicReports} reflectedSonicVisibility={visibleReflectedSonicPoints} reflectedWaveJunctions={reflectedWaveJunctions} middleCandidate={selectedSceneCandidate} ksConnection={ksSceneConnection} ksArcVisibility={ksArcVisibility} ksCompositeEndTex={ksCompositeEndTex} ksCompositeEndAtNonlocal={Boolean(ksCompositeEndPoint&&ksCompositeEndPoint===slowNonlocalSonicStart)} checkIntermediateAvailability={activity3dLeft==='waves'&&desktop3dControls&&Boolean(riemannStates.left&&riemannStates.right)} onTrimmedWaveNotation={onTrimmedWaveNotation} chainFitRequest={chainFitRequest} previewWaveStage={activity3dLeft==='waves'&&desktop3dControls?previewWaveStage:null} compositeSeparatrices={compositeSeparatrices} compositeEquilibria={[...compositeEquilibria,...plusEquilibria,...(showKMinusInfinityEquilibria?infinityMinusCompositeEquilibria(p):[])]} compositeEvents={showKMinusEvents?compositeSceneGeometry.minus.eventPoints:undefined} showKMinusArrows={showKMinusArrows} showInfinityMarkers={showInfinityMarkers} showFastMinus={showFastMinus} showFastPlus={showFastPlus} visibleFastArcs={visibleFastArcs} showKsDs={showInflectionConstruction&&showKsDs} showFastDs={showFastDs} showReflectedDs={showReflectedDs} showCurveArrows={showCurveArrows} showRarefactionJoin={showRarefactionJoin} showCompositeForwardArc={showInflectionConstruction&&showCompositeForwardArc} joinAtMiddle={joinAtMiddle} showMiddlePoint={showMiddlePoint} showSlowMiddlePoint={showSlowMiddlePoint} showMiddleFibre={!ksConnection&&showMiddleFibre} hiddenReflectedArcs={hiddenReflectedArcs} showReflectedMinus={showReflectedMinus} showReflectedPlus={showReflectedPlus} showReflectedFastWave={showReflectedFastWave} showIntermediateSurface={showIntermediateSurface} showForwardShockArc={showForwardShockArc} slowConstruction={slowConstruction} showFastInflectionJunction={showFastInflectionJunction} showReflectedInflectionJunction={showReflectedInflectionJunction} showBackwardMinusJunction={showBackwardMinusJunction} showInflectionJunction={showInflectionConstruction&&showInflectionJunction} forwardPlusReport={forwardPlusReport} forwardPlusPointVisibility={visibleForwardPlusPoints} sonicConstructionSeed={sonicConstructionSeed} sonicConstructionGeometry={sonicConstructionGeometry} sonicConstructionVisibility={showShockConstruction?sonicConstructionVisibility:undefined} slowSonicContinuation={slowSonicContinuation} forwardSonicReport={forwardSonicReport} forwardSonicPointVisibility={forwardSonicPointVisibility} showNonlocalShock={showInflectionConstruction&&showNonlocalShock} showForwardNonlocalLead={showInflectionConstruction&&showForwardNonlocalLead} showSlowNonlocalEnd={showInflectionConstruction&&showSlowNonlocalEnd} slowNonlocalEndTex={slowNonlocalEndTex} onChangeRiemannState={changeRiemannState} showSeededKs={showInflectionConstruction&&showSeededKs} showFullPsRarefaction={showFullPsRarefaction} seededCurvesData={seededCurves3D} rightJunctionsData={rightJunctions} showSlowRarefactionCoincidence={showSlowRarefactionCoincidence} showLeftSeededRarefaction={showLeftSeededRarefaction} showRightSeededRarefaction={showRightSeededRarefaction} showForwardFastCharacteristicPoint={showForwardFastCharacteristicPoint} showBackwardSlowCharacteristicPoint={showBackwardSlowCharacteristicPoint} showForwardCharacteristicPoint={showForwardCharacteristicPoint} showBackwardCharacteristicPoint={showBackwardCharacteristicPoint} sharedLoci={visibleSharedLoci} liftedInspection={liftedInspection} xiWavePoint={xiWavePoint} compositeGeometry={{minus:compositeSceneGeometry.minus.geometry,plus:compositeSceneGeometry.plus.geometry}} {...{tauMin,tauMax,YMin,YMax,p,point,setPoint:inspectSceneSample,sonicMeshMode,sonicRenderMode,showSMinus,showSPlus,showDS,showJ,showKMinus,showKPlus,showRarefaction,showRareCurves,showCharacteristicSlow,showCharacteristicFast,showCoincidence,showFiniteStable,showFiniteUnstable,showInfinityStable,showInfinityUnstable,selectedSingularity,setSelectedSingularity:q=>{if(!inspectionPicking||q?.kind!=='finite'){selectSingularity(q);if(inspectionPicking&&q){openPointInspection();setActivity3dLeft('singular');requestAnimationFrame(()=>{const details=document.getElementById('singularity-inspection-details');if(details)details.open=true})}return}const sample=rareSingularities[q.index];if(sample)inspectSceneSample({tau:sample.tau,Y:0,zc:sample.zc})},onSelectCurve:q=>{if(inspectionPicking){inspectSceneSample({...q.point,Y:0},q.stable?'Separatriz estável':'Separatriz instável');return}setSelectedCurve3d(q);setSelectedSingularity(null)},axisScale,riemannStates,showLeftRiemannFibre:showLeftRiemannHugoniot,showRightRiemannFibre:showRightRiemannHugoniot,showBTMinus,showBTPlus,showHysteresisMinus,showHysteresisPlus,showHopfMinus,showHopfPlus,showCoincidenceSaturationForward,showCoincidenceSaturationBackward,shownTraces,showBtMinusSaturation,showBtPlusSaturation,showHysteresisSaturationForward,showHysteresisSaturationBackward,showHysteresisPlusSaturationForward,showHysteresisPlusSaturationBackward}}/></Suspense></>}<Activity mode={stateSpaceActive?'visible':'hidden'}><div style={{display:activeWorkspace==='states'?'contents':'none'}}>{stateSpacePanel}</div></Activity>{activeWorkspace==='parameters'&&<ParametersWorkspace p={p} setP={setP} riemannStates={riemannStates} history={fluxState.history} onHistory={index=>{const entry=fluxState.history.entries[index];dispatchFlux({type:'go',index});if(entry?.states)setRiemannStates(entry.states)}}/>} {activeWorkspace==='docs'&&<Suspense fallback={<LazyFallback/>}><DocumentationWorkspace language={locale.language} translate={locale.translate} theme={resolvedTheme}/></Suspense>}</section>{physical3dVisible&&<PhysicalColumn stageSelector=".view" width={physical3dWidth} onWidthChange={setPhysical3dWidth} physical={physicalPanel} onOpenChains={()=>openStatePanel('chains')} xi={activeXi} onXiChange={setManifoldXi}/>}</WorkspaceLayout><OnDemand open={manualOpen}><UserManualDialog language={locale.language} open={manualOpen} onClose={()=>setManualOpen(false)}/></OnDemand><OnDemand open={localChartOpen}><LocalChartDialog open={localChartOpen} onClose={()=>setLocalChartOpen(false)} p={p} showStable={showInfinityStable} showUnstable={showInfinityUnstable}/></OnDemand></div>
}
