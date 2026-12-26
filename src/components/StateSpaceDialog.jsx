import {requestSonicGeometry} from '../rendering/sonicWorkerClient.js'
import IsaacsonFigure7 from './IsaacsonFigure7.jsx'
import {figure7AxialCandidate,figure7Guides,figure7Window} from '../experiment/isaacsonFigure7.js'
import IsaacsonWaveCurves,{IsaacsonWaveCurvesSummary} from './IsaacsonWaveCurves.jsx'
import {figure6WaveCurves,figure6Window} from '../experiment/isaacsonFigure6.js'
import IsaacsonFigure5,{IsaacsonCompositeSummary,IsaacsonFigure5Guide} from './IsaacsonCompositeFigure.jsx'
import {figure5Window} from '../experiment/isaacsonCompositeFigures.js'
import Figure3SectorInspection from './Figure3SectorInspection.jsx'
import {isSectorStudy,sectorGuide,sectorShockArcs,sectorState} from '../experiment/isaacsonFigure3Sectors.js'
import Figure3aInspection from './Figure3aInspection.jsx'
import {exceptionalHugoniotSegments,figure3a,figure3aComparison,figure3aReference,figure3AxisCase,figure3AxisWindow,isIsaacsonFigure3Flux} from '../experiment/isaacsonFigure3a.js'
import {zFromZc} from '../math/charts/zChart.js'
import TablerNavIcon from './TablerNavIcon.jsx'
import {forwardSonicIntersections,reflectedBackwardSonicIntersections,sonicIntersectionTex} from '../geometry/state/forwardSonicIntersections.js'
import {rarefactionFieldSvgColor,sonicSideColors,waveFamilyColors} from '../config/waveColors.js'
import {waveState} from '../math/manifold/waveState.js'
import {inflectionCoincidenceStatePoints} from '../geometry/sonic/btDiskProjection.js'
import {groupProjectedPoints,projectManifoldPoint} from '../geometry/lociIntersections.js'
import SceneVisibilityRow from './SceneVisibilityRow.jsx'
import {locusGroups,locusOrder,locusPresentation,projectBtPaths,projectedBtDiskLoci,projectedBtLoci,projectedCoincidenceLocus,projectedDoubleSonicLocus,projectedHysteresisLoci,projectedSecondaryBifurcationLoci,stateInflectionProjection} from '../geometry/sharedProjectedLoci.js'
import {stateRarefactionGeometry} from '../geometry/state/stateRarefactionGeometry.js'
import {stateShockBranches} from '../math/solution/stateShockBranches.js'
import {stateWaveCurves,waveCurveIntersections} from '../math/solution/stateWaveCurves.js'
import {monotoneStateShockCurves} from '../geometry/state/stateShockGeometry.js'
import {stateConstructionSearch} from '../math/solution/stateConstructionSearch.js'
import {candidateStateGeometry} from '../geometry/state/candidateStateGeometry.js'
import {waveGroupGeometry} from '../geometry/state/waveGroupGeometry.js'
import {waveGroupSweep,waveGroupSweepFrame} from '../geometry/state/waveGroupSweep.js'
import {similarityStateAtXi} from '../geometry/physical/similarityCursor.js'
import InfoHint from './InfoHint.jsx'
import {rejectedKKChains,rejectedSRChains,srChainClassifications} from '../geometry/state/riemannProblemSolution.js'
import {classifyWaveChain} from '../math/solution/waveChainClassification.js'
import {assessWaveChain} from '../math/solution/waveChainAssessment.js'
import {admissibilityModels,admissibilityModel,defaultAdmissibilityModel,selectRiemannSolutions} from '../math/solution/admissibilityModel.js'
import {riemannProblemEntropy,polynomialText} from '../math/entropy/problemEntropy.js'
import {transitionalShocks} from '../math/viscous/transitionalShocks.js'
import {shockPortrait} from '../math/viscous/shockPortrait.js'
import {sphereSeparatrices} from '../geometry/state/sphereFlow.js'
import ViscousPortrait,{ViscousField} from './ViscousPortrait.jsx'
import ViscousProfileChart from './ViscousProfileChart.jsx'
import ViscosityMatrixField from './ViscosityMatrixField.jsx'
import {identityViscosity} from '../math/viscous/viscousProfile.js'
import {isIdentity} from '../math/viscous/viscosityMatrix.js'
import {VISCOUS_ORBIT_COLOR,equilibriumShape} from '../config/viscousPortrait.js'
import StateChainInspection, {equilibriumNames,StateChainWaveOrigins,StateConstructionReports,chainSegmentColor,chainSegmentColorKeys,sonicJunctionLabel} from './StateChainInspection.jsx'
import {StateHugoniotVisibility} from './SharedStateVisibility.jsx'
import ScientificLegend from './ScientificLegend.jsx'
import {fastHugoniotPreviewPath} from '../math/state/fastHugoniotPreview.js'
import WorkspaceToolbar,{ToolbarCollapsible} from './WorkspaceToolbar.jsx'
import WorkspaceLayout from './WorkspaceLayout.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'
import {coefficientTex} from './math/notation.js'
import WorkspaceRail from './WorkspaceRail.jsx'
import WorkspaceDrawer from './WorkspaceDrawer.jsx'
import {GraphVisibilityHeading} from './WorkspacePanelHeader.jsx'
import {zoomWindow, panWindow} from '../math/state/viewportNavigation.js'
import {chooseStateLabelPosition} from '../math/state/labelPlacement.js'
import {liftHugoniotSample} from '../math/state/hugoniotWaveLift.js'
import {nearestProjectedSample, projectedHugoniotEndpoints} from '../math/state/projectedCurveSamples.js'
import {closestPointOnProjectedCurve, projectedCurveHits, nextProjectedCurveHit} from '../math/state/projectedCurvePicking.js'
import ScientificStateMarker from './ScientificStateMarker.jsx'
import ScientificPointMarker from './ScientificPointMarker.jsx'
import {STATE_MARKER_SIZE_2D} from '../config/scientificMarkerRules.js'
import {scientificCurveStyle, scientificLocusKind} from '../config/scientificCurveRules.js'
import {implicitTwoShockMiddleSensitivity} from '../math/solution/riemannImplicitMiddleSensitivity.js'
import {mixedMiddleReconstructionSensitivity} from '../math/solution/riemannMixedMiddleSensitivity.js'
import {compareHugoniotSensitivity, compareHugoniotCoordinateSensitivity} from '../math/solution/riemannSensitivityComparison.js'
import RiemannSensitivityPlot from './RiemannSensitivityPlot.jsx'
import {selectedCandidateHugoniotArc} from '../math/solution/riemannBranchHighlight.js'
import RarefactionSearchReport from './RarefactionSearchReport.jsx'
import DiagnosticResult from './DiagnosticResult.jsx'
import StateGraphReadingGuide from './StateGraphReadingGuide.jsx'
import StateMiddleSensitivity from './StateMiddleSensitivity.jsx'
import {Suspense, lazy, useCallback, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState} from 'react'
import {useWorkspacePreference} from '../hooks/useWorkspacePreference.js'
import {annotatedConstructionRarefactions} from '../math/solution/stateConstructionSampling.js'
import {locateRarefactionDecrease} from '../math/rarefaction/rarefactionDecrease.js'
import {RarefactionDecreaseDetail,RarefactionDecreaseMarks} from './RarefactionDecrease2D.jsx'
import {directShockDiagnostic} from '../math/solution/directShockDiagnostic.js'
import {finiteSonicContacts} from '../math/solution/finiteSonicContact.js'
import {refineFiniteSonicContacts} from '../math/solution/refineFiniteSonicContact.js'
import {sonicRarefactionConnections} from '../math/solution/sonicRarefactionConnections.js'
import {classifyCompositeLiu} from '../math/solution/compositeLiuSelection.js'
import {classifyCompositeEvidence} from '../math/solution/compositeEvidence.js'
import {traceSeededBackwardHugoniot} from '../math/solution/seededBackwardHugoniot.js'
import {seededLiuAtBackwardContact} from '../math/solution/backwardLiu.js'
import {sampledLiuAtForwardContact, seededLiuAtForwardContact} from '../math/solution/orientedLiuArc.js'
import {riemannBoundaryRegularity} from '../math/manifold/riemannBoundaryRegularity.js'
import {diskDiscriminant,sampleDiscriminantRegions} from '../math/characteristic/discriminantRegions.js'
import {auditCoincidenceProjection} from '../math/characteristic/coincidenceProjectionAudit.js'
import {auditCoincidenceCoverage} from '../math/characteristic/coincidenceCoverageAudit.js'
import {auditCoincidenceDegeneracies} from '../math/characteristic/coincidenceDegenerateAudit.js'
import {auditCoincidenceLifts} from '../math/characteristic/coincidenceLiftAudit.js'
import {auditCoincidenceIncidence} from '../math/characteristic/coincidenceIncidenceAudit.js'
import {stateSpaceProjection} from '../math/state/projections.js'
import {rarefactionPortrait,rarefactionStateLayers} from '../geometry/state/rarefactionPortrait.js'
import {clipStatePolyline, stateSpaceGeometry} from '../geometry/state/stateSpace.js'
import {riemannHugoniotCurve,riemannHugoniotDisk} from '../geometry/state/riemannHugoniot.js'
import {shockStopLabel, W, H, P, DISK_RADIUS, DEFAULT_DISK_VIEW, DEFAULT_STATE_WINDOW, clampDiskView, diskGrid, diskToPixel, pixelToDisk, zoomDiskView, fittedDiskScale, chainWindow, pointsInView, stateFromDisk, sx, sy, pathData, axisTicks, axisLabel, finiteNumber, validWindow, fittedWindow} from '../geometry/state/stateSpaceView.js'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'
import {SolutionMapLayer,SolutionMapPanel,solutionMapLegend} from './SolutionMap.jsx'
import {useSolutionMap} from '../hooks/useSolutionMap.js'
import PhysicalColumn from './PhysicalColumn.jsx'
import FigureExportMenu from './FigureExportMenu.jsx'

const rarefactionStopLabels={
  'max-length':'limite de comprimento',
  'max-steps':'limite de passos',
  'hyperbolicity-boundary':'limite de hiperbolicidade',
  'non-strict-hyperbolicity':'hiperbolicidade estrita não verificada',
  'speed-order-reversal':'inversão da velocidade nas amostras',
  'strict-speed-order-unverified':'monotonicidade estrita não verificada',
  'integration-tolerance':'tolerância da integração',
  'sample-limit':'fim da amostragem',
  'invalid-sample':'amostra inválida',
}
/** Legend entries kept when a Plohr viewing mode isolates the plot. */
const PLOT_MODE_LEGEND=new Set(['left','right','wave-curve-slow','wave-curve-fast','wave-curve-crossing','wave-group'])
const waveBranchLabels={rarefaction:'ramo de rarefação','local-shock':'ramo de choque local',composite:'ramo composto',
  'nonlocal-shock':'ramo de choque não local','shock-rarefaction':'choque seguido de rarefação'}
const rarefactionLayers = [
  {id:'finitePoints', label:'Singularidades finitas', tex:String.raw`\Sigma_i`, color:'#fff', point:true},
  {id:'infinityPoints', label:'Singularidades no infinito', tex:String.raw`E_\infty`, color:'#fff', point:true},
  {id:'finiteStable', label:'Separatrizes estáveis finitas', tex:'W^s', color:'#5eead4'},
  {id:'finiteUnstable', label:'Separatrizes instáveis finitas', tex:'W^u', color:'#bef264'},
  {id:'infinityStable', label:'Separatrizes estáveis no infinito', tex:String.raw`W^s_\infty`, color:'#5eead4'},
  {id:'infinityUnstable', label:'Separatrizes instáveis no infinito', tex:String.raw`W^u_\infty`, color:'#bef264'},
]

function chainArrowTransform(points, view, obstacles) {
  const screen = points.map(([u,v])=>[sx({u,v},view),sy({u,v},view)])
  const lengths=screen.slice(1).map(([x,y],i)=>Math.hypot(x-screen[i][0],y-screen[i][1]))
  const totalLength=lengths.reduce((sum,length)=>sum+length,0)
  if(totalLength<10)return null
  const preferredDistance=Math.min(16,totalLength/2)
  let distanceFromEnd=0
  let best=null
  for(let i=screen.length-1;i>0;i--){
    const [x,y]=screen[i]
    const [previousX,previousY]=screen[i-1]
    const dx=x-previousX, dy=y-previousY
    const length=lengths[i-1]
    if(!length)continue
    const start=Math.max(5,distanceFromEnd)
    const end=Math.min(totalLength-5,distanceFromEnd+length)
    if(start<=end){
      const steps=Math.max(1,Math.ceil((end-start)/5))
      const closest=Math.max(start,Math.min(end,preferredDistance))
      const samples=[closest,...Array.from({length:steps+1},(_,j)=>start+(end-start)*j/steps)]
      for(const distance of samples){
        const error=Math.abs(distance-preferredDistance)
        if(best&&error>=best.error)continue
        const fraction=(distance-distanceFromEnd)/length
        const px=x-dx*fraction,py=y-dy*fraction
        if(px<P+5||px>W-P-5||py<P+5||py>H-P-5)continue
        if(obstacles.some(({left,right,top,bottom})=>
          px+5>=left&&px-5<=right&&py+5>=top&&py-5<=bottom))continue
        best={px,py,error,angle:Math.atan2(dy,dx)*180/Math.PI}
      }
    }
    distanceFromEnd+=length
  }
  return best?`translate(${best.px} ${best.py}) rotate(${best.angle})`:null
}

function segmentCrossesLabel([a,b,c,d],{left,right,top,bottom}) {
  let start=0,end=1
  for(const [origin,delta,min,max] of [[a,c-a,left,right],[b,d-b,top,bottom]]){
    if(delta===0){if(origin<min||origin>max)return false;continue}
    const t0=(min-origin)/delta,t1=(max-origin)/delta
    start=Math.max(start,Math.min(t0,t1))
    end=Math.min(end,Math.max(t0,t1))
    if(start>end)return false
  }
  return true
}

// Screen segments of the curves, without samples closer than a pixel.
function labelCurveSegments(paths,view){
  return paths.flatMap(points=>{
    const segments=[]
    let last=null
    points.forEach((q,i)=>{
      const x=sx(q,view),y=sy(q,view)
      if(last&&i<points.length-1&&Math.abs(x-last[0])<1&&Math.abs(y-last[1])<1)return
      if(last)segments.push([last[0],last[1],x,y])
      last=[x,y]
    })
    return segments
  })
}

// Segments bucketed in square cells of the screen, so a label is tested only
// against the segments near it.
const LABEL_CELL=32
function segmentIndex(segments){
  const cells=new Map()
  for(const segment of segments){
    const [a,b,c,d]=segment
    if(![a,b,c,d].every(Number.isFinite))continue
    const i0=Math.floor(Math.min(a,c)/LABEL_CELL),i1=Math.floor(Math.max(a,c)/LABEL_CELL)
    const j0=Math.floor(Math.min(b,d)/LABEL_CELL),j1=Math.floor(Math.max(b,d)/LABEL_CELL)
    if((i1-i0+1)*(j1-j0+1)>400){(cells.get('wide')??cells.set('wide',[]).get('wide')).push(segment);continue}
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const key=i+','+j
      ;(cells.get(key)??cells.set(key,[]).get(key)).push(segment)
    }
  }
  return box=>{
    const found=new Set(cells.get('wide'))
    for(let i=Math.floor(box.left/LABEL_CELL);i<=Math.floor(box.right/LABEL_CELL);i++)
      for(let j=Math.floor(box.top/LABEL_CELL);j<=Math.floor(box.bottom/LABEL_CELL);j++)
        for(const segment of cells.get(i+','+j)??[])found.add(segment)
    return found
  }
}

function placeGraphLabels(layers, integralCurves, view, reserved=[]) {
  const width=34, height=22
  const points=layers.filter(layer=>layer.point).flatMap(layer=>layer.data)
  const occupied=[...reserved.map(({left,right,top,bottom})=>[left,top,right-left,bottom-top]),
    ...points.map(q=>[sx(q,view)-7,sy(q,view)-7,14,14])]
  const overlaps=(x,y)=>occupied.some(([a,b,w,h])=>x<a+w+3&&x+width+3>a&&y<b+h+3&&y+height+3>b)
  const segments=labelCurveSegments([...integralCurves.map(curve=>curve.points),...layers.filter(layer=>!layer.point).flatMap(layer=>layer.data)],view)
  const near=segmentIndex(segments)
  const crossesCurve=(x,y)=>{
    const box={left:x+7,right:x+width-7,top:y+3,bottom:y+height-4}
    for(const segment of near(box))if(segmentCrossesLabel(segment,box))return true
    return false
  }
  const offsets=[[11,-24],[11,3],[-width-11,-24],[-width-11,3],[-width/2,11],[-width/2,-height-11]]
  const labels=[]
  for(const layer of [...layers].sort((a,b)=>Number(Boolean(b.point))-Number(Boolean(a.point)))){
    let fallback=null
    for(const [index,item] of layer.data.entries()){
      const anchors=layer.point?[item]:[.5,.35,.65,.2,.8].map(t=>item[Math.round(t*(item.length-1))])
      const positions=anchors.flatMap(q=>offsets.map(([dx,dy])=>[sx(q,view)+dx,sy(q,view)+dy]))
      const available=positions.filter(([x,y])=>x>=P&&x+width<=W-P&&y>=P&&y+height<=H-P&&
        (!view.radial||(([ox,oy],r)=>Math.hypot(Math.abs(x+width/2-ox)+width/2,Math.abs(y+height/2-oy)+height/2)<=r)(diskToPixel([0,0],view.disk??DEFAULT_DISK_VIEW),DISK_RADIUS*(view.disk?.k??1)))&&!overlaps(x,y))
      const clean=available.find(([x,y])=>!crossesCurve(x,y))
      const position=clean??available[0]
      if(!position)continue
      const [x,y]=position
      const label={key:`${layer.id}:${index}`,x,y,width,height,color:layer.color,name:layer.name,backdrop:!clean,
        tex:layer.id==='finitePoints'?String.raw`\Sigma_{${item.singularityIndex+1}}`:layer.tex}
      if(!clean&&!layer.point){
        fallback??=label
        continue
      }
      occupied.push([x,y,width,height])
      labels.push(label)
      if(!layer.point){fallback=null;break}
    }
    if(fallback){
      occupied.push([fallback.x,fallback.y,width,height])
      labels.push(fallback)
    }
  }
  return labels
}

function inflectionSamplingWindow({uMin,uMax,vMin,vMax}){
  const du=(uMax-uMin)/2,dv=(vMax-vMin)/2
  return {uMin:uMin-du,uMax:uMax+du,vMin:vMin-dv,vMax:vMax+dv}
}

// A window that covers the view with room around it, renewed only once the
// view has left it, or has become much finer than it, and has settled: curves
// computed on it are not rebuilt at every step of a zoom or a pan.
function useCoverageWindow(enabled,{uMin,uMax,vMin,vMax},finer=8){
  const [coverage,setCoverage]=useState(()=>inflectionSamplingWindow({uMin,uMax,vMin,vMax}))
  const needsRefresh=uMin<coverage.uMin||uMax>coverage.uMax||
    vMin<coverage.vMin||vMax>coverage.vMax||
    finer*(uMax-uMin)<coverage.uMax-coverage.uMin||
    finer*(vMax-vMin)<coverage.vMax-coverage.vMin
  useEffect(()=>{
    if(!enabled||!needsRefresh)return
    const timer=setTimeout(()=>setCoverage(inflectionSamplingWindow({uMin,uMax,vMin,vMax})),140)
    return ()=>clearTimeout(timer)
  },[enabled,needsRefresh,uMin,uMax,vMin,vMax])
  return coverage
}

// The plane picture drawn for one window, carried to another: in the plane
// the map from states to pixels is affine in each axis, so a layer drawn for
// `from` sits where it belongs in `to` under this transform.
function windowBridge(from,to){
  if(from===to||from.uMin===to.uMin&&from.uMax===to.uMax&&from.vMin===to.vMin&&from.vMax===to.vMax)return undefined
  const w=W-2*P,h=H-2*P,du=to.uMax-to.uMin,dv=to.vMax-to.vMin
  const a=(from.uMax-from.uMin)/du,d=(from.vMax-from.vMin)/dv
  const e=P*(1-a)+(from.uMin-to.uMin)/du*w
  const f=(H-P)*(1-d)-(from.vMin-to.vMin)/dv*h
  return [a,d,e,f].every(Number.isFinite)?`matrix(${a} 0 0 ${d} ${e} ${f})`:undefined
}

// The value once it has stopped changing for a moment.
function useSettledValue(value,delay=200){
  const [settled,setSettled]=useState(value)
  useEffect(()=>{
    if(settled===value)return
    const timer=setTimeout(()=>setSettled(value),delay)
    return ()=>clearTimeout(timer)
  },[value,settled,delay])
  return settled
}

function useInflectionProjection(p,visible,uMin,uMax,vMin,vMax,radial){
  const [coverage,setCoverage]=useState(()=>inflectionSamplingWindow({uMin,uMax,vMin,vMax}))
  const needsRefresh=uMin<coverage.uMin||uMax>coverage.uMax||
    vMin<coverage.vMin||vMax>coverage.vMax||
    8*(uMax-uMin)<coverage.uMax-coverage.uMin||
    8*(vMax-vMin)<coverage.vMax-coverage.vMin

  useEffect(()=>{
    if(!visible||!needsRefresh)return
    // Keep drawing the cached curve throughout the gesture. Rebuild after the
    // viewport settles if it has outgrown the cache or needs finer sampling.
    const timer=setTimeout(()=>setCoverage(inflectionSamplingWindow({uMin,uMax,vMin,vMax})),140)
    return ()=>clearTimeout(timer)
  },[visible,needsRefresh,uMin,uMax,vMin,vMax])

  return useMemo(()=>visible?stateInflectionProjection(p,coverage,{radial}):[],[visible,p,coverage,radial])
}

const PhysicalSpaceDialog=lazy(()=>import('./PhysicalSpaceDialog.jsx'))
const StateSphere=lazy(()=>import('./StateSphere.jsx'))
// Drawn on the plane and the disk only, so far.
const NOT_ON_SPHERE=new Set(['figure3a-reference','origin-hugoniot','sector-boundary','sector-trajectory'])

export default function StateSpaceDialog({sphere=false,setSphere,lightTheme=false,sharedXiState,onSharedXiChange,physical=null,statePointViewRef,restoredStatePointView,onRestoreStatePointView,radial,setRadial,stateProjection,setStateProjection,experimentSaveTool,figure7Active,articleComposite,nativeGenerators,ksConnection,chainExample=null,statePanelRequest=null,constructionRevision=0,constructionRequested=true,onBuildCandidates,showJ=false,sharedLoci=[],locusVisibility={},curveIntersections=[],onCurveIntersectionVisibility,locusWindow,btCurveMode,sonicMeshMode,open,onClose,inline=false,state,p,tauMin,tauMax,riemannStates,onChangeRiemannState,onProfileCandidates,onSolutionSelection,selectedCandidateIndex=-1,onSelectCandidate,projectionRequest=null,onInspectWavePoint3D,pointVisibility={left:true,right:true,middle:true},onTogglePointVisibility,showLeftRiemannHugoniot=true,setShowLeftRiemannHugoniot,showRightRiemannHugoniot=true,setShowRightRiemannHugoniot}){
  useEffect(()=>{if(!open||inline)return undefined;const key=e=>{if(e.key==='Escape'&&!e.defaultPrevented)onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[open,onClose,inline])
  const [showRarefactionField,setShowRarefactionField]=useWorkspacePreference('states.showRarefactionField', false)
  const data=useMemo(()=>{
    const projection=stateSpaceProjection(state)
    const curves=showRarefactionField?rarefactionPortrait(p,tauMin,tauMax,{clipTau:false}).map((curve,id)=>({...curve,id})):[]
    const anchors=[riemannStates?.left,riemannStates?.right].filter(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)).map(([u,v])=>({u,v}))
    return stateSpaceGeometry(projection,{curves,extraPoints:projection?[]:anchors.length?anchors:[{u:-1,v:-1},{u:1,v:1}]})
  },[state,p,tauMin,tauMax,showRarefactionField,riemannStates])
  const leftState=riemannStates?.left
  const rightState=riemannStates?.right
  const leftHugoniot=useMemo(()=>riemannHugoniotCurve(leftState,p,'forward'),[leftState,p])
  const rightHugoniot=useMemo(()=>riemannHugoniotCurve(rightState,p,'backward'),[rightState,p])
  const riemannHugoniot=useMemo(()=>({left:leftHugoniot,right:rightHugoniot}),[leftHugoniot,rightHugoniot])
  if(!open)return null
  return <div className={inline?"inlineWorkspaceBackdrop":"localChartBackdrop"} onPointerDown={inline?undefined:onClose}><section className={inline?"localChartDialog inlineWorkspaceDialog":"localChartDialog"} onPointerDown={e=>e.stopPropagation()} aria-modal={inline?undefined:"true"} role="dialog" aria-label="Espaço de estados (u, v)">{!inline&&<header><h2 id="state-space-title">Espaço de estados (u, v)</h2><button onClick={onClose}>Fechar</button></header>}{!data?<div className="localChartBody"><p>O ponto atual não possui uma fibra regular para definir a janela do espaço de estados.</p></div>:<StatePlot sphere={sphere} setSphere={setSphere} lightTheme={lightTheme} sharedXiState={sharedXiState} onSharedXiChange={onSharedXiChange} physical={physical} statePointViewRef={statePointViewRef} restoredStatePointView={restoredStatePointView} onRestoreStatePointView={onRestoreStatePointView} radial={radial} setRadial={setRadial} stateProjection={stateProjection} setStateProjection={setStateProjection} experimentSaveTool={experimentSaveTool} figure7Active={figure7Active} articleComposite={articleComposite} nativeGenerators={nativeGenerators} ksConnection={ksConnection} tauMin={tauMin} tauMax={tauMax} showRarefactionField={showRarefactionField} setShowRarefactionField={setShowRarefactionField} chainExample={chainExample} statePanelRequest={statePanelRequest} constructionRevision={constructionRevision} constructionRequested={constructionRequested} onBuildCandidates={onBuildCandidates} showJ={showJ} sharedLoci={sharedLoci} locusVisibility={locusVisibility} curveIntersections={curveIntersections} onCurveIntersectionVisibility={onCurveIntersectionVisibility} locusWindow={locusWindow} btCurveMode={btCurveMode} sonicMeshMode={sonicMeshMode} geometry={data} riemannHugoniot={riemannHugoniot} riemannStates={riemannStates} onChangeRiemannState={onChangeRiemannState} onProfileCandidates={onProfileCandidates} onSolutionSelection={onSolutionSelection} selectedCandidateIndex={selectedCandidateIndex} onSelectCandidate={onSelectCandidate} projectionRequest={projectionRequest} onInspectWavePoint3D={onInspectWavePoint3D} pointVisibility={pointVisibility} onTogglePointVisibility={onTogglePointVisibility} showLeftRiemannHugoniot={showLeftRiemannHugoniot} setShowLeftRiemannHugoniot={setShowLeftRiemannHugoniot} showRightRiemannHugoniot={showRightRiemannHugoniot} setShowRightRiemannHugoniot={setShowRightRiemannHugoniot} p={p}/>}</section></div>
}

// Distinct from the family colors of wave curves (Plohr, visualization note).
const WAVE_GROUP_COLOR='#fde047'

// Sweep units per second: a constant state rests one unit, a rarefaction takes three.
const WAVE_GROUP_SWEEP_RATE=1.2
const EMPTY_RIEMANN_STATES=Object.freeze({left:null,right:null})

const boxText=box=>box?box.map(([a,b])=>'['+a.toPrecision(3)+', '+b.toPrecision(3)+']').join(' × '):''
const polynomialTex=P=>polynomialText(P).replaceAll('−','-').replace(/e([+-]?\d+)/g,(_,n)=>String.raw`\cdot 10^{${Number(n)}}`)
function entropyMessage(entropy){
  if(entropy.status==='convex-on-box')return `Entropia de grau ${entropy.degree}, estritamente convexa (prova intervalar) em ${boxText(entropy.box)}: $\\eta=${polynomialTex(entropy.eta)}$; $q=${polynomialTex(entropy.q)}$.`
  if(entropy.status==='missing-states')return 'Defina os estados para escolher uma entropia.'
  return `Nenhuma entropia polinomial (grau ≤ ${entropy.maxDegree??6}) provada convexa em ${boxText(entropy.box)}, a caixa que contém os estados do problema. O critério fica indisponível para estes dados.`
}
const chainName=(profiles,index)=>`Cadeia ${index+1} · ${profiles[index]?.pattern??profiles[index]?.kind}`
const portraitMessage=portrait=>portrait.connected?'Há uma órbita de U₋ a U₊: o choque tem perfil viscoso.':
  portrait.status==='no-connection'?'Nenhuma órbita de U₋ a U₊ foi encontrada. A linha pontilhada é a trajetória que mais se aproxima.':
    portrait.status==='no-profile'?'Pelos tipos dos extremos, nenhuma órbita pode sair de U₋ e chegar a U₊.':'Resultado inconclusivo.'
const instabilityMessage=ends=>ends.length>1?'Com este B, os estados U₋ e U₊ são instáveis: perturbações pequenas crescem, e o perfil não descreve um limite viscoso.':
  ends[0]==='from'?'Com este B, o estado U₋ é instável: perturbações pequenas crescem, e o perfil não descreve um limite viscoso.':
    'Com este B, o estado U₊ é instável: perturbações pequenas crescem, e o perfil não descreve um limite viscoso.'
const identityComparison=({status,identityStatus})=>status===identityStatus?'Com B = I, usado no critério “Perfil viscoso”, a resposta é a mesma.':
  identityStatus==='connected'?'Com B = I, usado no critério “Perfil viscoso”, este choque tem perfil viscoso.':'Com B = I, usado no critério “Perfil viscoso”, não foi encontrado perfil viscoso para este choque.'
function selectionMessage(selection,profiles,model){
  const prefix=`Seleção por ${model.short}: `
  if(selection.status==='no-candidates')return prefix+'nenhuma cadeia para avaliar.'
  if(selection.status==='unique-validated')return prefix+`uma única cadeia admissível entre as encontradas, validada · ${chainName(profiles,selection.selected)}.`
  if(selection.status==='unique-numerical')return prefix+`uma única cadeia admissível entre as encontradas, sem prova intervalar · ${chainName(profiles,selection.selected)}.`
  if(selection.status==='multiple')return prefix+`${selection.admissible.length} cadeias distintas admissíveis (${selection.validated.length} validadas): `+
    'a solução não é única neste critério ou há duplicações numéricas · '+selection.admissible.map(index=>index+1).join(', ')+'.'
  if(selection.status==='undecided')return prefix+`nenhuma admissível confirmada; ${selection.inconclusive.length} inconclusiva(s).`
  return prefix+'todas as cadeias encontradas violam o critério.'
}

function StatePlot({sphere=false,setSphere,lightTheme=false,sharedXiState,onSharedXiChange,physical=null,statePointViewRef,restoredStatePointView,radial,setRadial,stateProjection,setStateProjection,experimentSaveTool,figure7Active,articleComposite,nativeGenerators,ksConnection,tauMin,tauMax,showRarefactionField,setShowRarefactionField,chainExample=null,statePanelRequest=null,constructionRevision=0,constructionRequested=true,onBuildCandidates,showJ=false,sharedLoci=[],locusVisibility={},curveIntersections=[],onCurveIntersectionVisibility,locusWindow,btCurveMode,sonicMeshMode,geometry:g,riemannHugoniot,riemannStates:initialStates,onChangeRiemannState,onProfileCandidates,onSolutionSelection,p,selectedCandidateIndex:requestedCandidateIndex=-1,onSelectCandidate,projectionRequest=null,onInspectWavePoint3D,pointVisibility={left:true,right:true,middle:true},onTogglePointVisibility,showLeftRiemannHugoniot=true,setShowLeftRiemannHugoniot,showRightRiemannHugoniot=true,setShowRightRiemannHugoniot}){
  const riemannStates=initialStates??EMPTY_RIEMANN_STATES
  const [admissibilityModelPreference,setAdmissibilityModelId]=useWorkspacePreference('states.admissibilityModel',defaultAdmissibilityModel)
  const admissibilityModelId=admissibilityModel(admissibilityModelPreference).id
  const solutionMap=useSolutionMap({left:riemannStates.left,p,model:admissibilityModelId})
  const [showSolutionMap,setShowSolutionMap]=useWorkspacePreference('states.showSolutionMap',true)
  // The map is a picture of the plane: the disk and the sphere leave it out.
  const drawnMap=showSolutionMap&&!radial&&!sphere?solutionMap.map:null
  const stateRarefactions=useMemo(()=>annotatedConstructionRarefactions(riemannStates,p),[riemannStates,p])
  const selectedRarefactions=useMemo(()=>stateRarefactionGeometry(riemannStates,stateRarefactions),[riemannStates,stateRarefactions])
  const directJump=useMemo(()=>directShockDiagnostic(riemannStates?.left,riemannStates?.right,p),[riemannStates,p])
  const shockBranches=useMemo(()=>stateShockBranches(riemannStates,p),[riemannStates,p])
  const [showLeftStateShock,setShowLeftStateShock]=useWorkspacePreference('states.showLeftStateShock',false)
  const [showRightStateShock,setShowRightStateShock]=useWorkspacePreference('states.showRightStateShock',false)
  const [showTransitional,setShowTransitional]=useWorkspacePreference('states.showTransitionalShocks',true)
  const transitionalKey=JSON.stringify([riemannStates?.left,riemannStates?.right,p])
  const [transitionalSearch,setTransitionalSearch]=useState(null)
  const transitional=transitionalSearch?.key===transitionalKey?transitionalSearch:null
  const searchTransitional=()=>setTransitionalSearch({key:transitionalKey,
    left:riemannStates?.left?transitionalShocks(riemannStates.left,p,{side:'from'}):null,
    right:riemannStates?.right?transitionalShocks(riemannStates.right,p,{side:'into'}):null})
  const transitionalList=transitional?[...(transitional.left?.shocks??[]).map(q=>({...q,side:'left'})),...(transitional.right?.shocks??[]).map(q=>({...q,side:'right'}))]:[]
  const figure7Id=figure7Active&&riemannStates.left&&riemannStates.right?statePanelRequest?.figure7:null
  const exactFigure7=useMemo(()=>figure7Id?figure7AxialCandidate(figure7Id,riemannStates.right):null,[figure7Id,riemannStates.right])
  const figure7Reference=useMemo(()=>figure7Id?figure7Guides(figure7Id):[],[figure7Id])
  const construction=useMemo(()=>stateConstructionSearch(riemannStates,stateRarefactions,riemannHugoniot,p,constructionRequested&&!exactFigure7,constructionRevision,shockBranches),[riemannStates,stateRarefactions,riemannHugoniot,p,constructionRequested,exactFigure7,constructionRevision,shockBranches])
  const {shockCandidates,mixedCandidates,mixedLiuCandidates,profileCandidates,rarefactionSearch,rarefactionPairs,singleWaves=[],contactChains,compositeChains,allProfiles:reconstructedProfiles,reports}=construction
  const problemEntropy=useMemo(()=>admissibilityModelId==='entropy'&&constructionRequested&&!exactFigure7?
    riemannProblemEntropy(riemannStates,reconstructedProfiles,p):null,[admissibilityModelId,constructionRequested,exactFigure7,riemannStates,reconstructedProfiles,p])
  const entropyPair=problemEntropy?.status==='convex-on-box'?problemEntropy:null
  const srClassifications=useMemo(()=>srChainClassifications(reconstructedProfiles,p),[reconstructedProfiles,p])
  const rejectedSR=useMemo(()=>rejectedSRChains(reconstructedProfiles,p,admissibilityModelId,entropyPair,srClassifications),
    [reconstructedProfiles,srClassifications,admissibilityModelId,entropyPair,p])
  const rejectedKK=useMemo(()=>rejectedKKChains(reconstructedProfiles,p),[reconstructedProfiles,p])
  const allProfiles=useMemo(()=>{
    if(exactFigure7)return [exactFigure7]
    const rejected=new Set([...rejectedSR,...rejectedKK].map(item=>item.candidate))
    return reconstructedProfiles.filter(candidate=>!rejected.has(candidate))
  },[reconstructedProfiles,rejectedSR,rejectedKK,exactFigure7])
  const selectedCandidateIndex=figure7Active&&requestedCandidateIndex<0&&allProfiles.length?0:requestedCandidateIndex
  const activeProfile=allProfiles[selectedCandidateIndex]??null
  const activeStates=useMemo(()=>activeProfile?.kind==='single-wave'?[activeProfile.left,activeProfile.right]:activeProfile?.kind==='two-shock'||activeProfile?.kind==='transitional-chain'?activeProfile.states:activeProfile?[activeProfile.left,activeProfile.middle,activeProfile.right]:[],[activeProfile])
  const chainGeometry=useMemo(()=>candidateStateGeometry(activeProfile,p),[activeProfile,p])
  // Every chain is classified with its own state geometry (the Liu arcs read it), so a
  // verdict does not depend on which chain is shown.
  const candidateClassifications=useMemo(()=>allProfiles.map(candidate=>
    srClassifications.get(candidate)??classifyWaveChain(candidate,p,candidate===activeProfile?chainGeometry:candidateStateGeometry(candidate,p))),
  [allProfiles,p,activeProfile,chainGeometry,srClassifications])
  const activeValidation=candidateClassifications[selectedCandidateIndex]?.validation
  const rejectedSRDiagnostics=useMemo(()=>rejectedSR.map(item=>{
    if(item.classification.validation?.reason!=='rarefaction-speed-decrease')return item
    const fastBlock=(activeProfile?.pattern==='SK'?activeProfile:allProfiles.find(candidate=>candidate.pattern==='SK'))?.blocks?.[1]
    const skFan=fastBlock?.segments.find(segment=>segment.type==='rarefaction')
    const srWave=item.candidate.provenance?.waves?.find(wave=>wave.type==='rarefaction')
    const sharedBranch=skFan?.source?.side==='right'&&[-1,1].includes(skFan.source.sign)&&
      skFan.source.sign===srWave?.branchSign
    return {...item,decrease:locateRarefactionDecrease(item.candidate.fanStates,p,fastBlock?.sonicJunction,
      skFan?.states,sharedBranch)}
  }),[rejectedSR,activeProfile,allProfiles,p])
  const [shownRejectedSR,setShownRejectedSR]=useState(null)
  const rarefactionDecrease=rejectedSRDiagnostics.find(item=>item.candidate===shownRejectedSR)?.decrease
  const candidateAssessments=useMemo(()=>candidateClassifications.map(c=>assessWaveChain(c,admissibilityModelId,{entropy:entropyPair,p})),[candidateClassifications,admissibilityModelId,entropyPair,p])
  const solutionSelection=useMemo(()=>selectRiemannSolutions(allProfiles,candidateAssessments),[allProfiles,candidateAssessments])
  useEffect(()=>{
    if(constructionRequested)onSolutionSelection?.({candidates:allProfiles,model:admissibilityModelId,selection:solutionSelection,
      statuses:candidateAssessments.map(assessment=>assessment?.status??null)})
  },[constructionRequested,allProfiles,admissibilityModelId,solutionSelection,candidateAssessments,onSolutionSelection])
  const [showChain,setShowChain]=useWorkspacePreference('states.showChain',true)
  // Wave-group mode: only the states attained by the selected solution.
  const [showWaveGroup,setShowWaveGroup]=useWorkspacePreference('states.showWaveGroup',false)
  // Plohr's viewing modes: isolate the wave curves, the wave group, or both, hiding every other layer.
  const [plotMode,setPlotMode]=useWorkspacePreference('states.plotMode','all')
  const plotIsolated=plotMode!=='all'
  const waveCurvesMode=plotMode==='wave-curves'||plotMode==='curves-group'
  const waveGroupMode=plotMode==='wave-group'||plotMode==='curves-group'
  const [showSolutionLabels,setShowSolutionLabels]=useWorkspacePreference('states.showSolutionLabels',true)
  const [showSlowWaveCurve,setShowSlowWaveCurve]=useWorkspacePreference('states.showSlowWaveCurve',false)
  const [showFastWaveCurve,setShowFastWaveCurve]=useWorkspacePreference('states.showFastWaveCurve',false)
  const waveGroup=useMemo(()=>waveGroupGeometry(chainGeometry),[chainGeometry])
  // Plohr §5: incremental drawing of one wave group, swept in ξ.
  const [sweepFamily,setSweepFamily]=useWorkspacePreference('states.waveGroupSweepFamily','fast')
  const sweep=useMemo(()=>waveGroupSweep(chainGeometry,sweepFamily),[chainGeometry,sweepFamily])
  // The clock belongs to one sweep: a new chain or family stops the drawing.
  const [sweepClock,setSweepClock]=useState(null)
  const sweepTime=sweep&&sweepClock?.sweep===sweep?sweepClock.time:null
  const sweepFrame=sweepTime===null?null:waveGroupSweepFrame(sweep,sweepTime)
  const sweepRunning=sweepTime!==null&&sweepTime<sweep.duration
  const startSweep=()=>sweep&&setSweepClock({sweep,time:0,origin:performance.now()})
  const stopSweep=()=>setSweepClock(null)
  useEffect(()=>{
    if(!sweepRunning)return
    let frame
    // Time follows the wall clock from the start, so slow frames do not slow the sweep.
    const tick=now=>{
      setSweepClock(clock=>clock?.sweep===sweep
        ?{...clock,time:Math.min(sweep.duration,Math.max(0,now-clock.origin)/1000*WAVE_GROUP_SWEEP_RATE)}:clock)
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[sweepRunning,sweep])
  const [chainJunctionVisibility,setChainJunctionVisibility]=useWorkspacePreference('states.showChainJunctions',{})
  const isChainJunctionVisible=index=>typeof chainJunctionVisibility==='boolean'
    ?chainJunctionVisibility:chainJunctionVisibility[index]??true
  // Finding or selecting a solution always shows its chain in the "Todas" view; the wave
  // group alone (Plohr §3) is viewed through the plot mode selector, which hides the chain.
  const revealSolution=()=>setShowChain(true)
  const revealSolutionFromEffect=useEffectEvent(()=>setShowChain(true))
  useEffect(()=>{
    if(constructionRequested)onProfileCandidates?.(allProfiles)
  },[allProfiles,constructionRequested,onProfileCandidates])
  // Phase portrait of the profile equation of one shock of the chain.
  const [showViscousPortrait,setShowViscousPortrait]=useWorkspacePreference('states.showViscousPortrait',false)
  // Only for this portrait: the criterion and the searches keep B = I.
  const [viscosity,setViscosity]=useWorkspacePreference('states.viscosityMatrix',identityViscosity)
  const [viscousShockIndex,setViscousShockIndex]=useState(-1)
  const chainShocks=useMemo(()=>chainGeometry.segments.flatMap((segment,index)=>
    segment.type==='shock'&&Number.isFinite(segment.speed)?[{segment,index}]:[]),[chainGeometry])
  const viscousShock=chainShocks.find(q=>q.index===viscousShockIndex)??chainShocks[0]??null
  const viscousPortrait=useMemo(()=>showViscousPortrait&&viscousShock?
    shockPortrait(viscousShock.segment.from,viscousShock.segment.to,viscousShock.segment.speed,p,viscosity):null,[showViscousPortrait,viscousShock,p,viscosity])
  const toggleViscousPortrait=shown=>{
    setShowViscousPortrait(shown)
    if(shown)setShowRarefactionField(false)
  }
  const [focusedChainSegment,setFocusedChainSegment]=useState(null)
  useEffect(()=>setFocusedChainSegment(null),[selectedCandidateIndex])
  const activeFan=chainGeometry.segments.filter(s=>s.type==='rarefaction').flatMap(s=>s.states)
  const characteristicIntersections=useMemo(()=>riemannBoundaryRegularity(riemannStates?.left,riemannStates?.right,p),[riemannStates,p])
  const finiteContacts=useMemo(()=>({left:refineFiniteSonicContacts(riemannStates?.left,finiteSonicContacts(riemannStates?.left,riemannHugoniot?.left,p,'forward'),p,'forward'),right:refineFiniteSonicContacts(riemannStates?.right,finiteSonicContacts(riemannStates?.right,riemannHugoniot?.right,p,'backward'),p,'backward')}),[riemannStates,riemannHugoniot,p])
  const projectedSonicRoots=useMemo(()=>{
    const projected=reports=>reports.flatMap(report=>report.points.flatMap(q=>{
      const state=waveState(q.tau,q.Y,q.z,p)
      return state.kind==='regular'?[{q,state:state.Up,sonicSide:report.sonicSide}]:[]
    }))
    return {
      left:projected(['minus','plus'].map(side=>forwardSonicIntersections(riemannStates?.left,p,side))),
      right:projected(['minus','plus'].map(side=>reflectedBackwardSonicIntersections(riemannStates?.right,p,side))),
    }
  },[riemannStates?.left,riemannStates?.right,p])
  const sonicConnections=useMemo(()=>sonicRarefactionConnections(finiteContacts,stateRarefactions,p,{riemannStates}),[finiteContacts,stateRarefactions,p,riemannStates])
  const forwardLiu=useMemo(()=>(finiteContacts.left??[]).filter(q=>q.refinement?.status==='converged').map(q=>sampledLiuAtForwardContact(riemannStates?.left,q,riemannHugoniot?.left,p)),[finiteContacts,riemannStates,riemannHugoniot,p])
  const seededForwardLiu=useMemo(()=>(finiteContacts.left??[]).filter(q=>q.refinement?.status==='converged').map(q=>seededLiuAtForwardContact(riemannStates?.left,q,p)),[finiteContacts,riemannStates,p])
  const seededBackwardArcs=useMemo(()=>(finiteContacts.right??[]).filter(q=>q.refinement?.status==='converged').map(q=>traceSeededBackwardHugoniot(riemannStates?.right,q,p)),[finiteContacts,riemannStates,p])
  const backwardLiu=useMemo(()=>(finiteContacts.right??[]).filter(q=>q.refinement?.status==='converged').map(q=>seededLiuAtBackwardContact(riemannStates?.right,q,p)),[finiteContacts,riemannStates,p])
  const compositeLiu=useMemo(()=>classifyCompositeEvidence(classifyCompositeLiu(sonicConnections,finiteContacts,seededForwardLiu,backwardLiu)),[sonicConnections,finiteContacts,seededForwardLiu,backwardLiu])
  const svgRef=useRef(null)
  const sphereApi=useRef(null)
  const [showTangentPlane,setShowTangentPlane]=useWorkspacePreference('states.tangentPlane',false)
  // The sphere draws the data of the disk, which cover the whole plane.
  const showPlaneAs=mode=>{
    if(mode!=='plane')setBoxZoomMode(false)
    setRadial(mode!=='plane')
    setSphere?.(mode==='sphere')
  }
  const [hoveredState,setHoveredState]=useState(null)
  const [showDiscriminant,setShowDiscriminant]=useWorkspacePreference('states.showDiscriminant', false)
  const [showLeftStateRarefaction,setShowLeftStateRarefaction]=useWorkspacePreference('states.showLeftStateRarefaction',false)
  const [showRightStateRarefaction,setShowRightStateRarefaction]=useWorkspacePreference('states.showRightStateRarefaction',false)
  const [showRarefactionEvents,setShowRarefactionEvents]=useWorkspacePreference('states.showRarefactionEvents', false)
  const isStateRarefactionVisible=side=>side==='left'?showLeftStateRarefaction:showRightStateRarefaction
  const [activity,setActivity]=useWorkspacePreference('states.activity', 'states')
  const [activityPanelOpen,setActivityPanelOpen]=useWorkspacePreference('states.activityPanelOpen', true)
  // Físico: x–t diagram and profiles of the selected chain, in a column beside the plane.
  const [showPhysical,setShowPhysical]=useWorkspacePreference('states.showPhysical',false)
  const [physicalWidth,setPhysicalWidth]=useWorkspacePreference('states.physicalWidth',520)
  const physicalVisible=Boolean(physical&&showPhysical)
  const layoutRef=useRef(null)
  useEffect(()=>{if(activity==='physical')setShowPhysical(true)},[activity,setShowPhysical])
  const openPhysicalPanel=()=>{setActivity('physical');setActivityPanelOpen(true);setShowPhysical(true)}
  const openChainsPanel=()=>{setActivity('chains');setActivityPanelOpen(true)}
  // ξ=x/t shared by the plane, the x–t diagram and the profiles (Plohr, §6).
  // The physical cursor sets it; while the wave-group sweep runs, the sweep does.
  // App owns ξ when it passes onSharedXiChange, so the Variedade can follow it.
  const [localXi,setLocalXi]=useState(null)
  const storedXi=onSharedXiChange?sharedXiState??null:localXi
  const setStoredXi=onSharedXiChange??setLocalXi
  const physicalXi=storedXi?.profile===activeProfile?storedXi:null
  const sweepXi=sweepFrame&&!sweepFrame.complete&&Number.isFinite(sweepFrame.xi)?{xi:sweepFrame.xi,source:'sweep'}:null
  const sharedXi=sweepXi??physicalXi
  const sweepDrivesXi=Boolean(sweepXi)
  const setSharedXi=value=>setStoredXi(value?{...value,profile:activeProfile}:null)
  const xiMarker=useMemo(()=>physicalVisible&&physicalXi&&!sweepDrivesXi?
    similarityStateAtXi(activeProfile,physicalXi.xi,physicalXi.toleranceXi):null,[physicalVisible,physicalXi,sweepDrivesXi,activeProfile])
  const appliedStatePanelRequest=useRef(null)
  useEffect(()=>{
    if(!statePanelRequest||appliedStatePanelRequest.current===statePanelRequest)return
    appliedStatePanelRequest.current=statePanelRequest
    setActivity(statePanelRequest.panel)
    setActivityPanelOpen(true)
  },[statePanelRequest,setActivity,setActivityPanelOpen])
  const dragging=useRef(null)
  const inspectionDrag=useRef(null)
  const dragPreview=useRef(null)
  // Durante o arrasto, apenas o contorno RH simplificado é recalculado.
  // O estado global e todos os diagnósticos permanecem congelados até soltar.
  const clearDragPreview=()=>{
    const preview=dragPreview.current
    if(!preview)return
    if(preview.frame)cancelAnimationFrame(preview.frame)
    preview.group.remove()
    preview.hiddenCurves.forEach(({node,opacity})=>{
      if(opacity===null)node.removeAttribute('opacity')
      else node.setAttribute('opacity',opacity)
    })
    dragPreview.current=null
  }
  const startDragPreview=(side,coords)=>{
    clearDragPreview()
    const svg=svgRef.current
    if(!svg||!coords)return
    const namespace='http://www.w3.org/2000/svg'
    const group=document.createElementNS(namespace,'g')
    group.setAttribute('pointer-events','none')
    group.setAttribute('aria-hidden','true')
    const path=document.createElementNS(namespace,'path')
    path.setAttribute('fill','none')
    path.setAttribute('stroke',side==='left'?'#ff9f0a':'#30d158')
    path.setAttribute('stroke-width','1.5')
    path.setAttribute('stroke-dasharray','5 4')
    path.setAttribute('opacity','0.8')
    group.appendChild(path)
    // A curva estacionária definitiva já está desenhada pelo React.
    // Nunca substituí-la por uma extração rápida, que pode perder ramos.
    const marker=svg.querySelector(`[data-state-marker="${side}"]`)
    let copy=null
    if(marker){
      copy=marker.cloneNode(true)
      copy.removeAttribute('data-state-marker')
      copy.setAttribute('opacity','0.9')
      group.appendChild(copy)
    }
    const hiddenCurves=[...svg.querySelectorAll(`[data-riemann-side="${side}"]`)].map(node=>{
      const opacity=node.getAttribute('opacity')
      node.setAttribute('opacity','0')
      return {node,opacity}
    })
    // A curva e o marcador anteriores não representam o estado arrastado.
    // Ocultá-los evita a duplicação visual e restaura-os ao terminar.
    if(marker){
      hiddenCurves.push({node:marker,opacity:marker.getAttribute('opacity')})
      marker.setAttribute('opacity','0')
    }
    svg.appendChild(group)
    dragPreview.current={side,start:coords,latest:coords,group,path,copy,frame:0,hiddenCurves}
    moveDragPreview(coords)
  }
  const moveDragPreview=(coords)=>{
    const preview=dragPreview.current
    if(!preview||!coords)return
    preview.latest=coords
    if(preview.copy){
      const dx=sx({u:coords[0],v:coords[1]},view)-sx({u:preview.start[0],v:preview.start[1]},view)
      const dy=sy({u:coords[0],v:coords[1]},view)-sy({u:preview.start[0],v:preview.start[1]},view)
      preview.copy.setAttribute('transform',`translate(${dx} ${dy})`)
    }
    if(preview.frame)return
    preview.frame=requestAnimationFrame(()=>{
      preview.frame=0
      preview.path.setAttribute('d',fastHugoniotPreviewPath(preview.latest,p,view,{width:W,height:H,padding:P}))
    })
  }
  const finishDragPreview=(commit=true)=>{
    const preview=dragPreview.current
    clearDragPreview()
    dragging.current=null
    if(commit&&preview?.latest&&onChangeRiemannState){
      const initial=riemannStates?.[preview.side]
      if(!initial||Math.hypot(preview.latest[0]-initial[0],preview.latest[1]-initial[1])>1e-12){
        onChangeRiemannState(preview.side,preview.latest)
      }
    }
  }
  const panning=useRef(null)
  const boxZoomStart=useRef(null)
  const [boxZoomRect,setBoxZoomRect]=useState(null)
  const [boxZoomMode,setBoxZoomMode]=useState(false)
  const [windowHistory,setWindowHistory]=useWorkspacePreference('states.windowHistory', [])
  const [inspectCurves,setInspectCurves]=useState(false)
  const [tangencyVisibility,setTangencyVisibility]=useWorkspacePreference('states.tangencies',{})
  const [selectedCurvePointId,setSelectedCurvePointId]=useState(null)
  const tangencies=useMemo(()=>inflectionCoincidenceStatePoints(p),[p])
  // The points where the curves of the manifold meet, projected with the labels of the 3D view.
  const curvePoints=useMemo(()=>groupProjectedPoints([
    ...tangencies.filter(({index})=>tangencyVisibility[index]===true).map(({index,tex,point})=>({
      id:`j-e-${index-1}`,label:tex,point,color:'#bd95b0',inspectionLabel:'Interseção da inflexão com a coincidência'})),
    ...curveIntersections.flatMap(item=>{
      const point=item.visible?projectManifoldPoint(item,p,stateProjection):null
      return point?[{...item,point}]:[]
    }),
  ]),[tangencies,tangencyVisibility,curveIntersections,p,stateProjection])
  const activeCurvePoint=inspectCurves&&selectedCurvePointId?curvePoints.find(({members})=>members.some(({id})=>id===selectedCurvePointId)):null
  const [inspectedSonicContact,setInspectedSonicContact]=useState(null)
  const [showCoordinates,setShowCoordinates]=useWorkspacePreference('states.showCoordinates', true)
  const [showAxes,setShowAxes]=useWorkspacePreference('states.showAxes',true)
  const [lastInspectedPoint,setLastInspectedPoint]=useState(null)
  const [selectedCurveKey,setSelectedCurveKey]=useState(null)
  const [overlapHits,setOverlapHits]=useState([])
  const [placement,setPlacement]=useState(null)
  const [cursorPoint,setCursorPoint]=useState(null)
  const cursorReadout=useRef(null)
  const updateCursorReadout=coords=>{
    const output=cursorReadout.current
    if(!output)return
    if(coords){
      for(const [index,value] of output.querySelectorAll('[data-coordinate]').entries()){
        const text=coords[index].toFixed(5)
        if(value.textContent!==text)value.textContent=text
      }
    }
    output.hidden=!coords
  }
  useEffect(()=>{
    const onKey=e=>{
      if(e.key==='Escape'&&placement){e.preventDefault();e.stopImmediatePropagation();setPlacement(null);setCursorPoint(null);return}
      if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return
      // Another modal dialog (manual, experiments) is in front of the plane.
      if(globalThis.document?.querySelector('[role="dialog"][aria-modal="true"]:not([aria-label="Espaço de estados (u, v)"])'))return
      const side=e.key.toLowerCase()==='l'?'left':e.key.toLowerCase()==='r'?'right':null
      if(side){e.preventDefault();setPlacement(side);setHoveredState(null);setCursorPoint(null)}
    }
    globalThis.window.addEventListener('keydown',onKey,true)
    return()=>globalThis.window.removeEventListener('keydown',onKey,true)
  },[placement,riemannStates])
  const [draftStates,setDraftStates]=useState({left:['',''],right:['','']})
  useEffect(()=>{if(riemannStates)setDraftStates({left:(riemannStates.left?.map(String)??['','']),right:(riemannStates.right?.map(String)??['',''])})},[riemannStates])
  const [showKSConstruction,setShowKSConstruction]=useWorkspacePreference('states.showKSConstruction',false)
  const generatorProjections=useMemo(()=>{
    const rarefaction=ksConnection?.sourceArcs.find(arc=>arc.kind==='rarefaction')
    const composite=ksConnection?.sourceArcs.find(arc=>arc.kind==='composite')
    const sources=activeProfile?.pattern==='KS'&&rarefaction&&composite
      ?{slow:{fan:rarefaction.points,generator:composite.points}}:nativeGenerators
    const project=point=>{
      const [tau,Y,zc]=Array.isArray(point)?point:[point.tau,point.Y??0,point.zc]
      const state=waveState(tau,Y,zFromZc(zc),p)
      if(state.kind!=='regular')return null
      const [u,v]=stateProjection==='minus'?state.Um:state.Up
      return Number.isFinite(u)&&Number.isFinite(v)?{u,v}:null
    }
    const projections=Object.entries(sources??{}).flatMap(([family,source])=>{
      const fan=source.fan.map(project),generator=source.generator.map(project)
      return fan.length>1&&generator.length>1&&fan.every(Boolean)&&generator.every(Boolean)
        ?[{family,fan,generator,inflection:fan.at(-1)}]:[]
    })
    return activeProfile?.pattern==='KK'&&projections.length!==2?[]:projections
  },[activeProfile?.pattern,ksConnection,nativeGenerators,p,stateProjection])
  const [showSKConstruction,setShowSKConstruction]=useWorkspacePreference('states.showSKConstruction',false)
  const [showKKConstruction,setShowKKConstruction]=useWorkspacePreference('states.showKKConstruction',false)
  const generatorSettings={
    KS:[showKSConstruction,setShowKSConstruction,'Construção 3D da KS'],
    SK:[showSKConstruction,setShowSKConstruction,'Construção 3D da SK'],
    KK:[showKKConstruction,setShowKKConstruction,'Construção 3D da KK'],
  }[activeProfile?.pattern]
  const showGeneratorProjection=showChain&&generatorSettings?.[0]&&generatorProjections.length>0
  const [showProjectedSonicPlus,setShowProjectedSonicPlus]=useWorkspacePreference('states.showProjectedSonicPlus',false)
  const [showProjectedSonicMinus,setShowProjectedSonicMinus]=useWorkspacePreference('states.showProjectedSonicMinus',false)
  const showProjectedSonicPoints=stateProjection==='plus'?showProjectedSonicPlus:showProjectedSonicMinus
  const activeSonicContact=inspectedSonicContact&&inspectCurves&&
    (!inspectedSonicContact.tex||showProjectedSonicPoints)&&
    (inspectedSonicContact.tex||(stateProjection==='plus'?showLeftRiemannHugoniot:showRightRiemannHugoniot))&&
    finiteContacts[stateProjection==='plus'?'left':'right'].includes(inspectedSonicContact.event)
    ?inspectedSonicContact:null
  const appliedProjectionRequest=useRef(null)
  useEffect(()=>{
    if(appliedProjectionRequest.current===projectionRequest||
      (projectionRequest?.side!=='minus'&&projectionRequest?.side!=='plus'))return
    appliedProjectionRequest.current=projectionRequest
    setStateProjection(projectionRequest.side)
    setActivity('curves')
    setActivityPanelOpen(true)
  },[projectionRequest,setStateProjection,setActivity,setActivityPanelOpen])
  const STORAGE_WINDOW_KEY='gwml.stateSpace.savedViewport.v1'
  const [savedWindow,setSavedWindow]=useState(()=>{
    try {
      const saved=JSON.parse(globalThis.localStorage?.getItem(STORAGE_WINDOW_KEY)??'null')
      return validWindow(saved)?saved:null
    } catch {return null}
  })
  const [window,setWindow]=useWorkspacePreference('states.window', ()=>savedWindow??DEFAULT_STATE_WINDOW)
  const [windowText,setWindowText]=useState(()=>Object.fromEntries(Object.entries(window).map(([k,v])=>[k,String(v)])))
  const [windowError,setWindowError]=useState('')
  const applyWindow=(next,{record=false}={})=>{
    if(!validWindow(next))return
    if(record&&Object.keys(window).some(key=>window[key]!==next[key]))
      setWindowHistory(history=>[...history.slice(-19),window])
    setWindow(next)
    setWindowText(Object.fromEntries(Object.entries(next).map(([k,v])=>[k,String(v)])))
    setWindowError('')
  }
  // The disk has its own view: a lens (k times about a disk point) and the
  // scales of the compactification on each axis. The window tools act on it
  // while the disk is shown, with their own history.
  const [diskPreference,setDiskPreference]=useWorkspacePreference('states.disk',DEFAULT_DISK_VIEW)
  const disk=useMemo(()=>clampDiskView(diskPreference),[diskPreference])
  const [diskHistory,setDiskHistory]=useState([])
  const applyDisk=(next,{record=false}={})=>{
    const value=clampDiskView(next)
    if(record&&Object.keys(value).some(key=>value[key]!==disk[key]))setDiskHistory(history=>[...history.slice(-19),disk])
    setDiskPreference(value)
  }
  const restorePreviousWindow=()=>{
    if(radial){
      const previous=diskHistory.at(-1)
      if(!previous)return
      applyDisk(previous)
      setDiskHistory(history=>history.slice(0,-1))
      return
    }
    const previous=windowHistory.at(-1)
    if(!previous)return
    applyWindow(previous)
    setWindowHistory(history=>history.slice(0,-1))
  }
  const restoreInitialWindow=()=>radial?applyDisk(DEFAULT_DISK_VIEW,{record:true}):applyWindow(DEFAULT_STATE_WINDOW,{record:true})
  // The window is moved only when part of the chain is outside it, so a zoom
  // that already shows the solution is kept; "Voltar à janela anterior" undoes it.
  const frameChain=(candidate,geometry,{force=false}={})=>{
    if(sphere||!candidate)return
    const points=[candidate.left,candidate.right,...geometry.points,...geometry.junctions]
    if(!force&&pointsInView(points,{...window,radial,disk}))return
    if(radial)applyDisk({...disk,k:1,cx:0,cy:0},{record:true})
    else applyWindow(chainWindow(points),{record:true})
  }
  // An example brings its own window.
  const bringChainIntoView=useEffectEvent(candidate=>{if(!chainExample)frameChain(candidate,candidateStateGeometry(candidate,p))})
  // Each search, and each change of criterion, shows the chain the criterion selects;
  // when it selects none, nothing is drawn until the user picks one in the list.
  const autoSelected=useRef(null)
  useEffect(()=>{
    if(!constructionRequested||figure7Active||!allProfiles.length)return
    const done=autoSelected.current
    if(done?.profiles===allProfiles&&done.model===admissibilityModelId)return
    autoSelected.current={profiles:allProfiles,model:admissibilityModelId}
    if(requestedCandidateIndex>=0||solutionSelection.selected===null)return
    onSelectCandidate?.(solutionSelection.selected)
    bringChainIntoView(allProfiles[solutionSelection.selected])
    revealSolutionFromEffect()
  },[constructionRequested,figure7Active,allProfiles,admissibilityModelId,requestedCandidateIndex,solutionSelection,onSelectCandidate])
  const canRestorePrevious=radial?diskHistory.length>0:windowHistory.length>0
  const centerStatePoint=([u,v])=>{
    const du=u-(window.uMin+window.uMax)/2
    const dv=v-(window.vMin+window.vMax)/2
    if(du!==0||dv!==0)applyWindow(panWindow(window,du,dv),{record:true})
  }
  const [windowStorageMessage,setWindowStorageMessage]=useState('')
  const saveCurrentWindow=()=>{
    try {
      globalThis.localStorage.setItem(STORAGE_WINDOW_KEY,JSON.stringify(window))
      setSavedWindow(window)
      setWindowStorageMessage('Janela guardada neste navegador.')
    } catch {setWindowStorageMessage('Não foi possível guardar a janela.')}
  }
  const restoreSavedWindow=()=>{
    if(!savedWindow)return
    applyWindow(savedWindow,{record:true})
    setWindowStorageMessage('Janela guardada recuperada.')
  }
  const axisFigure=figure7Active?null:figure3AxisCase(riemannStates?.left,p)
  const studyActive=Boolean(axisFigure)
  const sectorStudyActive=statePanelRequest?.hugoniotStudy==='3bd'&&isSectorStudy(riemannStates?.left,p)
  const waveFigure=statePanelRequest?.waveFigure
  const waveStudy=useMemo(()=>waveFigure?figure6WaveCurves(waveFigure):null,[waveFigure])
  const waveStudyActive=Boolean(waveStudy&&isIsaacsonFigure3Flux(p)&&
    riemannStates.left?.every((value,i)=>value===waveStudy.left[i]))
  const [waveVisibility,setWaveVisibility]=useState({})
  const [showFigureReference,setShowFigureReference]=useState(true)
  const appliedHugoniotStudy=useRef(null)
  const openHugoniotStudy=useEffectEvent(()=>{
    setStateProjection('plus')
    setInspectCurves(!figure7Active)
    if(figure7Active)setShowChain(true)
    setBoxZoomMode(false)
    setPlacement(null)
    setSelectedCurveKey(null)
    setOverlapHits([])
    setLastInspectedPoint(null)
    setShowFigureReference(true)
    setWaveVisibility({})
    applyWindow(figure7Active?figure7Window:waveStudyActive?figure6Window:articleComposite?figure5Window:axisFigure?figure3AxisWindow(axisFigure):figure3a.window,{record:true})
  })
  useEffect(()=>{
    const requested=statePanelRequest?.hugoniotStudy
    if(!(requested===axisFigure&&studyActive||requested==='3bd'&&sectorStudyActive||articleComposite||waveStudyActive||figure7Active)||
      appliedHugoniotStudy.current===statePanelRequest)return
    appliedHugoniotStudy.current=statePanelRequest
    openHugoniotStudy()
  },[axisFigure,studyActive,sectorStudyActive,articleComposite,waveStudyActive,figure7Active,statePanelRequest])
  useEffect(()=>{
    if(radial)setBoxZoomMode(false)
  },[radial])
  const view=useMemo(()=>({...g,...window,radial,disk}),[g,window,radial,disk])
  const diskCentre=diskToPixel([0,0],disk),diskRadius=DISK_RADIUS*disk.k
  const showBt=Boolean(locusVisibility['BT-']?.[0]||locusVisibility['BT+']?.[0])
  const [btResult,setBtResult]=useState(null)
  const analyticBtLoci=useMemo(()=>showBt?projectedBtDiskLoci(p,{radial}):null,[showBt,radial,p])
  const btKey=showBt&&locusWindow&&!analyticBtLoci?JSON.stringify([p,locusWindow,btCurveMode,sonicMeshMode]):null
  useEffect(()=>{
    if(!btKey)return
    const mode=btCurveMode??'continuation'
    const fallback=()=>setBtResult({key:btKey,loci:projectedBtLoci(p,locusWindow,{btCurveMode:mode,sonicMeshMode})})
    const receive=data=>{
      if(data.error){fallback();return}
      setBtResult({key:btKey,loci:projectBtPaths(data.bt,p)})
    }
    try{
      return requestSonicGeometry({p,...locusWindow,sonicMeshMode,btCurveMode:mode},receive,fallback)
    }catch{
      const timer=setTimeout(fallback,0)
      return ()=>clearTimeout(timer)
    }
  },[btKey,p,locusWindow,btCurveMode,sonicMeshMode])
  const btLoci=useMemo(()=>analyticBtLoci??(btKey&&btResult?.key===btKey?btResult.loci:[]),[analyticBtLoci,btKey,btResult])
  const showBtMinus=locusVisibility['BT-']?.[0]
  const showBtPlus=locusVisibility['BT+']?.[0]
  const showHysMinus=locusVisibility['Hys-']?.[0]
  const showHysPlus=locusVisibility['Hys+']?.[0]
  const showHysteresis=showHysMinus||showHysPlus
  const hysteresisLoci=useMemo(()=>showHysteresis?projectedHysteresisLoci(p,{radial}):[],
    [showHysteresis,p,radial])
  const showSecondaryLeft=locusVisibility['B-']?.[0]
  const showSecondaryRight=locusVisibility['B+']?.[0]
  const {uMin,uMax,vMin,vMax}=window
  const secondaryLoci=useMemo(()=>(showSecondaryLeft||showSecondaryRight)
    ?projectedSecondaryBifurcationLoci(p,{uMin,uMax,vMin,vMax,radial}):[],
    [showSecondaryLeft,showSecondaryRight,p,uMin,uMax,vMin,vMax,radial])
  const showDoubleSonic=sharedLoci.some(item=>item.id==='DS')
  const doubleSonicLocus=useMemo(()=>showDoubleSonic
    ?projectedDoubleSonicLocus(p,{uMin,uMax,vMin,vMax,radial}):null,
    [showDoubleSonic,p,uMin,uMax,vMin,vMax,radial])
  const showCoincidence=sharedLoci.some(item=>item.id==='E')
  const coincidenceLocus=useMemo(()=>showCoincidence?projectedCoincidenceLocus(p,radial):null,[showCoincidence,p,radial])
  const visibleLoci=useMemo(()=>[
    ...sharedLoci.map(item=>item.id==='DS'?doubleSonicLocus:item.id==='E'?(coincidenceLocus??item):item).filter(Boolean),
    ...btLoci.filter(item=>item.id==='BT-'?showBtMinus:showBtPlus),
    ...hysteresisLoci.filter(item=>item.id==='Hys-'?showHysMinus:showHysPlus),
    ...secondaryLoci.filter(item=>item.id==='B-'?showSecondaryLeft:showSecondaryRight),
  ],[sharedLoci,doubleSonicLocus,coincidenceLocus,btLoci,showBtMinus,showBtPlus,hysteresisLoci,showHysMinus,showHysPlus,secondaryLoci,showSecondaryLeft,showSecondaryRight])
  const projectedInflection=useInflectionProjection(p,showJ,uMin,uMax,vMin,vMax,radial)
  const projectedPair=useMemo(()=>{
    if(!projectionRequest)return null
    const valid=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)
    if(!valid(projectionRequest.minus)||!valid(projectionRequest.plus))return null
    return {minus:{u:projectionRequest.minus[0],v:projectionRequest.minus[1]},plus:{u:projectionRequest.plus[0],v:projectionRequest.plus[1]}}
  },[projectionRequest])
  const requestedProjectionPoint=projectedPair?.[stateProjection]??(projectionRequest?.side===stateProjection&&projectionRequest?.coords?.length===2&&projectionRequest.coords.every(Number.isFinite)?{u:projectionRequest.coords[0],v:projectionRequest.coords[1]}:null)
  const projectedPairCoincident=!!projectedPair&&Math.hypot(projectedPair.minus.u-projectedPair.plus.u,projectedPair.minus.v-projectedPair.plus.v)<=1e-10*Math.max(1,Math.hypot(projectedPair.minus.u,projectedPair.minus.v),Math.hypot(projectedPair.plus.u,projectedPair.plus.v))
  const requestedProjectionVisible=!!requestedProjectionPoint&&(radial||requestedProjectionPoint.u>=view.uMin&&requestedProjectionPoint.u<=view.uMax&&requestedProjectionPoint.v>=view.vMin&&requestedProjectionPoint.v<=view.vMax)
  // Heavy layers of the plane follow the view a step behind: React draws them
  // for `layerView` when it has time, and `layerBridge` carries that picture
  // to the current view meanwhile. In the disk the view is not affine: there
  // they follow it at once.
  const deferredView=useDeferredValue(view)
  const layerView=radial?view:deferredView
  const layerBridge=radial?undefined:windowBridge(layerView,view)
  const layerWindow=useMemo(()=>({uMin:layerView.uMin,uMax:layerView.uMax,vMin:layerView.vMin,vMax:layerView.vMax}),
    [layerView.uMin,layerView.uMax,layerView.vMin,layerView.vMax])
  // The disk shows the whole plane: there the regions are sampled in disk coordinates, up to the rim.
  const discriminantRegions=useMemo(()=>{
    if(!showDiscriminant||sphere)return null
    if(!radial)return sampleDiscriminantRegions(p,layerWindow)
    const [uMin,vMax]=pixelToDisk(0,0,disk),[uMax,vMin]=pixelToDisk(W,H,disk),edge=value=>Math.max(-1,Math.min(1,value))
    return sampleDiscriminantRegions(p,{uMin:edge(uMin),uMax:edge(uMax),vMin:edge(vMin),vMax:edge(vMax)},{discriminant:q=>diskDiscriminant(q,p,disk)})
  },[showDiscriminant,sphere,radial,p,layerWindow,disk])
  const discriminantPaths=useMemo(()=>{
    if(!discriminantRegions)return null
    const path=radial?points=>'M '+points.map(({u,v})=>diskToPixel([u,v],disk).map(value=>value.toFixed(2)).join(' ')).join(' L '):points=>pathData(points,layerView)
    return {
      elliptic:discriminantRegions.ellipticPolygons.map(poly=>`${path(poly)} Z`).join(' '),
      contour:discriminantRegions.segments.map(path).join(' '),
    }
  },[discriminantRegions,layerView,radial,disk])
  // The checks of Δ=0 are read in the Campos panel, not in the picture: they
  // are made only while it is open, for the window once a zoom or pan settles.
  const auditWindow=useSettledValue(window)
  const audits=showDiscriminant&&activity==='fields'&&activityPanelOpen
  const coincidenceAudit=useMemo(()=>audits?auditCoincidenceProjection(sharedLoci,p,auditWindow):null,[audits,sharedLoci,p,auditWindow])
  const coincidenceDegeneracies=useMemo(()=>audits?auditCoincidenceDegeneracies(p,auditWindow):null,[audits,p,auditWindow])
  const coincidenceLifts=useMemo(()=>audits?auditCoincidenceLifts(p,auditWindow):null,[audits,p,auditWindow])
  const coincidenceIncidence=useMemo(()=>audits?auditCoincidenceIncidence(p,auditWindow):null,[audits,p,auditWindow])
  const coincidenceCoverage=useMemo(()=>audits?auditCoincidenceCoverage(sharedLoci,p,auditWindow):null,[audits,sharedLoci,p,auditWindow])
  const x0=view.uMin<=0&&view.uMax>=0?sx({u:0,v:view.vMin},view):null
  const y0=view.vMin<=0&&view.vMax>=0?sy({u:view.uMin,v:0},view):null
  const applyWindowDraft=event=>{
    event.preventDefault()
    const next=Object.fromEntries(Object.entries(windowText).map(([key,value])=>[key,value.trim()===''?null:finiteNumber(value)]))
    if(!validWindow(next)){
      setWindowError('Preencha os quatro limites. Em cada eixo, o mínimo deve ser menor que o máximo.')
      return
    }
    applyWindow(next,{record:true})
  }
  const appliedChainExample=useRef(null)
  const applyChainExampleWindow=useEffectEvent(next=>applyWindow(next,{record:true}))
  const appliedPointView=useRef(null)
  const restorePointView=useEffectEvent(({view})=>{
    if(view)applyWindow(view.window)
    setTangencyVisibility(view?.tangencyVisibility??{})
    setSelectedCurvePointId(null)
  })
  useEffect(()=>{
    if(!restoredStatePointView||appliedPointView.current===restoredStatePointView)return
    appliedPointView.current=restoredStatePointView
    restorePointView(restoredStatePointView)
  },[restoredStatePointView])
  useEffect(()=>{
    if(statePointViewRef)statePointViewRef.current={window,tangencyVisibility}
  },[statePointViewRef,window,tangencyVisibility])
  useEffect(()=>{
    if(!chainExample||!constructionRequested||appliedChainExample.current===chainExample)return
    appliedChainExample.current=chainExample
    const index=allProfiles.findIndex(candidate=>candidate.pattern===chainExample.pattern)
    setActivity('chains')
    setActivityPanelOpen(true)
    revealSolutionFromEffect()
    onSelectCandidate?.(index)
    if(index>=0&&chainExample.fit!==false){
      const candidate=allProfiles[index]
      const {left,right}=chainExample.riemannStates
      const middle=candidate.middle??candidate.states?.[1]??left
      const [uMin,vMin]=left.map((value,i)=>Math.min(value,middle[i],right[i])-.55)
      const [uMax,vMax]=left.map((value,i)=>Math.max(value,middle[i],right[i])+.55)
      applyChainExampleWindow({uMin,uMax,vMin,vMax})
    }
  },[chainExample,constructionRequested,allProfiles,onSelectCandidate,setActivity,setActivityPanelOpen])
  const fitGeometry=()=>{
    if(radial){
      // In the disk everything shows: fit the compactification instead, so
      // the geometry fills about three quarters of the radius, unmagnified.
      const constructionPoints=showGeneratorProjection?generatorProjections.flatMap(({fan,generator})=>[...fan,...generator].map(({u,v})=>[u,v])):[]
      const box=fittedWindow(g,null,[...activeStates,...chainGeometry.points,...chainGeometry.junctions,...constructionPoints])
      const scale=fittedDiskScale([[Math.max(Math.abs(box.uMin),Math.abs(box.uMax)),Math.max(Math.abs(box.vMin),Math.abs(box.vMax))]])
      applyDisk({k:1,cx:0,cy:0,su:scale,sv:scale},{record:true})
      return
    }
    if(studyActive||sectorStudyActive||articleComposite||waveStudyActive||figure7Active){applyWindow(figure7Active?figure7Window:waveStudyActive?figure6Window:articleComposite?figure5Window:axisFigure?figure3AxisWindow(axisFigure):figure3a.window,{record:true});return}
    const constructionPoints=showGeneratorProjection?generatorProjections.flatMap(({fan,generator})=>[...fan,...generator].map(({u,v})=>[u,v])):[]
    const next=fittedWindow(g,null,[...activeStates,...chainGeometry.points,...chainGeometry.junctions,...constructionPoints])
    applyWindow(next,{record:true})
  }
  // In the disk ＋ and − magnify the picture about its centre (the wheel, about the cursor).
  const zoomAt=(factor,anchor=null)=>radial?applyDisk(zoomDiskView(disk,1/factor),{record:true}):applyWindow(zoomWindow(window,factor,anchor??[(view.uMin+view.uMax)/2,(view.vMin+view.vMax)/2]),{record:true})
  // Ampliação anisotrópica do domínio visível, preservando o centro do eixo.
  const scaleAxis=(axis,factor)=>{
    // The disk has no separate axis scales: its picture is magnified as a whole.
    if(radial)return
    const minKey=axis==='u'?'uMin':'vMin',maxKey=axis==='u'?'uMax':'vMax'
    const center=(window[minKey]+window[maxKey])/2
    const half=(window[maxKey]-window[minKey])*factor/2
    applyWindow({...window,[minKey]:center-half,[maxKey]:center+half},{record:true})
  }
  const onPlotWheel=e=>{
    if(!e.currentTarget.contains(e.target))return
    e.preventDefault()
    if(radial){
      const point=plotLocal(e)
      if(point)applyDisk(zoomDiskView(disk,e.deltaY<0?1/0.88:0.88,[point.x,point.y]))
      return
    }
    const anchor=coordinatesFromPointer(e)
    zoomAt(e.deltaY<0?0.88:1/0.88,anchor)
  }
  const plotLocal=e=>{
    const svg=svgRef.current;if(!svg)return null
    const matrix=svg.getScreenCTM();if(!matrix)return null
    const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY
    return pt.matrixTransform(matrix.inverse())
  }
  const coordinatesFromPointer=e=>{
    const local=plotLocal(e);if(!local)return null
    if(radial)return stateFromDisk(local.x,local.y,disk)
    if(local.x<P||local.x>W-P||local.y<P||local.y>H-P)return null
    return [view.uMin+(local.x-P)/(W-2*P)*(view.uMax-view.uMin),view.vMax-(local.y-P)/(H-2*P)*(view.vMax-view.vMin)]
  }
  // React registers onWheel as a passive listener, so preventDefault would be ignored and the
  // page would scroll while zooming. Attach a native non-passive listener instead.
  const onNativePlotWheel=useEffectEvent(e=>onPlotWheel(e))
  useEffect(()=>{
    const svg=svgRef.current;if(!svg)return
    const listener=e=>onNativePlotWheel(e)
    svg.addEventListener('wheel',listener,{passive:false})
    return ()=>svg.removeEventListener('wheel',listener)
  },[])
  const hitState=coords=>{
    if(!coords||!riemannStates)return null
    const threshold=16
    const hits=(figure7Active?['right']:['left','right']).filter(side=>{
      const state=riemannStates[side]
      return state&&Math.hypot(sx({u:coords[0],v:coords[1]},view)-sx({u:state[0],v:state[1]},view),sy({u:coords[0],v:coords[1]},view)-sy({u:state[0],v:state[1]},view))<=threshold
    })
    return hits[0]??null
  }
  const inspectProjectedCurve=e=>{
    const coords=coordinatesFromPointer(e)
    if(!coords)return
    const statePoint={u:coords[0],v:coords[1]}
    const point=[sx(statePoint,view),sy(statePoint,view)]
    setLastInspectedPoint(statePoint)
    const hits=projectedCurveHits(point,inspectableCurves)
    setOverlapHits(hits.map(hit=>hit.curve.key))
    setSelectedCurveKey(current=>nextProjectedCurveHit(hits,current))
    if(hits.length){
      setActivity('inspection')
      setActivityPanelOpen(true)
    }
  }
  // On the sphere distances are measured on its picture; the place found is kept as a state.
  const inspectOnSphere=(closest,state)=>{
    setInspectedSonicContact(null)
    setSelectedCurvePointId(null)
    const hits=inspectableCurves.map(curve=>({curve,...closest(curve.points)})).filter(({distance})=>distance<=11)
      .sort((a,b)=>a.distance-b.distance||a.curve.key.localeCompare(b.curve.key))
    const key=nextProjectedCurveHit(hits,selectedCurveKey),place=hits.find(({curve})=>curve.key===key)?.state??state
    setOverlapHits(hits.map(({curve})=>curve.key))
    setSelectedCurveKey(key)
    setLastInspectedPoint(place?{u:place[0],v:place[1]}:null)
    if(hits.length)openInspection()
  }
  const slideOnSphere=closest=>{
    const place=selectedProjectedCurve&&closest(selectedProjectedCurve.points)?.state
    if(place)setLastInspectedPoint({u:place[0],v:place[1]})
  }
  const openInspection=()=>{
    setActivity('inspection')
    setActivityPanelOpen(true)
  }
  const inspectCurvePoint=key=>{
    setSelectedCurvePointId(key)
    setInspectedSonicContact(null)
    setSelectedCurveKey(null)
    openInspection()
  }
  const inspectSonicContact=contact=>{
    setSelectedCurvePointId(null)
    setInspectedSonicContact(contact)
    openInspection()
  }
  const refinedContactAt=(side,[u,v])=>finiteContacts[side].find(candidate=>candidate.refinement?.status==='converged'&&
    Math.hypot(candidate.refinement.point[0]-u,candidate.refinement.point[1]-v)<=1e-6*(1+Math.hypot(u,v)))
  const toggleCurveInspection=()=>{
    setInspectCurves(!inspectCurves)
    setBoxZoomMode(false)
    setPlacement(null)
    setOverlapHits([])
    setLastInspectedPoint(null)
    setSelectedCurveKey(null)
    if(!inspectCurves){
      setActivity('inspection')
      setActivityPanelOpen(true)
    }
  }
  const plotPixel=e=>{
    const svg=svgRef.current
    const matrix=svg?.getScreenCTM()
    if(!svg||!matrix)return null
    const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY
    const local=pt.matrixTransform(matrix.inverse())
    return {x:Math.max(P,Math.min(W-P,local.x)),y:Math.max(P,Math.min(H-P,local.y))}
  }
  const finishBoxZoom=()=>{
    const rect=boxZoomRect
    boxZoomStart.current=null
    setBoxZoomRect(null)
    if(!rect||rect.width<8||rect.height<8)return
    if(radial){
      // The rectangle fills the disk's square: magnify about its centre.
      const [a,b]=pixelToDisk(rect.x+rect.width/2,rect.y+rect.height/2,disk)
      applyDisk({...disk,k:disk.k*Math.min(2*DISK_RADIUS/rect.width,2*DISK_RADIUS/rect.height),cx:a,cy:b},{record:true})
      return
    }
    const x1=rect.x,x2=rect.x+rect.width,y1=rect.y,y2=rect.y+rect.height
    const next={
      uMin:view.uMin+(x1-P)/(W-2*P)*(view.uMax-view.uMin),
      uMax:view.uMin+(x2-P)/(W-2*P)*(view.uMax-view.uMin),
      vMin:view.vMax-(y2-P)/(H-2*P)*(view.vMax-view.vMin),
      vMax:view.vMax-(y1-P)/(H-2*P)*(view.vMax-view.vMin),
    }
    // Preserva a razão das escalas atuais (unidades por pixel) expandindo
    // apenas o lado mais curto da seleção, sem recortar a região escolhida.
    const ratio=(view.uMax-view.uMin)/(view.vMax-view.vMin)*(H-2*P)/(W-2*P)
    const uSpan=next.uMax-next.uMin,vSpan=next.vMax-next.vMin
    if(uSpan/vSpan<ratio){
      const c=(next.uMin+next.uMax)/2,half=vSpan*ratio/2
      next.uMin=c-half;next.uMax=c+half
    }else{
      const c=(next.vMin+next.vMax)/2,half=uSpan/ratio/2
      next.vMin=c-half;next.vMax=c+half
    }
    applyWindow(next,{record:true})
  }
  const startPan=e=>{
    // The whole disk is in view until it is magnified: only then it moves.
    if(radial&&disk.k===1)return
    const {width,height}=e.currentTarget.getBoundingClientRect()
    panning.current={x:e.clientX,y:e.clientY,window,disk:radial?disk:null,width,height,moved:false}
    e.currentTarget.setPointerCapture?.(e.pointerId)
    e.preventDefault()
  }
  const selectFromPointer=e=>{
    if(boxZoomMode&&e.button===0){
      const point=plotPixel(e)
      if(!point)return
      boxZoomStart.current=point
      setBoxZoomRect({x:point.x,y:point.y,width:0,height:0})
      e.currentTarget.setPointerCapture?.(e.pointerId)
      e.preventDefault()
      return
    }
    if(e.button===1){
      startPan(e)
      return
    }
    if(e.button!==0)return
    if(inspectCurves&&!placement){
      setInspectedSonicContact(null)
      setSelectedCurvePointId(null)
      const pixel=plotPixel(e)
      if(pixel&&selectedCurvePoint&&Math.hypot(pixel.x-selectedCurvePoint.x,pixel.y-selectedCurvePoint.y)<=10){
        inspectionDrag.current={pointerId:e.pointerId,key:selectedProjectedCurve.key,x:e.clientX,y:e.clientY,moved:false}
        e.currentTarget.setPointerCapture?.(e.pointerId)
        e.preventDefault()
      }else inspectProjectedCurve(e)
      return
    }
    const coords=coordinatesFromPointer(e)
    if(!coords){if(radial&&!placement)startPan(e);return}
    if(placement){onChangeRiemannState?.(placement,coords);setPlacement(null);setCursorPoint(null);return}
    const side=hitState(coords)
    // preventDefault keeps the drag from starting a text selection over labels and inputs.
    if(side){dragging.current=side;startDragPreview(side,riemannStates?.[side]);setHoveredState(side);e.currentTarget.setPointerCapture?.(e.pointerId);e.preventDefault()}
    else startPan(e)
  }
  const movePointer=e=>{
    const curveDrag=inspectionDrag.current
    if(curveDrag?.pointerId===e.pointerId){
      if(!curveDrag.moved&&Math.hypot(e.clientX-curveDrag.x,e.clientY-curveDrag.y)<3)return
      curveDrag.moved=true
      const pixel=plotPixel(e)
      if(pixel&&inspectCurves&&selectedProjectedCurve?.key===curveDrag.key){
        const sample=closestPointOnProjectedCurve([pixel.x,pixel.y],selectedProjectedCurve)
        if(sample){
          const [u,v]=sample.state
          setLastInspectedPoint(previous=>previous?.u===u&&previous?.v===v?previous:{u,v})
        }
      }
      return
    }
    if(boxZoomStart.current){
      const point=plotPixel(e),start=boxZoomStart.current
      if(point)setBoxZoomRect({x:Math.min(start.x,point.x),y:Math.min(start.y,point.y),
        width:Math.abs(point.x-start.x),height:Math.abs(point.y-start.y)})
      return
    }
    if(panning.current){
      const start=panning.current
      if(!start.moved){
        if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<4)return
        start.moved=true
        if(start.disk)setDiskHistory(history=>[...history.slice(-19),start.disk])
        else setWindowHistory(history=>[...history.slice(-19),start.window])
      }
      if(start.disk){
        // The plot keeps its aspect in the disk (meet): one scale for both axes.
        const unit=Math.min(start.width/W,start.height/H)*DISK_RADIUS*start.disk.k
        applyDisk({...start.disk,cx:start.disk.cx-(e.clientX-start.x)/unit,cy:start.disk.cy+(e.clientY-start.y)/unit})
        return
      }
      const du=-(e.clientX-start.x)/Math.max(start.width,1)*(W/(W-2*P))*(start.window.uMax-start.window.uMin)
      const dv=(e.clientY-start.y)/Math.max(start.height,1)*(H/(H-2*P))*(start.window.vMax-start.window.vMin)
      applyWindow(panWindow(start.window,du,dv))
      return
    }
    const coords=coordinatesFromPointer(e)
    if(dragging.current){moveDragPreview(coords);return}
    updateCursorReadout(coords)
    if(placement){setCursorPoint(coords);return}
    setHoveredState(hitState(coords))
  }
  const endPointer=e=>{
    if(inspectionDrag.current?.pointerId===e.pointerId){
      movePointer(e)
      if(!inspectionDrag.current.moved)inspectProjectedCurve(e)
      inspectionDrag.current=null
      return
    }
    if(boxZoomStart.current)finishBoxZoom()
    finishDragPreview()
    panning.current=null
  }
  const onPlotKey=e=>{
    if(!hoveredState||!riemannStates?.[hoveredState]||placement)return
    const offsets={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}
    const delta=offsets[e.key];if(!delta)return
    e.preventDefault()
    const step=e.shiftKey?1:0.1
    const old=riemannStates[hoveredState]
    onChangeRiemannState?.(hoveredState,[old[0]+delta[0]*step/.1,old[1]+delta[1]*step/.1])
  }
  const commitRiemann=side=>{
    const coords=draftStates[side].map(Number)
    if(coords.length===2&&coords.every(Number.isFinite)&&draftStates[side].every(v=>String(v).trim()!==''))onChangeRiemannState?.(side,coords)
  }
  const nudge=(side,index,delta)=>{
    const old=riemannStates?.[side];if(!old)return
    const next=[...old];next[index]+=delta;onChangeRiemannState?.(side,next)
  }
  const [rarefactionVisibility,setRarefactionVisibility]=useWorkspacePreference('states.rarefactionLayers',{})
  const projectedRarefactionLayers=useMemo(
    ()=>rarefactionStateLayers(p,tauMin,tauMax,rarefactionVisibility),
    [p,tauMin,tauMax,rarefactionVisibility],
  )
  const visibleRarefactionLayers=useMemo(()=>rarefactionLayers.filter(layer=>rarefactionVisibility[layer.id]).map(layer=>{
    const data=projectedRarefactionLayers[layer.id]??[]
    const bounds={uMin:view.uMin,uMax:view.uMax,vMin:view.vMin,vMax:view.vMax}
    return {...layer,data:layer.point
      ?data.filter(q=>radial||q.u>=bounds.uMin&&q.u<=bounds.uMax&&q.v>=bounds.vMin&&q.v<=bounds.vMax)
      :radial?data:data.flatMap(points=>clipStatePolyline(points,bounds))}
  }),[projectedRarefactionLayers,rarefactionVisibility,view,radial])
  const visibleCurves=useMemo(()=>g.curves.flatMap(c=>(radial?[c.points]:clipStatePolyline(c.points,layerWindow)).map((points,i)=>({...c,points,clipId:i}))),[g.curves,layerWindow,radial])
  const fieldCoincidences=useMemo(()=>Array.from(new Map(visibleCurves.flatMap(c=>c.points.filter(q=>q.event==='coincidence'))
    .map(q=>[`${q.tau.toPrecision(10)}:${q.zc.toPrecision(10)}`,q])).values()),[visibleCurves])
  const sphereField=useMemo(()=>({curves:visibleCurves,marks:fieldCoincidences}),[visibleCurves,fieldCoincidences])
  const fieldPaths=useMemo(()=>visibleCurves.map(c=>({key:`${c.id}:${c.clipId}`,branch:c.branch,d:pathData(c.points,layerView)})),[visibleCurves,layerView])
  const locusLabelLayers=useMemo(()=>visibleLoci.map(locus=>{
    const paths=locus.id==='J'?projectedInflection:locus.projected[stateProjection]
    const data=radial?paths.map(path=>path.filter(q=>!q.atInfinity)):paths.flatMap(path=>clipStatePolyline(path,view))
    // Try the longest visible stretches first when the curve has several pieces.
    const length=path=>path.slice(1).reduce((sum,point,i)=>
      sum+Math.hypot(sx(point,view)-sx(path[i],view),sy(point,view)-sy(path[i],view)),0)
    return {...locus,data:data.map(path=>({path,length:length(path)}))
      .sort((a,b)=>b.length-a.length).map(({path})=>path)}
  }),[visibleLoci,projectedInflection,stateProjection,view,radial])
  const hugoniotState=stateProjection==='plus'?riemannStates.left:riemannStates.right
  const showProjectedHugoniot=stateProjection==='plus'?showLeftRiemannHugoniot:showRightRiemannHugoniot
  const visibleRiemannHugoniot=useMemo(()=>{
    if(radial)return showProjectedHugoniot?riemannHugoniotDisk(hugoniotState,p):[]
    const source=(stateProjection==='plus'?showLeftRiemannHugoniot:showRightRiemannHugoniot)?(stateProjection==='plus'?riemannHugoniot?.left:riemannHugoniot?.right):[]
    return (source??[]).flatMap(c=>clipStatePolyline(c.points,{uMin:view.uMin,uMax:view.uMax,vMin:view.vMin,vMax:view.vMax}).map((points,i)=>({...c,points,clipId:i})))
  },[stateProjection,showLeftRiemannHugoniot,showRightRiemannHugoniot,riemannHugoniot,view.uMin,view.uMax,view.vMin,view.vMax,radial,showProjectedHugoniot,hugoniotState,p])
  const previewHugoniot=useCallback(state=>riemannHugoniotDisk(state,p),[p])
  const figureVisible=studyActive&&stateProjection==='plus'
  const sectorVisible=sectorStudyActive&&stateProjection==='plus'
  const compositeVisible=Boolean(articleComposite)&&stateProjection==='plus'
  const waveStudyVisible=waveStudyActive&&stateProjection==='plus'
  const visibleWaveSegments=useMemo(()=>waveStudyVisible?waveStudy.segments.filter(segment=>
    waveVisibility[`${segment.family}-${segment.kind}`]!==false):[],[waveStudyVisible,waveStudy,waveVisibility])
  const equalPlotScale=radial||figureVisible||sectorVisible||compositeVisible||waveStudyVisible||figure7Active
  const showClassifiedHugoniot=!radial&&(sectorVisible||figureVisible&&axisFigure!=='a')
  const updateSectorPosition=position=>{
    setSelectedCurveKey(null)
    setOverlapHits([])
    setLastInspectedPoint(null)
    onChangeRiemannState?.('left',sectorState(position))
  }
  useEffect(()=>{
    const svg=svgRef.current
    const observer=new ResizeObserver(([{contentRect:{width,height}}])=>{
      if(width<=0||height<=0)return
      const uniform=Math.min(width/W,height/H)
      const scaleX=equalPlotScale?uniform:width/W
      const scaleY=equalPlotScale?uniform:height/H
      svg.style.setProperty('--state-marker-scale-x',String(scaleY/scaleX))
      svg.style.setProperty('--state-label-scale-x',String(1/scaleX))
      svg.style.setProperty('--state-label-scale-y',String(1/scaleY))
    })
    observer.observe(svg)
    return ()=>observer.disconnect()
  },[equalPlotScale])

  const exceptionalHugoniot=useMemo(()=>studyActive
    ?exceptionalHugoniotSegments(riemannStates.left,p,{uMin:view.uMin,uMax:view.uMax,vMin:view.vMin,vMax:view.vMax}):[],
    [studyActive,riemannStates.left,p,view.uMin,view.uMax,view.vMin,view.vMax])
  // At the origin regular directions project to the coincident state only.
  const visibleRegularHugoniot=useMemo(()=>!radial&&figureVisible&&axisFigure==='f'?[]:visibleRiemannHugoniot,
    [radial,figureVisible,axisFigure,visibleRiemannHugoniot])
  const visibleClassifiedArcs=useMemo(()=>{
    if(!showClassifiedHugoniot||!showLeftRiemannHugoniot)return []
    const regular=axisFigure==='f'?[]:riemannHugoniot.left
    return sectorShockArcs([...regular,...exceptionalHugoniot],riemannStates.left,p).flatMap(arc=>
      clipStatePolyline(arc.points,view).map((points,i)=>({...arc,points,id:`${arc.id}:${i}`})))
  },[showClassifiedHugoniot,showLeftRiemannHugoniot,axisFigure,riemannHugoniot.left,exceptionalHugoniot,riemannStates.left,p,view])
  const studyComparison=useMemo(()=>studyActive?figure3aComparison(riemannHugoniot.left,exceptionalHugoniot,riemannStates.left[0]):null,
    [studyActive,riemannHugoniot.left,exceptionalHugoniot,riemannStates.left])
  const figureReference=useMemo(()=>figureVisible&&showFigureReference?figure3aReference(view.uMin,view.uMax,riemannStates.left[0]):null,
    [figureVisible,showFigureReference,view.uMin,view.uMax,riemannStates.left])
  // Plohr's conventions reserve dashes for shock branches and dash-dot for composites;
  // a Hugoniot locus is an auxiliary locus and is drawn with fine dots.
  const hugoniotKind='hugoniotLocus'
  // Wave-curve mode (Plohr §3): W_s(U_L) and W_f^back(U_R) built in the plane only.
  // The wave curves are traced over a window with room around the view and
  // kept through a zoom or a pan; they are traced again once it settles, if
  // the view has left that window or become much finer than it.
  const slowWaveCurve=plotIsolated?waveCurvesMode:showSlowWaveCurve,fastWaveCurve=plotIsolated?waveCurvesMode:showFastWaveCurve
  const waveCoverage=useCoverageWindow(!radial&&(slowWaveCurve||fastWaveCurve),view,3)
  const waveCurves=useMemo(()=>{
    if(!slowWaveCurve&&!fastWaveCurve)return null
    return stateWaveCurves({left:slowWaveCurve?riemannStates?.left:null,right:fastWaveCurve?riemannStates?.right:null},p,radial?{}:{bounds:waveCoverage})
  },[slowWaveCurve,fastWaveCurve,riemannStates,p,radial,waveCoverage])
  // Wave-curve method (Plohr §4): U_M = W_s(U_L) ∩ W_f^back(U_R), from the two curves alone.
  const waveCurveCrossings=useMemo(()=>waveCurves?.left&&waveCurves?.right?waveCurveIntersections(waveCurves.left,waveCurves.right):[],[waveCurves])
  const waveCurveBranches=useMemo(()=>{
    const curves=waveCurves
    if(!curves)return []
    return ['left','right'].flatMap(side=>(curves[side]?.branches??[]).flatMap((branch,i)=>{
      const points=branch.points.map(([u,v])=>({u,v}))
      return (radial?[points]:clipStatePolyline(points,view)).map((piece,j)=>({key:`wave-curve:${side}:${i}:${j}`,
        side,family:curves[side].family,kind:branch.kind,type:branch.type,points:piece}))
    })).filter(piece=>piece.points.length>1)
  },[waveCurves,radial,view])
  // S_s(U_L), S_f^back(U_R): same stopping rule as the manifold arcs S_s[P_s], S_f[P_f] (σ monotone).
  const shockCurves=useMemo(()=>monotoneStateShockCurves(riemannStates,p,radial?{}:{bounds:{uMin:view.uMin,uMax:view.uMax,vMin:view.vMin,vMax:view.vMax}}),[riemannStates,p,radial,view])
  const visibleStateShocks=useMemo(()=>shockCurves.filter(c=>c.side==='left'?showLeftStateShock:showRightStateShock)
    .flatMap(c=>clipStatePolyline(c.points,view).map((points,i)=>({...c,points,key:`shock:${c.id}:${i}`}))),
    [shockCurves,showLeftStateShock,showRightStateShock,view])
  // The wave arcs on the plot, for the legend. An isolated plot keeps only the wave curves.
  const legendArcs=[
    ...waveCurveBranches.map(({type,family})=>[type,family]),
    ...(plotIsolated?[]:[
      ...(showChain?chainGeometry.segments.filter(({transitional})=>!transitional).map(({type,family})=>[type,family]):[]),
      ...(showGeneratorProjection?generatorProjections.flatMap(({family})=>[['rarefaction',family],['composite',family]]):[]),
      ...visibleStateShocks.map(({side})=>['shock',side==='left'?'slow':'fast']),
      ...selectedRarefactions.filter(({side})=>isStateRarefactionVisible(side)).map(({side})=>['rarefaction',side==='left'?'slow':'fast']),
      ...visibleWaveSegments.map(({kind,family})=>[kind,family]),
      ...(compositeVisible?[['rarefaction',articleComposite.family],['shock',articleComposite.family]]:[]),
    ]),
  ].map(([kind,family])=>({kind,family,color:waveFamilyColors[family]}))
  const inspectableCurves=useMemo(()=>[
    ...visibleWaveSegments.flatMap(({id,kind,family,points})=>
      clipStatePolyline(points.map(([u,v])=>({u,v})),view).map((points,i)=>({
        key:`wave-figure:${id}:${i}`,points,curveKind:kind,sourceSide:'—',
        title:`${{shock:'Choque',rarefaction:'Rarefação',composite:'Composta'}[kind]} · ${family==='slow'?'família lenta':'família rápida'}`,
      }))),
    ...(compositeVisible?[
      ['rarefaction','Rarefação da composta',articleComposite.fanStates],
      ['shock','Choque sônico da composta',articleComposite.shockArc],
    ]:[]).flatMap(([curveKind,title,arc])=>clipStatePolyline(arc.map(([u,v])=>({u,v})),view).map((points,i)=>({
      key:`article:${curveKind}:${i}`,points,curveKind,title,sourceSide:'—',
    }))),
    ...(showChain?chainGeometry.segments:[]).flatMap((segment,i)=>{
      const points=segment.type==='shock'?segment.arc.points:segment.path??segment.states??[segment.from,segment.to]
      const name={shock:'Choque',rarefaction:'Rarefação',contact:'Contato'}[segment.type]
      return clipStatePolyline(points.map(([u,v])=>({u,v})),view).map((points,j)=>({
        key:`chain:${i}:${j}`,points,kind:name,title:`${name} · Onda ${i+1}`,curveKind:segment.type,sourceSide:'—',
      }))
    }),
    ...(showRarefactionField?visibleCurves:[]).map(c=>({...c,key:`rare:${c.id}:${c.clipId}`,kind:'Rarefação',title:c.branch==='slow'?'Curva integral lenta':'Curva integral rápida',sourceSide:'—'})),
    ...[...visibleRegularHugoniot,...(!radial&&figureVisible&&showLeftRiemannHugoniot?exceptionalHugoniot:[])].map(c=>({...c,points:radial?c.points.filter(q=>!q.atInfinity):c.points,key:`riemann:${stateProjection}:${c.id}:${c.clipId}`,kind:'Hugoniot de Riemann',curveKind:hugoniotKind,title:stateProjection==='plus'?'Hugoniot direta de Uₗ':'Hugoniot retrospectiva de Uᵣ',sourceSide:stateProjection})),
    ...visibleStateShocks.map(c=>({...c,kind:'Choque',curveKind:'shock',
      title:c.side==='left'?'Choque lento a partir de Uₗ':'Choque rápido até Uᵣ',sourceSide:'—'})),
    ...selectedRarefactions.flatMap((branch,i)=>{
      const visible=branch.side==='left'?showLeftStateRarefaction:showRightStateRarefaction
      if(!visible)return []
      return clipStatePolyline(branch.points.map(([u,v])=>({u,v})),view).map((points,j)=>({
        key:`state-rare:${i}:${j}`,points,kind:'Rarefação',sourceSide:'—',
        title:branch.side==='left'?'Rarefação lenta a partir de Uₗ':'Rarefação rápida até Uᵣ',
      }))
    }),
    ...visibleRarefactionLayers.filter(layer=>!layer.point).flatMap(layer=>layer.data.map((points,i)=>({
      key:`rarefaction-layer:${layer.id}:${i}`,points,kind:'Rarefação',title:layer.label,sourceSide:'—',...(layer.id.startsWith('infinity')?{dash:'5 3'}:{}),
    }))),
    ...locusLabelLayers.flatMap(locus=>locus.data.map((points,i)=>({
      key:`locus:${stateProjection}:${locus.id}:${i}`,points,kind:'Lugar geométrico',title:locus.name,sourceSide:stateProjection,
    }))),
  // Screen points are needed only when a curve is picked: computed then, once.
  ].map(c=>{
    let screen=null
    return Object.defineProperty({...c},'screenPoints',{enumerable:true,get:()=>screen??=c.points.map(q=>[sx(q,view),sy(q,view)])})
  }),[
    visibleWaveSegments,articleComposite,compositeVisible,chainGeometry,showChain,visibleCurves,visibleRegularHugoniot,visibleStateShocks,hugoniotKind,exceptionalHugoniot,figureVisible,showLeftRiemannHugoniot,radial,
    selectedRarefactions,showLeftStateRarefaction,showRightStateRarefaction,
    visibleRarefactionLayers,locusLabelLayers,stateProjection,view,showRarefactionField,
  ])
  const selectedProjectedCurve=inspectableCurves.find(c=>c.key===selectedCurveKey)??null
  const inspectionPixel=lastInspectedPoint?[sx(lastInspectedPoint,view),sy(lastInspectedPoint,view)]:null
  const selectedCurvePoint=selectedProjectedCurve&&inspectionPixel?closestPointOnProjectedCurve(inspectionPixel,selectedProjectedCurve):null
  const selectedCurveSample=selectedProjectedCurve?.kind==='Hugoniot de Riemann'&&inspectionPixel
    ?nearestProjectedSample(inspectionPixel,selectedProjectedCurve):null
  const riemannReference=stateProjection==='plus'?riemannStates?.left:riemannStates?.right
  const sampledShockEndpoints=selectedProjectedCurve?.kind==='Hugoniot de Riemann'&&selectedCurveSample&&riemannReference
    ?projectedHugoniotEndpoints(stateProjection,riemannReference,selectedCurveSample.state):null
  const sampledShockDiagnostic=sampledShockEndpoints
    ?directShockDiagnostic(sampledShockEndpoints.left,sampledShockEndpoints.right,p):null

  const sampledWaveLift=sampledShockEndpoints?liftHugoniotSample(sampledShockEndpoints.left,sampledShockEndpoints.right,p):null
  // pi_+ displays the variable right states of H^forw(U_L).
  // pi_- displays the variable left states of H^back(U_R).
  const activeHugoniotArc=useMemo(()=>selectedCandidateHugoniotArc(activeProfile,stateProjection,riemannHugoniot,{tolerance:Math.max(view.uMax-view.uMin,view.vMax-view.vMin)*0.008,fluxCoefficients:p}),[activeProfile,stateProjection,riemannHugoniot,p,view.uMin,view.uMax,view.vMin,view.vMax])
  const [animateCandidateFlow,setAnimateCandidateFlow]=useWorkspacePreference('states.animateCandidateFlow', false)
  const [candidateFlowSpeed,setCandidateFlowSpeed]=useWorkspacePreference('states.candidateFlowSpeed', 1)
  const candidateFlowDuration=`${(1.2/candidateFlowSpeed).toFixed(2)}s`
  const canAnimateShock=chainGeometry.segments.some(s=>s.arc?.points.length>1)
  const canAnimateRarefaction=activeFan.length>1
  const [comparisonIndex,setComparisonIndex]=useWorkspacePreference('states.comparisonIndex', -1)
  useEffect(()=>{setComparisonIndex(-1)},[constructionRevision,constructionRequested,setComparisonIndex])
  const comparisonProfile=comparisonIndex===selectedCandidateIndex?null:allProfiles[comparisonIndex]??null
  const selectChain=index=>{
    if(index===comparisonIndex)setComparisonIndex(-1)
    if(index>=0){
      revealSolution()
      frameChain(allProfiles[index],candidateStateGeometry(allProfiles[index],p))
    }
    onSelectCandidate?.(index)
  }
  const hasRiemannStates=Boolean(riemannStates?.left&&riemannStates?.right)
  const chainSearchMessage=!hasRiemannStates?'Defina os dois estados de Riemann para iniciar a busca.':
    !constructionRequested?'Busque cadeias para os estados e o fluxo atuais.':
      allProfiles.length===0?'A busca não encontrou cadeias selecionáveis para estes dados.':
        allProfiles.length===1?'1 cadeia candidata encontrada':`${allProfiles.length} cadeias candidatas encontradas`
  const comparisonGeometry=useMemo(()=>candidateStateGeometry(comparisonProfile,p),[comparisonProfile,p])
  const comparisonArc=useMemo(()=>comparisonProfile?selectedCandidateHugoniotArc(comparisonProfile,stateProjection,riemannHugoniot,{tolerance:Math.max(view.uMax-view.uMin,view.vMax-view.vMin)*0.008,fluxCoefficients:p}):null,[comparisonProfile,stateProjection,riemannHugoniot,p,view.uMin,view.uMax,view.vMin,view.vMax])
  const sensitivityComparison=useMemo(()=>compareHugoniotSensitivity(activeHugoniotArc,comparisonArc),[activeHugoniotArc,comparisonArc])
  const coordinateComparison=useMemo(()=>compareHugoniotCoordinateSensitivity(activeHugoniotArc,comparisonArc),[activeHugoniotArc,comparisonArc])
  const implicitMiddleSensitivity=useMemo(()=>activeProfile?.kind==='two-shock'?implicitTwoShockMiddleSensitivity(riemannStates?.left,activeStates?.[1],riemannStates?.right,p):null,[activeProfile,activeStates,riemannStates,p])
  const mixedMiddleSensitivity=useMemo(()=>activeProfile&&['rarefaction-shock','shock-rarefaction'].includes(activeProfile.kind)?mixedMiddleReconstructionSensitivity(riemannStates?.left,activeStates?.[1],riemannStates?.right,p,{kind:activeProfile.kind,family:activeProfile.provenance?.waves?.find(w=>w.type==='rarefaction')?.family,sign:activeProfile.provenance?.waves?.find(w=>w.type==='rarefaction')?.branchSign}):null,[activeProfile,activeStates,riemannStates,p])

  // Posicionamento somente visual: preserva as coordenadas dos marcadores.
  const inLabelView=({u,v})=>radial||u>=view.uMin&&u<=view.uMax&&v>=view.vMin&&v<=view.vMax
  const plottedCurvePoints=curvePoints.filter(({point})=>inLabelView(point))
  const labelPoints=[...Object.values(riemannStates).filter(Array.isArray).map(([u,v])=>({u,v})),
    ...(showChain?[...activeStates.filter(Array.isArray),...chainGeometry.junctions.filter((_,i)=>isChainJunctionVisible(i))].map(([u,v])=>({u,v})):[]),
    ...plottedCurvePoints.map(({point})=>point),...(requestedProjectionVisible?[requestedProjectionPoint]:[])].filter(inLabelView)
  const labelChainPaths=useMemo(()=>showChain?chainGeometry.segments.map(segment=>
    (segment.type==='shock'?segment.arc.points:segment.path??segment.states??[segment.from,segment.to]).map(([u,v])=>({u,v}))):[],[showChain,chainGeometry])
  const curveLabelObstacles=useMemo(()=>labelCurveSegments([...locusLabelLayers.flatMap(layer=>layer.data),...labelChainPaths],view),[locusLabelLayers,labelChainPaths,view])
  const neighbours=labelPoints.map(other=>({x:sx(other,view),y:sy(other,view)}))
  const labelPosition=(q,preferred=0,options)=>{
    const point={x:sx(q,view),y:sy(q,view)}
    const bounds={left:P+4,right:W-P-4,top:P+4,bottom:H-P-4}
    const intersectsCurve=box=>curveLabelObstacles.some(segment=>segmentCrossesLabel(segment,box))
    return chooseStateLabelPosition(point,neighbours,preferred,bounds,{intersectsCurve,...options})
  }
  const arrowObstacles=labelPoints.map(q=>{
    const x=sx(q,view),y=sy(q,view)
    return {left:x-8,right:x+8,top:y-8,bottom:y+8}
  })
  const occupiedLabels=[]
  const reserveLabel=([u,v],preferred,labelWidth)=>{
    const position=labelPosition({u,v},preferred,{occupied:occupiedLabels,labelWidth})
    const {x,y,textAnchor}=position
    const left=textAnchor==='end'?x-labelWidth:x
    occupiedLabels.push({left,right:left+labelWidth,top:y-17,bottom:y+8})
    return position
  }
  const showChainLabels=activeProfile&&(plotIsolated?waveGroupMode:showChain||showWaveGroup)&&showSolutionLabels
  const endpointLabels={}
  for(const side of ['left','right']){
    const state=riemannStates[side]
    const showEndpoint=pointVisibility[side]||(stateProjection==='minus'?side==='left'&&showLeftRiemannHugoniot:side==='right'&&showRightRiemannHugoniot)
    if(showEndpoint&&state&&inLabelView({u:state[0],v:state[1]}))endpointLabels[side]=reserveLabel(state,side==='left'?3:2,26)
  }
  const middleStates=activeStates.slice(1,-1).filter(Array.isArray)
  const middleTex=i=>middleStates.length>1?`U_${i+1}`:'U_M'
  const middleLabels=middleStates.map(U=>showChainLabels&&(pointVisibility.middle||!showChain||plotIsolated)?reserveLabel(U,2,26):null)
  const junctionLabels=showChainLabels?chainGeometry.junctions.map((point,i)=>isChainJunctionVisible(i)?reserveLabel(point,4+i%2,32):null):[]
  const curvePointLabels=plottedCurvePoints.map(({point:{u,v},members})=>reserveLabel([u,v],0,44*members.length))
  const projectionLabel=requestedProjectionVisible?reserveLabel([requestedProjectionPoint.u,requestedProjectionPoint.v],6,48):null
  const labelReservations=JSON.stringify([...arrowObstacles,...occupiedLabels])
  const graphLabels=useMemo(()=>placeGraphLabels([...visibleRarefactionLayers,...locusLabelLayers],
    [...labelChainPaths.map(points=>({points})),...(showRarefactionField?visibleCurves:[])],view,JSON.parse(labelReservations)),
  [visibleRarefactionLayers,locusLabelLayers,labelChainPaths,showRarefactionField,visibleCurves,view,labelReservations])
  const segmentKinds=chainSegmentColorKeys(activeProfile,chainGeometry.segments)
  const sphereScale=Math.max(disk.su,disk.sv)
  const spherePortrait=useMemo(()=>{
    if(!sphere||!viscousPortrait)return null
    const separatrices=sphereSeparatrices(viscousPortrait,sphereScale),{field,orbit}=viscousPortrait
    return {separatrices,flow:{field,drawn:[...separatrices,orbit].filter(points=>points.length>1)},equilibria:viscousPortrait.equilibria.map(({state,type,role})=>({state,type,role,color:VISCOUS_ORBIT_COLOR}))}
  },[sphere,viscousPortrait,sphereScale])
  const sphereDrawing=!sphere?null:(()=>{
    const all=!plotIsolated,groupShown=Boolean(activeProfile&&(plotIsolated?waveGroupMode:showWaveGroup))
    const labelled=showChainLabels&&(pointVisibility.middle||!showChain||plotIsolated)
    const curves=[
      ...(all?visibleLoci:[]).flatMap(item=>(item.id==='J'?projectedInflection:item.projected[stateProjection]).map((points,i)=>(
        {id:`locus:${stateProjection}:${item.id}:${i}`,points,color:item.color,kind:scientificLocusKind(item.id),tex:item.tex,name:item.name,order:8}))),
      ...(all?visibleRarefactionLayers:[]).filter(layer=>!layer.point).flatMap(layer=>layer.data.map((points,i)=>(
        {id:`${layer.id}:${i}`,points,color:layer.color,kind:layer.id.startsWith('infinity')?'reference':'locus',tex:layer.tex,name:layer.label,order:8}))),
      ...(all?visibleRegularHugoniot:[]).map(c=>({id:`hugoniot:${stateProjection}:${c.id}:${c.clipId}`,points:c.points,color:stateProjection==='plus'?'#ff9f0a':'#30d158',kind:hugoniotKind,side:stateProjection==='plus'?'left':'right',order:9})),
      ...waveCurveBranches.map(c=>({id:`wave:${c.key}`,points:c.points,color:waveFamilyColors[c.family],kind:c.type,order:11})),
      ...(all?visibleStateShocks:[]).map(c=>({id:`shock:${c.key}`,points:c.points,color:waveFamilyColors[c.side==='left'?'slow':'fast'],kind:'shock',order:11})),
      ...(all&&showTransitional?transitionalList:[]).map((q,i)=>({id:`transitional:${i}`,points:q.path,color:waveFamilyColors.transitional,kind:'shock',order:11})),
      ...(all?selectedRarefactions:[]).flatMap((branch,i)=>isStateRarefactionVisible(branch.side)?[{id:`rarefaction:${i}`,points:branch.points,color:waveFamilyColors[branch.family],kind:'rarefaction',order:11}]:[]),
      ...(all&&activeProfile&&showChain?chainGeometry.segments:[]).flatMap((segment,i)=>{
        const points=segment.type==='shock'?segment.arc?.points:segment.path??segment.states??[segment.from,segment.to]
        const faded=focusedChainSegment!==null&&!(Array.isArray(focusedChainSegment)?focusedChainSegment.includes(i):focusedChainSegment===i)
        return points?.length>1?[{id:`chain:${i}`,points,color:chainSegmentColor(segment),kind:segment.type,width:3.4,opacity:faded?.3:1,arrow:true,order:13}]:[]
      }),
      ...(all&&spherePortrait?spherePortrait.separatrices:[]).map((points,i)=>({id:`viscous-separatrix:${i}`,points,color:'var(--gwml-text-primary)',kind:'separatrix',width:1.8,opacity:.65,order:10})),
      ...(all&&spherePortrait&&viscousPortrait.orbit.length>1?[{id:'viscous-orbit',points:viscousPortrait.orbit,color:VISCOUS_ORBIT_COLOR,
        kind:viscousPortrait.connected?'primary':'reference',width:2.8,order:14}]:[]),
      ...(groupShown&&!sweepFrame?waveGroup.fans:[]).map(fan=>({id:`group:${fan.index}`,points:fan.points,color:WAVE_GROUP_COLOR,width:3.4,order:14})),
      ...(activeProfile&&sweepFrame&&!(plotIsolated&&!waveGroupMode)?sweepFrame.fans:[]).filter(fan=>fan.points.length>1).map(fan=>({id:`sweep:${fan.index}`,points:fan.points,color:WAVE_GROUP_COLOR,width:3.4,order:14})),
      ...(selectedProjectedCurve?[{id:'inspected',points:selectedProjectedCurve.points,color:'var(--gwml-text-primary)',kind:selectedProjectedCurve.dash?'reference':selectedProjectedCurve.curveKind??'locus',width:scientificCurveStyle('selected').strokeWidth,order:15}]:[]),
    ]
    const points=[
      ...(selectedCurvePoint?[{id:'inspected',point:selectedCurvePoint.state,color:'#ffffff'}]:[]),
      ...(all?visibleRarefactionLayers:[]).filter(layer=>layer.point).flatMap(layer=>layer.data.map((point,i)=>({id:`${layer.id}:${i}`,point,color:'var(--gwml-text-primary)',tex:i===0?layer.tex:'',description:layer.label}))),
      ...(all?curvePoints:[]).map(({key,point,color,tex,members})=>({id:`curve-point:${key}`,point,color:activeCurvePoint?.key===key?'#ffffff':color,tex,shape:'square',inspect:()=>inspectCurvePoint(key),
        description:[...new Set(members.map(({inspectionLabel})=>inspectionLabel))].join(' · ')})),
      ...(all&&showProjectedSonicPoints?projectedSonicRoots[stateProjection==='plus'?'left':'right']:[]).map(({q,state,sonicSide})=>{
        const side=stateProjection==='plus'?'left':'right',original=side==='left'?sonicSide:sonicSide==='plus'?'minus':'plus'
        const tex=`\\pi_${side==='left'?'+':'-'}(${sonicIntersectionTex(q,original,side==='left'?'forward':'backward')})`,event=refinedContactAt(side,state)
        return {id:`sonic:${q.id}`,point:state,color:sonicSideColors[original],shape:'square',tex,description:'Contato sônico',
          ...(event?{inspect:()=>inspectSonicContact({event,point:state,side,tex})}:{})}
      }),
      ...(all&&activeProfile&&showChain?chainGeometry.junctions:[]).flatMap((point,i)=>isChainJunctionVisible(i)?[{id:`junction:${i}`,point,color:'#ffd60a',shape:'square',
        tex:showChainLabels?sonicJunctionLabel(i,chainGeometry.junctions.length):'',description:'Junção sônica da cadeia'}]:[]),
      ...(groupShown&&!sweepFrame?waveGroup.states:[]).map(({state},i)=>({id:`group-state:${i}`,point:state,color:WAVE_GROUP_COLOR})),
      ...(activeProfile&&(all&&showChain&&pointVisibility.middle||groupShown)?middleStates:[]).map((point,i)=>({id:`middle:${i}`,point,color:'#bf5af2',tex:labelled?middleTex(i):'',alwaysNamed:true,description:'Estado intermediário'})),
      ...(activeProfile&&sweepFrame&&!sweepFrame.complete&&!(plotIsolated&&!waveGroupMode)?[{id:'sweep',point:sweepFrame.marker,color:WAVE_GROUP_COLOR}]:[]),
      ...(xiMarker?(xiMarker.jump?[xiMarker.left,xiMarker.right]:[xiMarker.state]):[]).map((point,i)=>({id:`xi:${i}`,point,color:'var(--gwml-text-primary)'})),
      ...waveCurveCrossings.map(({point},i)=>({id:`crossing:${i}`,point,color:'var(--gwml-text-primary)',shape:'square',description:'Interseção das curvas de onda',
        tex:activeProfile&&(plotIsolated?waveGroupMode:showChain||showWaveGroup)?'':waveCurveCrossings.length>1?`U_{M,${i+1}}`:'U_M'})),
      ...['left','right'].filter(side=>riemannStates[side]&&(pointVisibility[side]||(side==='left'?stateProjection==='minus'&&showLeftRiemannHugoniot:stateProjection==='plus'&&showRightRiemannHugoniot)))
        .map(side=>({id:side,point:riemannStates[side],color:side==='left'?'#ff9f0a':'#30d158',shape:side==='left'?'circle':'diamond',
          tex:side==='left'?'U_L':'U_R',alwaysNamed:true,movable:pointVisibility[side]&&!(figure7Active&&side==='left'),priority:2,description:side==='left'?'Estado esquerdo':'Estado direito'})),
    ]
    return {curves,points}
  })()
  arrowObstacles.push(...occupiedLabels)
  return <div className="localChartBody stateExplorationBody">
    <WorkspaceLayout ref={layoutRef} kind="states" expanded={activityPanelOpen} className="stateWorkspaceGrid" data-activity={activity} data-expanded={activityPanelOpen}
      data-physical={physicalVisible?'true':'false'} style={physicalVisible?{'--state-physical-width':physicalWidth+'px'}:undefined}>
    <WorkspaceRail className="stateActivityRail" ariaLabel="Categorias de ferramentas do espaço de estados"
      active={activity} expanded={activityPanelOpen}
      items={[{id:'states',label:'Estados',group:'Riemann',description:'Editar os estados iniciais'},
        {id:'chains',label:'Ondas',group:'Riemann',description:'Construir e inspecionar cadeias'},
        {id:'shocks',label:'Choques',group:'Geometria',description:'Ramos de choque nos estados'},
        {id:'arcs',label:'Rarefações',group:'Geometria',description:'Curvas integrais dos estados de Riemann'},
        {id:'curves',label:'Projeções',group:'Geometria',description:'Escolher π₋ ou π₊ e mostrar lugares, Hugoniot e pontos projetados'},
        {id:'points',label:'Pontos',group:'Geometria',description:'Mostrar marcadores e estados no plano'},
        ...(physical?[{id:'physical',label:'Físico',group:'Análise',description:'Solução física (x, t): expressão e análises'}]:[]),
        {id:'inspection',label:'Inspeção',group:'Análise',description:'Examinar curvas e diagnósticos científicos'},
        {id:'fields',label:'Campos',group:'Análise',description:'Campo de rarefação e regiões de hiperbolicidade'},
        {id:'view',label:'Vista',group:'Vista',description:'Ajustar os limites da janela'}]}
      onSelect={id=>{if(activity===id)setActivityPanelOpen(v=>!v);else{setActivity(id);setActivityPanelOpen(true)}}}
      onCollapse={()=>setActivityPanelOpen(v=>!v)}/>
    <WorkspaceDrawer className="stateToolsDrawer" scrollBody data-activity={activity} data-expanded={activityPanelOpen} aria-label="Ferramentas do espaço de estados">
      {['curves','points','arcs','shocks','fields'].includes(activity)&&<GraphVisibilityHeading/>}
      <div className="stateToolsDrawerContent">


    <details className="statePanelSection workspaceDisclosure" data-activity-section="states" open><summary>Estados de Riemann</summary><div className="statePanelSectionBody"><p className="statePanelHint" title="L/R posiciona o estado; clique fixa; Esc cancela; arraste para mover.">L/R: posicionar · arrastar: mover</p><div className="stateSelectionControls" aria-label="Estados iniciais do problema de Riemann">
    {['left','right'].map(side=><div className="riemannStateEditor" key={side}>
      <div className="riemannStateHeader"><strong><MathLabel>{side==='left'?String.raw`U_L`:String.raw`U_R`}</MathLabel></strong><span>{side==='left'?'Estado esquerdo':'Estado direito'}</span></div>
      <div className="riemannCoordinates">
        {[0,1].map(i=><label key={i}><MathLabel>{i===0?'u':'v'}</MathLabel><input type="number" step="any" aria-label={`${side==='left'?'U_L':'U_R'} ${i===0?'u':'v'}`} value={draftStates[side][i]} onChange={e=>setDraftStates(t=>({...t,[side]:t[side].map((v,j)=>j===i?e.target.value:v)}))} onKeyDown={e=>{if(e.key==='Enter')commitRiemann(side)}}/></label>)}
      </div>
      <div className="riemannStateActions">
      <button type="button" onClick={()=>commitRiemann(side)}>Aplicar coordenadas</button>
      <button type="button" aria-label={`Posicionar ${side==='left'?'U_L':'U_R'} no gráfico`} onClick={()=>{setPlacement(side);setBoxZoomMode(false);setInspectCurves(false);svgRef.current?.focus()}}>Posicionar no gráfico</button>
      </div>
      <div className="riemannNudgeGrid" role="group" aria-label={`Ajustes de ${side==='left'?'U_L':'U_R'}`}>
        <div className="riemannNudgePair">
        <button type="button" title="Diminuir u em 0,1" aria-label={`Diminuir u de ${side==='left'?'U_L':'U_R'}`} onClick={()=>nudge(side,0,-.1)}><MathLabel>{String.raw`u-`}</MathLabel></button>
        <button type="button" title="Aumentar u em 0,1" aria-label={`Aumentar u de ${side==='left'?'U_L':'U_R'}`} onClick={()=>nudge(side,0,.1)}><MathLabel>{String.raw`u+`}</MathLabel></button>
        </div>
        <div className="riemannNudgePair">
        <button type="button" title="Diminuir v em 0,1" aria-label={`Diminuir v de ${side==='left'?'U_L':'U_R'}`} onClick={()=>nudge(side,1,-.1)}><MathLabel>{String.raw`v-`}</MathLabel></button>
        <button type="button" title="Aumentar v em 0,1" aria-label={`Aumentar v de ${side==='left'?'U_L':'U_R'}`} onClick={()=>nudge(side,1,.1)}><MathLabel>{String.raw`v+`}</MathLabel></button>
        </div>
      </div>
    </div>)}
    </div></div></details>
    <details className="statePanelSection workspaceDisclosure stateSolutionSummary" data-activity-section="states" open>
      <summary>Solução</summary>
      <div className="statePanelSectionBody">
        {!hasRiemannStates?<small className="statePanelHint">Defina <MathLabel>U_L</MathLabel> e <MathLabel>U_R</MathLabel> para buscar a solução.</small>
        :!constructionRequested?<small className="statePanelHint">Nenhuma busca feita para estes estados.</small>
        :<>
          <small role="status">{selectionMessage(solutionSelection,allProfiles,admissibilityModel(admissibilityModelId))}</small>
          {activeProfile&&<dl className="stateSolutionReadout">
            <div><dt>Em exibição</dt><dd>Cadeia {selectedCandidateIndex+1} · {activeProfile.pattern??activeProfile.kind}</dd></div>
            {activeProfile.kind!=='transitional-chain'&&(activeProfile.middle??activeProfile.states?.[1])&&<div>
              <dt><MathLabel>U_M</MathLabel></dt>
              <dd>({(activeProfile.middle??activeProfile.states[1]).map(x=>Number(x).toPrecision(6)).join(', ')})</dd>
            </div>}
          </dl>}
        </>}
        <div className="chainPanelActions">
          <button type="button" className="gwmlPrimaryAction" disabled={!hasRiemannStates} onClick={()=>{onBuildCandidates?.();setActivity('chains');setActivityPanelOpen(true)}}>
            {constructionRequested?'Refazer busca':'Buscar cadeias'}</button>
          {constructionRequested&&hasRiemannStates&&<button type="button" onClick={()=>setActivity('chains')}>Ver em Ondas</button>}
        </div>
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="curves" open>
      <summary>Estado projetado</summary>
      <div className="statePanelSectionBody">
        <div className="stateProjectionSegment" role="group" aria-label="Projeção no plano de estados">
          <button type="button" aria-pressed={stateProjection==='minus'} onClick={()=>setStateProjection('minus')}>
            <MathLabel>{String.raw`\pi_-`}</MathLabel><span>Estado esquerdo</span>
          </button>
          <button type="button" aria-pressed={stateProjection==='plus'} onClick={()=>setStateProjection('plus')}>
            <MathLabel>{String.raw`\pi_+`}</MathLabel><span>Estado direito</span>
          </button>
        </div>
        <small className="statePanelHint" role="status">{stateProjection==='minus'
          ?<>O plano mostra os estados à esquerda dos saltos, <MathLabel>U_-</MathLabel>.</>
          :<>O plano mostra os estados à direita dos saltos, <MathLabel>U_+</MathLabel>.</>}</small>
      </div>
    </details>
    {(projectedPair||requestedProjectionPoint)&&<details className="statePanelSection workspaceDisclosure" data-activity-section="curves" open>
      <summary>Ponto vindo da Variedade 3D</summary>
      <div className="statePanelSectionBody">
        <dl className="stateProjectionReadout">
          {(projectedPair?Object.entries(projectedPair):[[stateProjection,requestedProjectionPoint]]).map(([side,{u,v}])=>
            <div key={side} data-active={side===stateProjection}>
              <dt><MathLabel>{side==='minus'?String.raw`\pi_-(P)`:String.raw`\pi_+(P)`}</MathLabel></dt>
              <dd>({u.toPrecision(6)}, {v.toPrecision(6)})</dd>
            </div>
          )}
        </dl>
        <small className="statePanelHint">{projectedPairCoincident?'As duas projeções têm as mesmas coordenadas dentro da tolerância numérica.':
          requestedProjectionVisible?'O círculo azul marca a projeção ativa.':'A projeção ativa está fora da janela.'}</small>
        {requestedProjectionPoint&&!requestedProjectionVisible&&<button type="button" onClick={()=>{
          const {u,v}=requestedProjectionPoint
          applyWindow({
            uMin:Math.min(window.uMin,u-0.5),uMax:Math.max(window.uMax,u+0.5),
            vMin:Math.min(window.vMin,v-0.5),vMax:Math.max(window.vMax,v+0.5),
          },{record:true})
        }}>Incluir projeção na janela</button>}
      </div>
    </details>}
    {locusGroups.map(({title,ids})=><details key={title} className="statePanelSection workspaceDisclosure" data-activity-section="curves" open>
      <summary>{title}</summary>
      <div className="statePanelSectionBody stateLocusList">
        {ids.map(id=>{
          const {tex,definition='',name,color}=locusPresentation[id]
          const [visible,setVisible]=locusVisibility[id]??[]
          const locus=visibleLoci.find(item=>item.id===id)
          const paths=id==='J'?projectedInflection:locus?.projected[stateProjection]
          const inView=locusLabelLayers.some(layer=>layer.id===id&&layer.data.length>0)
          return <div className="stateLocusItem" key={id}>
            <SceneVisibilityRow tex={tex+definition} label={name} color={color} checked={Boolean(visible)}
              disabled={!setVisible} onChange={e=>setVisible(e.target.checked)}/>
            {visible&&!inView&&<small className="statePanelHint" role="status">
              {paths?.length?'Fora da janela atual':'Sem traçado na amostragem atual'}
            </small>}
          </div>
        })}
      </div>
    </details>)}
    {generatorSettings&&(generatorProjections.length>0||activeProfile?.pattern==='KK')&&<details className="statePanelSection workspaceDisclosure" data-activity-section="curves" open>
      <summary>{generatorSettings[2]}</summary>
      <div className="statePanelSectionBody">
        {generatorProjections.length>0?<SceneVisibilityRow
          label={activeProfile.pattern==='KS'?'Arcos geradores da onda lenta':activeProfile.pattern==='SK'?'Arcos geradores da onda rápida refletida':'Arcos geradores das duas ondas'}
          color={activeProfile.pattern==='KK'?undefined:waveFamilyColors[generatorProjections[0].family]} checked={showGeneratorProjection}
          onChange={event=>{generatorSettings[1](event.target.checked);if(event.target.checked)setShowChain(true)}}/>:
          <small>As projeções ficam disponíveis quando a construção 3D dos dois lados está confirmada.</small>}
      </div>
    </details>}
    <details className="statePanelSection workspaceDisclosure" data-activity-section="curves" open>
      <summary>Q projetados</summary>
      <div className="statePanelSectionBody">
        <SceneVisibilityRow tex={stateProjection==='plus'?'\\pi_+(Q_i)':'\\pi_-(Q_i)'}
          label="Interseções com as sônicas" color="currentColor"
          checked={showProjectedSonicPoints}
          onChange={event=>(stateProjection==='plus'?setShowProjectedSonicPlus:setShowProjectedSonicMinus)(event.target.checked)}/>
        {stateProjection==='minus'&&<small className="statePanelHint">
          Na Hugoniot backward, <MathLabel>{'\\pi_-(Q_i)=\\pi_+(Q_i^\\dagger)'}</MathLabel>.
        </small>}
        <small className="statePanelHint">
          <span style={{color:sonicSideColors.minus}}><MathLabel>{'Q_i^-\\in\\mathcal S^-'}</MathLabel></span>
          {' · '}
          <span style={{color:sonicSideColors.plus}}><MathLabel>{'Q_i^+\\in\\mathcal S^+'}</MathLabel></span>
        </small>
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="curves" open>
      <summary>Hugoniot na projeção ativa<InfoHint label="Sobre a Hugoniot na projeção ativa">{stateProjection==='minus'
          ?<>Fixe <MathLabel>U_R</MathLabel> para traçar os estados esquerdos que podem se conectar a ele pela condição de Rankine–Hugoniot.</>
          :<>Fixe <MathLabel>U_L</MathLabel> para traçar os estados direitos que podem se conectar a ele pela condição de Rankine–Hugoniot.</>}
          {' '}A curva verifica a relação de salto. A admissibilidade exige critérios adicionais.</InfoHint></summary>
      <div className="statePanelSectionBody">
        <StateHugoniotVisibility projection={stateProjection} {...{showLeftRiemannHugoniot,setShowLeftRiemannHugoniot,showRightRiemannHugoniot,setShowRightRiemannHugoniot}}/>
        {!(stateProjection==='minus'?riemannStates?.right:riemannStates?.left)&&
          <button type="button" onClick={()=>setActivity('states')}>Definir estado de referência</button>}
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="shocks" open>
      <summary>Ramos de choque<InfoHint label="Como interpretar os ramos de choque">O ramo segue o locus de Hugoniot exato do estado de referência, a partir dele, enquanto a velocidade do choque σ varia de forma estritamente monótona: decresce no ramo lento e cresce no ramo rápido retrospectivo. É a mesma regra dos arcos de choque local na Variedade, aplicada só no plano de estados.<br/><br/>O ramo termina no estado sônico, onde σ atinge o extremo e σ = λ, num polo do locus ou na saída da janela. O quadrado vazio marca esse término; o estado sônico é localizado por refinamento.<br/><br/>A desigualdade de Lax não é imposta ao longo do ramo; a admissibilidade de cada choque é avaliada na construção das cadeias.</InfoHint></summary>
      <div className="statePanelSectionBody">
        {[
          {side:'left',tex:'S_s(U_L)',anchor:'U_L',label:'Choques lentos',color:waveFamilyColors.slow,visible:showLeftStateShock,setVisible:setShowLeftStateShock},
          {side:'right',tex:String.raw`S_f^{\mathrm{back}}(U_R)`,anchor:'U_R',label:'Choques rápidos retrospectivos',color:waveFamilyColors.fast,visible:showRightStateShock,setVisible:setShowRightStateShock},
        ].map(({side,tex,anchor,label,color,visible,setVisible})=>{
          const curves=shockCurves.filter(curve=>curve.side===side)
          const hasAnchor=Boolean(riemannStates?.[side])
          return <section key={side} className="stateWaveBranchPanel">
            <SceneVisibilityRow label={label} tex={tex} color={color} checked={visible}
              disabled={!curves.length} onChange={e=>setVisible(e.target.checked)}/>
            <p className="workspaceSectionStatus">{!hasAnchor?<>Defina <MathLabel>{anchor}</MathLabel> para traçar os ramos.</>:
              !curves.length?'Nenhum ramo de choque local a partir deste estado.':
                curves.length===1?'1 ramo':`${curves.length} ramos`}</p>
            {curves.map(({id,termination},i)=><details key={id} className="stateWaveBranchDetails">
              <summary>Ramo {i+1} · <MathText>{shockStopLabel(termination.reason)}</MathText></summary>
              <dl className="stateConstructionAssessmentFields">
                <div><dt>{termination.reason==='sonic'?'Estado sônico':'Último ponto'}</dt><dd>({termination.lastVerified.map(value=>value.toPrecision(6)).join(', ')})</dd></div>
                {termination.firstRejected&&<div><dt>Primeira amostra rejeitada</dt><dd>({termination.firstRejected.map(value=>value.toPrecision(6)).join(', ')})</dd></div>}
              </dl>
              {termination.firstRejected&&<small>A fronteira fica por localizar entre as duas amostras.</small>}
            </details>)}
          </section>
        })}
        {(!riemannStates?.left||!riemannStates?.right)&&<button type="button" onClick={()=>setActivity('states')}>Definir estados</button>}
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="shocks" open>
      <summary><MathText>{'Choques transicionais (B = I)'}</MathText><InfoHint label="Sobre os choques transicionais">{'Saltos sela → sela com perfil viscoso de $U_t+F(U)_x=U_{xx}$. São pontos isolados do locus de Hugoniot, procurados em todo o locus pela separação das variedades invariantes.'}</InfoHint></summary>
      <div className="statePanelSectionBody">
        <div className="chainPanelActions">
          <button type="button" disabled={!riemannStates?.left&&!riemannStates?.right} onClick={searchTransitional}>
            {transitional?'Procurar de novo':'Procurar choques transicionais'}</button>
        </div>
        {transitional&&<>
          <SceneVisibilityRow label="Mostrar no gráfico" color="#c77dff" checked={showTransitional}
            disabled={!transitionalList.length} onChange={e=>setShowTransitional(e.target.checked)}/>
          {[['left','Saindo de U_L','U_+',transitional.left],['right','Chegando em U_R','U_-',transitional.right]].map(([side,title,other,result])=>
            <p key={side} className="workspaceSectionStatus"><strong><MathText>{title}</MathText>:</strong> {!result?'estado não definido.':
              !result.shocks.length?`nenhum encontrado${result.unconfirmed?.length?` (${result.unconfirmed.length} candidato(s) sem órbita confirmada)`:''}.`:
                result.shocks.map((q,i)=><span key={i}>{i?'; ':''}<MathLabel>{other}</MathLabel> = ({(side==='left'?q.to:q.from).map(x=>x.toPrecision(5)).join(', ')}), <MathLabel>{String.raw`\sigma`}</MathLabel> = {q.speed.toPrecision(5)}</span>)}</p>)}
          <small>Evidência numérica: a órbita sela–sela é localizada por bissecção e confirmada por integração direta, sem prova intervalar. As cadeias com um choque transicional (RTR, RTS, STR, STS) são construídas em Ondas.</small>
        </>}
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="arcs" open>
      <summary>Ramos de rarefação<InfoHint label="Como interpretar os ramos de rarefação">A velocidade da onda lenta cresce a partir de <MathLabel>U_L</MathLabel>. O ramo rápido é traçado no sentido inverso a partir de <MathLabel>U_R</MathLabel>. No sentido físico, em direção a <MathLabel>U_R</MathLabel>, sua velocidade cresce.<br/><br/>O traçado para na primeira interrupção da verificação amostrada. Contatos de velocidade constante são classificados separadamente. A monotonicidade contínua e a admissibilidade entrópica exigem verificações adicionais.</InfoHint></summary>
      <div className="statePanelSectionBody">
        <SceneVisibilityRow label="Rarefações lentas" tex="R_s(U_L)" color={waveFamilyColors.slow}
          checked={showLeftStateRarefaction} disabled={!selectedRarefactions.some(branch=>branch.side==='left')}
          onChange={event=>setShowLeftStateRarefaction(event.target.checked)}/>
        <SceneVisibilityRow label="Rarefações rápidas retrospectivas" tex={String.raw`R_f^{\mathrm{back}}(U_R)`} color={waveFamilyColors.fast}
          checked={showRightStateRarefaction} disabled={!selectedRarefactions.some(branch=>branch.side==='right')}
          onChange={event=>setShowRightStateRarefaction(event.target.checked)}/>
        <SceneVisibilityRow label="Eventos de não linearidade genuína" color="#ffd60a" checked={showRarefactionEvents}
          onChange={e=>setShowRarefactionEvents(e.target.checked)}/>
        {(!riemannStates?.left||!riemannStates?.right)&&<button type="button" onClick={()=>setActivity('states')}>Definir estados</button>}
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="arcs">
      <summary className="advancedSummary">Avançado · diagnóstico dos ramos</summary>
      <div className="statePanelSectionBody">
        {[
          {side:'left',anchor:'U_L',label:'Rarefações lentas'},
          {side:'right',anchor:'U_R',label:'Rarefações rápidas retrospectivas'},
        ].map(({side,anchor,label})=>{
          const branches=selectedRarefactions.filter(branch=>branch.side===side)
          const hasAnchor=Boolean(riemannStates?.[side])
          return <section key={side} className="stateWaveBranchPanel">
            <strong>{label}</strong>
            <p className="workspaceSectionStatus">{!hasAnchor?<>Defina <MathLabel>{anchor}</MathLabel> para traçar os ramos.</>:
              !branches.length?'Nenhum ramo com velocidade estritamente monótona nas amostras.':
                <>{branches.length===1?'1 ramo verificado':`${branches.length} ramos verificados`} ·
                  velocidade {side==='left'?'crescente':'decrescente'} ao partir de <MathLabel>{anchor}</MathLabel></>}</p>
            {branches.map((branch,i)=><details key={i} className="stateWaveBranchDetails">
              <summary>Ramo {i+1} · {rarefactionStopLabels[branch.termination.reason]??branch.termination.reason}</summary>
              <dl className="stateConstructionAssessmentFields">
                <div><dt>Velocidade característica ao longo do traçado</dt><dd>{branch.speedStart.toPrecision(6)} → {branch.speedEnd.toPrecision(6)}</dd></div>
                <div><dt>Última amostra verificada</dt><dd>({branch.termination.lastVerified.map(value=>value.toPrecision(6)).join(', ')})</dd></div>
              </dl>
            </details>)}
          </section>
        })}
        <small>Os pontos amarelos marcam possíveis perdas de não linearidade genuína. Em campos linearmente degenerados, a condição pode valer ao longo de toda a curva.</small>
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="points" open>
      <summary>Marcadores de <MathLabel>U_L</MathLabel> e <MathLabel>U_R</MathLabel></summary>
      <div className="statePanelSectionBody">
        {[
          {id:'left',tex:'U_L',name:'Estado esquerdo',color:'#ff9f0a'},
          {id:'right',tex:'U_R',name:'Estado direito',color:'#30d158'},
        ].map(({id,tex,name,color})=>{
          const coordinates=riemannStates?.[id]
          return <section className="stateWaveBranchPanel statePointPanel" key={id}>
            <SceneVisibilityRow tex={tex} label={name} color={color}
              checked={Boolean(coordinates&&pointVisibility[id])} disabled={!coordinates}
              onChange={()=>onTogglePointVisibility?.(id)}/>
            {coordinates?<output aria-label={`Coordenadas de ${name.toLowerCase()}`}>({coordinates.map(value=>value.toPrecision(6)).join(', ')})</output>:
              <p className="workspaceSectionStatus">Estado ainda não definido.</p>}
            <button type="button" onClick={()=>{
              if(!coordinates){setActivity('states');return}
              if(!pointVisibility[id])onTogglePointVisibility?.(id)
              centerStatePoint(coordinates)
            }}>
              {coordinates?'Centralizar no gráfico':'Definir estado'}
            </button>
          </section>
        })}
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="points" open>
      <summary>Estados intermediários</summary>
      <div className="statePanelSectionBody">
        <SceneVisibilityRow tex="U_M" label="Estados intermediários" color="#bf5af2" checked={pointVisibility.middle}
          onChange={()=>onTogglePointVisibility?.('middle')}/>
        {middleStates.length>0?<>
          <output className="statePointCoordinates" aria-label="Coordenadas do estado intermediário da cadeia">{middleStates.map(U=>`(${U.map(value=>value.toPrecision(6)).join(', ')})`).join(' · ')}</output>
          <button type="button" onClick={()=>{
            if(!pointVisibility.middle)onTogglePointVisibility?.('middle')
            setShowChain(true)
            centerStatePoint(middleStates[0])
          }}>Centralizar estado da cadeia</button>
        </>:<>
          <small className="statePanelHint">Selecione uma cadeia para consultar as coordenadas de seu estado intermediário.</small>
          <button type="button" onClick={()=>setActivity('chains')}>Abrir Ondas</button>
        </>}
        {showLeftRiemannHugoniot&&showRightRiemannHugoniot&&shockCandidates.length>0&&
          <small className="statePanelHint">Este controle também afeta os candidatos a estado intermediário encontrados pela busca de dois choques.</small>}
      </div>
    </details>
    {curveIntersections.length>0&&<details className="statePanelSection workspaceDisclosure" data-activity-section="points" open>
      <summary>Interseções das curvas da variedade</summary>
      <div className="statePanelSectionBody">
        <small className="statePanelHint">Os mesmos pontos da Variedade 3D, projetados por <MathLabel>{stateProjection==='minus'?String.raw`\pi_-`:String.raw`\pi_+`}</MathLabel>. Cada ponto aparece quando as duas curvas estão visíveis.</small>
        {curveIntersections.map(({id,label,inspectionLabel,color,visible})=><SceneVisibilityRow key={id} tex={label}
          label={inspectionLabel} color={color} checked={visible}
          onChange={event=>onCurveIntersectionVisibility?.(id,event.target.checked)}/>)}
      </div>
    </details>}
    {tangencies.length>0&&<details className="statePanelSection workspaceDisclosure" data-activity-section="points" open>
      <summary>Inflexão e coincidência</summary>
      <div className="statePanelSectionBody">{tangencies.map(({index,tex})=><SceneVisibilityRow key={index} tex={tex}
        label={`Interseção da inflexão com a coincidência ${index}`} color="#bd95b0" checked={tangencyVisibility[index]===true}
        onChange={event=>{
          const checked=event.target.checked
          setTangencyVisibility(previous=>({...previous,[index]:checked}))
        }}/>)}</div>
    </details>}
    {chainGeometry.junctions.length>0&&<details className="statePanelSection workspaceDisclosure" data-activity-section="points" open>
      <summary>Junções sônicas da cadeia</summary>
      <div className="statePanelSectionBody">
        {chainGeometry.junctions.map((point,i)=><SceneVisibilityRow key={i}
          tex={sonicJunctionLabel(i,chainGeometry.junctions.length)}
          label={chainGeometry.junctions.length===1?'Junção sônica da cadeia':`Junção sônica ${i+1}`}
          description={`(${point.map(value=>value.toPrecision(6)).join(', ')})`}
          color="#ffd60a" checked={showChain&&isChainJunctionVisible(i)}
          onChange={event=>{
            const checked=event.target.checked
            setChainJunctionVisibility(previous=>({
              ...(typeof previous==='boolean'
                ?Object.fromEntries(chainGeometry.junctions.map((_,index)=>[index,previous]))
                :previous),
              [i]:checked,
            }))
            if(checked)setShowChain(true)
          }}/>)}
      </div>
    </details>}
    <details className="statePanelSection workspaceDisclosure" data-activity-section="fields" open>
      <summary>Curvas integrais</summary>
      <div className="statePanelSectionBody">
        <SceneVisibilityRow tex={String.raw`R_s,\,R_f`} label="Campo de rarefação" color="#87cefa"
          checked={showRarefactionField} onChange={e=>{setShowRarefactionField(e.target.checked);if(e.target.checked)setShowViscousPortrait(false)}}
          description="As curvas integrais seguem as direções características nas regiões hiperbólicas do plano."/>
        {showRarefactionField&&visibleCurves.length===0&&<small className="statePanelHint" role="status">Nenhum trecho amostrado na janela atual.</small>}
      </div>
    </details>
    {[
      {title:'Singularidades e separatrizes finitas',ids:['finitePoints','finiteStable','finiteUnstable']},
      {title:'Singularidades e separatrizes no infinito',ids:['infinityPoints','infinityStable','infinityUnstable']},
    ].map(({title,ids})=><details key={title} className="statePanelSection workspaceDisclosure" data-activity-section="fields">
      <summary>{title}</summary>
      <div className="statePanelSectionBody stateLocusList">
        {rarefactionLayers.filter(layer=>ids.includes(layer.id)).map(({id,label,tex,color})=>
          <div className="stateLocusItem" key={id}>
            <SceneVisibilityRow label={label} tex={tex} color={color} checked={Boolean(rarefactionVisibility[id])}
              onChange={e=>{const checked=e.target.checked;setRarefactionVisibility(value=>({...value,[id]:checked}))}}/>
          </div>)}
      </div>
    </details>)}
    <details className="statePanelSection workspaceDisclosure" data-activity-section="fields" open>
      <summary>Mapa de hiperbolicidade</summary>
      <div className="statePanelSectionBody">
        <SceneVisibilityRow tex={String.raw`\Delta`} label="Regiões de hiperbolicidade" color="#ffd60a"
          checked={showDiscriminant} onChange={e=>setShowDiscriminant(e.target.checked)}/>
        {showDiscriminant&&<>
          <ul className="stateFieldLegend" aria-label="Legenda do mapa de hiperbolicidade">
            <li><i style={{background:'#0a84ff'}} aria-hidden="true"/><MathLabel>{String.raw`\Delta>0`}</MathLabel><span>Dois autovalores reais distintos</span></li>
            <li><i style={{background:'#ff453a'}} aria-hidden="true"/><MathLabel>{String.raw`\Delta<0`}</MathLabel><span>Autovalores complexos</span></li>
            <li><i style={{background:'#ffd60a'}} aria-hidden="true"/><MathLabel>{String.raw`\Delta=0`}</MathLabel><span>Autovalores coincidentes</span></li>
          </ul>
          {!sphere&&<small className="statePanelHint">O contorno amarelo é aproximado a partir de amostras.</small>}
        </>}
      </div>
    </details>
    {showDiscriminant&&<details className="statePanelSection workspaceDisclosure" data-activity-section="fields">
      <summary className="advancedSummary">Avançado · contorno e coincidência</summary>
      <div className="statePanelSectionBody">
        {showDiscriminant&&coincidenceAudit&&<div className="stateDeltaLegend" role="status"><strong>Verificação <MathLabel>{String.raw`\mathcal E\Rightarrow\Delta=0`}</MathLabel></strong>{['minus','plus'].map(side=>{const a=coincidenceAudit[side];return <small key={side}><MathLabel>{side==='minus'?String.raw`\pi_-`:String.raw`\pi_+`}</MathLabel>: {a.inWindow} amostras na janela · {a.status==='no-samples'?'sem amostras para verificar':a.status==='sample-consistent'?`resíduos compatíveis (máx. ${a.maximumRelativeResidual.toExponential(2)})`:`${a.offLocus} amostras fora da tolerância (máx. ${a.maximumRelativeResidual.toExponential(2)})`}</small>})}<small><MathText>{'Diagnóstico numérico unidirecional: resíduos pequenos não demonstram que toda a curva Δ=0 esteja representada em 3D. A janela 3D pode limitar o levantamento.'}</MathText></small></div>}
        {showDiscriminant&&coincidenceCoverage&&<div className="stateDeltaLegend" role="status"><strong>Verificação <MathLabel>{String.raw`\Delta=0\Rightarrow\mathcal E`}</MathLabel></strong>{['minus','plus'].map(side=>{const a=coincidenceCoverage[side];return <small key={side}><MathLabel>{side==='minus'?String.raw`\pi_-`:String.raw`\pi_+`}</MathLabel>: <MathText>{a.status==='no-contour'?'sem segmentos Δ=0 detectados':a.status==='no-lift'?`sem segmentos projetados de ℰ (${a.contourSegments} segmentos de Δ=0)`:`${a.covered}/${a.contourSegments} segmentos de Δ=0 próximos da projeção de ℰ`}</MathText></small>})}<small>Comparação por distância, tolerância de duas células da malha. Diagnóstico local e aproximado; não detecta zeros isolados nem certifica levantamento global.</small></div>}
        {showDiscriminant&&coincidenceLifts&&(coincidenceLifts.points.length>0||coincidenceLifts.globalWarning)&&<div className="stateDeltaLegend" role="status"><strong>Levantamentos característicos de <MathLabel>{String.raw`\Delta=0`}</MathLabel></strong>{coincidenceLifts.points.map((point,i)=><small key={i}>({point.u.toPrecision(5)}, {point.v.toPrecision(5)}) · {point.directionCount} direções · {point.interpretation}</small>)}{coincidenceLifts.globalWarning&&<small><MathText>{coincidenceLifts.globalWarning}</MathText></small>}<small><MathText>{'Diagnóstico algébrico local; não certifica a existência nem a regularidade de uma componente de ℰ.'}</MathText></small></div>}
        {showDiscriminant&&coincidenceIncidence&&<div className="stateDeltaLegend" role="status"><strong>Incidência característica ao longo de <MathLabel>{String.raw`\Delta=0`}</MathLabel></strong><small>{coincidenceIncidence.segments} segmentos amostrados · incidência reduzida regular: {coincidenceIncidence.counts.regular} · degenerada: {coincidenceIncidence.counts.degenerate} · matriz escalar: {coincidenceIncidence.counts.scalar} · indeterminada/sem direção: {coincidenceIncidence.counts.uncertain+coincidenceIncidence.counts.missing}.</small><small>Regularidade de G: {coincidenceIncidence.manifold.regular} regulares · {coincidenceIncidence.manifold.singular} com posto insuficiente · {coincidenceIncidence.manifold.uncertain} inconclusivos · {coincidenceIncidence.manifold.scalar} escalares.</small><small>Conferência das cartas: {coincidenceIncidence.chartChecks.consistent} concordantes · {coincidenceIncidence.chartChecks.singleChart} em carta única · {coincidenceIncidence.chartChecks.disagreement} divergentes · {coincidenceIncidence.chartChecks.offLevel} não verificáveis.</small>{coincidenceIncidence.examples.map((q,i)=><small key={i}>({q.u.toPrecision(5)}, {q.v.toPrecision(5)}) · {q.status} ({q.kind})</small>)}<small>Regularidade do nível desingularizado G=0: posto 2 em {coincidenceIncidence.manifold.regular} amostras · posto insuficiente em {coincidenceIncidence.manifold.singular} · inconclusivas em {coincidenceIncidence.manifold.uncertain} · jacobiano escalar em {coincidenceIncidence.manifold.scalar}.</small>{coincidenceIncidence.manifoldExamples.map((q,i)=><small key={`manifold-${i}`}>DG em ({q.u.toPrecision(5)}, {q.v.toPrecision(5)}): {q.kind} · postos {q.ranks.join(", ")}</small>)}<small>{coincidenceIncidence.limitation}</small></div>}
        {showDiscriminant&&coincidenceDegeneracies&&<div className="stateDeltaLegend" role="status"><strong>Degenerações de <MathLabel>{String.raw`\Delta=0`}</MathLabel></strong><small>Tipo algébrico: {coincidenceDegeneracies.type}.</small>{coincidenceDegeneracies.isolatedPoints.map((point,i)=><small key={i}>Zero isolado: ({point.u.toPrecision(5)}, {point.v.toPrecision(5)}) · {point.kind} · {point.inWindow?'na janela':'fora da janela'}. Não é detectado pelo contorno de mudança de sinal.</small>)}{coincidenceDegeneracies.warning&&<small>{coincidenceDegeneracies.warning}</small>}<small><MathText>{'Diagnóstico algébrico aproximado; não certifica o levantamento em ℰ nem resolve degenerações próximas à tolerância.'}</MathText></small></div>}
      </div>
    </details>}
    <details className="statePanelSection workspaceDisclosure" data-activity-section="view" open>
      <summary>Navegação do gráfico<InfoHint label="Como navegar no gráfico">Arraste o fundo para mover o plano. Use a roda para ampliar ou reduzir no ponto do cursor.</InfoHint></summary>
      <div className="statePanelSectionBody">
        <div className="stateViewportActions">
          <button type="button" className="stateViewportFit" onClick={fitGeometry}>Ajustar à geometria</button>
          <button type="button" disabled={!canRestorePrevious} onClick={restorePreviousWindow}>Voltar à janela anterior</button>
          <button type="button" onClick={restoreInitialWindow}>Restaurar janela inicial</button>
        </div>
      </div>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="view" open>
      <summary>Limites dos eixos</summary>
      <form className="statePanelSectionBody" onSubmit={applyWindowDraft} noValidate>
        {['u','v'].map(axis=><fieldset className="workspaceControlGroup stateViewportAxis" key={axis}>
          <legend>Eixo <MathLabel>{axis}</MathLabel></legend>
          <div className="stateViewportFieldGrid">
            {['Min','Max'].map((bound,i)=>{
              const key=axis+bound
              return <label key={key}>{i===0?'Mínimo':'Máximo'}
                <input type="number" step="any" value={windowText[key]} onChange={e=>{
                  const value=e.target.value
                  setWindowText(fields=>({...fields,[key]:value}))
                  setWindowError('')
                }}/>
              </label>
            })}
          </div>
        </fieldset>)}
        {windowError&&<small className="stateViewportError" role="alert">{windowError}</small>}
        <button type="submit" className="stateViewportFit">Aplicar limites</button>
      </form>
    </details>
    <details className="statePanelSection workspaceDisclosure" data-activity-section="view">
      <summary>Janela guardada</summary>
      <div className="statePanelSectionBody">
        <small className="statePanelHint">{savedWindow
          ?<>Janela neste navegador. <MathLabel>u</MathLabel>{` de ${Number(savedWindow.uMin.toPrecision(5))} a ${Number(savedWindow.uMax.toPrecision(5))}, `}<MathLabel>v</MathLabel>{` de ${Number(savedWindow.vMin.toPrecision(5))} a ${Number(savedWindow.vMax.toPrecision(5))}.`}</>
          :'Nenhuma janela guardada neste navegador.'}</small>
        <div className="stateViewportActions">
          <button type="button" onClick={saveCurrentWindow}>{savedWindow?'Substituir pela janela atual':'Guardar janela atual'}</button>
          <button type="button" disabled={!savedWindow} onClick={restoreSavedWindow}>Recuperar janela guardada</button>
        </div>
        {windowStorageMessage&&<small role="status" className="statePanelHint">{windowStorageMessage}</small>}
      </div>
    </details>
      {figure7Active&&activity==='chains'&&<IsaacsonFigure7 id={figure7Id} states={riemannStates} request={statePanelRequest} onOpenPhysical={physical?openPhysicalPanel:undefined}
        profiles={allProfiles} index={selectedCandidateIndex} onSelectCandidate={onSelectCandidate}
        onMoveRight={target=>{revealSolution();onChangeRiemannState?.('right',target)}}
        onPlace={()=>{setPlacement('right');setInspectCurves(false);setBoxZoomMode(false);svgRef.current?.focus()}}/>}
      {/* The panel follows the work: search, read the chain, choose what is drawn, animate, compare. */}
      {!figure7Active&&<details className="statePanelSection workspaceDisclosure" data-activity-section="chains" open>
        <summary>Busca e critério</summary>
        <div className="statePanelSectionBody chainPanelBody">
          <label className="chainPanelField">
            <span>Critério de admissibilidade<InfoHint label="Sobre o critério escolhido">{admissibilityModel(admissibilityModelId).description}</InfoHint></span>
            <select aria-label="Critério de admissibilidade" value={admissibilityModelId}
              onChange={e=>{setAdmissibilityModelId(e.target.value);onSelectCandidate?.(-1)}}>
              {admissibilityModels.map(model=><option key={model.id} value={model.id} disabled={!model.available}>
                {model.label}{model.available?'':' · em preparação'}</option>)}
            </select>
          </label>
          <div className="chainPanelActions">
            {hasRiemannStates
              ?<button type="button" className="gwmlPrimaryAction" onClick={()=>onBuildCandidates?.()}>{constructionRequested?'Refazer busca':'Buscar cadeias'}</button>
              :<button type="button" onClick={()=>setActivity('states')}>Definir estados</button>}
            <small role="status">{chainSearchMessage}</small>
          </div>
          {problemEntropy&&<small className="statePanelHint" role="status"><MathText>{entropyMessage(problemEntropy)}</MathText></small>}
          {constructionRequested&&hasRiemannStates&&<div className="chainPanelActions" role="status">
            <small>{selectionMessage(solutionSelection,allProfiles,admissibilityModel(admissibilityModelId))}</small>
            {solutionSelection.selected!==null&&solutionSelection.selected!==selectedCandidateIndex&&
              <button type="button" onClick={()=>selectChain(solutionSelection.selected)}>
                {solutionSelection.admissible.length>1?'Mostrar a primeira admissível':'Mostrar a solução selecionada'}</button>}
          </div>}
          {allProfiles.length>0&&!activeProfile&&solutionSelection.selected===null&&
            <small className="statePanelHint">Nenhuma cadeia foi desenhada. Escolha uma na lista para examiná-la.</small>}
          {(allProfiles.length>1||allProfiles.length===1&&solutionSelection.selected===null)&&<label className="chainPanelField">
            <span>Cadeia candidata</span>
            <select aria-label="Cadeia candidata para inspeção" value={activeProfile?selectedCandidateIndex:-1}
              onChange={e=>selectChain(Number(e.target.value))}>
              <option value={-1}>Selecione uma cadeia</option>
              {allProfiles.map((q,i)=><option key={i} value={i}>
                Cadeia {i+1} · {q.pattern??q.kind} · {candidateAssessments[i]?.status==='incompatible'?
                  'Incompatível':candidateAssessments[i]?.status==='validated'?`Validada · ${candidateAssessments[i].certificationLabel}`:
                    candidateAssessments[i]?.status==='inconclusive'?'Inconclusiva':'Compatibilidade numérica'}
              </option>)}
            </select>
          </label>}
          {allProfiles.length>1&&<div className="chainPanelNavigation" role="group" aria-label="Navegar entre cadeias">
            <button type="button" disabled={!activeProfile||selectedCandidateIndex===0}
              onClick={()=>selectChain(selectedCandidateIndex-1)}>Anterior</button>
            <button type="button" disabled={selectedCandidateIndex>=allProfiles.length-1}
              onClick={()=>selectChain(activeProfile?selectedCandidateIndex+1:0)}>{activeProfile?'Próxima':'Selecionar primeira'}</button>
          </div>}
        </div>
      </details>}
      {activeProfile&&<details className="statePanelSection workspaceDisclosure chainPanelTrajectory" data-activity-section="chains" open>
        <summary>Cadeia selecionada</summary>
        <div className="statePanelSectionBody">
          {!sphere&&<div className="chainPanelActions"><button type="button" title="Ajustar a janela para mostrar a cadeia inteira" onClick={()=>frameChain(activeProfile,chainGeometry,{force:true})}>Enquadrar a cadeia</button></div>}
          <StateChainInspection part="waves" candidate={activeProfile} classification={candidateClassifications[selectedCandidateIndex]} geometry={chainGeometry} p={p} onSegmentFocus={setFocusedChainSegment} admissibilityModel={admissibilityModelId} entropyPair={entropyPair}/>
        </div>
      </details>}
      {(activeProfile||riemannStates?.left||riemannStates?.right)&&<details className="statePanelSection workspaceDisclosure" data-activity-section="chains" open>
        <summary>Mostrar no gráfico</summary>
        <div className="statePanelSectionBody chainPanelBody">
          {activeProfile&&<>
            <SceneVisibilityRow label="Cadeia no gráfico" description="Trechos das curvas de onda usados pela solução, nas cores das famílias; o choque segue o seu ramo." checked={showChain}
              onChange={e=>setShowChain(e.target.checked)}/>
            <SceneVisibilityRow label="Rótulos da solução" description="Nomes dos estados intermediários e das junções sônicas."
              checked={showSolutionLabels} onChange={e=>setShowSolutionLabels(e.target.checked)}/>
            <SceneVisibilityRow label="Grupo de ondas" description="Só os estados atingidos: pontos e trechos de rarefação; choques apenas como saltos."
              color={WAVE_GROUP_COLOR} checked={showWaveGroup} onChange={e=>setShowWaveGroup(e.target.checked)}/>
          </>}
          {riemannStates?.left&&
            <SceneVisibilityRow label="Curva de onda lenta progressiva" tex={String.raw`\mathcal W_s(U_L)`}
              description="Todos os estados que um grupo de ondas lento alcança a partir de U_L. Rarefação contínua, choque tracejado, composta traço e ponto."
              checked={showSlowWaveCurve} onChange={e=>setShowSlowWaveCurve(e.target.checked)}/>}
          {riemannStates?.right&&
            <SceneVisibilityRow label="Curva de onda rápida retrógrada" tex={String.raw`\mathcal W_f^{\mathrm{back}}(U_R)`}
              description="Todos os estados de onde um grupo de ondas rápido alcança U_R. Rarefação contínua, choque tracejado, composta traço e ponto."
              checked={showFastWaveCurve} onChange={e=>setShowFastWaveCurve(e.target.checked)}/>}
          {viscousShock&&<>
            <SceneVisibilityRow label="Perfil viscoso do choque" tex={String.raw`B\,U'\!=\!F(U)\!-\!F(U_-)\!-\!\sigma(U\!-\!U_-)`} color={VISCOUS_ORBIT_COLOR}
              description="Linhas com setas: o fluxo da equação do perfil. Em destaque, a órbita que liga os dois estados do choque e as separatrizes das selas. Desliga o campo de rarefação."
              checked={showViscousPortrait} onChange={e=>toggleViscousPortrait(e.target.checked)}/>
            {showViscousPortrait&&chainShocks.length>1&&<label className="chainPanelField">
              <span>Choque</span>
              <select aria-label="Choque do perfil viscoso" value={viscousShock.index} onChange={e=>setViscousShockIndex(Number(e.target.value))}>
                {chainShocks.map(({segment,index})=><option key={index} value={index}>
                  Onda {index+1} · {segment.transitional?'transicional':segment.family==='slow'?'lenta':'rápida'}</option>)}
              </select>
            </label>}
            {showViscousPortrait&&<ViscosityMatrixField value={viscosity} onChange={setViscosity}/>}
            {viscousPortrait&&<>
              <small role="status"><MathText>{portraitMessage(viscousPortrait)}</MathText></small>
              {!isIdentity(viscosity)&&<small><MathText>{identityComparison(viscousPortrait)}</MathText></small>}
              {!isIdentity(viscosity)&&viscousPortrait.unstable.length>0&&<small className="statePanelHint"><MathText>{instabilityMessage(viscousPortrait.unstable)}</MathText></small>}
              <small><MathLabel>U_-</MathLabel>: {equilibriumNames[viscousPortrait.equilibria[0].type]} · <MathLabel>U_+</MathLabel>: {equilibriumNames[viscousPortrait.equilibria[1].type]}</small>
              <ViscousProfileChart portrait={viscousPortrait}/>
            </>}
          </>}
        </div>
      </details>}
      {!figure7Active&&!radial&&!sphere&&riemannStates?.left&&<details className="statePanelSection workspaceDisclosure" data-activity-section="chains" open>
        <summary>Mapa das soluções</summary>
        <div className="statePanelSectionBody chainPanelBody">
          <SolutionMapPanel map={solutionMap.map} window={window} shown={showSolutionMap} onShown={setShowSolutionMap}
            onStart={()=>{setShowSolutionMap(true);solutionMap.start(window)}} onStop={solutionMap.stop}
            onResume={solutionMap.resume} onRefine={solutionMap.refine}/>
        </div>
      </details>}
      {activeProfile&&<details className="statePanelSection workspaceDisclosure" data-activity-section="chains">
        <summary>Animação</summary>
        <div className="statePanelSectionBody chainPanelBody">
          <SceneVisibilityRow label="Animar fluxo da cadeia" checked={animateCandidateFlow}
            disabled={!canAnimateShock&&!canAnimateRarefaction} onChange={e=>setAnimateCandidateFlow(e.target.checked)}/>
          {animateCandidateFlow&&<label className="chainPanelField">
            <span>Velocidade da animação</span>
            <select aria-label="Velocidade da animação da cadeia" value={candidateFlowSpeed}
              onChange={e=>setCandidateFlowSpeed(Number(e.target.value))} disabled={!canAnimateShock&&!canAnimateRarefaction}>
              <option value={0.5}>0,5×</option><option value={1}>1×</option>
              <option value={1.5}>1,5×</option><option value={2}>2×</option><option value={3}>3×</option>
            </select>
          </label>}
          <div className="chainPanelActions" data-wave-group-sweep="">
            <label className="chainPanelField">
              <span>Desenhar grupo de ondas<InfoHint label="Sobre o desenho do grupo de ondas">O ponto amarelo percorre o grupo de ondas em ξ: fica parado nos estados constantes, segue as rarefações e salta nos choques. O choque não é traçado; só os seus dois estados ficam marcados.</InfoHint></span>
              <select aria-label="Grupo de ondas a desenhar" value={sweepFamily} onChange={e=>setSweepFamily(e.target.value)}>
                <option value="slow">Lento · de U_L, ξ crescente</option>
                <option value="fast">Rápido · de U_R, ξ decrescente</option>
              </select>
            </label>
            <div className="chainPanelNavigation">
              <button type="button" onClick={startSweep} disabled={!sweep}>{sweepTime===null?'Desenhar':'Recomeçar'}</button>
              <button type="button" onClick={stopSweep} disabled={sweepTime===null}>Parar</button>
            </div>
            {!sweep&&<small role="status">A cadeia selecionada não tem onda desta família.</small>}
          </div>
        </div>
      </details>}
      {activeProfile&&allProfiles.length>1&&<details className="statePanelSection workspaceDisclosure" data-activity-section="chains">
        <summary>Comparar cadeias</summary>
        <div className="statePanelSectionBody chainPanelBody">
          <label className="chainPanelField">
            <span>Segunda cadeia</span>
            <select aria-label="Comparar ondas de outra cadeia" value={comparisonProfile?comparisonIndex:-1} onChange={e=>setComparisonIndex(Number(e.target.value))}>
              <option value={-1}>Nenhuma</option>
              {allProfiles.map((q,i)=><option key={i} value={i} disabled={i===selectedCandidateIndex}>Cadeia {i+1} · {q.pattern??q.kind}</option>)}
            </select>
          </label>
          {comparisonProfile&&comparisonIndex!==selectedCandidateIndex&&
            <StateChainInspection candidate={comparisonProfile} geometry={comparisonGeometry} p={p} label="Ondas da cadeia para comparação" admissibilityModel={admissibilityModelId} entropyPair={entropyPair}/>}
        </div>
      </details>}
      <details className="statePanelSection workspaceDisclosure" data-activity-section="chains">
        <summary className="advancedSummary">Avançado</summary>
        <div className="statePanelSectionBody">
          {activeProfile&&<StateChainInspection part="diagnostics" label="Diagnóstico da cadeia selecionada" candidate={activeProfile} classification={candidateClassifications[selectedCandidateIndex]} geometry={chainGeometry} p={p} admissibilityModel={admissibilityModelId} entropyPair={entropyPair}/>}
          {rejectedSR.length>0&&<small className="statePanelHint">Candidatas SR incompatíveis disponíveis na Inspeção: {rejectedSR.length}</small>}
          {rejectedKK.length>0&&<small className="statePanelHint">Candidatas KK incompatíveis disponíveis na Inspeção: {rejectedKK.length}</small>}
          <StateConstructionReports reports={reports} stateBranches={construction.stateBranches}/>
        </div>
      </details>
      {physical&&activity==='physical'&&<div className="statePanelSection statePhysicalDetails" data-activity-section="physical">
        <Suspense fallback={null}><PhysicalSpaceDialog view="details" {...physical} onOpenChains={openChainsPanel}/></Suspense>
      </div>}
      </div></WorkspaceDrawer>
    <WorkspaceDrawer as="aside" className="stateRightPanel" aria-label="Inspeção científica do espaço de estados">
      <div className="stateRightContent">
    <section className="projectedCurveInspector" aria-label="Resultado da inspeção do gráfico">
      {waveStudyVisible&&<IsaacsonWaveCurvesSummary data={waveStudy} visibility={waveVisibility}
        onVisibility={(key,visible)=>setWaveVisibility(previous=>({...previous,[key]:visible}))}
        onSelect={statePanelRequest.selectWaveFigure}/>}
      {compositeVisible&&<>
        <IsaacsonCompositeSummary study={articleComposite} onNavigate={physical?openPhysicalPanel:undefined} navigateLabel="Ver a composta no Físico"/>
        <IsaacsonFigure5Guide/>
      </>}
      {sectorVisible&&<Figure3SectorInspection left={riemannStates.left} arcs={visibleClassifiedArcs}
        diagnostic={sampledShockDiagnostic} onPosition={updateSectorPosition}/>}
      {figureVisible&&<Figure3aInspection figure={axisFigure} present={showClassifiedHugoniot?new Set(visibleClassifiedArcs.map(({key})=>key)):undefined} comparison={studyComparison} diagnostic={sampledShockDiagnostic}
        showReference={showFigureReference} onToggleReference={e=>setShowFigureReference(e.target.checked)}/>}
      {activeCurvePoint&&<div className="stateInspectionSummary" role="status">
        {activeCurvePoint.members.map(({id,label,inspectionLabel})=><strong key={id}><MathLabel>{label}</MathLabel> · {inspectionLabel}</strong>)}
        <dl>{['u','v'].map(key=><div key={key}><dt><MathLabel>{key}</MathLabel></dt><dd>{activeCurvePoint.point[key].toFixed(6)}</dd></div>)}</dl>
      </div>}
      {!activeCurvePoint&&activeSonicContact&&<div className="stateInspectionSummary" role="status">
        <strong>{activeSonicContact.tex?'Contato sônico':'Contato sônico candidato'} · {activeSonicContact.event.family==='slow'?'família lenta':'família rápida'}</strong>
        {activeSonicContact.tex&&<span><MathLabel>{activeSonicContact.tex}</MathLabel></span>}
        <dl className="stateConstructionMetrics">
          <div><dt>Hugoniot de origem</dt><dd><MathLabel>{activeSonicContact.side==='left'
            ?String.raw`\mathcal H^{\mathrm{forw}}(U_L)`:String.raw`\mathcal H^{\mathrm{back}}(U_R)`}</MathLabel></dd></div>
          <div><dt>Superfície sônica</dt><dd><MathLabel>{activeSonicContact.event.sonicSide==='plus'?'S^+':'S^-'}</MathLabel></dd></div>
          <div><dt><MathLabel>u</MathLabel></dt><dd>{activeSonicContact.point[0].toPrecision(6)}</dd></div>
          <div><dt><MathLabel>v</MathLabel></dt><dd>{activeSonicContact.point[1].toPrecision(6)}</dd></div>
        </dl>
        {!activeSonicContact.tex&&<small>Correspondência com a Variedade 3D ainda em aberto.</small>}
      </div>}
      {!activeCurvePoint&&!activeSonicContact&&!selectedProjectedCurve&&<div className="stateInspectionEmpty" role="status">
        <strong>{lastInspectedPoint?'Nenhuma curva próxima':'Selecione uma curva'}</strong>
        <small>{inspectCurves?'Clique sobre um traço no gráfico para ver as coordenadas do ponto mais próximo.':
          'Ative a ferramenta abaixo e clique em uma curva do gráfico.'}</small>
      </div>}
      {!activeCurvePoint&&!activeSonicContact&&selectedProjectedCurve&&<>
        <div className="stateInspectionSummary" role="status">
          <strong>{selectedProjectedCurve.title}</strong>
          {selectedProjectedCurve.sourceSide!=='—'&&<span>Projeção <MathLabel>{selectedProjectedCurve.sourceSide==='minus'?String.raw`\pi_-`:String.raw`\pi_+`}</MathLabel></span>}
          {selectedCurvePoint&&<dl className="stateConstructionMetrics">
            <div><dt><MathLabel>u</MathLabel></dt><dd>{selectedCurvePoint.state[0].toPrecision(6)}</dd></div>
            <div><dt><MathLabel>v</MathLabel></dt><dd>{selectedCurvePoint.state[1].toPrecision(6)}</dd></div>
          </dl>}
        </div>
        <div className="stateInspectionActions">
          {overlapHits.length>1&&<button type="button" onClick={()=>setSelectedCurveKey(current=>nextProjectedCurveHit(overlapHits.map(key=>({curve:{key}})),current))}>
            Próxima curva ({overlapHits.length} próximas)
          </button>}
          <button type="button" onClick={()=>{setSelectedCurveKey(null);setOverlapHits([]);setLastInspectedPoint(null)}}>Limpar destaque</button>
        </div>
        {sampledShockDiagnostic&&<details className="projectedCurveProvenance" open>
          <summary>Rankine–Hugoniot na amostra</summary>
          <small>Amostra do diagnóstico ({selectedCurveSample.state.map(value=>value.toPrecision(6)).join(', ')})</small>
          {sampledShockDiagnostic.kind==='jump'&&<>
            <dl className="stateConstructionAssessmentFields">
              <div><dt>Velocidade <MathLabel>s</MathLabel></dt><dd>{sampledShockDiagnostic.speed.toPrecision(6)}</dd></div>
              <div><dt>Resíduo relativo</dt><dd>{sampledShockDiagnostic.relativeResidual.toExponential(2)}</dd></div>
            </dl>
            <small>{sampledShockDiagnostic.rankineHugoniot?'Relação satisfeita na tolerância do diagnóstico.':'Relação não verificada na tolerância do diagnóstico.'}</small>
          </>}
          {sampledShockDiagnostic.kind==='coincident'&&<small>Estados coincidentes. A velocidade de choque fica indeterminada.</small>}
        </details>}
        {sampledWaveLift&&<details className="projectedCurveProvenance">
          <summary>Levantamento na Variedade 3D</summary>
          {sampledWaveLift.kind==='regular'&&<small><MathLabel>{String.raw`\tau`}</MathLabel> = {sampledWaveLift.tau.toPrecision(6)} · <MathLabel>Y</MathLabel> = {sampledWaveLift.Y.toPrecision(6)} · z = {sampledWaveLift.z.toPrecision(6)}</small>}
          {(sampledWaveLift.kind==='regular'||sampledWaveLift.kind==='not-certified')&&
            <small>Erro das projeções {sampledWaveLift.relativeProjectionError.toExponential(2)} · resíduo RH {sampledWaveLift.relativeRHResidual.toExponential(2)}</small>}
          {sampledWaveLift.kind!=='regular'&&<small>Levantamento indisponível na tolerância do diagnóstico.</small>}
        </details>}
        {sampledWaveLift?.kind==='regular'&&<button type="button" onClick={()=>onInspectWavePoint3D?.({tau:sampledWaveLift.tau,Y:sampledWaveLift.Y,zc:sampledWaveLift.zc})}>Abrir amostra na Variedade 3D</button>}
      </>}
      <button type="button" aria-pressed={inspectCurves} onClick={toggleCurveInspection}>
        {inspectCurves?'Sair do modo de seleção':'Selecionar curva no gráfico'}
      </button>
    </section>
    {(riemannStates?.left||riemannStates?.right)&&<div className="stateSelectedSummary" aria-label="Estados selecionados"><strong>Estados no plano</strong>
      {['left','right'].map(side=>riemannStates?.[side]&&<div key={side}><span><MathLabel>{side==='left'?String.raw`U_L`:String.raw`U_R`}</MathLabel></span><output>({riemannStates[side][0].toPrecision(5)}, {riemannStates[side][1].toPrecision(5)})</output></div>)}
    </div>}
      <details className="stateExtraDiagnostics"><summary className="advancedSummary">Avançado · problema de Riemann</summary><div className="stateExtraDiagnosticsContent"><small className="statePanelHint">Abra um tema para consultar as verificações numéricas.</small>
    {placement&&<p className="stateWindowNotice" role="status">Posicionando <MathLabel>{placement==='left'?'U_L':'U_R'}</MathLabel> — mova o mouse sobre o plano, clique para fixar ou pressione Esc para cancelar.</p>}
    {!radial&&riemannStates&&['left','right'].some(side=>{const state=riemannStates[side];if(!state)return false;const [u,v]=state;return u<view.uMin||u>view.uMax||v<view.vMin||v>view.vMax})&&<p className="stateWindowNotice"><MathText>{'Um dos estados de Riemann está fora da janela atual. Ajuste os limites (u,v).'}</MathText></p>}
    <section className="riemannDiagnosticLab" aria-label="Diagnósticos matemáticos do problema de Riemann">
      <details className="riemannLabSection scientificDisclosure"><summary>Construção das cadeias <span>Saltos, interseções e perfis</span></summary><div className="riemannLabContent scientificDisclosureBody">
    <details className="riemannDiagnosticItem">
      <summary>Conexão direta entre os estados</summary>
      <DiagnosticResult summary={
        directJump.kind==='missing-states'?'Defina os dois estados em Estados.':
          directJump.kind==='coincident'?'Os estados coincidem.':
            directJump.rankineHugoniot?'O salto satisfaz Rankine–Hugoniot.':'O salto não satisfaz Rankine–Hugoniot.'
      } metrics={directJump.kind==='jump'?[
        ['Velocidade candidata',directJump.speed.toPrecision(7)],
        ['Resíduo relativo',directJump.relativeResidual.toExponential(3)],
        ['Espectro nos extremos',directJump.spectralStatus==='nonhyperbolic-endpoint'?'Não real em ao menos um extremo':'Real nos dois extremos'],
      ]:[]} method="Esta verificação mede a compatibilidade de um salto direto. A seleção entrópica exige critérios adicionais.">
        {directJump.kind==='jump'&&directJump.rankineHugoniot&&
          <small>Configuração característica {directJump.configuration.label}</small>}
      </DiagnosticResult>
    </details>
    <details className="riemannDiagnosticItem"><summary>Cadeias de duas ondas de choque — ordenação</summary>
      <DiagnosticResult metrics={[
        ["Examinados",shockCandidates.length],
        ["RH e velocidades em ordem",shockCandidates.filter(q=>q.chainEvidence.status==='ordered-rh-candidate').length],
        ["Demais candidatos",shockCandidates.filter(q=>q.chainEvidence.status!=='ordered-rh-candidate').length],
        ["Famílias em ordem e Lax estrito",shockCandidates.filter(q=>q.familyEvidence.status==='ordered-lax-endpoint-candidate').length],
      ]} method="Os testes de Rankine–Hugoniot, ordenação e Lax nos extremos são etapas da verificação. A admissibilidade entrópica exige evidência adicional."/>
    </details>
    <details className="riemannDiagnosticItem">
      <summary>Busca por duas rarefações (RR)</summary>
      <RarefactionSearchReport report={rarefactionSearch.report}/>
    </details>
    <details className="riemannDiagnosticItem"><summary><MathText>{'Perfis autossimilares candidatos U(x/t)'}</MathText></summary>
      <DiagnosticResult metrics={[
        ["Uma só onda",singleWaves.length],
        ["Dois choques",profileCandidates.twoShock.length],
        ["Rarefação e choque",profileCandidates.mixed.length-rejectedSR.length],
        ["Duas rarefações",rarefactionPairs.length],
        ["Com contato",contactChains.length],
        ["Com onda composta",compositeChains.length],
      ]} method="Os perfis reúnem estados constantes, saltos e leques amostrados. A busca pode retornar mais de uma candidata."/>
    </details>
    <details className="riemannDiagnosticItem">
      <summary>Cadeias com contato</summary>
      <DiagnosticResult metrics={['RC','SC','CR','CS','CC'].map(pattern=>
        [pattern,contactChains.filter(candidate=>candidate.pattern===pattern).length])}
        method="Esta busca cobre contatos com direção característica e velocidade constantes ao longo do trecho."/>
    </details>
    <details className="riemannDiagnosticItem">
      <summary>Cadeias com onda composta</summary>
      <DiagnosticResult metrics={['RK','SK','CK','KR','KS','KC','KK'].map(pattern=>
        [pattern,compositeChains.filter(candidate=>candidate.pattern===pattern).length])}
        method="K lenta combina rarefação e choque. K rápida combina choque e rarefação. A busca verifica cada segmento e junção sônica."/>
    </details>
    <details className="riemannDiagnosticItem">
      <summary>Interseções de rarefação e choque</summary>
      <DiagnosticResult metrics={[
        ['Interseções aproximadas',mixedCandidates.length],
        ['Rarefação lenta e choque rápido',mixedCandidates.filter(q=>q.kind==='rarefaction-shock'&&q.family==='slow').length],
        ['Choque lento e rarefação rápida',mixedCandidates.filter(q=>q.kind==='shock-rarefaction'&&q.family==='fast').length],
        ['Com RH, ordenação e Lax estrito',mixedCandidates.filter(q=>q.evidence.status==='mixed-ordered-lax-candidate').length],
        ['Violações de Liu',mixedLiuCandidates.filter(q=>q.liu.status==='liu-violation-detected').length],
        ['Sem violação de Liu nas amostras',mixedLiuCandidates.filter(q=>q.liu.status==='no-sampled-violation').length],
        ['Testes de Liu inconclusivos',mixedLiuCandidates.filter(q=>q.liu.status!=='liu-violation-detected'&&q.liu.status!=='no-sampled-violation').length],
      ]} method="As interseções fornecem estados intermediários candidatos. Os testes amostrados ajudam a filtrar as conexões."/>
    </details>
    <details className="riemannDiagnosticItem">
      <summary>Interseções das curvas de Hugoniot</summary>
      <DiagnosticResult
        summary={!hasRiemannStates?'Defina os dois estados em Estados.':
          shockCandidates.length?'Cada interseção é um possível estado intermediário.':'Nenhuma interseção nas curvas amostradas.'}
        metrics={hasRiemannStates?[['Interseções amostradas',shockCandidates.length]]:[]}
        method="A interseção é uma condição geométrica. Para aceitar uma cadeia, é preciso verificar os dois saltos, suas velocidades e as condições de admissibilidade.">
        {shockCandidates.length>0&&<details className="riemannDiagnosticMethod">
          <summary>{shockCandidates.length>5?'Ver as primeiras 5 interseções':'Ver interseções'}</summary>
          {shockCandidates.slice(0,5).map((q,i)=><div className="riemannDiagnosticCandidate" key={i}>
            <strong><MathLabel>{`U_{M,${i+1}}`}</MathLabel> ({q.middle.map(value=>value.toPrecision(6)).join(', ')})</strong>
            <dl className="stateConstructionAssessmentFields">
              <div><dt>Velocidades dos saltos</dt><dd>{q.first.speed.toPrecision(5)} → {q.second.speed.toPrecision(5)}</dd></div>
              <div><dt>Ordenação</dt><dd>{q.ordered?'Velocidades em ordem':'Velocidades fora de ordem'}</dd></div>
              <div><dt>Rankine–Hugoniot</dt><dd>{q.rhBoth?'Satisfeita nos dois saltos':'Não verificada nos dois saltos'}</dd></div>
            </dl>
          </div>)}
        </details>}
      </DiagnosticResult>
    </details>
    <details className="riemannDiagnosticItem"><summary>Contato sônico de amplitude finita — candidatos</summary>
      <DiagnosticResult metrics={[
        ["Amostras diretas",finiteContacts.left.filter(e=>e.kind!=='constant-contact-continuum').length],
        ["Amostras retrospectivas",finiteContacts.right.filter(e=>e.kind!=='constant-contact-continuum').length],
        ["Refinados diretos",finiteContacts.left.filter(e=>e.refinement.status==='converged').length],
        ["Refinados retrospectivos",finiteContacts.right.filter(e=>e.refinement.status==='converged').length],
        ["Trechos de contato constante",[...finiteContacts.left,...finiteContacts.right].filter(e=>e.kind==='constant-contact-continuum').length],
        ["Raízes sem isolamento verificado",[...finiteContacts.left,...finiteContacts.right].filter(e=>e.refinement.status==='non-isolated-or-singular-root'||e.refinement.status==='isolation-unverified').length],
      ]} method="O teste compara a velocidade do salto à característica do extremo variável. Trechos de contato constante representam conjuntos contínuos."/>
    </details>
      </div></details>
      <details className="riemannLabSection scientificDisclosure"><summary>Admissibilidade <span>Critérios de Liu e conexões compostas</span></summary><div className="riemannLabContent scientificDisclosureBody">
    {activeValidation?.status==='validated'&&activeValidation.criterion==='Liu'&&<DiagnosticResult
      summary={<>{activeProfile.pattern} · Solução de Riemann validada pelo critério de Liu</>}
      metrics={[
        ...(Number.isFinite(activeValidation.fast?.minimumDelta)?[['Discriminante mínimo na rarefação rápida',activeValidation.fast.minimumDelta.toPrecision(6)]]:[]),
        ...(Number.isFinite(activeValidation.minimumWaveGap)?[['Separação mínima entre ondas',activeValidation.minimumWaveGap.toPrecision(6)]]:[]),
      ]}/>}
    {rejectedKK.map(({shocks},index)=><details className="riemannDiagnosticItem" key={`kk-${index}`}>
      <summary>KK · Incompatível com Liu</summary>
      <DiagnosticResult>
        <p>Os choques assinalados estão em ramos da Hugoniot sem ponto de salto nulo. O critério de Liu exige uma continuação no mesmo ramo.</p>
        <p>{shocks.map(i=><MathLabel key={i}>{`S_{${i}}`}</MathLabel>)}</p>
      </DiagnosticResult>
    </details>)}
    {rejectedSRDiagnostics.map(({candidate,assessment,decrease},index)=><details className="riemannDiagnosticItem" key={index}>
      <summary>SR · Incompatível</summary>
      <DiagnosticResult>
        {assessment.reasons.map(reason=><p key={reason}>{reason}</p>)}
        {decrease&&<>
          <button type="button" aria-pressed={shownRejectedSR===candidate}
            onClick={()=>setShownRejectedSR(shownRejectedSR===candidate?null:candidate)}>Destacar queda da SR no 2D</button>
          <RarefactionDecreaseDetail diagnostic={decrease}/>
        </>}
      </DiagnosticResult>
    </details>)}
    <details className="riemannDiagnosticItem"><summary>Liu — Hugoniot forward amostrada</summary>
      <DiagnosticResult metrics={[
        ["Contatos examinados",forwardLiu.length],
        ["Arcos orientados",forwardLiu.filter(q=>q.arcStatus==='sampled-arc').length],
        ["Compatíveis nas amostras",forwardLiu.filter(q=>q.status==='sampled-liu-compatible').length],
        ["Violações detectadas",forwardLiu.filter(q=>q.status==='sampled-liu-violation').length],
      ]} method="A checagem usa as amostras do arco direto. Arcos sem verificação concluída permanecem inconclusivos."/>
    </details>
    <details className="riemannDiagnosticItem"><summary>Liu — arcos continuados por sementes</summary>
      <DiagnosticResult metrics={[
        ["Contatos examinados",seededForwardLiu.length],
        ["Violações detectadas",seededForwardLiu.filter(q=>q.assessment?.status==='liu-violation-detected').length],
        ["Sem violação nas amostras",seededForwardLiu.filter(q=>q.assessment?.status==='no-liu-violation-detected').length],
        ["Inconclusivos ou sem arco",seededForwardLiu.filter(q=>!q.assessment||q.assessment.status==='liu-inconclusive').length],
      ]} method="A verificação acompanha arcos iniciados por sementes e testa Liu em uma amostragem finita."/>
    </details>
    <details className="riemannDiagnosticItem"><summary>Hugoniot backward — continuação direta</summary>
      <DiagnosticResult metrics={[
        ["Contatos refinados examinados",seededBackwardArcs.length],
        ["Arcos conectados numericamente",seededBackwardArcs.filter(q=>q.status==='backward-arc-numerically-connected').length],
        ["Não resolvidos",seededBackwardArcs.filter(q=>q.status!=='backward-arc-numerically-connected').length],
      ]} method="A continuação fixa o estado direito e varia o estado esquerdo. O teste de Liu fica no relatório retrospectivo."/>
    </details>
    <details className="riemannDiagnosticItem"><summary>Liu — Hugoniot backward amostrada</summary>
      <DiagnosticResult metrics={[
        ["Contatos examinados",backwardLiu.length],
        ["Violações detectadas",backwardLiu.filter(q=>q.status==='preliminary-sampled-backward-liu-violation').length],
        ["Sem violação nas amostras",backwardLiu.filter(q=>q.status==='preliminary-sampled-backward-liu-compatible').length],
        ["Inconclusivos",backwardLiu.filter(q=>!q.status?.startsWith('preliminary-sampled-backward-liu-')).length],
      ]} method="A desigualdade retrospectiva é avaliada com o estado direito fixo. O resultado se limita às amostras."/>
    </details>
    <details className="riemannDiagnosticItem"><summary>Ondas compostas — critérios unificados</summary>
      <DiagnosticResult metrics={[
        ["Choque–rarefação",compositeLiu.filter(q=>q.evidence.orientation==='forward').length],
        ["Rarefação–choque",compositeLiu.filter(q=>q.evidence.orientation==='backward').length],
        ["Ordenação geométrica",compositeLiu.filter(q=>q.evidence.geometricOrdering==='compatible-in-sampled-trajectory').length],
        ["Lax fraco nos extremos",compositeLiu.filter(q=>q.evidence.weakLax==='satisfied-at-endpoints').length],
        ["Violações de Liu",compositeLiu.filter(q=>q.evidence.classification==='numerical-liu-violation').length],
        ["Sem violação nas amostras",compositeLiu.filter(q=>q.evidence.classification==='no-violation-in-finite-tests').length],
      ]} method="Cada contador descreve uma verificação do conjunto de ondas compostas examinado."/>
    </details>
    <details className="riemannDiagnosticItem"><summary>Liu — seleção preliminar das ondas compostas</summary>
      <DiagnosticResult metrics={[
        ["Violações detectadas",compositeLiu.filter(q=>q.liuStatus==='violation-detected').length],
        ["Sem violação nas amostras",compositeLiu.filter(q=>q.liuStatus==='no-violation-detected').length],
        ["Inconclusivas",compositeLiu.filter(q=>q.liuStatus==='inconclusive').length],
      ]} method="Cada orientação é avaliada com o arco correspondente."/>
    </details>
    <details className="riemannDiagnosticItem"><summary>Conexões choque–rarefação / rarefação–choque</summary>
      <DiagnosticResult metrics={[
        ["Coincidências ordenadas",sonicConnections.filter(q=>['ordered-geometric-candidate','weak-lax-candidate'].includes(q.status)).length],
        ["Também com Lax fraco",sonicConnections.filter(q=>q.status==='weak-lax-candidate').length],
      ]} method="O teste compara contatos sônicos refinados com arcos característicos reintegrados por RK4."/>
    </details>
      </div></details>
      <details className="riemannLabSection scientificDisclosure"><summary>Geometria espectral <span>Característica <MathLabel>{String.raw`\mathcal C`}</MathLabel> · levantamentos</span></summary><div className="riemannLabContent scientificDisclosureBody">
    {['forward','backward'].map(role=>{
      const report=characteristicIntersections[role]
      const title=role==='forward'?<>Hugoniot direta de <MathLabel>U_L</MathLabel></>:<>Hugoniot retrospectiva de <MathLabel>U_R</MathLabel></>
      return <details className="riemannDiagnosticItem" key={role}>
        <summary>{title}</summary>
        <DiagnosticResult summary={
          report.kind==='missing-state'?'Defina o estado de referência.':
            report.kind==='elliptic'?'Nenhuma direção característica real.':
              report.kind==='scalar-degenerate'?'Todas as direções são características.':
                report.kind==='repeated-defective'?'Autovalor duplo com uma direção projetiva.':'Duas direções características reais.'
        } method="O diagnóstico classifica os levantamentos em Y = 0 e a incidência reduzida. Estes resultados são locais e a tangência geométrica da fibra exige outra verificação.">
          {report.directions.map((direction,i)=><details className="riemannDiagnosticMethod" key={i}>
            <summary>{direction.branch==='slow'?'Direção lenta':direction.branch==='fast'?'Direção rápida':'Direção do autovalor duplo'} · <MathLabel>{String.raw`\lambda`}</MathLabel> = {direction.speed.toPrecision(6)}</summary>
            <dl className="stateConstructionAssessmentFields">
              <div><dt>Carta</dt><dd>{direction.chart==='finite'?<><MathLabel>z</MathLabel> = {direction.z.toPrecision(6)}</>:<MathText>{'Z = 0 (recíproca)'}</MathText>}</dd></div>
              <div><dt>Resíduo do autovetor</dt><dd>{direction.eigenResidual.toExponential(2)}</dd></div>
              <div><dt>Raiz projetiva</dt><dd>{direction.projectiveContact==='multiple'?'Múltipla':'Simples'}</dd></div>
              <div><dt>Derivada angular</dt><dd>{direction.projectiveDerivative.toExponential(2)}</dd></div>
              <div><dt>Incidência reduzida</dt><dd>{direction.incidenceRegularity==='regular'?'Regular':'Degenerada'}</dd></div>
              <div><dt>Posto de DG</dt><dd>{direction.boundary.rank}/2 · {direction.boundary.regularLevelSet?'Nível regular':'Regularidade inconclusiva'}</dd></div>
              <div><dt>Dimensão da fibra</dt><dd>{(role==='forward'?direction.boundary.forwardFibreDimension:direction.boundary.backwardFibreDimension)??'—'}</dd></div>
              <div><dt>Encontro com a característica</dt><dd>{direction.boundary.transversality.classification==='transverse'?'Transversal':
                direction.boundary.transversality.classification==='tangent'?'Tangente em primeira ordem':'Indeterminado'}</dd></div>
            </dl>
          </details>)}
        </DiagnosticResult>
      </details>
    })}
      </div></details>
      <details className="riemannLabSection scientificDisclosure"><summary>Sensibilidade <span>Condicionamento e convergência de <MathLabel>{String.raw`U_M`}</MathLabel></span></summary><div className="riemannLabContent scientificDisclosureBody">
    <StateMiddleSensitivity candidate={activeProfile} mixed={mixedMiddleSensitivity} implicit={implicitMiddleSensitivity}/>
    {activeProfile&&allProfiles.length>1&&<div className="stateProjectionControls"><div><b>Comparar sensibilidade entre cadeias</b><small>Comparação local de raízes na projeção atual; cada cadeia conserva seu próprio ramo e segmento de Hugoniot. Diferenças de derivadas não significam equivalência geométrica.</small></div><label>Segunda cadeia <select aria-label="Segunda cadeia para comparação de sensibilidade" value={comparisonIndex} onChange={e=>setComparisonIndex(Number(e.target.value))}><option value={-1}>Não comparar</option>{allProfiles.map((q,i)=><option key={i} value={i} disabled={i===selectedCandidateIndex}>Cadeia {i+1} · {q.kind}</option>)}</select></label>{comparisonIndex>=0&&(comparisonIndex===selectedCandidateIndex?<small>Selecione duas cadeias distintas.</small>:sensitivityComparison.status==='unavailable'?<small>Diagnósticos não disponíveis para ambas as cadeias nesta projeção. Nenhum valor foi presumido.</small>:<div style={{overflowX:'auto'}}><small>{sensitivityComparison.comparableCount} de {sensitivityComparison.rows.length} derivadas centrais comparáveis. Maior diferença absoluta observada: {sensitivityComparison.comparableCount?sensitivityComparison.largestDerivativeDifference.toExponential(3):'não disponível'}.</small><table style={{width:'100%',fontSize:'0.8rem',borderCollapse:'collapse',textAlign:'right'}}><thead><tr><th scope="col">Coeficiente</th><th scope="col"><MathLabel>{String.raw`dt/dp`}</MathLabel> · selecionada</th><th scope="col"><MathLabel>{String.raw`dt/dp`}</MathLabel> · comparação</th><th scope="col">Diferença</th></tr></thead><tbody>{sensitivityComparison.rows.map(r=><tr key={r.coefficient}><th scope="row" style={{textAlign:'left'}}><MathLabel>{coefficientTex(r.coefficient)}</MathLabel></th><td>{r.derivativeA===null?'inconclusivo':r.derivativeA.toExponential(3)}</td><td>{r.derivativeB===null?'inconclusivo':r.derivativeB.toExponential(3)}</td><td>{r.difference===null?'—':r.difference.toExponential(3)}</td></tr>)}</tbody></table><small><MathText>{'$t$ é o parâmetro de cada segmento amostrado, não o tempo físico. Segmentos diferentes têm parametrizações distintas; diferenças entre $dt/dp$ não são medidas invariantes de sensibilidade de '}</MathText><MathLabel>U_M</MathLabel>.</small><small><b><MathText>{'Comparação nas coordenadas (u,v):'}</MathText></b> {coordinateComparison.comparableCount} coeficientes com derivadas disponíveis em ambas as cadeias.</small><table style={{width:'100%',fontSize:'0.8rem',borderCollapse:'collapse',textAlign:'right'}}><thead><tr><th scope="col">Coeficiente</th><th scope="col"><MathLabel>d(u,v)/dp</MathLabel> · selecionada</th><th scope="col"><MathLabel>d(u,v)/dp</MathLabel> · comparação</th><th scope="col">Diferença <MathLabel>(u,v)</MathLabel></th></tr></thead><tbody>{coordinateComparison.rows.map(r=><tr key={r.coefficient}><th scope="row" style={{textAlign:'left'}}><MathLabel>{coefficientTex(r.coefficient)}</MathLabel></th>{[r.derivativeA,r.derivativeB,r.difference].map((v,i)=><td key={i}>{v?`(${v[0].toExponential(2)}, ${v[1].toExponential(2)})`:'inconclusivo'}</td>)}</tr>)}</tbody></table><small><MathText>{'As derivadas em (u,v) correspondem à raiz acompanhada em cada segmento de Hugoniot mantido fixo. Não representam a derivada do estado intermediário obtido por reconstrução integral da cadeia após perturbar o fluxo; não constituem medida de estabilidade entrópica.'}</MathText></small></div>)}</div>}
      </div></details>
      <details className="riemannLabSection scientificDisclosure"><summary>Origem das ondas <span>Ramos e trechos de Hugoniot</span></summary><div className="riemannLabContent scientificDisclosureBody">
    <StateChainWaveOrigins candidate={activeProfile} geometry={chainGeometry}/>
    {activeProfile&&<details className="riemannDiagnosticItem"><summary>Trecho da Hugoniot associado a <MathLabel>{String.raw`U_M`}</MathLabel></summary><div className="stateProjectionControls"><div>
      <small>{activeHugoniotArc?'O trecho identificado está destacado em amarelo.':'Nenhum trecho de Hugoniot identificado na projeção ativa.'}</small>
      {activeHugoniotArc&&<small>{activeHugoniotArc.refinement==='rankine-hugoniot-segment'?'Extremo corrigido por Rankine–Hugoniot.':'Extremo interpolado no traçado.'}</small>}
      {activeHugoniotArc&&<dl className="stateConstructionMetrics">
        <div><dt>Desvio dos extremos</dt><dd>{activeHugoniotArc.endpointError.toExponential(2)}</dd></div>
        {activeHugoniotArc.rankineHugoniotRelativeResidual!==null&&
          <div><dt>Resíduo relativo RH</dt><dd>{activeHugoniotArc.rankineHugoniotRelativeResidual.toExponential(2)}</dd></div>}
      </dl>}
{activeHugoniotArc&&<details className="rhRootDiagnostics"><summary>Condicionamento e perturbações</summary><small><b>Condicionamento da raiz:</b> {activeHugoniotArc.rootCondition==='transverse-numerical'?'transversal numérica':activeHugoniotArc.rootCondition==='near-tangential'?'quase tangencial':activeHugoniotArc.rootCondition==='segment-contained'?'segmento contido no locus':'não avaliado'} · inclinação normalizada: {Number.isFinite(activeHugoniotArc.normalizedDeterminantSlope)?activeHugoniotArc.normalizedDeterminantSlope.toExponential(3):'não disponível'} · distância paramétrica à raiz vizinha: {Number.isFinite(activeHugoniotArc.nearestRootParameterDistance)?activeHugoniotArc.nearestRootParameterDistance.toExponential(3):'não detectada'}.</small><small><b>Sensibilidade aos coeficientes:</b> {activeHugoniotArc.coefficientSensitivity?`${activeHugoniotArc.coefficientSensitivity.status==='locally-tracked'?'raízes acompanhadas localmente':'acompanhamento inconclusivo'} · maior deslocamento de parâmetro: ${Number.isFinite(activeHugoniotArc.coefficientSensitivity.maximumParameterShift)?activeHugoniotArc.coefficientSensitivity.maximumParameterShift.toExponential(3):'não disponível'} · perturbações sem raiz identificada: ${activeHugoniotArc.coefficientSensitivity.missingPerturbedRoots}`:'não avaliada'}.</small>{activeHugoniotArc.coefficientSensitivity?.trials?.length>0&&<details className="rhSensitivityDetails"><summary>Inspecionar perturbações por coeficiente ({activeHugoniotArc.coefficientSensitivity.trials.length})</summary><RiemannSensitivityPlot trials={activeHugoniotArc.coefficientSensitivity.trials}/><div style={{overflowX:'auto'}}><table style={{width:'100%',fontSize:'0.8rem',borderCollapse:'collapse',textAlign:'right'}}><thead><tr><th scope="col">Coeficiente</th><th scope="col">Passo <MathLabel>h</MathLabel></th><th scope="col"><MathLabel>{String.raw`\Delta t(-h)`}</MathLabel></th><th scope="col"><MathLabel>{String.raw`\Delta t(+h)`}</MathLabel></th><th scope="col"><MathLabel>{String.raw`dt/dp`}</MathLabel> (central)</th></tr></thead><tbody>{activeHugoniotArc.coefficientSensitivity.trials.map(trial=><tr key={trial.coefficient}><th scope="row" style={{textAlign:'left'}}><MathLabel>{coefficientTex(trial.coefficient)}</MathLabel></th><td>{Number.isFinite(trial.step)?trial.step.toExponential(2):'—'}</td><td>{Number.isFinite(trial.minus)?trial.minus.toExponential(3):'não identificada'}</td><td>{Number.isFinite(trial.plus)?trial.plus.toExponential(3):'não identificada'}</td><td>{Number.isFinite(trial.centralDerivative)?trial.centralDerivative.toExponential(3):'inconclusivo'}</td></tr>)}</tbody></table></div><small><MathText>{'Δt é o deslocamento do parâmetro no segmento amostrado, não uma variação de tempo físico. A derivada central só é exibida quando ambas as raízes perturbadas foram acompanhadas.'}</MathText></small></details>}<small>Indicadores dependentes da escala, da tolerância e do passo de perturbação; não constituem prova de bifurcação, transversalidade exata ou admissibilidade entrópica.</small></details>}</div></div></details>}
      </div></details>
    </section>
    <details className="riemannLabSection scientificDisclosure">
      <summary>Leitura do gráfico <span>Marcadores e traços do 2D</span></summary>
      <div className="riemannLabContent"><StateGraphReadingGuide/></div>
    </details>

      </div></details>
      </div>
    </WorkspaceDrawer>
    <div className="stateGraphStage" style={{position:"relative"}}>
      <WorkspaceToolbar className="workspaceToolbar--docked"><div className="workspaceToolbarActions" role="toolbar" aria-label="Ferramentas de navegação do gráfico 2D"><div className="workspaceToolbarGroup" role="group" aria-label="Seleção e zoom">
        <button type="button" title="Selecionar estados no plano" aria-label="Selecionar estados" aria-pressed={!inspectCurves&&!boxZoomMode} className={!inspectCurves&&!boxZoomMode?'active':''} onClick={()=>{setBoxZoomMode(false);setInspectCurves(false);setOverlapHits([])}}>↖</button>
        <button type="button" title={sphere?'Ampliar a esfera':radial?'Ampliar o disco':'Ampliar'} aria-label="Ampliar gráfico" onClick={()=>sphere?sphereApi.current?.zoom(.8):zoomAt(0.8)}>＋</button>
        <button type="button" disabled={radial&&!sphere&&disk.k===1} title={sphere?'Reduzir a esfera':radial?'Reduzir o disco':'Reduzir'} aria-label="Reduzir gráfico" onClick={()=>sphere?sphereApi.current?.zoom(1.25):zoomAt(1.25)}>－</button>
        </div><div className="workspaceToolbarGroup" role="group" aria-label="Escala dos eixos">
        <span className="workspaceToolbarWideAction"><button type="button" disabled={radial} title="Ampliar somente na direção u" aria-label="Ampliar eixo u" onClick={()=>scaleAxis('u',0.8)}>u＋</button></span>
        <span className="workspaceToolbarWideAction"><button type="button" disabled={radial} title="Reduzir somente na direção u" aria-label="Reduzir eixo u" onClick={()=>scaleAxis('u',1.25)}>u－</button></span>
        <span className="workspaceToolbarWideAction"><button type="button" disabled={radial} title="Ampliar somente na direção v" aria-label="Ampliar eixo v" onClick={()=>scaleAxis('v',0.8)}>v＋</button></span>
        <span className="workspaceToolbarWideAction"><button type="button" disabled={radial} title="Reduzir somente na direção v" aria-label="Reduzir eixo v" onClick={()=>scaleAxis('v',1.25)}>v－</button></span>
        <button type="button" aria-label="Mostrar eixos" title={showAxes?'Ocultar eixos':'Mostrar eixos'} aria-pressed={showAxes} onClick={()=>setShowAxes(value=>!value)}><TablerNavIcon name="axes"/></button>
        <details className="cameraMoreViews workspaceToolbarCompactMenu">
          <summary title="Mais controles do gráfico" aria-label="Mais controles do gráfico"><TablerNavIcon name="settings"/></summary>
          <div className="cameraMoreMenu">
            <button type="button" disabled={radial} title="Ampliar somente na direção u" aria-label="Ampliar eixo u" onClick={()=>scaleAxis('u',0.8)}>Ampliar eixo u</button>
<button type="button" disabled={radial} title="Reduzir somente na direção u" aria-label="Reduzir eixo u" onClick={()=>scaleAxis('u',1.25)}>Reduzir eixo u</button>
<button type="button" disabled={radial} title="Ampliar somente na direção v" aria-label="Ampliar eixo v" onClick={()=>scaleAxis('v',0.8)}>Ampliar eixo v</button>
<button type="button" disabled={radial} title="Reduzir somente na direção v" aria-label="Reduzir eixo v" onClick={()=>scaleAxis('v',1.25)}>Reduzir eixo v</button>
<button type="button" title="Zoom por retângulo: arraste uma área do gráfico" aria-label="Zoom por retângulo" disabled={sphere} aria-pressed={boxZoomMode} className={boxZoomMode?'active':''} onClick={()=>{setBoxZoomMode(v=>!v);setInspectCurves(false);setPlacement(null);setBoxZoomRect(null);boxZoomStart.current=null}}>Zoom por retângulo</button>
<button type="button" title="Voltar à janela anterior" aria-label="Voltar à janela anterior" disabled={sphere||!canRestorePrevious} onClick={restorePreviousWindow}>Voltar à janela anterior</button>
<button type="button" title={sphere?'Esfera inicial: (0, 0) na frente, infinito atrás':radial?'Disco inicial: sem ampliação, escala 1':'Janela inicial'} aria-label="Restaurar janela inicial" onClick={()=>{restoreInitialWindow();sphereApi.current?.reset()}}>Restaurar janela inicial</button>
            <button type="button" title={sphere?'Escolher a escala da esfera para a geometria ocupar a frente':radial?'Escolher a escala do disco para a geometria ocupar três quartos do raio':undefined} onClick={fitGeometry}>Ajustar à geometria</button>
          </div>
        </details>
        </div><div className="workspaceToolbarGroup workspaceToolbarWideGroup" role="group" aria-label="Navegação da janela">
        <span className="workspaceToolbarWideAction"><button type="button" title="Zoom por retângulo: arraste uma área do gráfico" aria-label="Zoom por retângulo" disabled={sphere} aria-pressed={boxZoomMode} className={boxZoomMode?'active':''} onClick={()=>{setBoxZoomMode(v=>!v);setInspectCurves(false);setPlacement(null);setBoxZoomRect(null);boxZoomStart.current=null}}>▣</button></span>
        <span className="workspaceToolbarWideAction"><button type="button" title="Voltar à janela anterior" aria-label="Voltar à janela anterior" disabled={sphere||!canRestorePrevious} onClick={restorePreviousWindow}>↶</button></span>
        <span className="workspaceToolbarWideAction"><button type="button" title={sphere?'Escolher a escala da esfera para a geometria ocupar a frente':radial?'Escolher a escala do disco para a geometria ocupar três quartos do raio':'Ajustar à geometria'} aria-label="Ajustar à geometria" onClick={fitGeometry}>⤢</button></span>
        <span className="workspaceToolbarWideAction"><button type="button" title={sphere?'Esfera inicial: (0, 0) na frente, infinito atrás':radial?'Disco inicial: sem ampliação, escala 1':'Janela inicial'} aria-label="Restaurar janela inicial" onClick={()=>{restoreInitialWindow();sphereApi.current?.reset()}}>↺</button></span>
        </div>
        {/* Plane, projection and view mode: inline on a wide plot, one dropdown on a narrow one. */}
        <ToolbarCollapsible icon="view" label="Plano, projeção e modo de visualização">
        <div className="workspaceToolbarGroup" role="group" aria-label="Representação do plano">
        <button type="button" aria-pressed={!radial} onClick={()=>showPlaneAs('plane')}>Plano</button>
        <button type="button" aria-pressed={radial&&!sphere} onClick={()=>showPlaneAs('disk')}>Disco</button>
        <button type="button" title="Projeção estereográfica: (0, 0) na frente, infinito atrás" aria-pressed={sphere} onClick={()=>showPlaneAs('sphere')}>Esfera</button>
        {sphere&&<button type="button" title="Plano tangente em (0, 0): cada raio sai de N, passa pelo estado na esfera e chega ao estado no plano" aria-pressed={showTangentPlane} onClick={()=>setShowTangentPlane(value=>!value)}>Tangente</button>}
        </div><div className="workspaceToolbarGroup" role="group" aria-label="Projeções">
        <button type="button" title="Selecionar projeção π₋" aria-label="Projeção π₋" aria-pressed={stateProjection==='minus'} className={stateProjection==='minus'?'active':''} onClick={()=>setStateProjection('minus')}><MathLabel>{String.raw`\pi_-`}</MathLabel></button>
        <button type="button" title="Selecionar projeção π₊" aria-label="Projeção π₊" aria-pressed={stateProjection==='plus'} className={stateProjection==='plus'?'active':''} onClick={()=>setStateProjection('plus')}><MathLabel>{String.raw`\pi_+`}</MathLabel></button>
        </div><div className="workspaceToolbarGroup" role="group" aria-label="Modo de visualização">
        <label className="surfaceIsolationControl" title="Modo de visualização (Plohr)"><TablerNavIcon name="waves"/>
          <select aria-label="Modo de visualização" value={plotMode} onChange={e=>setPlotMode(e.target.value)}>
            <option value="all">Todas</option>
            <option value="wave-curves">Curvas de onda</option>
            <option value="wave-group" disabled={!activeProfile}>Grupo de ondas</option>
            <option value="curves-group" disabled={!activeProfile}>Curvas + grupo</option>
          </select>
        </label>
        </div>
        </ToolbarCollapsible>
        {physical&&<div className="workspaceToolbarGroup" role="group" aria-label="Solução física">
        <button type="button" title={physicalVisible?'Ocultar a solução física (x, t)':'Mostrar a solução física (x, t) ao lado do plano'}
          aria-label="Solução física (x, t)" aria-pressed={physicalVisible} className={physicalVisible?'active':''}
          onClick={()=>setShowPhysical(value=>!value)}><TablerNavIcon name="physical"/></button>
        </div>}<div className="workspaceToolbarGroup" role="group" aria-label="Inspeção">
        <button type="button" title={activeProfile?'Animar ou pausar o fluxo da cadeia candidata':'Selecione uma cadeia candidata para animar'} aria-label="Animar fluxo da cadeia" aria-pressed={animateCandidateFlow} className={animateCandidateFlow?'active':''} disabled={sphere||!activeProfile||(!canAnimateShock&&!canAnimateRarefaction)} onClick={()=>setAnimateCandidateFlow(value=>!value)}><TablerNavIcon name={animateCandidateFlow?'pause':'play'}/></button>
        <button type="button" title="Mostrar coordenadas do cursor" aria-label="Mostrar coordenadas do cursor" aria-pressed={showCoordinates} className={showCoordinates?'active':''} onClick={()=>setShowCoordinates(v=>!v)}><TablerNavIcon name="crosshair"/></button>
        <button type="button" title="Inspecionar curvas projetadas" aria-label="Inspecionar curvas projetadas" aria-pressed={inspectCurves} className={inspectCurves?'active':''} onClick={toggleCurveInspection}><TablerNavIcon name="inspection"/></button>
      </div><FigureExportMenu figures={[
        sphere?{id:'plane',title:'Esfera',file:'sphere',selector:'.stateGraphStage > :is(.stateSphereStage,.scientificLegend)',formats:['png']}
          :{id:'plane',title:radial?'Disco':'Plano',file:radial?'disk':'plane',selector:'.stateGraphStage > :is(.stateSelectablePlot,.scientificLegend)',formats:['svg','png']},
        {id:'physical',title:'Físico',file:'physical',selector:'.physicalPlots',formats:['svg','png']}]}/>{experimentSaveTool}</div></WorkspaceToolbar>
      {showCoordinates&&<output ref={cursorReadout} hidden className="state2dCoordinates" aria-label="Coordenadas do cursor"><MathLabel>u</MathLabel> = <span data-coordinate/> · <MathLabel>v</MathLabel> = <span data-coordinate/></output>}
      <style>{`@keyframes candidateFlowMarch { to { stroke-dashoffset: -36; } } .candidateFlowMarch { animation: candidateFlowMarch 1.2s linear infinite; } @media (prefers-reduced-motion: reduce) { .candidateFlowMarch { animation: none !important; } }`}</style>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={equalPlotScale?"xMidYMid meet":"none"} role="img" aria-hidden={sphere||undefined} aria-label={radial?"Curvas e estados no disco compactificado":"Curvas e estados no plano u v"} className="stateSelectablePlot" data-plot-mode={plotIsolated?plotMode:undefined} tabIndex="0" style={{display:sphere?'none':undefined,cursor:boxZoomMode||placement?'crosshair':inspectCurves?'default':'grab',touchAction:'none'}} onKeyDown={onPlotKey} onPointerDown={selectFromPointer} onPointerMove={movePointer} onPointerLeave={()=>{updateCursorReadout(null);setCursorPoint(null);if(!dragging.current&&!panning.current&&!boxZoomStart.current)setHoveredState(null)}} onPointerUp={endPointer} onLostPointerCapture={()=>{inspectionDrag.current=null}} onPointerCancel={()=>{inspectionDrag.current=null;boxZoomStart.current=null;setBoxZoomRect(null);finishDragPreview(false);panning.current=null}}><rect x="0" y="0" width={W} height={H} className="chartBg"/>{discriminantRegions&&<g pointerEvents="none" aria-label="Regiões de hiperbolicidade"><clipPath id="discriminantPlotClip">{radial?<circle cx={diskCentre[0]} cy={diskCentre[1]} r={diskRadius}/>:<rect x={P} y={P} width={W-2*P} height={H-2*P}/>}</clipPath><g clipPath="url(#discriminantPlotClip)"><rect x={radial?0:P} y={radial?0:P} width={radial?W:W-2*P} height={radial?H:H-2*P} fill="#0a84ff" opacity="0.035"/><g transform={layerBridge}><path d={discriminantPaths.elliptic} fill="#ff453a" fillRule="nonzero" opacity="0.17" stroke="none"/><path d={discriminantPaths.contour} stroke="#ffd60a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke"/></g></g></g>}{drawnMap&&<SolutionMapLayer map={drawnMap} view={view}/>}{showAxes&&!radial&&<g className="stateAxisGraduations" pointerEvents="none" aria-hidden="true">
      {axisTicks(view.uMin,view.uMax).map(u=><g key={`u-${u}`}><line x1={sx({u,v:view.vMin},view)} x2={sx({u,v:view.vMin},view)} y1={H-P} y2={H-P+6} className="stateAxisTick"/><text x={sx({u,v:view.vMin},view)} y={H-P+23} textAnchor="middle" className="stateAxisTickLabel">{axisLabel(u)}</text></g>)}
      {axisTicks(view.vMin,view.vMax,6).map(v=><g key={`v-${v}`}><line x1={P-6} x2={P} y1={sy({u:view.uMin,v},view)} y2={sy({u:view.uMin,v},view)} className="stateAxisTick"/><text x={P-10} y={sy({u:view.uMin,v},view)+4} textAnchor="end" className="stateAxisTickLabel">{axisLabel(v)}</text></g>)}
      </g>}{showAxes&&!radial&&x0!==null&&<line x1={x0} x2={x0} y1={P} y2={H-P} className="chartAxis"/>}{showAxes&&!radial&&y0!==null&&<line x1={P} x2={W-P} y1={y0} y2={y0} className="chartAxis"/>}
      {radial&&<g pointerEvents="none" aria-label="Borda do disco · direções no infinito">
        {showAxes&&<StateDiskGrid view={view} centre={diskCentre} radius={diskRadius}/>}
        <circle cx={diskCentre[0]} cy={diskCentre[1]} r={diskRadius} fill="none" className="chartAxis"/>
        {showAxes&&<><line x1={diskCentre[0]-diskRadius} x2={diskCentre[0]+diskRadius} y1={diskCentre[1]} y2={diskCentre[1]} className="chartAxis"/>
        <line x1={diskCentre[0]} x2={diskCentre[0]} y1={diskCentre[1]-diskRadius} y2={diskCentre[1]+diskRadius} className="chartAxis"/></>}
      </g>}
      {showRarefactionField&&<g clipPath="url(#sharedLociClip)" aria-label="Campo de rarefação" pointerEvents="none">
        <g opacity=".32" transform={layerBridge}>
          {fieldPaths.map(c=><path key={c.key} d={c.d} fill="none"
            stroke={rarefactionFieldSvgColor(c.branch)} style={{strokeWidth:1}} vectorEffect="non-scaling-stroke"/>)}
        </g>
        <g opacity=".55">
          {fieldCoincidences.map((q,i)=>
            <circle key={`E:${i}`} cx={sx(q,view)} cy={sy(q,view)} r="2.3" className="stateCoincidence"/>)}
        </g>
      </g>}
      {viscousPortrait&&!sphere&&<ViscousField portrait={viscousPortrait} view={layerView}/>}
      <g clipPath="url(#sharedLociClip)" aria-label="Projeções das curvas da variedade"><defs><clipPath id="sharedLociClip">{radial?<circle cx={diskCentre[0]} cy={diskCentre[1]} r={diskRadius}/>:<rect x={P} y={P} width={W-2*P} height={H-2*P}/>}</clipPath></defs>{visibleLoci.flatMap(item=>(item.id==='J'?projectedInflection:item.projected[stateProjection]).map((path,i)=><path key={`${item.id}:${stateProjection}:${i}`} d={pathData(path,view,item.id==='J'||item.id==='E'?6:2)} stroke={item.color} {...scientificCurveStyle(scientificLocusKind(item.id),'2d')} strokeLinecap="round" strokeLinejoin="round" fill="none" pointerEvents="none" aria-label={`${item.label} projetada por pi ${stateProjection}`}/>))}</g>

      {showGeneratorProjection&&<g clipPath="url(#sharedLociClip)" aria-label={'Projeção dos arcos geradores da '+activeProfile.pattern} pointerEvents="none">
        {generatorProjections.map(({family,fan,generator,inflection})=>{
          const fast=family==='fast'
          const color=waveFamilyColors[family]
          const inflectionTex='\\pi_'+(stateProjection==='minus'?'-':'+')+'('+(fast?'(J_f)^\\dagger':'J_s')+')'
          return <g key={family}>
            <path d={pathData(fan,view)} fill="none" stroke={color} strokeWidth="1.5" opacity=".48"
              aria-label={fast?'Projeção da rarefação rápida refletida':'Projeção da rarefação de P K até J s'}/>
            <path d={pathData(generator,view)} fill="none" stroke={color}
              {...scientificCurveStyle('composite')} opacity=".48"
              aria-label={fast?'Projeção da composta rápida refletida':'Projeção da composta de J s até P M s'}/>
            <circle cx={sx(inflection,view)} cy={sy(inflection,view)} r="3.3" fill={color} opacity=".72"/>
            <StateMathAnnotation x={sx(inflection,view)+8} y={sy(inflection,view)-8} tex={inflectionTex}/>
          </g>
        })}
      </g>}
      {waveCurveBranches.length>0&&<g data-plot-keep="" clipPath="url(#sharedLociClip)" aria-label="Curvas de onda" pointerEvents="none">
        {waveCurveBranches.map(c=><path key={c.key} d={pathData(c.points,view)} fill="none" stroke={waveFamilyColors[c.family]}
          {...scientificCurveStyle(c.type)} strokeWidth={2.2} data-wave-curve={c.side} data-wave-branch={c.kind}
          aria-label={(c.side==='left'?'Curva de onda lenta progressiva':'Curva de onda rápida retrógrada')+' · '+waveBranchLabels[c.kind]}/>)}
      </g>}
      {<g clipPath="url(#sharedLociClip)" aria-label="Ramos de choque independentes nos estados" pointerEvents="none">
        {visibleStateShocks.map(c=><path key={c.key} d={pathData(c.points,view)} fill="none" stroke={waveFamilyColors[c.side==='left'?'slow':'fast']} {...scientificCurveStyle('shock')} aria-label={c.side==='left'?'Ramo de choque lento de U L':'Ramo de choque rápido para U R'}><title>{`${c.side==='left'?'S₁(U_L)':'S₂ retrospectiva(U_R)'} · RH e Lax de extremos numericamente compatíveis; entropia não certificada.`}</title></path>)}
        {shockCurves.filter(c=>c.side==='left'?showLeftStateShock:showRightStateShock).map(c=>{
          const [u,v]=c.termination.lastVerified
          return <rect className="statePointMarker" key={`stop-${c.id}`} x={sx({u,v},view)-4} y={sy({u,v},view)-4} width="8" height="8" fill="#0b1016" stroke={waveFamilyColors[c.side==='left'?'slow':'fast']} strokeWidth="1.8" aria-label="Término do arco de choque"><title>{`${shockStopLabel(c.termination.reason)} · (${u.toPrecision(6)}, ${v.toPrecision(6)}); evidência numérica.`}</title></rect>
        })}
      </g>}
      {showTransitional&&transitionalList.length>0&&<g clipPath="url(#sharedLociClip)" aria-label="Choques transicionais" pointerEvents="none">
        {transitionalList.map((q,i)=>{
          const end=q.side==='left'?q.to:q.from
          return <g key={'transitional-'+i}>
            <path d={pathData(q.path.map(([u,v])=>({u,v})),view)} fill="none" stroke={waveFamilyColors.transitional} {...scientificCurveStyle('shock')}/>
            <rect x={sx({u:end[0],v:end[1]},view)-4.5} y={sy({u:end[0],v:end[1]},view)-4.5} width="9" height="9"
              transform={`rotate(45 ${sx({u:end[0],v:end[1]},view)} ${sy({u:end[0],v:end[1]},view)})`} fill="#c77dff" stroke="#10151d">
              <title>{`Choque transicional ${q.side==='left'?'saindo de U_L':'chegando em U_R'} · σ = ${q.speed.toPrecision(6)} · órbita viscosa sela–sela (B = I), evidência numérica`}</title></rect>
          </g>
        })}
      </g>}
      {visibleRarefactionLayers.filter(layer=>!layer.point).map(layer=>layer.data.map((points,index)=>
        <path key={`${layer.id}:${index}`} d={pathData(points,view)} fill="none" stroke={layer.color}
          strokeWidth="1.8" strokeDasharray={layer.id.startsWith('infinity')?scientificCurveStyle('reference').strokeDasharray:'none'} pointerEvents="none"/>
      ))}
      {visibleRarefactionLayers.filter(layer=>layer.point).map(layer=>layer.data.map((q,index)=>
        <circle key={`${layer.id}:${index}`} cx={sx(q,view)} cy={sy(q,view)} r="4.5" fill={layer.color} stroke="#10151d">
          <title>{layer.label} · {index+1}</title>
        </circle>
      ))}
      {figureReference&&<g className="figure3aAnalytic" clipPath="url(#sharedLociClip)" pointerEvents="none" aria-label="Referência analítica da Hugoniot">
        {figureReference.circle.length>0&&<path d={pathData(figureReference.circle,view)} aria-label="Círculo analítico"/>}
        <path d={pathData(figureReference.axis,view)} aria-label="Eixo analítico"/>
      </g>}
      {!radial&&figureVisible&&!showClassifiedHugoniot&&showLeftRiemannHugoniot&&<g clipPath="url(#sharedLociClip)" pointerEvents="none">
        {exceptionalHugoniot.map(({id,points})=><path key={id} data-riemann-side="left"
          d={pathData(points,view)} fill="none" stroke="#ff9f0a" {...scientificCurveStyle(hugoniotKind)}
          aria-label="Componente axial da Hugoniot calculada"/>)}
      </g>}
      {sectorVisible&&<g clipPath="url(#sharedLociClip)" className="figure3SectorGeometry" pointerEvents="none"
        aria-label="Trajetória do estado esquerdo e Hugoniot por tipo de choque">
        <path className="sectorBoundary" d={pathData([{u:0,v:0},{u:3,v:-3*Math.sqrt(3)}],view)}
          aria-label="Fronteira dos setores"/>
        <path className="sectorTrajectory" d={pathData(sectorGuide(),view)} aria-label="Percurso de U_L"/>
        <circle cx={sx({u:sectorState(50)[0],v:sectorState(50)[1]},view)}
          cy={sy({u:sectorState(50)[0],v:sectorState(50)[1]},view)} r="4" className="sectorBoundaryPoint"
          aria-label="Estado de referência na fronteira"/>
      </g>}
      {showClassifiedHugoniot&&<g clipPath="url(#sharedLociClip)" className="figure3SectorGeometry" pointerEvents="none"
        aria-label="Hugoniot calculada por tipo de choque">
        {visibleClassifiedArcs.map(({id,key,points})=><path key={id} data-shock-type={key}
          data-riemann-side="left" className="sectorShockArc" d={pathData(points,view)}/>)}
      </g>}
      {!showClassifiedHugoniot&&visibleRegularHugoniot.map(c=><path data-riemann-side={stateProjection==='plus'?'left':'right'} key={`riemann:${stateProjection}:${c.id}:${c.clipId}`} d={pathData(c.points,view)} fill="none" stroke={stateProjection==='plus'?'#ff9f0a':'#30d158'} {...scientificCurveStyle(hugoniotKind)} pointerEvents="none"/>)}
      {figure7Active&&<g clipPath="url(#sharedLociClip)" pointerEvents="none" aria-label="Curvas de referência da Figura 7">
        {figure7Reference.map(({id,label,points})=><path key={id} aria-label={label} d={pathData(points,view)}
          fill="none" stroke={id==='triple'?'#a371d2':'var(--gwml-text-secondary)'} opacity=".57"
          {...scientificCurveStyle('reference')}/>)}
      </g>}
      {waveStudyVisible&&<IsaacsonWaveCurves data={waveStudy} segments={visibleWaveSegments}
        path={points=>pathData(points,view)} point={q=>({x:sx(q,view),y:sy(q,view)})}/>}
      {compositeVisible&&<IsaacsonFigure5 study={articleComposite}
        path={points=>pathData(points,view)} point={q=>({x:sx(q,view),y:sy(q,view)})}/>}
      {/* Marcadores científicos são desenhados na camada superior, após todas as curvas. */}
      {selectedRarefactions.map((branch,i)=>isStateRarefactionVisible(branch.side)&&branch.points.length>1?<path key={`state-rare:${i}`} aria-label={branch.side==='left'?'Arco de rarefação lenta de U L':'Arco de rarefação rápida retrospectiva de U R'} d={pathData(branch.points.map(([u,v])=>({u,v})),view)} fill="none" stroke={waveFamilyColors[branch.family]} {...scientificCurveStyle('rarefaction')} opacity="0.85" pointerEvents="none"/>:null)}
      {graphLabels.map(({key,x,y,width,height,color,name,tex,backdrop})=>
        <foreignObject key={key} x={x} y={y} width={width} height={height} pointerEvents="none" aria-label={name} style={{overflow:'visible'}}>
          <div className="statePlotCurveLabel" style={{color,fontSize:13,lineHeight:'20px',textAlign:'center',textShadow:'0 0 3px var(--gwml-bg-panel), 0 0 3px var(--gwml-bg-panel)'}}>
            <span style={backdrop?{background:'var(--gwml-bg-panel)',color:'var(--gwml-text-primary)',padding:'1px 3px'}:undefined}><MathLabel>{tex}</MathLabel></span>
          </div>
        </foreignObject>
      )}
      <defs><clipPath id="riemannActiveClip"><rect x={P} y={P} width={W-2*P} height={H-2*P}/></clipPath></defs>
      {activeProfile&&showChain&&<g pointerEvents="none" aria-label="Cadeia candidata selecionada" clipPath="url(#riemannActiveClip)">
        {chainGeometry.segments.map((segment,i)=>{
          const points=segment.type==='shock'?segment.arc.points:segment.path??segment.states??[segment.from,segment.to]
          const color=chainSegmentColor(segment)
          const waveStyle=scientificCurveStyle(segment.type)
          const highlighted=Array.isArray(focusedChainSegment)
            ?focusedChainSegment.includes(i):focusedChainSegment===i
          const arrowTransform=points&&chainArrowTransform(points,view,arrowObstacles)
          return <g key={i} data-chain-segment={i}
            data-composite-family={segmentKinds[i]?.startsWith('composite')?segment.family:undefined}
            className={highlighted?'stateChainSegmentActive':undefined}
            opacity={focusedChainSegment===null||highlighted?1:0.3}>
            {points?.length>1?<><path d={pathData(points.map(([u,v])=>({u,v})),view)} fill="none" stroke={color} {...waveStyle} strokeWidth={3}
              aria-label={segment.type==='shock'?'Arco de choque da cadeia':segment.type==='contact'?'Curva de contato selecionada':activeProfile.kind==='composite-chain'?'Trecho de rarefação do bloco composto':'Trecho de rarefação selecionado'}>
              <title>{segment.type==='shock'?`Onda ${i+1} · arco de Hugoniot até o salto · velocidade do salto σ${i+1} = ${segment.speed}`:
                `Onda ${i+1} · ${segment.type} · ${segment.family} · ${segment.type==='rarefaction'?segment.speeds[0]+' → '+segment.speeds.at(-1):segment.speed}`}</title>
            </path>{arrowTransform&&<path d="M 3 0 L -4 -3 L -4 3 Z" transform={arrowTransform} fill={color} aria-hidden="true"/>}{animateCandidateFlow&&segment.type!=='contact'&&<path className="candidateFlowMarch" d={pathData(points.map(([u,v])=>({u,v})),view)} fill="none" stroke="#fff3c4" strokeWidth="1.5" strokeDasharray="7 11" style={{animationDuration:candidateFlowDuration}}/>}</>:
              <g aria-label="Arco de choque inconclusivo">{[segment.from,segment.to].map(([u,v],j)=><circle key={j} cx={sx({u,v},view)} cy={sy({u,v},view)} r="8" fill="none" stroke={color} strokeDasharray="2 3"><title>Continuação inconclusiva; extremo do salto, sem arco presumido.</title></circle>)}</g>}
          </g>
        })}
        {chainGeometry.junctions.map(([u,v],i)=>isChainJunctionVisible(i)&&<g key={i} data-chain-junction={i+1}><circle cx={sx({u,v},view)} cy={sy({u,v},view)} r="5" fill="#ffd60a" stroke="#111" aria-label="Junção sônica da cadeia"/>{junctionLabels[i]&&<StateMathAnnotation {...junctionLabels[i]} tex={sonicJunctionLabel(i,chainGeometry.junctions.length)}/>}</g>)}
        {pointVisibility.middle&&middleStates.map(([u,v],i)=><g key={'middle-'+i}><circle cx={sx({u,v},view)} cy={sy({u,v},view)} r="6" fill="var(--gwml-bg-app)" stroke="#bf5af2" strokeWidth="2"/>{middleLabels[i]&&<StateMathAnnotation {...middleLabels[i]} tex={middleTex(i)}/>}</g>)}
      </g>}
      {viscousPortrait&&!sphere&&<ViscousPortrait portrait={viscousPortrait} view={view}/>}
      {activeProfile&&!sweepFrame&&(plotIsolated?waveGroupMode:showWaveGroup)&&<g data-plot-keep="" pointerEvents="none" aria-label="Grupo de ondas da solução selecionada" clipPath="url(#riemannActiveClip)">
        {waveGroup.fans.map(fan=><path key={'fan-'+fan.index} d={pathData(fan.points.map(([u,v])=>({u,v})),view)} fill="none"
          stroke={WAVE_GROUP_COLOR} strokeWidth="3.2" strokeLinecap="round" aria-label="Trecho de rarefação atingido pela solução"/>)}
        {waveGroup.states.map(({state:[u,v]},i)=><circle key={'state-'+i} cx={sx({u,v},view)} cy={sy({u,v},view)} r="4.5"
          fill={WAVE_GROUP_COLOR} stroke="#111" strokeWidth="1" aria-label="Estado constante atingido pela solução"/>)}
        {/* Isolated modes hide the chain, so the group carries the labels. */}
        {(plotIsolated||!showChain)&&middleStates.map((U,i)=>middleLabels[i]&&<StateMathAnnotation key={'group-middle-'+i} {...middleLabels[i]} tex={middleTex(i)}/>)}
        {(plotIsolated||!showChain)&&chainGeometry.junctions.map((U,i)=>junctionLabels[i]&&<StateMathAnnotation key={'group-junction-'+i} {...junctionLabels[i]} tex={sonicJunctionLabel(i,chainGeometry.junctions.length)}/>)}
      </g>}
      {rarefactionDecrease&&<g clipPath="url(#riemannActiveClip)"><RarefactionDecreaseMarks diagnostic={rarefactionDecrease}
        project={([u,v])=>[sx({u,v},view),sy({u,v},view)]}/></g>}

      {selectedCurvePoint&&<circle cx={selectedCurvePoint.x} cy={selectedCurvePoint.y} r="4.5" fill="#fff" stroke="#111820" strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{cursor:inspectCurves?'grab':undefined}} pointerEvents={inspectCurves?'all':'none'} aria-label="Ponto selecionado no traçado da curva"/>}
      <g>{plottedCurvePoints.map(({key,point,color,tex,members},i)=>{
        const x=sx(point,view),y=sy(point,view)
        const inspect=()=>inspectCurvePoint(key)
        const name=[...new Set(members.map(({inspectionLabel})=>inspectionLabel))].join(' · ')
        const r=STATE_MARKER_SIZE_2D.intersection
        return <g key={key} className="stateCurveIntersection" data-curve-intersection={members.map(({id})=>id).join(' ')} aria-label={name} role={inspectCurves?'button':'img'} tabIndex={inspectCurves?0:undefined}
          pointerEvents="all" style={{'--point-color':color,cursor:inspectCurves?'pointer':undefined}}
          onPointerDown={inspectCurves?event=>{if(event.button===0){event.stopPropagation();inspect()}}:undefined}
          onKeyDown={inspectCurves?event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();inspect()}}:undefined}>
          <title>{`${name} · (${point.u.toPrecision(6)}, ${point.v.toPrecision(6)})`}</title>
          <circle cx={x} cy={y} r="8" fill="transparent"/>
          <rect x={x-r} y={y-r} width={2*r} height={2*r} fill={activeCurvePoint?.key===key?'#fff':color} stroke="var(--gwml-chart-background)" strokeWidth="1"/>
          <StateMathAnnotation {...curvePointLabels[i]} tex={tex}/>
        </g>
      })}</g>
      {selectedProjectedCurve&&<path d={pathData(selectedProjectedCurve.points,view)} fill="none" style={{stroke:'var(--gwml-text-primary)'}} strokeWidth={scientificCurveStyle('selected').strokeWidth} strokeDasharray={selectedProjectedCurve.dash??scientificCurveStyle(selectedProjectedCurve.curveKind??'locus').strokeDasharray} strokeLinecap="round" opacity="0.95" pointerEvents="none" className="stateInspectedCurve" aria-label="Curva projetada selecionada"/>}
      {requestedProjectionVisible&&<g pointerEvents="none" role="img" aria-label={stateProjection==='minus'?'Projeção π menos do ponto 3D selecionado':'Projeção π mais do ponto 3D selecionado'}><circle cx={sx(requestedProjectionPoint,view)} cy={sy(requestedProjectionPoint,view)} r="14" fill="none" stroke="#64d2ff" strokeWidth="3"/><circle cx={sx(requestedProjectionPoint,view)} cy={sy(requestedProjectionPoint,view)} r="4" fill="#ffffff" stroke="#64d2ff" strokeWidth="1.5"/><StateMathAnnotation {...projectionLabel} tex={stateProjection==='minus'?String.raw`\pi_-(P)`:String.raw`\pi_+(P)`}/></g>}
      {showAxes&&<g data-plot-keep="">{radial?disk.k===1&&<><StateMathAnnotation x={diskCentre[0]+diskRadius+12} y={diskCentre[1]+4} tex={String.raw`\hat u`}/>
        <StateMathAnnotation x={diskCentre[0]+7} y={diskCentre[1]-diskRadius-9} tex={String.raw`\hat v`}/></>:
        <><StateMathAnnotation x={W-P} y={H-P-26} textAnchor="end" tex="u"/><StateMathAnnotation x={P+8} y={P+17} tex="v"/></>}</g>}      {boxZoomRect&&<rect data-plot-keep=""x={boxZoomRect.x} y={boxZoomRect.y} width={boxZoomRect.width} height={boxZoomRect.height} fill="#64d2ff" fillOpacity="0.13" stroke="#64d2ff" strokeWidth="1.5" strokeDasharray="6 4" pointerEvents="none"/>}
      {/* Camada superior: marcadores sempre acima das curvas, sem alterar os cálculos. */}
      <g data-scientific-marker-layer="true">
      {showProjectedSonicPoints&&(()=>{
        const side=stateProjection==='plus'?'left':'right'
        const projection=side==='left'?'+':'-'
        return projectedSonicRoots[side].map(({q,state:point,sonicSide})=>{
          const [u,v]=point
          if(!radial&&(u<view.uMin||u>view.uMax||v<view.vMin||v>view.vMax))return null
          const originalSonicSide=side==='left'?sonicSide:sonicSide==='plus'?'minus':'plus'
          const tex='\\pi_'+projection+'('+sonicIntersectionTex(q,originalSonicSide,side==='left'?'forward':'backward')+')'
          const event=refinedContactAt(side,point)
          const inspect=()=>inspectSonicContact({event,point,side,tex})
          return <g key={q.id} aria-label={tex} role={inspectCurves&&event?'button':'img'}
            tabIndex={inspectCurves&&event?0:undefined}
            onPointerDown={inspectCurves&&event&&!placement?pointer=>{if(pointer.button===0){pointer.stopPropagation();inspect()}}:undefined}
            onKeyDown={inspectCurves&&event?key=>{if(key.key==='Enter'||key.key===' '){key.preventDefault();inspect()}}:undefined}>
            <ScientificPointMarker x={sx({u,v},view)} y={sy({u,v},view)} referenceState={side}
              pointType="sonicContact" verificationStatus="refined" color={sonicSideColors[originalSonicSide]} title={tex}/>
            <StateMathAnnotation {...reserveLabel(point,2,side==='right'?92:65)} tex={tex}/>
          </g>
        })
      })()}

      {(stateProjection==='plus'?showLeftRiemannHugoniot:showRightRiemannHugoniot)&&
        (stateProjection==='plus'?finiteContacts.left:finiteContacts.right).filter(event=>event.kind!=='constant-contact-continuum').map((event,i)=>{
          const refined=event.refinement?.status==='converged'
          const point=refined?event.refinement.point:event.point
          const side=stateProjection==='plus'?'left':'right'
          if(refined&&projectedSonicRoots[side].some(root=>
            Math.hypot(root.state[0]-point[0],root.state[1]-point[1])<=1e-6*(1+Math.hypot(...point))))return null
          const inspectContact=()=>{
            setSelectedCurvePointId(null)
            setInspectedSonicContact({event,point,side})
            setActivity('inspection')
            setActivityPanelOpen(true)
          }
          return <g key={`finite-sonic:${stateProjection}:${i}`}
            role={inspectCurves?'button':undefined} tabIndex={inspectCurves?0:undefined}
            aria-label={inspectCurves?'Contato sônico candidato':undefined}
            onPointerDown={inspectCurves&&!placement?event=>{if(event.button===0){event.stopPropagation();inspectContact()}}:undefined}
            onKeyDown={inspectCurves?event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();inspectContact()}}:undefined}>
            <ScientificPointMarker x={sx({u:point[0],v:point[1]},view)} y={sy({u:point[0],v:point[1]},view)} referenceState={stateProjection==='plus'?'left':'right'} pointType="sonicContact" verificationStatus={event.refinement?.status==='converged'?'refined':'unresolved'} title={`Contato sônico finito candidato · ${event.sonicSide==='plus'?'S⁺':'S⁻'} · ${event.family} · ${event.kind} · (${point[0].toFixed(5)}, ${point[1].toFixed(5)}) · refinamento: ${event.refinement?.status??'indefinido'} · não certifica admissibilidade`}/>
          </g>
        })}
      {sonicConnections.filter(q=>['ordered-geometric-candidate','weak-lax-candidate'].includes(q.status)&&(stateProjection==='plus'?q.contactSide==='left'&&showLeftRiemannHugoniot:q.contactSide==='right'&&showRightRiemannHugoniot)).map((q,i)=><ScientificPointMarker key={`sonic-connection:${i}`} x={sx({u:q.point[0],v:q.point[1]},view)} y={sy({u:q.point[0],v:q.point[1]},view)} referenceState={q.contactSide} pointType="sonicConnection" title={`${q.kind} · ${q.family} · (${q.point[0].toFixed(5)}, ${q.point[1].toFixed(5)}) · distância RK4=${q.distance.toExponential(2)} · admissibilidade não certificada`}/>)}
      {showRarefactionEvents&&selectedRarefactions.flatMap((branch,i)=>isStateRarefactionVisible(branch.side)?branch.events.map((event,j)=><ScientificPointMarker key={`gn:${i}:${j}`} x={sx({u:event.point[0],v:event.point[1]},view)} y={sy({u:event.point[0],v:event.point[1]},view)} referenceState={branch.side} pointType="rarefactionEvent" title={`Possível perda de não linearidade genuína · ${branch.side==='left'?'U_L':'U_R'} · ${branch.family} · ${event.kind} · (${event.point[0].toFixed(5)}, ${event.point[1].toFixed(5)}) · diagnóstico infinitesimal, não certifica contato sônico finito`}/>):[])}
      {pointVisibility.middle&&showLeftRiemannHugoniot&&showRightRiemannHugoniot&&shockCandidates.map((q,i)=>{const m={u:q.middle[0],v:q.middle[1]};return (radial||m.u>=view.uMin&&m.u<=view.uMax&&m.v>=view.vMin&&m.v<=view.vMax)?<g key={`middle:${i}`} pointerEvents="none"><circle cx={sx(m,view)} cy={sy(m,view)} r={STATE_MARKER_SIZE_2D.intersection} fill="var(--gwml-bg-app)" stroke="#bf5af2" strokeWidth="1.7"/><circle cx={sx(m,view)} cy={sy(m,view)} r="1.35" fill="#bf5af2"/><StateMathAnnotation x={sx(m,view)+9} y={sy(m,view)+15} tex={`U_{M_{${i+1}}}`}/></g>:null})}
      {/* Imagem degenerada da fibra: π₋(H^forw(U_L))={U_L}; π₊(H^back(U_R))={U_R}. Independente da visibilidade dos estados. */}
      {((stateProjection==='minus'&&showLeftRiemannHugoniot&&!pointVisibility.left)||(stateProjection==='plus'&&showRightRiemannHugoniot&&!pointVisibility.right))&&(()=>{const side=stateProjection==='minus'?'left':'right';const coords=riemannStates?.[side];if(!coords)return null;const q={u:coords[0],v:coords[1]};return <g pointerEvents="none" aria-label={`Projeção pontual da fibra de ${side==='left'?'U L':'U R'}`}><ScientificStateMarker side={side} x={sx(q,view)} y={sy(q,view)} radius={STATE_MARKER_SIZE_2D.normal} fill={side==='left'?'#ff9f0a':'#30d158'}/><StateMathAnnotation {...endpointLabels[side]??labelPosition(q,side==='left'?3:2)} tex={side==='left'?String.raw`U_L`:String.raw`U_R`}/></g>})()}
      {riemannStates&&['left','right'].filter(side=>pointVisibility[side]).map(side=>{const state=riemannStates[side];if(!state)return null;const q={u:state[0],v:state[1]};return (radial||q.u>=view.uMin&&q.u<=view.uMax&&q.v>=view.vMin&&q.v<=view.vMax)?<g data-plot-keep="" key={side} data-state-marker={side} role="group" opacity={hoveredState===side?1:0.92} aria-label={side==='left'?'Estado inicial U L':'Estado inicial U R'}><ScientificStateMarker side={side} x={sx(q,view)} y={sy(q,view)} radius={hoveredState===side?STATE_MARKER_SIZE_2D.hovered:STATE_MARKER_SIZE_2D.normal} fill={side==='left'?'#ff9f0a':'#30d158'}/><StateMathAnnotation {...endpointLabels[side]??labelPosition(q,side==='left'?3:2)} tex={side==='left'?String.raw`U_L`:String.raw`U_R`}/></g>:null})}
      {waveCurveCrossings.length>0&&<g data-plot-keep="" pointerEvents="none" aria-label="Interseções das curvas de onda">
        {waveCurveCrossings.map(({point:[u,v],left,right},i)=>(radial||u>=view.uMin&&u<=view.uMax&&v>=view.vMin&&v<=view.vMax)&&<g key={'crossing-'+i} data-wave-crossing={left.kind+'×'+right.kind}>
          <circle cx={sx({u,v},view)} cy={sy({u,v},view)} r="7" fill="none" style={{stroke:'var(--gwml-text-primary)'}} strokeWidth="1.8" vectorEffect="non-scaling-stroke"/>
          <path d={`M${sx({u,v},view)-4} ${sy({u,v},view)}h8M${sx({u,v},view)} ${sy({u,v},view)-4}v8`} style={{stroke:'var(--gwml-text-primary)'}} strokeWidth="1.2"/>
          <title>{`U_M = W_s(U_L) ∩ W_f^back(U_R) · ${waveBranchLabels[left.kind]} × ${waveBranchLabels[right.kind]} · (${u.toPrecision(6)}, ${v.toPrecision(6)})`}</title>
          {/* The selected solution labels its own U_M; label the crossing only without it. */}
          {!(activeProfile&&(plotIsolated?waveGroupMode:showChain||showWaveGroup))&&<StateMathAnnotation x={sx({u,v},view)+10} y={sy({u,v},view)+20} tex={waveCurveCrossings.length>1?`U_{M,${i+1}}`:'U_M'}/>}
        </g>)}
      </g>}
      {/* The sweep is drawn above every marker, so its point stays visible on U_L, U_R and U_M. */}
      {activeProfile&&sweepFrame&&!(plotIsolated&&!waveGroupMode)&&<g data-plot-keep="" data-wave-group-sweep-layer="" pointerEvents="none" aria-label="Desenho incremental do grupo de ondas" clipPath="url(#riemannActiveClip)">
        {sweepFrame.fans.map(fan=>fan.points.length>1&&<path key={'sweep-fan-'+fan.index} d={pathData(fan.points.map(([u,v])=>({u,v})),view)} fill="none"
          stroke={WAVE_GROUP_COLOR} strokeWidth="3.2" strokeLinecap="round"/>)}
        {sweepFrame.states.map(([u,v],i)=><circle key={'sweep-state-'+i} cx={sx({u,v},view)} cy={sy({u,v},view)} r="4.5"
          fill={WAVE_GROUP_COLOR} stroke="#111" strokeWidth="1"/>)}
        {!sweepFrame.complete&&<circle cx={sx({u:sweepFrame.marker[0],v:sweepFrame.marker[1]},view)} cy={sy({u:sweepFrame.marker[0],v:sweepFrame.marker[1]},view)}
          r="7" fill={WAVE_GROUP_COLOR} stroke="#fff" strokeWidth="2" aria-label="Ponto que percorre o grupo de ondas"/>}
      </g>}
      {xiMarker&&<g data-plot-keep="" data-xi-marker={xiMarker.jump?'jump':'state'} className="stateXiMarker" pointerEvents="none"
        aria-label="Estado em ξ do cursor físico" clipPath="url(#riemannActiveClip)">
        {xiMarker.jump?<>
          {[xiMarker.left,xiMarker.right].map(([u,v],i)=><circle key={i} cx={sx({u,v},view)} cy={sy({u,v},view)} r="6.5"/>)}
        </>:<circle cx={sx({u:xiMarker.state[0],v:xiMarker.state[1]},view)} cy={sy({u:xiMarker.state[0],v:xiMarker.state[1]},view)} r="6.5"/>}
      </g>}
      {placement&&cursorPoint&&<g data-plot-keep="" aria-label={`Prévia de ${placement==='left'?'U L':'U R'}`} pointerEvents="none" opacity="0.55"><ScientificStateMarker side={placement} x={sx({u:cursorPoint[0],v:cursorPoint[1]},view)} y={sy({u:cursorPoint[0],v:cursorPoint[1]},view)} radius={STATE_MARKER_SIZE_2D.preview} fill={placement==='left'?'#ff9f0a':'#30d158'} preview/><StateMathAnnotation x={sx({u:cursorPoint[0],v:cursorPoint[1]},view)+13} y={sy({u:cursorPoint[0],v:cursorPoint[1]},view)-13} tex={placement==='left'?String.raw`U_L`:String.raw`U_R`}/></g>}
      </g>
</svg>
      {sphereDrawing&&<Suspense fallback={<div className="stateSphereStage"/>}><StateSphere apiRef={sphereApi} {...sphereDrawing} field={showRarefactionField&&!plotIsolated?sphereField:null} tangentPlane={showTangentPlane} regionsOf={showDiscriminant&&!plotIsolated?p:null} scale={sphereScale}
        {...(spherePortrait&&!plotIsolated?{flow:spherePortrait.flow,equilibria:spherePortrait.equilibria}:{})}
        showAxes={showAxes} lightTheme={lightTheme} placement={placement} inspecting={inspectCurves} inspected={selectedCurvePoint?.state} onInspect={inspectOnSphere} onSlide={slideOnSphere} onHover={updateCursorReadout}
        onMoveState={onChangeRiemannState} previewHugoniot={previewHugoniot}
        onPlace={coords=>{onChangeRiemannState?.(placement,coords);setPlacement(null);setCursorPoint(null)}}/></Suspense>}
      <ScientificLegend environment="2d" waves={legendArcs} items={[
        ...(drawnMap&&!plotIsolated?solutionMapLegend(drawnMap):[]),
        ...locusOrder.flatMap(id=>locusLabelLayers.filter(layer=>layer.id===id&&layer.data.length>0))
          .map(({id,tex,color,name})=>({id,tex,color,description:name,shape:'line'})),
        {id:'left',tex:String.raw`U_L`,color:'#ff9f0a',visible:Boolean(riemannStates.left&&(pointVisibility.left||stateProjection==='minus'&&showLeftRiemannHugoniot))},
        {id:'right',tex:String.raw`U_R`,color:'#30d158',shape:'diamond',visible:Boolean(riemannStates.right&&(pointVisibility.right||stateProjection==='plus'&&showRightRiemannHugoniot))},
        {id:'middle',tex:String.raw`${middleStates.length>1?'U_{M_i}':'U_M'}`,color:'#bf5af2',shape:'ring',visible:middleStates.length>0&&pointVisibility.middle},
        ...(figureReference?[{id:'figure3a-reference',tex:axisFigure==='f'?'v=0':axisFigure==='e'?'(u-1)^2+v^2=4,\\ v=0':'(u+1)^2+v^2=4,\\ v=0',color:'var(--figure3a-reference)',kind:'reference'}]:[]),
        ...(figureVisible&&axisFigure==='f'&&visibleClassifiedArcs.length?[{
          id:'origin-hugoniot',tex:String.raw`\mathcal H^{\mathrm{forw}}(U_L)`,
          color:'var(--gwml-text-secondary)',kind:'locus',description:'Sem hiperbolicidade estrita',
        }]:[]),
        ...(sectorVisible?[
          {id:'sector-boundary',tex:'\\lambda_1=0',color:'var(--gwml-text-secondary)',kind:'reference',description:'Fronteira dos setores'},
          {id:'sector-trajectory',tex:'u=1-v^2/4',color:'var(--gwml-accent)',kind:'reference',description:'Percurso de U_L'},
        ]:[]),
        {id:'hugoniot',tex:stateProjection==='plus'?String.raw`\mathcal H^{\mathrm{forw}}(U_L)`:String.raw`\mathcal H^{\mathrm{back}}(U_R)`,color:stateProjection==='plus'?'#ff9f0a':'#30d158',kind:hugoniotKind,visible:!showClassifiedHugoniot&&(visibleRegularHugoniot.length>0||figureVisible&&showLeftRiemannHugoniot&&exceptionalHugoniot.length>0)},
        ...['slow','fast'].map(branch=>({id:`integral-${branch}`,tex:branch==='slow'?'R_s':'R_f',
          color:rarefactionFieldSvgColor(branch),kind:'rarefaction',
          visible:showRarefactionField&&visibleCurves.some(curve=>curve.branch===branch)})),
        {id:'slow-fans',tex:'R_s(U_L)',color:waveFamilyColors.slow,shape:'line',visible:showLeftStateRarefaction&&selectedRarefactions.some(b=>b.side==='left')},
        {id:'fast-fans',tex:'R_f^{\\mathrm{back}}(U_R)',color:waveFamilyColors.fast,shape:'line',visible:showRightStateRarefaction&&selectedRarefactions.some(b=>b.side==='right')},
        {id:'slow-shocks',tex:'S_s(U_L)',color:waveFamilyColors.slow,kind:'shock',visible:visibleStateShocks.some(c=>c.side==='left')},
        {id:'fast-shocks',tex:'S_f^{\\mathrm{back}}(U_R)',color:waveFamilyColors.fast,kind:'shock',visible:visibleStateShocks.some(c=>c.side==='right')},
        {id:'wave-curve-slow',tex:String.raw`\mathcal W_s(U_L)`,color:waveFamilyColors.slow,shape:'line',description:'Curva de onda lenta progressiva',visible:waveCurveBranches.some(c=>c.side==='left')},
        {id:'wave-curve-fast',tex:String.raw`\mathcal W_f^{\mathrm{back}}(U_R)`,color:waveFamilyColors.fast,shape:'line',description:'Curva de onda rápida retrógrada',visible:waveCurveBranches.some(c=>c.side==='right')},
        {id:'wave-curve-crossing',tex:String.raw`U_M\in\mathcal W_s\cap\mathcal W_f^{\mathrm{back}}`,color:'var(--gwml-text-primary)',shape:'ring',description:'Interseção das curvas de onda',visible:waveCurveCrossings.length>0},
        {id:'wave-group',tex:String.raw`\overline U(\xi)`,color:WAVE_GROUP_COLOR,shape:'line',description:'Grupo de ondas',visible:Boolean(activeProfile&&(plotIsolated?waveGroupMode:showWaveGroup))},
        ...(viscousPortrait?[
          {id:'viscous-orbit',tex:viscousPortrait.connected?String.raw`U_-\to U_+`:String.raw`U_-\not\to U_+`,color:VISCOUS_ORBIT_COLOR,shape:'line',description:viscousPortrait.connected?'Órbita do perfil viscoso':'Trajetória mais próxima, sem ligação',visible:viscousPortrait.orbit.length>1},
          {id:'viscous-separatrix',tex:String.raw`W^{s},W^{u}`,color:'var(--gwml-text-primary)',shape:'line',description:'Separatrizes das selas',visible:viscousPortrait.separatrices.length>0},
          ...[['cross','Sela'],['ring','Repulsor'],['disc','Atrator'],['diamond','Degenerado']]
            .filter(([shape])=>viscousPortrait.equilibria.some(q=>equilibriumShape(q.type)===shape))
            .map(([shape,label])=>({id:'viscous-'+shape,label,color:VISCOUS_ORBIT_COLOR,shape:shape==='disc'?undefined:shape})),
        ]:[]),
        {id:'chain-contact',tex:'C',color:waveFamilyColors.contact,kind:'contact',visible:showChain&&chainGeometry.segments.some(segment=>segment.type==='contact')},
        ...chainGeometry.junctions.map((_,i)=>({id:`chain-junction-${i}`,tex:sonicJunctionLabel(i,chainGeometry.junctions.length),
          color:'#ffd60a',visible:showChain&&isChainJunctionVisible(i)}))
      ].filter(item=>(!plotIsolated||PLOT_MODE_LEGEND.has(item.id))&&!(sphere&&NOT_ON_SPHERE.has(item.id)))} chain={activeProfile&&showChain&&!plotIsolated?{certified:candidateAssessments[selectedCandidateIndex]?.status==='validated',
        tex:activeProfile.kind==='single-wave'
          ?activeProfile.segments.length===0?'U_L=U_R':`U_L\\xrightarrow{${activeProfile.pattern}_${activeProfile.segments[0].family==='fast'?2:1}}U_R`
          :activeProfile.provenance?.figure7&&chainGeometry.segments.length<2
          ?chainGeometry.segments.length===0?'U_L=U_R':`U_L\\xrightarrow{${activeProfile.pattern}_1}U_R`
          :activeProfile.kind==='transitional-chain'?['U_L',...[...activeProfile.pattern].map((w,i)=>
            `\\xrightarrow{${w==='T'?'T':`${w}_${i+1}`}}${i===activeProfile.pattern.length-1?'U_R':`U_${i+1}`}`)].join('')
          :`U_L\\xrightarrow{${(activeProfile.pattern??'SS')[0]}_1}U_M\\xrightarrow{${(activeProfile.pattern??'SS')[1]}_2}U_R`}:null}/>

    </div>
    {physicalVisible&&<PhysicalColumn stageSelector=".stateGraphStage" width={physicalWidth} onWidthChange={setPhysicalWidth}
      physical={{...physical,profileViscosity:viscousPortrait?viscosity:null}}
      onOpenChains={openChainsPanel} xi={sharedXi} onXiChange={setSharedXi}/>}
</WorkspaceLayout>
  </div>
}

/**
 * Grid of the compactified disk: the lines u = k·step and v = k·step, which
 * the disk bends into half-ellipses, with their values along the axes, kept
 * apart and inside the visible part of the disk.
 */
function StateDiskGrid({view,centre,radius}){
  const grid=useMemo(()=>diskGrid(view.disk),[view.disk])
  const visible=([x,y])=>x>=P&&x<=W-P&&y>=P/2&&y<=H-P/2&&Math.hypot(x-centre[0],y-centre[1])<radius-14
  const labels=axis=>{
    const kept=[]
    for(const value of [...grid.values].sort((a,b)=>Math.abs(a)-Math.abs(b))){
      const q=axis==='u'?{u:value,v:0}:{u:0,v:value},at=[sx(q,view),sy(q,view)]
      if(!visible(at)||Math.hypot(at[0]-centre[0],at[1]-centre[1])<22||kept.some(k=>Math.hypot(k.at[0]-at[0],k.at[1]-at[1])<34))continue
      kept.push({value,at})
    }
    return kept
  }
  return <g className="stateDiskGrid" data-plot-keep="">
    <defs><clipPath id="stateDiskGridClip"><circle cx={centre[0]} cy={centre[1]} r={radius}/></clipPath></defs>
    <g clipPath="url(#stateDiskGridClip)">{grid.lines.map(line=><path key={line.axis+line.value} d={pathData(line.points,view,1)}/>)}</g>
    {labels('u').map(({value,at})=><text key={'u'+value} x={at[0]} y={at[1]+16} textAnchor="middle" className="stateAxisTickLabel">{axisLabel(value)}</text>)}
    {labels('v').map(({value,at})=><text key={'v'+value} x={at[0]+6} y={at[1]+4} className="stateAxisTickLabel">{axisLabel(value)}</text>)}
  </g>
}
