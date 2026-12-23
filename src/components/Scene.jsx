import {useWorkspacePreference} from '../hooks/useWorkspacePreference.js'
import {secondaryBifurcationColors} from '../geometry/state/secondaryBifurcation.js'
import {hysteresisPaths} from '../geometry/sonic/hysteresis.js'
import {characteristicIntersectionNotation,notation,sonicConstructionEnds,sonicConstructionNotation} from '../config/scientificNotation.js'
import {trimShockAtLift} from '../geometry/state/seededNonlocalShock.js'
import {intermediateHugoniotColor,reflectedFastArcColors,slowWaveArcColors,sonicSideColors,waveColors} from '../config/waveColors.js'
import {facesAcrossInfinity,piecesBefore} from '../geometry/state/waveThroughInfinity.js'
import {endsOnSlowSonic,orderedHitsFirst,sonicContinuationHits} from '../geometry/state/nativeRiemannConstruction.js'
import {fastWave,hitOnSceneArcs,nativeMiddleConnections,sampledIntermediateIntersections,twoShockMiddleLift,twoShockFibreArc,middleBackwardArc,slowCompositeForwardArc,trimReflectedLocalShock,trimReflectedNonlocalShock,trimReflectedAfterMiddle,sampleIndexAtZc,nonlocalShockRarefactionHits,trimSlowNonlocalShockAtMiddle,trimSlowWaveCurvesAtMiddle,reflectedFastSonicConnection,slowCompositeSonicConnection} from '../geometry/state/reflectedFastWave.js'
import {intermediateSurface,stateSaturationSurface} from '../geometry/state/intermediateSurface.js'
import {btSaturationSurfaces} from '../geometry/state/btSaturation.js'
import {coincidenceStatePaths} from '../geometry/sonic/btDiskProjection.js'
import {DoubleSide,Vector3} from 'three'
import {waveArcArrow} from '../geometry/state/rarefactionPhaseArrow.js'
import {zoomPositionAroundTarget} from './scene/cameraZoom.js'
import PointScreenAnchors from './PointScreenAnchors.jsx'
import {rightWaveJunctions} from '../geometry/state/rightWaveJunctions.js'
import {rarefactionSingularities,infinityRarefactionSingularities} from '../math/rarefaction/singularities.js'
import {finiteRarefactionSeparatrices} from '../math/rarefaction/finiteSeparatrices.js'
import {infinityRarefactionSeparatrices} from '../math/rarefaction/separatrices.js'
import DraggableInspection,{FloatingCardHeader} from './DraggableInspection.jsx'
import {seededRarefactionCurves} from '../geometry/state/seededRarefactionCurves.js'
import ScientificLegend from './ScientificLegend.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import WorkspaceToolbar,{ToolbarCollapsible} from './WorkspaceToolbar.jsx'
import TablerNavIcon from './TablerNavIcon.jsx'
import ScientificPoint3D,{WAVE_POINT_PIXEL_RADIUS} from './ScientificPoint3D.jsx'
import {exceptionalFiberLimit} from '../math/characteristic/fiberLimits.js'
import {exceptionalDirections} from '../math/characteristic/exceptionalDirections.js'
import {zFromZc as projectiveZ} from '../math/charts/zChart.js'
import {backwardSonicIntersections,sonicIntersectionTex} from '../geometry/state/forwardSonicIntersections.js'
import {waveState} from '../math/manifold/waveState.js'
import {waveChainOverview3D} from '../geometry/state/waveChainOverview3D.js'
import {inspectSonicPoint} from '../math/sonic/pointInspection.js'
import {WAVE_ISOLATION_MODES,waveIsolationProps} from './scene/waveIsolation.js'
import {Canvas, useThree, useFrame} from '@react-three/fiber'
import {OrbitControls} from '@react-three/drei'
import {forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState} from 'react'
import {fibreCharacteristicMarkers,selectedHugoniotCharacteristicMarkers} from '../geometry/state/fibreCharacteristicMarkers.js'
import {decreasingForwardShockArcs,extendSlowShock,forwardArcToNonlocalStart,trimForwardShockAtSonicPoint} from '../geometry/state/fibreGeometry.js'
import {scientificCurveStyle,scientificWaveKind} from '../config/scientificCurveRules.js'
import {DashDotLine,Line} from './scene/shared.jsx'
import DottedLine from './scene/DottedLine.jsx'
import {StateFibres, CharacteristicHugoniotPoints, CompositeFields} from './scene/StateOverlays.jsx'
import {SonicSpecialLoci} from './scene/SpecialLoci.jsx'
import {HopfSurfaces} from './scene/HopfSurfaces.jsx'
import {sonicSurfaceStatus} from '../rendering/sonicWorkerLifecycle.js'
import {SonicSurfaces} from './scene/SonicSurfaces.jsx'
import {SeededRarefactions, RarefactionField, InspectedRarefaction, RarefactionSingularities, ArrowOnCurve, InfinityRarefactionSingularity, CurveArrowVisibility} from './scene/Rarefaction.jsx'
import {CharacteristicSurface, ExceptionalDirectionHandles} from './scene/CharacteristicSurface.jsx'
import {Axes, LiftedSampleMarker, SimilarityXiMarker} from './scene/Annotations.jsx'
import CurveInspectionMarker from './scene/CurveInspectionMarker.jsx'

function inspectionCurveSegments(object,hitIndex) {
  const {instanceStart,instanceEnd,position}=object.geometry.attributes
  const {inspectionPaths,inspectionSegmentPairs}=object.userData
  const inspectionPathIndex=inspectionSegmentPairs?Math.floor(hitIndex/2):object.userData.inspectionPathIndex
  if(inspectionPaths){
    let paths=inspectionPaths
    if(inspectionPaths[inspectionPathIndex]){
      // The contour sampler emits separate segments. Follow connected endpoints.
      const endpointKey=point=>point.map(value=>Math.round(value*1e8)).join(',')
      const byEndpoint=new Map()
      inspectionPaths.forEach((path,index)=>{
        for(const point of [path[0],path.at(-1)]){
          const key=endpointKey(point)
          if(!byEndpoint.has(key))byEndpoint.set(key,[])
          byEndpoint.get(key).push(index)
        }
      })
      const connected=new Set([inspectionPathIndex])
      for(const index of connected){
        const path=inspectionPaths[index]
        for(const point of [path[0],path.at(-1)]){
          for(const next of byEndpoint.get(endpointKey(point)))connected.add(next)
        }
      }
      paths=Array.from(connected,index=>inspectionPaths[index])
    }
    return paths.flatMap(path=>path.slice(1).map((end,i)=>[
      new Vector3().fromArray(path[i]),new Vector3().fromArray(end),
    ]))
  }
  if(instanceStart&&instanceEnd){
    return Array.from({length:instanceStart.count},(_,i)=>[
      new Vector3().fromBufferAttribute(instanceStart,i),
      new Vector3().fromBufferAttribute(instanceEnd,i),
    ])
  }
  if(!object.isLine||!position)return []
  return Array.from({length:Math.max(0,position.count-1)},(_,i)=>[
    new Vector3().fromBufferAttribute(position,i),
    new Vector3().fromBufferAttribute(position,i+1),
  ])
}

function prioritizeInspectionTargets(intersections,{camera,pointer,size}) {
  const points=[],connectionArcs=[],objects=[],surfaces=[]
  for(const hit of intersections){
    if(hit.object.userData.inspectionScreenTolerance){
      const projected=hit.point.clone().project(camera)
      const dx=(projected.x-pointer.x)*size.width/2
      const dy=(projected.y-pointer.y)*size.height/2
      if(Math.hypot(dx,dy)>hit.object.userData.inspectionScreenTolerance)continue
    }
    const targets=hit.object.userData.inspectionPriority?points:
      hit.object.userData.inspectionConnectionArc?connectionArcs:
      hit.object.userData.inspectionSurface?surfaces:objects
    targets.push(hit)
  }
  return [...points,...connectionArcs,...objects,...surfaces]
}

function InspectionCurveTarget({points,onClick,connectionArc=false}){
  if(!onClick)return null
  return <line onClick={onClick} userData={{inspectionScreenTolerance:5,inspectionConnectionArc:connectionArc,inspectionCurve:onClick.inspectionCurve}}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[Float32Array.from(points.flat()),3]}/></bufferGeometry>
    <lineBasicMaterial visible={false}/>
  </line>
}

const densePortraitDpr=.8
const pairedPortraitDpr=.68
const pairedRestDpr=1
const portraitSettleMs=250
const regularSceneDpr=[1,1.5]
function portraitDpr(showMinus,showPlus,geometry){
  if(!showMinus&&!showPlus)return undefined
  return geometry.minus.length&&geometry.plus.length?pairedPortraitDpr:densePortraitDpr
}
const reflectedInspectionNames={
  'local-shock':'Choque rápido refletido (S_f†)',
  rarefaction:'Rarefação rápida refletida',
  composite:'Composta rápida refletida',
  'nonlocal-shock':'Choque rápido não local refletido',
}
const dragDamping=.08
const releaseDamping=.35

const CameraRig=forwardRef(function CameraRig({fixedDpr,fitRequest,axisScale},ref){
  const controls=useRef(),{camera}=useThree()
  const appliedFit=useRef(null)
  const dragging=useRef(false)
  const restoreTimer=useRef(null)
  const paired=fixedDpr===pairedPortraitDpr
  const setDpr=useThree(state=>state.setDpr)
  const currentDpr=useThree(state=>state.viewport.dpr)
  const getState=useThree(state=>state.get)
  const invalidate=useThree(state=>state.invalidate)
  // The scene is drawn on demand: a new fit is applied in the next frame.
  useEffect(()=>{invalidate()},[fitRequest,axisScale,invalidate])
  useEffect(()=>{
    if(fixedDpr!==undefined)return
    const [min,max]=regularSceneDpr
    const initialDpr=Math.max(min,Math.min(max,window.devicePixelRatio||1))
    // Resizing the drawing buffer on each orbit start and settle can stall WebGL.
    // The ordinary scene keeps a stable resolution; portraits manage their own DPR.
    setDpr(initialDpr)
  },[fixedDpr,setDpr])
  const scheduleRestore=useCallback(()=>{
    if(!paired||dragging.current)return
    clearTimeout(restoreTimer.current)
    restoreTimer.current=setTimeout(()=>{
      if(getState().viewport.dpr!==pairedRestDpr)setDpr(pairedRestDpr)
    },portraitSettleMs)
  },[paired,getState,setDpr])
  useEffect(()=>{
    if(currentDpr!==pairedRestDpr)scheduleRestore()
    return ()=>clearTimeout(restoreTimer.current)
  },[currentDpr,scheduleRestore])
  const beginMotion=useCallback(()=>{
    dragging.current=true
    clearTimeout(restoreTimer.current)
    if(paired&&getState().viewport.dpr!==pairedPortraitDpr)setDpr(pairedPortraitDpr)
    if(controls.current)controls.current.dampingFactor=dragDamping
  },[paired,getState,setDpr])
  const endMotion=useCallback(()=>{
    dragging.current=false
    if(controls.current)controls.current.dampingFactor=releaseDamping
    scheduleRestore()
  },[scheduleRestore])
  const setView=(pos,up=[0,1,0])=>{
    camera.position.set(...pos)
    camera.up.set(...up)
    camera.lookAt(0,0,0)
    controls.current?.target.set(0,0,0)
    controls.current?.update()
  }
  const fit=(bounds,scale)=>{
    const camera=getState().camera
    if(!bounds||!controls.current||!camera.isPerspectiveCamera)return
    const factors=[scale.tau,scale.Y,scale.zc]
    const min=new Vector3(...bounds.min.map((value,i)=>value*factors[i]))
    const max=new Vector3(...bounds.max.map((value,i)=>value*factors[i]))
    const center=min.clone().add(max).multiplyScalar(.5)
    const radius=Math.max(.15,min.distanceTo(max)/2)
    const vertical=camera.getEffectiveFOV()*Math.PI/360
    const direction=camera.position.clone().sub(controls.current.target).normalize()
    if(direction.lengthSq()===0)direction.set(1,1,1).normalize()
    const right=new Vector3().crossVectors(camera.up,direction).normalize()
    const up=new Vector3().crossVectors(direction,right)
    const tanVertical=Math.tan(vertical)
    let distance=.35
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
      const offset=new Vector3(x,y,z).sub(center)
      const lateral=Math.abs(offset.dot(right))/(.87*tanVertical*camera.aspect)
      const height=Math.abs(offset.dot(up))/(.77*tanVertical)
      distance=Math.max(distance,offset.dot(direction)+Math.max(lateral,height,.05))
    }
    camera.position.copy(center).addScaledVector(direction,distance)
    camera.far=Math.max(camera.far,distance+2*radius)
    camera.updateProjectionMatrix()
    controls.current.target.copy(center)
    controls.current.update()
  }
  useFrame(()=>{
    if(!fitRequest){
      appliedFit.current=null
      return
    }
    if(!controls.current||!camera.isPerspectiveCamera||!(camera.aspect>0))return
    if(appliedFit.current?.request===fitRequest&&appliedFit.current.scale===axisScale)return
    fit(fitRequest,axisScale)
    appliedFit.current={request:fitRequest,scale:axisScale}
  })
  useImperativeHandle(ref,()=>({front:()=>setView([0,0,5]),side:()=>setView([5,0,0]),back:()=>setView([0,0,-5]),left:()=>setView([-5,0,0]),bottom:()=>setView([0,-5,0],[0,0,1]),top:()=>setView([0.06,5,0.0001]),reset:()=>setView([3,3,3]),focus:(target)=>{if(!Array.isArray(target)||!target.every(Number.isFinite))return;const oldTarget=controls.current?.target;const offset=camera.position.clone().sub(oldTarget||{x:0,y:0,z:0});camera.position.set(target[0]+offset.x,target[1]+offset.y,target[2]+offset.z);controls.current?.target.set(...target);controls.current?.update()},zoom:(factor)=>{const position=zoomPositionAroundTarget(camera.position,controls.current?.target,factor);if(!position)return;camera.position.set(position.x,position.y,position.z);controls.current?.update()}}))
  return <>
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={dragDamping}
      onStart={beginMotion} onEnd={endMotion} onChange={scheduleRestore}/>
  </>
})

function insertIntersectionSamples(arcs,hits,arcKey,sampleKey,positionKey){
  return arcs.map((points,index)=>{
    const matches=hits.filter(hit=>hit.refined&&hit[arcKey]===index)
      .sort((a,b)=>b[sampleKey]-a[sampleKey])
    if(!matches.length)return points
    const result=[...points]
    for(const hit of matches){
      const [tau,Y,zc]=hit[positionKey]
      result.splice(Math.min(Math.floor(hit[sampleKey])+1,points.length-1),0,{tau,Y,zc,preserveSurfaceRow:true})
    }
    return result
  })
}

const ksReflectedShockColor=lightTheme=>lightTheme?'#792d16':reflectedFastArcColors['local-shock']

function WaveLine({kind,points,emphasis,...props}) {
  const type=scientificWaveKind(kind)
  const style=scientificCurveStyle(type,'3d')
  if(emphasis==='auxiliary'){
    style.opacity=type==='composite'?.9:.72
    style.transparent=true
  }
  if(type==='composite')return <DashDotLine points={points} {...style} {...props}/>
  if(style.dashed){
    const length=points.slice(1).reduce((sum,point,i)=>
      sum+(Math.hypot(...point.map((value,j)=>value-points[i][j]))||0),0)
    const minimumDashes=type==='shock'?5:3
    const scale=Math.min(1,2.4*length/(minimumDashes*style.dashSize+(minimumDashes-1)*style.gapSize))
    style.dashSize*=scale
    style.gapSize*=scale
  }
  return <Line points={points} {...style} {...props}/>
}

/** One saturation mesh per branch of a curve in W given as [tau,Y,zc] samples. */
function curveSaturation(paths,p,side,window){
  return (paths??[]).map(path=>stateSaturationSurface(path.flatMap(([tau,Y,zc])=>{
    const q=waveState(tau,Y,projectiveZ(zc),p)
    return q.kind==='regular'?[side==='minus'?q.Um:q.Up]:[]
  }),p,side,{window}))
}

function SceneContent({joinAtMiddle=true,showAxes,chainFitRequest,intersectionPoints,previewWaveStage,lightTheme,showFullSlowComposite,showFullFastComposite,showFullReflectedComposite,showReflectedLeftFibre,showReflectedRightFibre,loadReflectedComposite,secondaryBifurcations,inspectionCurveId,onClearInspection,inspectionPicking,inspectionPoint,showInspectionHugoniotMinus,showInspectionHugoniotPlus,showInspectionRarefaction,onInspectCurve,onSonicStatusChange,middleCandidate,hasSSSlowSegment,ssNativeSlowArcs,ssReflectedNonlocal,reflectedSonicReports,reflectedSonicVisibility,reflectedWaveJunctions,ssLocalShockArcs,forwardNonlocalLead,showForwardNonlocalLead,ksConnection,ksArcVisibility,ksCompositeEndTex,ksCompositeEndAtNonlocal,checkIntermediateAvailability,onTrimmedWaveNotation,compositeSeparatrices,compositeEquilibria,compositeFolds,compositeEvents,showKMinusArrows,showInfinityMarkers,showFastMinus,showFastPlus,visibleFastArcs,showKsDs,showFastDs,showReflectedDs,showRarefactionJoin,showCompositeForwardArc,showMiddlePoint,showSlowMiddlePoint,showMiddleFibre,hiddenReflectedArcs,showReflectedMinus,showReflectedPlus,showReflectedFastWave,showIntermediateSurface,showForwardShockArc,slowConstruction,slowRarefactionCoincidence,seededCurves=[],rightJunctionsData,sharedLoci=[],tauMin,tauMax,YMin,YMax,p,point,setPoint,cameraRef,compositeGeometry,riemannStates,onChangeRiemannState,showFastInflectionJunction,showReflectedInflectionJunction,showBackwardMinusJunction,showInflectionJunction,forwardPlusReport,forwardPlusPointVisibility,sonicConstructionSeed,sonicConstructionGeometry,sonicConstructionVisibility,forwardSonicReport,forwardSonicPointVisibility,showNonlocalShock,showSlowNonlocalEnd,slowNonlocalEndTex,showSeededKs,showFullPsRarefaction,showLeftSeededRarefaction,showRightSeededRarefaction,showForwardCharacteristicPoint,showBackwardCharacteristicPoint,showForwardFastCharacteristicPoint,showBackwardSlowCharacteristicPoint,showLeftRiemannFibre,showRightRiemannFibre,showSMinus,showSPlus,showDS,showJ,showKMinus,showKPlus,showRarefaction,showRareCurves,showCharacteristicSlow,showCharacteristicFast,showCoincidence,showFiniteStable,showFiniteUnstable,showInfinityStable,showInfinityUnstable,selectedSingularity,setSelectedSingularity,onSelectCurve,axisScale,sonicMeshMode,btCurveMode,sonicRenderMode,surfaceOpacity,surfaceIsolation,showBTMinus,showBTPlus,visibleHysteresisMinus,visibleHysteresisPlus,showHopfMinus,showHopfPlus,showCoincidenceSaturationForward,showCoincidenceSaturationBackward,shownTraces=[],btMinusSaturation=[],btPlusSaturation=[],hysteresisSaturationForward=[],hysteresisSaturationBackward=[],hysteresisPlusSaturationForward=[],hysteresisPlusSaturationBackward=[],onSelectExceptional,selectedExceptional,onInspectPoint,onInspectSonic,liftedInspection,xiWavePoint,onAxisPositions,onPointLabelPositions}){
  const rightJunctions=useMemo(()=>rightJunctionsData??rightWaveJunctions(seededCurves.find(q=>q.family==='fast'),riemannStates?.right,p),[rightJunctionsData,seededCurves,riemannStates,p])
  const {backwardArc:showSonicBackward,characteristicPoint:showSonicCharacteristic,rarefaction:showSonicRarefaction,
    inflectionPoint:showSonicInflection,composite:showSonicComposite,compositeIntersection:showSonicIntersection,
    forwardArc:showSonicForward,backwardFromComposite:showCompositeBackward,
    backwardFromCompositeEnd:showCompositeBackwardEnd,terminalNonlocalShock:showTerminalNonlocalShock,
    terminalNonlocalShockEnd:showTerminalNonlocalShockEnd,forwardLead:showSonicForwardLead}=sonicConstructionVisibility??{}
  const {backward:sonicBackwardArc=[],characteristic:sonicCharacteristicPoint,
    rarefaction:sonicRarefaction,composite:sonicComposite,compositeBackward:compositeBackwardArc,
    nonlocalShock:terminalNonlocalShock,forwardLead:sonicForwardLead=[]}=sonicConstructionGeometry??{}
  const sonicRarefactionArrow=showSonicRarefaction&&sonicRarefaction&&waveArcArrow(sonicRarefaction.points,true,axisScale)
  const sonicInflection=sonicRarefaction?.complete?sonicRarefaction.points.at(-1):null
  const sonicRarefactionColor=slowWaveArcColors.rarefaction
  const sonicCompositeEnd=sonicComposite?.intersection?sonicComposite.points.at(-1):null
  const sonicCompositeColor=slowWaveArcColors.composite
  const sonicLabels=sonicConstructionNotation(sonicConstructionSeed?.index??'n',sonicConstructionEnds(sonicConstructionGeometry))
  const sonicPoint=tex=>({tex,fullTex:`${tex}=${sonicLabels.definitions[tex]}`})
  const reflectedSonicMarkers=(reflectedSonicReports??[]).flatMap(report=>report.points
    .filter(q=>reflectedSonicVisibility?.[q.id]===true)
    .map(q=>({...q,color:'#45ef81',label:sonicIntersectionTex(q,report.sonicSide,true),
      fullTex:`${sonicIntersectionTex(q,report.sonicSide,true)}=${String.raw`(\mathcal H^{\mathrm{back}}(U_R))^\dagger\cap\mathcal S^{${report.sonicSide==='plus'?'+':'-'}}`}`})))
  const firstSlowFan=seededCurves.find(q=>q.family==='slow'&&!q.kind&&(q.complete||q.status==='seed-on-inflection'))
  const firstSlowInflection=firstSlowFan?.end??firstSlowFan?.points.at(-1)
  const slowArcJunctionShownOnOrbit=firstSlowInflection&&intersectionPoints?.some(q=>
    (q.visible||q.explicitlyHidden)&&q.kind==='inflection'&&q.family==='s'&&Math.hypot(q.tau-firstSlowInflection.tau,q.zc-firstSlowInflection.zc)<.003)
  // The cyan H^back(U_R) ∩ S^- junctions carry the same Q^{back,-} names as the points panel.
  const backwardMinusReport=useMemo(()=>backwardSonicIntersections(riemannStates?.right,p,'minus'),[riemannStates?.right,p])
  const backwardMinusMarker=q=>{
    const match=backwardMinusReport.points.find(r=>Math.hypot(r.tau-q.tau,r.Y-q.Y,r.zc-q.zc)<1e-5)
    if(!match)return {...q,color:'#64d2ff'}
    const label=sonicIntersectionTex(match,'minus','backward')
    return {...q,color:'#64d2ff',label,fullTex:String.raw`${label}=\mathcal H^{\mathrm{back}}(U_R)\cap\mathcal S^{-}`}
  }
  const junctionMarkers=[
    ...(intersectionPoints??[]).filter(point=>point.visible).map(point=>({...point,callout:true})),
    ...reflectedSonicMarkers,
    ...(firstSlowInflection&&showInflectionJunction&&!slowArcJunctionShownOnOrbit?[
      {...firstSlowInflection,Y:0,color:slowWaveArcColors.rarefaction,shape:'circle',label:'J_{1,s}'},
    ]:[]),
    ...(forwardPlusReport?.points??[]).filter(q=>forwardPlusPointVisibility?.[q.id]===true).map(q=>({...q,color:'#f472b6',label:sonicIntersectionTex(q,'plus'),fullTex:`${sonicIntersectionTex(q,'plus')}=${String.raw`\mathcal H^{\mathrm{forw}}(U_L)\cap\mathcal S^{+}`}`})),
    ...(forwardSonicReport?.points??[]).filter(q=>forwardSonicPointVisibility?.[q.id]===true).map(q=>({...q,color:'#fbbf24',label:sonicIntersectionTex(q,'minus'),fullTex:`${sonicIntersectionTex(q,'minus')}=${String.raw`\mathcal H^{\mathrm{forw}}(U_L)\cap\mathcal S^{-}`}`})),
    ...(showReflectedInflectionJunction&&rightJunctions.fastInflectionEnd?
      [{...rightJunctions.fastInflectionEnd,id:'fast-inflection-end',color:'#30d158',
        label:String.raw`(J_f)^\dagger`,shape:'circle',callout:true,keepOffset:true,offsetX:-42,offsetY:18}]:[]),
    ...(showFastInflectionJunction?rightJunctions.fastInflection.map((q,index)=>({...q,id:`fast-inflection-${index}`,color:reflectedFastArcColors.rarefaction,shape:'circle',label:'J_f',
      callout:true,keepOffset:true,offsetX:-42,offsetY:18})):[]),
    ...(showBackwardMinusJunction?rightJunctions.backwardMinus.map(backwardMinusMarker):[]),
  ].filter((q,i,all)=>all.findIndex(r=>Math.hypot(r.tau-q.tau,r.Y-q.Y,r.zc-q.zc)<1e-6)===i)
  const characteristicMarkers=useMemo(()=>selectedHugoniotCharacteristicMarkers(riemannStates,p,
    {includeForwardFast:true,includeBackwardSlow:true}),[riemannStates,p])
  const referenceMarkers=useMemo(()=>({
    forward:characteristicMarkers.forward.filter(q=>q.branch==='slow'),
    backward:characteristicMarkers.backward.filter(q=>q.branch==='fast'),
  }),[characteristicMarkers])
  const compositeBackwardEnd=showCompositeBackwardEnd?compositeBackwardArc?.end:null
  const compositeBackwardColor='#86efac'
  const shockEndpoints=useMemo(()=>twoShockMiddleLift(middleCandidate,p),[middleCandidate,p])
  const needMiddleHits=showReflectedFastWave||(!shockEndpoints&&(showMiddlePoint||showMiddleFibre||showSlowMiddlePoint))||
    showRarefactionJoin||showCompositeForwardArc||showIntermediateSurface||checkIntermediateAvailability
  const forwardShockArcs=useMemo(()=>{
    if(slowConstruction!=='sonic-shock'||(!showForwardShockArc&&!showIntermediateSurface&&!needMiddleHits))return []
    const seed=referenceMarkers.forward[0],left=riemannStates?.left
    const selected=twoShockFibreArc(left,seed,shockEndpoints?.slowPosition,p)
    return selected.length>1?[selected]:decreasingForwardShockArcs(left,seed,p)
  },[slowConstruction,showForwardShockArc,showIntermediateSurface,needMiddleHits,riemannStates,referenceMarkers,shockEndpoints,p])
  const searchNativeSurface=Boolean(middleCandidate)&&needMiddleHits
  const localShockAtInflection=useMemo(()=>(showForwardShockArc||showIntermediateSurface||searchNativeSurface)&&slowConstruction==='inflection'
    ?decreasingForwardShockArcs(riemannStates?.left,referenceMarkers.forward[0],p):[],
  [showForwardShockArc,showIntermediateSurface,searchNativeSurface,slowConstruction,riemannStates,referenceMarkers,p])
  const slowWaveCurves=useMemo(()=>slowConstruction==='inflection'?seededCurves.filter(curve=>curve.family==='slow'&&curve.kind!=='full'&&curve.points.length>1):[],[slowConstruction,seededCurves])
  const slowArcs=useMemo(()=>[...forwardShockArcs,...slowWaveCurves.map(curve=>curve.points)],
    [forwardShockArcs,slowWaveCurves])
  const showFastArcs=Object.values(visibleFastArcs).some(Boolean)
  const needReflection=Boolean(ksConnection)||loadReflectedComposite||showFullFastComposite||showFullReflectedComposite||needMiddleHits||showReflectedMinus||showReflectedPlus||showReflectedDs
  const fastArcs=useMemo(()=>showFastArcs||needReflection||showFastMinus||showFastPlus||showFastDs?
    fastWave(riemannStates?.right,referenceMarkers.backward[0],p,rightJunctions.backwardMinus):[],
    [showFastArcs,needReflection,showFastMinus,showFastPlus,showFastDs,riemannStates,referenceMarkers,p,rightJunctions])
  const fullReflectedArcs=useMemo(()=>needReflection?fastArcs.map(arc=>({
    ...arc,points:arc.points.map(q=>({...q,Y:-(q.Y??0)})),
  })):[],[fastArcs,needReflection])
  // The complete composite 𝒦_s(J_{1,s}), beyond the stretch the wave uses.
  const seededSlowComposite=seededCurves.find(arc=>arc.family==='slow'&&arc.kind==='composite'&&arc.points.length>1)
  const fullSlowComposite=seededSlowComposite&&{...seededSlowComposite,points:seededSlowComposite.fullPoints??seededSlowComposite.points}
  const fullReflectedComposite=fullReflectedArcs.find(arc=>arc.kind==='composite')
  const hasFullReflectedComposite=Boolean(fullReflectedComposite)
  const ksReflectedArcs=useMemo(()=>{
    if(!ksConnection)return []
    const [tau,Y,zc]=ksConnection.PM
    return fullReflectedArcs.flatMap((arc,index)=>{
      const id=`reflected-${arc.kind}-${index}`
      if(arc.kind!=='local-shock')return [{...arc,id}]
      const cut=trimReflectedLocalShock(arc,{position:[tau,Y,zc]},riemannStates.right,p)
      if(cut===arc)return [{...arc,id}]
      const direction=Math.sign(arc.points.at(-1).zc-arc.points[0].zc)
      const tail=arc.points.filter(point=>direction*(point.zc-zc)>1e-9)
      return tail.length?[{...arc,id,continuation:true,points:[{tau,Y,zc},...tail]}]:[]
    })
  },[ksConnection,fullReflectedArcs,riemannStates.right,p])
  const selectedReflectedShock=useMemo(()=>needReflection?
    twoShockFibreArc(riemannStates?.right,referenceMarkers.backward[0],shockEndpoints?.position,p):[],
  [needReflection,riemannStates?.right,referenceMarkers,shockEndpoints,p])
  const native=middleCandidate?.native
  const reflectedArcs=useMemo(()=>[...(selectedReflectedShock.length>1?[
      {kind:'local-shock',points:selectedReflectedShock},
      ...fullReflectedArcs.filter(arc=>arc.kind!=='local-shock'),
    ]:fullReflectedArcs),...(native?.fastStretch??[]).map(points=>({kind:native.fastKind,points}))],
  [fullReflectedArcs,selectedReflectedShock,native])
  const risingRarefaction=seededCurves.find(curve=>curve.family==='slow'&&!curve.kind)
  const surfaceSourceArcs=useMemo(()=>[
    ...slowArcs,...localShockAtInflection,
    ...[risingRarefaction,...seededCurves.filter(curve=>curve.kind==='rarefaction'),sonicRarefaction,sonicComposite,terminalNonlocalShock]
      .filter(arc=>arc?.points.length>1&&!slowArcs.includes(arc.points))
      .map(arc=>arc.points),
    ...(native?.slowStretch??[]),
  ],[slowArcs,localShockAtInflection,native,seededCurves,risingRarefaction,sonicRarefaction,sonicComposite,terminalNonlocalShock])
  const middleHits=useMemo(()=>{
    if(!needMiddleHits||!joinAtMiddle)return []
    const reflectedPoints=reflectedArcs.map(arc=>arc.points)
    const target=middleCandidate?.middle??middleCandidate?.states?.[1]
    if(!shockEndpoints&&target){
      if(native?.slowStretch||native?.fastStretch){
        const hit=hitOnSceneArcs(middleCandidate,surfaceSourceArcs,reflectedArcs)
        return hit?[hit]:[]
      }
      const fibreFanHits=[...forwardShockArcs,...localShockAtInflection].flatMap(points=>
        nonlocalShockRarefactionHits({points,sourceState:riemannStates.left},reflectedArcs,p)
          .map(hit=>({...hit,slowBranch:'local-shock',slowIndex:surfaceSourceArcs.indexOf(points)})))
      return nativeMiddleConnections(surfaceSourceArcs,reflectedArcs,p,target,
        [...fibreFanHits,...nonlocalShockRarefactionHits(terminalNonlocalShock,reflectedArcs,p)],
        {keepSeparatedComposites:middleCandidate.pattern==='KK'}).slice(0,1)
    }
    // A construction chosen from a point the slow wave does not reach is no part of it.
    const reached=forwardShockArcs.some(points=>endsOnSlowSonic(points,sonicConstructionSeed,p))
    const sonicArcs=!reached?[]:[{kind:'rarefaction',...sonicRarefaction},{kind:'composite',...sonicComposite},
      {...terminalNonlocalShock,kind:'nonlocal-shock'}].filter(arc=>arc.points?.length>1)
    const found=[...sampledIntermediateIntersections(slowArcs,reflectedPoints,p),
      ...nonlocalShockRarefactionHits(terminalNonlocalShock,reflectedArcs,p)]
    const beyondSonic=sonicContinuationHits(sonicArcs,reflectedArcs.map(arc=>
      arc.kind==='local-shock'?{...arc,sourceState:riemannStates.right}:arc),p)
      .map(hit=>({...hit,slowIndex:surfaceSourceArcs.indexOf(sonicArcs[hit.slowIndex].points)}))
      .filter(hit=>!found.some(q=>Math.hypot(...q.middle.map((v,i)=>v-hit.middle[i]))<1e-6))
    const hits=orderedHitsFirst([...found,...beyondSonic],p)
    if(!hits.length&&showForwardShockArc&&localShockAtInflection.length){
      if(shockEndpoints){
        const fastIndex=reflectedPoints.findIndex(points=>points.at(-1)?.selectedShockEndpoint)
        for(const [index,points] of localShockAtInflection.entries()){
          const slowSampleIndex=sampleIndexAtZc(points,shockEndpoints.slowPosition[2],0)
          if(slowSampleIndex!==null&&fastIndex>=0)return [{
            ...shockEndpoints,slowIndex:slowArcs.length+index,slowSampleIndex,
            fastIndex,fastSampleIndex:reflectedPoints[fastIndex].length-1,refined:true,
          }]
        }
        return []
      }
      return sampledIntermediateIntersections(localShockAtInflection,reflectedPoints,p)
        .filter(hit=>hit.slowPosition)
        .map(hit=>({...hit,slowIndex:hit.slowIndex+slowArcs.length}))
    }
    if(!shockEndpoints)return hits
    const {middle}=shockEndpoints
    const distance=hit=>Math.hypot(hit.middle[0]-middle[0],hit.middle[1]-middle[1])
    const closest=hits.reduce((best,hit)=>!best||distance(hit)<distance(best)?hit:best,null)
    return closest&&distance(closest)<=1e-6*(1+Math.hypot(...middle))?[closest]:[]
  },[needMiddleHits,joinAtMiddle,slowArcs,surfaceSourceArcs,reflectedArcs,shockEndpoints,middleCandidate,native,p,showForwardShockArc,forwardShockArcs,localShockAtInflection,riemannStates.left,riemannStates.right,sonicConstructionSeed,sonicRarefaction,sonicComposite,terminalNonlocalShock])
  const nativeBackwardArc=useMemo(()=>middleBackwardArc(shockEndpoints??middleHits[0],p),[shockEndpoints,middleHits,p])
  const backwardArc=showMiddleFibre?nativeBackwardArc:[]
  const showSlowConnection=showSlowMiddlePoint||backwardArc.length>1
  const nonlocalCut=showSlowConnection?shockEndpoints?.slowPosition:null
  const terminalShockPoints=shockEndpoints?
    trimShockAtLift(terminalNonlocalShock,nonlocalCut,p)?.points??[]:
    trimSlowNonlocalShockAtMiddle(terminalNonlocalShock?.points??[],showSlowConnection?middleHits[0]:null)
  const terminalShockArrow=showTerminalNonlocalShock&&terminalShockPoints.length>1&&waveArcArrow(terminalShockPoints,false,axisScale)
  const terminalShockEnd=showTerminalNonlocalShockEnd&&terminalShockPoints===terminalNonlocalShock?.points?terminalNonlocalShock?.endpoint:null
  const terminalSonicPoint=terminalShockEnd&&forwardPlusReport?.points.find(point=>
    Math.hypot(point.tau-terminalShockEnd.tau,point.Y-terminalShockEnd.Y,point.zc-terminalShockEnd.zc)<1e-7)
  const terminalShockLabel=terminalSonicPoint?sonicIntersectionTex(terminalSonicPoint,'plus'):
    String.raw`Q^{\mathrm{forw},+}`
  // The selected encounter is already marked as P_M and P_{M,s} of the solution:
  // its numbered marker returns only where that point is hidden.
  const selectedMiddle=shockEndpoints??middleHits[0]
  const solutionMiddlePoints=(ksConnection
    ?[ksArcVisibility.PM!==false&&ksConnection.PM,ksArcVisibility.PMs!==false&&ksConnection.PMs]
    :[showMiddlePoint&&selectedMiddle?.position,showSlowMiddlePoint&&selectedMiddle?.slowPosition]).filter(Boolean)
  const visibleJunctionMarkers=junctionMarkers.filter(point=>!terminalSonicPoint||point.id!==terminalSonicPoint.id)
    .filter(point=>point.kind!=='nativeMiddle'||!solutionMiddlePoints.some(([tau,Y,zc])=>
      Math.hypot(point.tau-tau,point.Y-Y,point.zc-zc)<=1e-5*(1+Math.hypot(tau,Y))))
  const clipAtMiddle=!shockEndpoints&&(backwardArc.length>1||showMiddlePoint)?middleHits[0]:null
  const shockToSonic=useMemo(()=>trimForwardShockAtSonicPoint(forwardShockArcs,sonicConstructionSeed),
    [forwardShockArcs,sonicConstructionSeed])
  const shockExtension=useMemo(()=>(showForwardShockArc||showIntermediateSurface)&&slowConstruction==='sonic-shock'&&shockEndpoints
    ?extendSlowShock(riemannStates.left,referenceMarkers.forward[0],shockEndpoints.slowPosition,p):null,
  [showForwardShockArc,showIntermediateSurface,slowConstruction,shockEndpoints,riemannStates,referenceMarkers,p])
  const slowShockCut=!shockEndpoints&&(showMiddleFibre||showSlowMiddlePoint)?middleHits[0]:null
  const visibleForwardShocks=slowConstruction==='inflection'?localShockAtInflection:
    shockToSonic?[shockToSonic]:shockExtension?[shockExtension.points]:forwardShockArcs
  const drawnForwardShocks=visibleForwardShocks.map(points=>{
    const matched=slowConstruction==='inflection'?localShockAtInflection[slowShockCut?.slowIndex-slowArcs.length]:
      forwardShockArcs[slowShockCut?.slowIndex]
    if(!matched||!slowShockCut.slowPosition||matched[0].zc!==points[0].zc)return points
    const [tau,Y,zc]=slowShockCut.slowPosition
    const direction=Math.sign(points.at(-1).zc-points[0].zc)
    if(direction!==Math.sign(matched[1].zc-matched[0].zc)||
      direction*(zc-points[0].zc)<=0||direction*(points.at(-1).zc-zc)<0)return points
    return [...points.filter(q=>direction*(zc-q.zc)>0),{tau,Y,zc}]
  })
  const slowShockMinimum=showForwardShockArc&&!shockToSonic&&drawnForwardShocks[0]===shockExtension?.points
    ?shockExtension?.minimum:null
  const intermediatePatches=useMemo(()=>{
    if(!showIntermediateSurface)return []
    const sources=insertIntersectionSamples(surfaceSourceArcs,middleHits,'slowIndex','slowSampleIndex','slowPosition')
    if(!shockToSonic&&shockExtension&&sources[0]?.at(-1)?.selectedShockEndpoint){
      const end=sources[0].at(-1)
      const direction=Math.sign(end.zc-sources[0][0].zc)
      sources[0]=[...sources[0],...shockExtension.points.filter(point=>direction*(point.zc-end.zc)>0)]
    }
    return intermediateSurface(sources,p,middleHits.filter(hit=>hit.refined).map(hit=>hit.position[2]))
  },[showIntermediateSurface,surfaceSourceArcs,middleHits,shockToSonic,shockExtension,p])
  // Saturations of the coincidence ℰ: the union of the forward (π₋) or the
  // backward (π₊) Hugoniot fibres through every state of the coincidence ellipse.
  const coincidenceStates=useMemo(()=>showCoincidenceSaturationForward||showCoincidenceSaturationBackward
    ?(coincidenceStatePaths(p)??[]).flatMap(path=>path.filter(q=>!q.atInfinity).map(q=>[q.u,q.v])):[],
  [showCoincidenceSaturationForward,showCoincidenceSaturationBackward,p])
  const coincidenceSaturationForward=useMemo(()=>showCoincidenceSaturationForward
    ?stateSaturationSurface(coincidenceStates,p,'minus',{window:{tauMin,tauMax,YMin,YMax}}):null,
  [showCoincidenceSaturationForward,coincidenceStates,p,tauMin,tauMax,YMin,YMax])
  const coincidenceSaturationBackward=useMemo(()=>showCoincidenceSaturationBackward
    ?stateSaturationSurface(coincidenceStates,p,'plus',{window:{tauMin,tauMax,YMin,YMax}}):null,
  [showCoincidenceSaturationBackward,coincidenceStates,p,tauMin,tauMax,YMin,YMax])
  const fastMiddle=clipAtMiddle
  const reflectedShocks=fullReflectedArcs.filter(arc=>arc.kind==='local-shock').map(arc=>{
    if(!fastMiddle||reflectedArcs[fastMiddle.fastIndex]?.kind!=='local-shock')return arc
    const [tau,Y,zc]=fastMiddle.position
    const start=arc.points[0].zc,end=arc.points.at(-1).zc
    const direction=Math.sign(end-start)
    if(direction*(zc-start)<=0||direction*(end-zc)<0)return arc
    return {...arc,points:[...arc.points.filter(q=>direction*(zc-q.zc)>0),{tau,Y,zc}]}
  })
  const remainingReflectedArcs=trimReflectedNonlocalShock(fullReflectedArcs,reflectedArcs[clipAtMiddle?.fastIndex],clipAtMiddle,
    shockEndpoints?{right:riemannStates.right,p}:undefined)
  const matchedFastArc=reflectedArcs[fastMiddle?.fastIndex]
  const reflectedSonicConnection=useMemo(()=>matchedFastArc?.kind==='composite'?
    (fastMiddle?.sonic??reflectedFastSonicConnection(fullReflectedArcs.find(arc=>arc.kind==='rarefaction'),fastMiddle,p)):null,
  [matchedFastArc,fullReflectedArcs,fastMiddle,p])
  const showReflectedSonicShock=showReflectedFastWave&&reflectedSonicConnection&&
    !(hiddenReflectedArcs['sonic-shock']??hiddenReflectedArcs.composite)
  const reflectedPK=showReflectedFastWave&&(!hiddenReflectedArcs.rarefaction||showReflectedSonicShock)?reflectedSonicConnection?.point:null
  const reflectedThroughMiddle=trimReflectedAfterMiddle(fullReflectedArcs,matchedFastArc,fastMiddle)
  const trimmedReflectedArcs=reflectedThroughMiddle===fullReflectedArcs
    ?[...reflectedShocks,...remainingReflectedArcs.filter(arc=>arc.kind!=='local-shock')]
    :reflectedThroughMiddle
  const trimSSReflected=Boolean(shockEndpoints&&(showMiddlePoint||showSlowMiddlePoint))
  const reflectedLocalShocks=fullReflectedArcs.filter(arc=>arc.kind==='local-shock')
  const shocksToMiddle=shockEndpoints?reflectedLocalShocks.map(arc=>trimReflectedLocalShock(arc,shockEndpoints,riemannStates.right,p)):[]
  const shockToMiddle=shocksToMiddle.find(arc=>arc.endsAtMiddle)?.points
  const reflectedShockChain=selectedReflectedShock.length>1?[selectedReflectedShock]:
    shockToMiddle?[...piecesBefore(shocksToMiddle.map(arc=>arc.points),shockToMiddle),shockToMiddle]:[]
  const nativeReflectedShocks=trimSSReflected&&!ssReflectedNonlocal
    // Beyond z=∞ a piece after the junction no longer belongs to the wave.
    ?shocksToMiddle.filter((arc,i)=>!(shocksToMiddle[i-1]?.endsAtMiddle&&
      facesAcrossInfinity(reflectedLocalShocks[i-1].points.at(-1),arc.points[0]))):reflectedLocalShocks
  const drawnReflectedArcs=shockEndpoints
    ?ssReflectedNonlocal&&trimSSReflected
      ?[...nativeReflectedShocks,...Object.values(ssReflectedNonlocal)]
      :[...nativeReflectedShocks,...fullReflectedArcs.filter(arc=>arc.kind!=='local-shock')]
    :trimmedReflectedArcs
  const middlePositions=shockEndpoints?[shockEndpoints.position]:middleHits.map(hit=>hit.position)
  const compositeForwardArc=useMemo(()=>slowCompositeForwardArc(middleHits[0],p),[middleHits,p])
  const nativeSlowComposite=surfaceSourceArcs[middleHits[0]?.slowIndex]===sonicComposite?.points&&Boolean(sonicComposite)||
    seededCurves.some(curve=>curve.kind==='composite'&&curve.points===surfaceSourceArcs[middleHits[0]?.slowIndex])
  const showSlowCompositeConnection=(showCompositeForwardArc||nativeSlowComposite)&&compositeForwardArc.length>1
  const rarefactionCut=slowConstruction==='inflection'&&!nativeSlowComposite&&showSlowCompositeConnection?compositeForwardArc.at(-1):null
  const slowRarefaction=seededCurves.find(curve=>curve.family==='slow'&&!curve.kind)
  const cutIndex=rarefactionCut&&slowRarefaction?slowRarefaction.points.findIndex((point,index)=>
    index>0&&(slowRarefaction.points[index-1].zc-rarefactionCut[2])*(point.zc-rarefactionCut[2])<=0):-1
  const rarefactionTrimmedCurves=cutIndex<0?seededCurves:seededCurves.flatMap(curve=>{
    const [tau,Y,zc]=rarefactionCut
    const endpoint=slowRarefaction.points.at(-1)
    const cutsBeforeInflection=cutIndex<slowRarefaction.points.length-1||Math.abs(zc-endpoint.zc)>1e-8
    if(curve.family==='slow'&&curve.kind==='composite'&&cutsBeforeInflection)return []
    if(curve!==slowRarefaction)return [curve]
    return [{...curve,points:[...curve.points.slice(0,cutIndex),{tau,Y,zc}]}]
  })

  const drawnSeededCurves=nonlocalCut?rarefactionTrimmedCurves.map(curve=>
    curve.kind==='nonlocal'?trimShockAtLift(curve,nonlocalCut,p):curve):
    trimSlowWaveCurvesAtMiddle(rarefactionTrimmedCurves,surfaceSourceArcs,slowShockCut)
  const slowNotation=JSON.stringify({
    forward:forwardNonlocalLead?String.raw`\mathcal H^{\mathrm{forw}}(U_L)[P_s,Q_{${forwardNonlocalLead.index}}^{\mathrm{forw},-}]`:undefined,
    rarefaction:drawnSeededCurves.some(curve=>curve.family==='slow'&&(!curve.kind||curve.kind==='rarefaction')&&!seededCurves.includes(curve))
      ?`R_s[P_s,${cutIndex>=0?'P_{r,K}':'P_{M,s}'}]`:undefined,
    composite:drawnSeededCurves.some(curve=>curve.kind==='composite'&&!seededCurves.includes(curve))?'K_s[J_{1,s},P_{M,s}]':undefined,
    nonlocal:drawnSeededCurves.some(curve=>curve.kind==='nonlocal'&&!seededCurves.includes(curve))
      ?String.raw`S_s^{\mathrm{nl}}[${forwardNonlocalLead?String.raw`Q_{${forwardNonlocalLead.index}}^{\mathrm{forw},-}`:String.raw`P_{s,\mathrm{nl}}`},P_{M,s}]`:undefined,
    local:ssLocalShockArcs.some(points=>points.at(-1)?.selectedShockEndpoint)||
      (slowShockCut?.slowIndex!=null&&drawnForwardShocks.some(points=>points.at(-1)?.zc===slowShockCut.slowPosition?.[2]))
      ?'S_s[P_s,P_{M,s}]':undefined,
  })
  const reflectedNotation=JSON.stringify({
    sonic:reflectedSonicConnection?String.raw`(\mathcal H^{\mathrm{back}}(U_K)[P_K,P_M])^\dagger`:undefined,
    rarefaction:reflectedSonicConnection?String.raw`R_f^\dagger[P_f,P_K]`:
      matchedFastArc?.kind==='rarefaction'?String.raw`(R_f[P_f,P_M])^\dagger`:undefined,
    'local-shock':nativeReflectedShocks.some(arc=>arc.endsAtMiddle)||matchedFastArc?.kind==='local-shock'
      ?String.raw`(S_f[P_f,P_M])^\dagger`:undefined,
    composite:matchedFastArc?.kind==='composite'?String.raw`(K_f[J_f,P_M])^\dagger`:undefined,
    'nonlocal-shock':(ssReflectedNonlocal&&trimSSReflected)||matchedFastArc?.kind==='nonlocal-shock'?String.raw`(S_f^{\mathrm{nl}})^\dagger[${reflectedWaveJunctions?.nonlocal??String.raw`(J_{f,K})^\dagger`},P_M]`:undefined,
  })
  const hasMiddle=Boolean(ksConnection||(shockEndpoints??middleHits[0])?.slowPosition)
  const hasConnection=Boolean(ksConnection||nativeBackwardArc.length>1)
  const match=shockEndpoints??middleHits[0]
  const matchedSlowGenerator=middleCandidate?.pattern==='KK'&&seededCurves.find(arc=>
    arc.kind==='composite'&&arc.points===surfaceSourceArcs[match?.slowIndex])
  const slowSonicConnection=useMemo(()=>matchedSlowGenerator?
    slowCompositeSonicConnection(slowRarefaction,match,p):null,[matchedSlowGenerator,slowRarefaction,match,p])
  let diagnostic=null
  let previewArcs=[]
  if(ksConnection){
    const [fan,shock,connection,reflected]=ksConnection.arcs
    diagnostic=waveChainOverview3D({slow:[fan,shock],connection,reflected:[reflected],
      ends:[fan[0],ksConnection.PMs,ksConnection.PM,reflected.at(-1)]})
    // The auxiliary shock and the generating arcs are two ways from P_K to P_{M,s}.
    diagnostic.hidden={slow:ksArcVisibility[0]===false||ksArcVisibility[1]===false&&
      ksConnection.sourceArcs.some(({kind})=>ksArcVisibility[kind]===false),
      middle:ksArcVisibility[2]===false,fast:ksArcVisibility[3]===false}
    if(previewWaveStage==='slow')previewArcs=[[fan,'rarefaction'],[shock,'shock']]
    if(previewWaveStage==='middle')previewArcs=[[connection,'intermediateHugoniot']]
    if(previewWaveStage==='fast')previewArcs=[[reflected,'shock']]
  }else if(middleCandidate){
    const seedSlow=referenceMarkers.forward[0],seedFast=referenceMarkers.backward[0]
    const slowEnd=match?.slowPosition
    const sameEnd=points=>{
      const end=points.at(-1)
      return Boolean(end&&slowEnd&&Math.hypot(end.tau-slowEnd[0],(end.Y??0)-slowEnd[1],end.zc-slowEnd[2])<=1e-6)
    }
    const slowShock=[...ssLocalShockArcs,...drawnForwardShocks].find(sameEnd)
    const slowNonlocal=drawnSeededCurves.find(arc=>arc.kind==='nonlocal'&&sameEnd(arc.points))
    const slowFans=drawnSeededCurves.filter(arc=>arc.family==='slow'&&(!arc.kind||arc.kind==='rarefaction')).map(arc=>arc.points)
    const slowFan=slowFans.find(sameEnd)
    // After a sonic end the wave jumps from U_L along H^forw(U_L): S_s up to
    // Q^{forw,+}, the auxiliary arc and the nonlocal shock up to P_{M,s}.
    const pointOf=q=>Array.isArray(q)?{tau:q[0],Y:q[1],zc:q[2]}:q
    const slowTerminal=shockToSonic&&sonicForwardLead.length>1&&terminalNonlocalShock?.points.length>1&&match?
      [shockToSonic,sonicForwardLead.map(pointOf),
        (shockEndpoints?trimShockAtLift(terminalNonlocalShock,slowEnd,p)?.points:
          trimSlowNonlocalShockAtMiddle(terminalNonlocalShock.points,match))??[]]:null
    const hasSlowTerminal=Boolean(slowTerminal?.[2].length>1&&sameEnd(slowTerminal[2]))
    const slow=slowSonicConnection?[slowSonicConnection.rarefaction,slowSonicConnection.shock]:
      hasSlowTerminal?slowTerminal:
      slowNonlocal&&forwardNonlocalLead?[forwardNonlocalLead.points,slowNonlocal.points]:
      slowShock?[...piecesBefore([...ssLocalShockArcs,...drawnForwardShocks],slowShock),slowShock]:
      slowFan?[...piecesBefore(slowFans,slowFan),slowFan]:[]
    const reflected=ssReflectedNonlocal?Object.values(ssReflectedNonlocal).map(arc=>arc.points):
      reflectedShockChain.length?reflectedShockChain:
      reflectedSonicConnection?[reflectedSonicConnection.rarefaction,reflectedSonicConnection.shock]:
      matchedFastArc?.kind==='rarefaction'?reflectedThroughMiddle.filter(arc=>arc.kind==='rarefaction').map(arc=>arc.points):[]
    diagnostic=waveChainOverview3D({slow,connection:nativeBackwardArc,reflected,
      ends:[seedSlow,slowEnd,match?.position,seedFast]})
    diagnostic.separated=Boolean(match?.separated)
    diagnostic.hidden={
      slow:slowSonicConnection?!showLeftSeededRarefaction||!showForwardShockArc:
        hasSlowTerminal?!showForwardShockArc||!showTerminalNonlocalShock||!showSonicForwardLead:
        slowNonlocal?!showNonlocalShock||!showForwardNonlocalLead:slowShock?!showForwardShockArc:!showLeftSeededRarefaction,
      middle:!showMiddleFibre&&nativeBackwardArc.length>1,
      fast:!showReflectedFastWave||(ssReflectedNonlocal
        ?Object.values(ssReflectedNonlocal).some(arc=>hiddenReflectedArcs[arc.kind])
        :reflectedShockChain.length
          ?hiddenReflectedArcs['local-shock']
          :reflectedSonicConnection?!showReflectedSonicShock||hiddenReflectedArcs.rarefaction:hiddenReflectedArcs.rarefaction),
    }
    if(previewWaveStage==='slow')previewArcs=slow.map((points,index)=>[
      points,(slowSonicConnection&&index===0)||(!slowSonicConnection&&!hasSlowTerminal&&!slowNonlocal&&!slowShock)?'rarefaction':'shock',
    ])
    if(previewWaveStage==='middle')previewArcs=[[nativeBackwardArc,'intermediateHugoniot']]
    if(previewWaveStage==='fast')previewArcs=reflected.map((points,index)=>[
      points,ssReflectedNonlocal?Object.values(ssReflectedNonlocal)[index].kind:
        (reflectedSonicConnection&&index===0)||matchedFastArc?.kind==='rarefaction'?'rarefaction':'shock',
    ])
  }
  // Arcs of the selected solution that only U_M leads to (see arcsFromMiddle.js).
  const middleStretches=[
    ...(native?.slowStretch??[]).map(points=>({wave:'slow',kind:native.slowKind.replace('middle-',''),points})),
    ...(native?.fastStretch??[]).map(points=>({wave:'fast',kind:native.fastKind.replace('middle-',''),points})),
  ]
  if(diagnostic&&middleStretches.length){
    diagnostic.fromMiddle={slow:Boolean(native.slowStretch),fast:Boolean(native.fastStretch)}
    diagnostic.apart=!native.connected
    if(diagnostic.fromMiddle[previewWaveStage])
      previewArcs=middleStretches.filter(q=>q.wave===previewWaveStage).map(q=>[q.points,q.kind])
  }
  const diagnosticKey=JSON.stringify(diagnostic)
  const reflectedFan=fullReflectedArcs.find(arc=>arc.kind==='rarefaction')
  const reflectedGenerator=reflectedThroughMiddle.find(arc=>arc.kind==='composite')
  const fastGenerators=reflectedSonicConnection&&reflectedFan&&reflectedGenerator?{
      fan:[reflectedSonicConnection.point,...reflectedFan.points.slice(reflectedSonicConnection.rarefaction.length-1)],
      generator:reflectedGenerator.points,
    }:null
  const completeChain=diagnostic?.slow&&diagnostic.middle&&diagnostic.fast
  let generators=null
  if(fastGenerators){
    if(completeChain&&middleCandidate?.pattern==='SK')generators={fast:fastGenerators}
    if(diagnostic?.slow&&diagnostic.fast&&(completeChain||diagnostic.separated)&&slowSonicConnection&&matchedSlowGenerator){
      const [tau,Y,zc]=match.slowPosition
      generators={fast:fastGenerators,slow:{
        fan:[slowSonicConnection.point,...slowRarefaction.points.slice(slowSonicConnection.rarefaction.length-1)],
        generator:[...matchedSlowGenerator.points.slice(0,Math.ceil(match.slowSampleIndex)),{tau,Y,zc}],
      }}
    }
  }
  const ksReflectedKey=JSON.stringify(ksReflectedArcs.map(({id,kind,continuation,junction})=>
    ({id,kind,continuation,sonicEnd:continuation&&junction?reflectedWaveJunctions?.local:undefined})))
  const generatorKey=JSON.stringify(generators)
  useEffect(()=>onTrimmedWaveNotation?.({slow:JSON.parse(slowNotation),reflected:JSON.parse(reflectedNotation),
    middle:hasMiddle,connected:hasConnection,hasForwardConnection:compositeForwardArc.length>1,hasIntermediateSurface:surfaceSourceArcs.length>0,ksReflected:JSON.parse(ksReflectedKey),fullReflectedComposite:hasFullReflectedComposite,diagnostic:JSON.parse(diagnosticKey)},JSON.parse(generatorKey)),
    [onTrimmedWaveNotation,compositeForwardArc.length,surfaceSourceArcs.length,slowNotation,reflectedNotation,hasMiddle,hasConnection,ksReflectedKey,hasFullReflectedComposite,diagnosticKey,generatorKey])

  const fastEndpoints=fastArcs.flatMap(({kind,points,junction,beyondInfinity,doubleSonicPoints=[]})=>{
    if(kind==='composite')return doubleSonicPoints.flatMap((q,i)=>{
      const tex=doubleSonicPoints.length>1?String.raw`\mathrm{DS}_{${i+1},f}`:String.raw`\mathrm{DS}_f`
      const color=reflectedFastArcColors.composite,reflectedTex=String.raw`(${tex})^\dagger`
      return [
        ...(showFastDs?[{...q,color,tex,fullTex:tex+String.raw`=K_f\cap\mathcal{DS}`,
          inspectionLabel:'Composta rápida na dupla sônica'}]:[]),
        ...(showReflectedDs?[{...q,Y:-q.Y,color,tex:reflectedTex,fullTex:reflectedTex+String.raw`=(K_f)^\dagger\cap\mathcal{DS}`,
          inspectionLabel:'Composta rápida refletida na dupla sônica'}]:[]),
      ]
    })
    if(kind==='local-shock'&&junction){
      return [
        ...(showFastMinus?[{...junction,tex:reflectedWaveJunctions?.fastLocal??'Q^-'}]:[]),
        ...(showReflectedMinus?[{...junction,Y:-junction.Y,tex:reflectedWaveJunctions?.local??String.raw`(J_{f,S})^\dagger`}]:[]),
      ]
    }
    if(kind==='nonlocal-shock'&&!beyondInfinity)return [
      ...(showFastPlus?[{...points[0],tex:reflectedWaveJunctions?.fastNonlocal??'Q^+'}]:[]),
      ...(showReflectedPlus?[{...points[0],Y:-points[0].Y,tex:reflectedWaveJunctions?.nonlocal??String.raw`(J_{f,K})^\dagger`}]:[]),
    ]
    return []
  }).filter(q=>!junctionMarkers.some(point=>point.label===q.tex))
  const slowMiddlePosition=showSlowMiddlePoint?(shockEndpoints??middleHits[0])?.slowPosition:null
  const ksDs=showKsDs?seededCurves.find(q=>q.kind==='composite')?.doubleSonicPoints??[]:[]
  const rarefactionJoin=showRarefactionJoin?compositeForwardArc.at(-1):null
  const finiteSingularities=useMemo(()=>showRarefaction?rarefactionSingularities(p,tauMin,tauMax):[],[showRarefaction,p,tauMin,tauMax])
  const hasInfinitySingularity=useMemo(()=>showInfinityMarkers&&infinityRarefactionSingularities(p).length>0,[showInfinityMarkers,p])
  const showFiniteSeparatrices=showFiniteStable||showFiniteUnstable
  const showInfinitySeparatrices=showInfinityStable||showInfinityUnstable
  const finiteData=useMemo(()=>showFiniteSeparatrices?finiteRarefactionSeparatrices(p,tauMin,tauMax):null,[showFiniteSeparatrices,p,tauMin,tauMax])
  const infinityBranches=useMemo(()=>showInfinitySeparatrices?infinityRarefactionSeparatrices(p,{tauMin,tauMax}):[],[showInfinitySeparatrices,p,tauMin,tauMax])
  const branchLabels=(branches,infinity,stable,unstable)=>branches.flatMap((branch,i)=>{
    if(!(branch.stable?stable:unstable)||branch.points.length<2||(infinity&&!branch.visibleInFiniteChart))return []
    const anchor=branch.points[Math.floor(branch.points.length*.5)]
    const subscript=infinity?'\\infty':String.raw`\Sigma_{${branch.singularityIndex+1}}`
    return [{...anchor,Y:infinity ? .062 : .043,id:`separatrix-${infinity}-${i}`,
      tex:`W^{${branch.stable?'s':'u'}}_{${subscript}}`,color:branch.stable?waveColors.rarefactionSlow:waveColors.rarefactionFast}]
  })
  const equilibriumMarkers=compositeEquilibria.map((q,i)=>({...q,zc:q.zc??2*Math.atan(q.z)/Math.PI,tex:q.tex??String.raw`\Sigma_{-,${i+1}}`,color:'#f5f7fb'}))
  const eventLocations=new Map()
  for(const q of compositeEvents){
    if(q.tau<tauMin||q.tau>tauMax||q.Y<YMin||q.Y>YMax)continue
    const key=[q.tau,q.Y,q.z].map(value=>value.toFixed(5)).join(',')
    if(!eventLocations.has(key))eventLocations.set(key,{...q,zc:2*Math.atan(q.z)/Math.PI})
  }
  const eventMarkers=[...eventLocations.values()].map((q,i)=>{
    const tangency=q.kind==='sonic-tangency',nearDS=q.kind==='near-double-sonic'
    return {...q,tex:`${tangency?'T':nearDS?'D':'C'}_{-,${i+1}}`,color:tangency?'#5eead4':nearDS?'#c084fc':'#fbbf24'}
  })
  const foldMarkers=compositeFolds.map((q,i)=>({...q,zc:2*Math.atan(q.z)/Math.PI,
    tex:`D_{-,${i+1}}`,color:'#67e8f9'}))
  const compositeMarkers=[...equilibriumMarkers,...eventMarkers.filter(q=>
    !compositeFolds.some(f=>Math.hypot(f.tau-q.tau,f.Y-q.Y,f.z-q.z)<1e-7)),...foldMarkers]
  // Its Q_k^{forw,+} may already be on as a sonic point: one point, one marker.
  const slowNonlocalEndpoint=showSlowNonlocalEnd?drawnSeededCurves.find(curve=>curve.kind==='nonlocal')?.endpoint:null
  const slowNonlocalEnd=slowNonlocalEndpoint&&!visibleJunctionMarkers.some(({tau,Y,zc})=>
    Math.hypot(tau-slowNonlocalEndpoint.tau,Y-slowNonlocalEndpoint.Y,zc-slowNonlocalEndpoint.zc)<1e-6)?slowNonlocalEndpoint:null
  const referencePointLabels=[
    ...(showForwardCharacteristicPoint?referenceMarkers.forward.filter(q=>q.branch==='slow').map(q=>({...q,tex:'P_s',fullTex:`${characteristicIntersectionNotation.forwardSlow.point}=${characteristicIntersectionNotation.forwardSlow.fibre}\\cap ${characteristicIntersectionNotation.forwardSlow.family}`,color:'#ff9f0a',callout:true,offsetX:20,offsetY:-30})):[]),
    ...(showBackwardCharacteristicPoint?referenceMarkers.backward.filter(q=>q.branch==='fast').map(q=>({...q,tex:'P_f',fullTex:`${characteristicIntersectionNotation.backwardFast.point}=${characteristicIntersectionNotation.backwardFast.fibre}\\cap ${characteristicIntersectionNotation.backwardFast.family}`,color:'#30d158',callout:true,offsetX:20,offsetY:-30})):[]),
    ...(showForwardFastCharacteristicPoint?characteristicMarkers.forward.filter(q=>q.branch==='fast').map(q=>({...q,tex:characteristicIntersectionNotation.forwardFast.point,fullTex:`${characteristicIntersectionNotation.forwardFast.point}=${characteristicIntersectionNotation.forwardFast.fibre}\\cap ${characteristicIntersectionNotation.forwardFast.family}`,color:'#ff9f0a',callout:true,offsetX:20,offsetY:-30})):[]),
    ...(showBackwardSlowCharacteristicPoint?characteristicMarkers.backward.filter(q=>q.branch==='slow').map(q=>({...q,tex:characteristicIntersectionNotation.backwardSlow.point,fullTex:`${characteristicIntersectionNotation.backwardSlow.point}=${characteristicIntersectionNotation.backwardSlow.fibre}\\cap ${characteristicIntersectionNotation.backwardSlow.family}`,color:'#30d158',callout:true,offsetX:20,offsetY:-30})):[]),
  ]
  const pointLabels=[
    ...(slowRarefactionCoincidence?[{...slowRarefactionCoincidence,Y:0,tex:notation.slowCoincidence,color:slowWaveArcColors.rarefaction}]:[]),
    ...(slowNonlocalEnd?[{...slowNonlocalEnd,tex:slowNonlocalEndTex,color:slowWaveArcColors.nonlocalShock}]:[]),
    ...(slowShockMinimum?[{...slowShockMinimum,tex:String.raw`P_{s,\min}`,color:slowWaveArcColors.localShock}]:[]),
    ...compositeMarkers,
    ...compositeSeparatrices.flatMap(({segments,stable,atInfinity,side},i)=>{
      const segment=segments.reduce((longest,current)=>current.length>longest.length?current:longest,[])
      if(segment.length<2)return []
      const {x,y,z}=segment[Math.floor(segment.length/2)]
      return [{tau:x,Y:y,zc:z,id:`composite-separatrix-label-${i}`,
        tex:`W^{${stable?'s':'u'}}_{${side==='plus'?'+':'-'}${atInfinity?',\\infty':''}}`,
        color:stable?waveColors.rarefactionSlow:waveColors.rarefactionFast}]
    }),
    ...branchLabels(finiteData?.separatrices??[],false,showFiniteStable,showFiniteUnstable),
    ...branchLabels(infinityBranches,true,showInfinityStable,showInfinityUnstable),
    ...finiteSingularities.map((q,i)=>({...q,Y:0,tex:String.raw`\Sigma_{${i+1}}`,description:'Singularidade finita do campo de rarefação',color:'#f5f7fb'})),
    ...(hasInfinitySingularity?[-1,1].map(sign=>({tau:0,Y:0,zc:sign*.998,tex:String.raw`\Sigma_\infty^{${sign<0?'-':'+'}}`,description:'Singularidade do campo de rarefação no infinito',color:'#f5f7fb',offsetX:8,offsetY:sign>0?3:-19,keepOffset:true})):[]),
    ...ksDs.map((q,i)=>{
      const tex=ksDs.length>1?String.raw`\mathrm{DS}_{${i+1},s}`:String.raw`\mathrm{DS}_s`
      return {...q,tex,fullTex:tex+String.raw`=K_s\cap\mathcal{DS}`,
        description:'Composta lenta na dupla sônica',color:slowWaveArcColors.composite}
    }),
    ...(rarefactionJoin?[{tau:rarefactionJoin[0],Y:rarefactionJoin[1],zc:rarefactionJoin[2],tex:"P_{r,K}",color:"#ffcf70",callout:true,offsetX:-46,offsetY:-64}]:[]),
    ...(slowMiddlePosition?[{tau:slowMiddlePosition[0],Y:slowMiddlePosition[1],zc:slowMiddlePosition[2],tex:"P_{M,s}",color:"#ffffff",callout:true,offsetX:-48,offsetY:18}]:[]),
    ...fastEndpoints.map(q=>({...q,color:q.color??'#45ef81'})),
    ...(showMiddlePoint?middlePositions:[]).map(([tau,Y,zc],i)=>({tau,Y,zc,color:"#ffffff",tex:middlePositions.length>1?`P_{M,${i+1}}`:'P_M'})),
    ...visibleJunctionMarkers.filter(q=>q.label||q.index).map(q=>({...q,tex:q.label??`Q_{${q.index}}`,offsetY:q.offsetY??(q.label==='J_{1,s}'?8:-20)})),
    ...(showSonicCharacteristic&&sonicCharacteristicPoint?[{tau:sonicCharacteristicPoint[0],Y:sonicCharacteristicPoint[1],zc:sonicCharacteristicPoint[2],
      ...sonicPoint(sonicLabels.characteristicPoint),color:'#f472b6',callout:true,offsetX:22,offsetY:22}]:[]),
    ...(showSonicInflection&&sonicInflection?[{...sonicInflection,Y:0,...sonicPoint(sonicLabels.inflectionPoint),color:sonicRarefactionColor,callout:true,offsetX:-24,offsetY:-28}]:[]),
    ...(showSonicIntersection&&sonicCompositeEnd?[{...sonicCompositeEnd,...sonicPoint(sonicLabels.compositeIntersection),
      color:sonicCompositeColor,callout:true,offsetX:25,offsetY:-25}]:[]),
    ...(compositeBackwardEnd?[{...compositeBackwardEnd,...sonicPoint(sonicLabels.backwardFromCompositeEnd),
      color:compositeBackwardColor,callout:true,offsetX:25,offsetY:25}]:[]),
    ...(terminalShockEnd?[{...terminalShockEnd,tex:terminalShockLabel,
      color:slowWaveArcColors.nonlocalShock,callout:true,offsetX:20,offsetY:-22}]:[]),
  ]
  const {get,setEvents,gl}=useThree()
  const [dragCurve,setDragCurve]=useState(null)
  const [hoveredForwardLead,setHoveredForwardLead]=useState(null)
  const [pinnedForwardLead,setPinnedForwardLead]=useState(null)
  const [pinnedKSSources,setPinnedKSSources]=useState(false)
  useEffect(()=>setPinnedKSSources(false),[inspectionPicking,ksConnection])
  const canPreviewForwardLead=Boolean(inspectionPicking&&showForwardNonlocalLead&&forwardNonlocalLead)
  const forwardSourcePinned=canPreviewForwardLead&&pinnedForwardLead===forwardNonlocalLead
  const showForwardSource=canPreviewForwardLead&&(forwardSourcePinned||hoveredForwardLead===forwardNonlocalLead)
  useEffect(()=>{
    setHoveredForwardLead(null)
    setPinnedForwardLead(null)
  },[inspectionPicking,showForwardNonlocalLead,forwardNonlocalLead])
  const forwardSourceCurves=useMemo(()=>seededCurves.filter(curve=>curve.family==='slow'&&
    (!curve.kind||['rarefaction','composite'].includes(curve.kind))&&curve.points.length>1),[seededCurves])
  const forwardSourceFan=forwardSourceCurves.find(curve=>!curve.kind)
  const previewInflection=showForwardSource&&!visibleJunctionMarkers.some(q=>q.label==='J_{1,s}')
    ?forwardSourceFan?.end??forwardSourceFan?.points.at(-1):null
  const [hoveredReflectedShock,setHoveredReflectedShock]=useState(null)
  const [pinnedReflectedShock,setPinnedReflectedShock]=useState(null)
  const reflectedSourcePinned=Boolean(inspectionPicking&&showReflectedSonicShock&&
    pinnedReflectedShock===reflectedSonicConnection)
  const showReflectedSource=Boolean(inspectionPicking&&showReflectedSonicShock&&
    (reflectedSourcePinned||hoveredReflectedShock===reflectedSonicConnection))
  useEffect(()=>{
    setHoveredReflectedShock(null)
    setPinnedReflectedShock(null)
  },[inspectionPicking,showReflectedSonicShock,reflectedSonicConnection])
  const fullReflectedRarefaction=reflectedFan
  const reflectedRarefactionTail=showReflectedSource&&fullReflectedRarefaction?{
    ...fullReflectedRarefaction,
    points:[reflectedSonicConnection.point,
      ...fullReflectedRarefaction.points.slice(reflectedSonicConnection.rarefaction.length-1)],
  }:null
  const reflectedSourceCurves=showReflectedSource?[
    reflectedRarefactionTail,
    reflectedThroughMiddle.find(arc=>arc.kind==='composite'),
  ].filter(arc=>arc?.points.length>1):[]
  const previewReflectedInflection=showReflectedSource&&!visibleJunctionMarkers.some(q=>q.id==='fast-inflection-end')
    ?rightJunctions.fastInflectionEnd:null
  const showAnyInspectionHugoniot=showInspectionHugoniotMinus||showInspectionHugoniotPlus
  const inspectedWaveState=useMemo(()=>showAnyInspectionHugoniot&&inspectionPicking&&inspectionPoint
    ?waveState(inspectionPoint.tau,inspectionPoint.Y,projectiveZ(inspectionPoint.zc),p):null,
  [showAnyInspectionHugoniot,inspectionPicking,inspectionPoint,p])
  // Where the backward Hugoniot of the inspected U₊ (the π₊ fibre through P)
  // meets the characteristic surface Y=0: one point per family, C_s and C_f.
  const inspectedBackwardCharacteristic=useMemo(()=>showInspectionHugoniotPlus&&inspectedWaveState?.kind==='regular'
    ?fibreCharacteristicMarkers(inspectedWaveState.Up,p).filter(q=>q.branch==='slow'||q.branch==='fast'):[],
  [showInspectionHugoniotPlus,inspectedWaveState,p])
  const inspectedBackwardCharacteristicLabels=inspectedBackwardCharacteristic.map(q=>{
    const family=q.branch==='slow'?'s':'f'
    return {...q,tex:String.raw`P_{${family}}^{+}`,
      fullTex:String.raw`P_{${family}}^{+}=\mathcal H^{\mathrm{back}}(U_+)\cap\mathcal C_{${family}}`,
      description:`Interseção da Hugoniot backward de U₊ com a característica ${q.branch==='slow'?'lenta':'rápida'}`,
      color:'#30d158',offsetY:-16}
  })
  const selectedDragCurve=inspectionPoint&&dragCurve&&dragCurve.id===inspectionCurveId?dragCurve:null
  const nativeInspectionPoint=useRef(null)
  useEffect(()=>{
    if(!inspectionPicking)return
    const {events,raycaster}=get()
    const previousLineParameters=raycaster.params.Line2
    raycaster.params.Line2={...previousLineParameters,threshold:8}
    setEvents({filter:prioritizeInspectionTargets})
    return ()=>{
      if(previousLineParameters)raycaster.params.Line2=previousLineParameters
      else delete raycaster.params.Line2
      setEvents({filter:events.filter})
    }
  },[get,setEvents,inspectionPicking])
  const pickCurve=(label,physicalY,onModifiedClick)=>{
    if(!onInspectCurve)return {}
    const onClick=event=>{
      if(event.delta>4)return
      const sample=event.pointOnLine??event.point
      const projected=sample.clone().project(event.camera)
      const bounds=gl.domElement.getBoundingClientRect()
      const clickX=event.nativeEvent.clientX-bounds.left
      const clickY=event.nativeEvent.clientY-bounds.top
      const dx=(projected.x+1)*bounds.width/2-clickX
      const dy=(1-projected.y)*bounds.height/2-clickY
      if(Math.hypot(dx,dy)>5){
        onClearInspection?.()
        return
      }
      event.stopPropagation()
      if(onModifiedClick?.(event))return
      const {x,y,z}=sample
      const point={tau:x/axisScale.tau,Y:physicalY??y/axisScale.Y,zc:z/axisScale.zc}
      const segments=inspectionCurveSegments(event.object,event.index)
      const id=segments.length?Symbol():null
      setDragCurve(id?{id,segments,matrix:event.object.matrixWorld.clone(),label,physicalY,displayY:physicalY===undefined?undefined:y/axisScale.Y}:null)
      onInspectCurve(point,label,id)
    }
    onClick.inspectionCurve={label,physicalY}
    return {onClick}
  }
  const inspectIntersection=(q,event)=>{
    if(!inspectionPicking||!event?.nativeEvent?.ctrlKey){
      setPoint(q)
      onInspectPoint?.(q)
      return
    }
    const point={tau:q.tau,Y:q.Y,zc:q.zc}
    const attachments=[]
    for(const hit of event.intersections){
      const descriptor=hit.object.userData.inspectionCurve
      if(!descriptor)continue
      const {label,physicalY}=descriptor
      const sample=hit.pointOnLine??hit.point
      const distance=Math.hypot(sample.x/axisScale.tau-point.tau,
        (physicalY??sample.y/axisScale.Y)-point.Y,sample.z/axisScale.zc-point.zc)
      if(distance>=.025)continue
      const segments=inspectionCurveSegments(hit.object,hit.index)
      if(!segments.length)continue
      attachments.push({distance,segments,matrix:hit.object.matrixWorld.clone(),label,physicalY,
        displayY:physicalY===undefined?undefined:sample.y/axisScale.Y})
    }
    attachments.sort((a,b)=>a.distance-b.distance)
    const attachment=attachments.length?{...attachments[0],id:Symbol(),anchor:point,options:attachments}:null
    nativeInspectionPoint.current=point
    setDragCurve(attachment)
    onInspectCurve(point,q.inspectionLabel??null,attachment?.id,q.inspectionNote)
    onInspectPoint?.(q)
  }
  const inspectMarker=([tau,Y,zc],event,inspectionLabel)=>inspectIntersection({tau,Y,zc,inspectionLabel},event)
  const ksPoints=ksConnection?[
    ['PK','P_K',ksConnection.PK],['PMs','P_{M,s}',ksConnection.PMs],['PM','P_M',ksConnection.PM],
  ].filter(([id])=>ksArcVisibility[id]!==false):[]
  const showKSCompositeEnd=ksArcVisibility.compositeRemainder||(ksCompositeEndAtNonlocal&&showNonlocalShock)
  const ksCompositeEnd=showKSCompositeEnd&&!visibleJunctionMarkers.some(marker=>marker.label===ksCompositeEndTex)
    ?ksConnection?.compositeRemainder.at(-1):null
  return <>
    <PointScreenAnchors labels={[...referencePointLabels,...inspectedBackwardCharacteristicLabels,
      ...ksPoints.map(([,tex,[tau,Y,zc]])=>({tex,tau,Y,zc,color:'#ffffff',offsetY:-16})),
      ...pointLabels,
      ...(ksCompositeEnd?[{tex:ksCompositeEndTex,tau:ksCompositeEnd[0],Y:ksCompositeEnd[1],zc:ksCompositeEnd[2],
        color:slowWaveArcColors.composite,offsetY:-16}]:[]),
      ...(reflectedPK?[{...reflectedPK,tex:'P_K',color:'#ffd60a',offsetY:-16}]:[]),
      ...(previewReflectedInflection?[{...previewReflectedInflection,tex:String.raw`(J_f)^\dagger`,
        color:'#30d158',callout:true,keepOffset:true,offsetX:-42,offsetY:18}]:[]),
      ...(previewInflection?[{...previewInflection,Y:0,tex:'J_{1,s}',color:'#ffffff',offsetY:8}]:[])]}
      axisScale={axisScale} onPositions={onPointLabelPositions}/>
    <color attach="background" args={[lightTheme?'#eaf0f4':'#0b1018']}/>
    <ambientLight intensity={.76}/>
    <directionalLight position={[5,6,8]} intensity={1.42}/>
    <directionalLight position={[-4,-5,-6]} intensity={.62}/>
    <group scale={[axisScale.tau,axisScale.Y,axisScale.zc]}>
    {previewWaveStage&&(diagnostic?.fromMiddle?.[previewWaveStage]||diagnostic?.[previewWaveStage]&&!diagnostic.hidden[previewWaveStage])&&
      previewArcs.filter(([points])=>points.length>1).map(([points,kind],index)=>
        <WaveLine key={index} kind={kind} points={points.map(q=>Array.isArray(q)?q:[q.tau,q.Y??0,q.zc])}
          color={lightTheme?'#ffe78c':'#fff0ac'} lineWidth={6}
          depthTest={false} depthWrite={false} renderOrder={60} raycast={()=>null}/>)}
    <CharacteristicHugoniotPoints onChangeRiemannState={onChangeRiemannState} states={riemannStates} p={p} axisScale={axisScale} showForward={showForwardCharacteristicPoint} showBackward={showBackwardCharacteristicPoint} showForwardFast={showForwardFastCharacteristicPoint} showBackwardSlow={showBackwardSlowCharacteristicPoint} onSelect={inspectIntersection} inspectionPicking={inspectionPicking}/>
    <CharacteristicSurface pickCurve={pickCurve} sharedLoci={sharedLoci} {...{tauMin,tauMax,p,point,setPoint}} showSlow={showCharacteristicSlow&&(surfaceIsolation==='all'||surfaceIsolation==='characteristic')} showFast={showCharacteristicFast&&(surfaceIsolation==='all'||surfaceIsolation==='characteristic')} showCoincidence={showCoincidence} surfaceOpacity={surfaceOpacity} onInspectPoint={onInspectPoint}/>
    <group name="auxiliary-constructions-before-chain">
    {[
      [showFullSlowComposite,fullSlowComposite,slowWaveArcColors.composite,'Composta lenta completa'],
      [showFullFastComposite,fastArcs.find(arc=>arc.kind==='composite'),reflectedFastArcColors.composite,'Composta rápida completa'],
      [showFullReflectedComposite,fullReflectedComposite,reflectedFastArcColors.composite,'Composta rápida refletida completa'],
    ].map(([visible,arc,color,label])=>visible&&arc&&<WaveLine key={label} kind="composite"
      points={arc.points.map(({tau,Y,zc})=>[tau,Y,zc])} color={color} emphasis="auxiliary" renderOrder={43}
      {...pickCurve(label)}/>)}
    {ksConnection&&<group name="native-ks-connection">
      {ksReflectedArcs.filter(({id})=>ksArcVisibility[id]).map(({id,kind,points})=>
        <WaveLine key={id} {...{kind}} points={points.map(({tau,Y,zc})=>[tau,Y,zc])}
          color={reflectedFastArcColors[kind]} emphasis="auxiliary" depthTest={false} renderOrder={54}
          {...pickCurve(reflectedInspectionNames[kind])}/>)}
      {ksConnection.sourceArcs.filter(({kind})=>ksArcVisibility[kind]!==false).map(({kind,points})=><WaveLine key={kind} kind={kind} points={points}
        {...pickCurve(kind==='composite'?'Composta lenta':'Rarefação lenta')}
        color={kind==='composite'?slowWaveArcColors.composite:slowWaveArcColors.rarefaction}
        emphasis={pinnedKSSources?'solution':'auxiliary'} depthTest={false} renderOrder={54}/>)}
      {ksArcVisibility.compositeRemainder&&ksConnection.compositeRemainder.length>1&&
        <WaveLine kind="composite" points={ksConnection.compositeRemainder} color={slowWaveArcColors.composite}
          emphasis="auxiliary" renderOrder={54} {...pickCurve('Continuação da composta lenta')}/>}
      {ksCompositeEnd&&<group position={ksCompositeEnd} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
        <ScientificPoint3D radius={.032} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.composite} onSelect={event=>inspectMarker(ksCompositeEnd,event)}/>
      </group>}
      {ksArcVisibility[1]!==false&&<AuxiliaryArc points={ksConnection.arcs[1]} color={slowWaveArcColors.localShock}
        pick={pickCurve('Arco auxiliar: Hugoniot forward da composta',undefined,event=>{
          if(!inspectionPicking||!event.nativeEvent.ctrlKey)return false
          setPinnedKSSources(value=>!value)
          return true
        })}/>}
      {ksConnection.arcs.map((points,i)=>i!==1&&ksArcVisibility[i]!==false&&<WaveLine key={i} kind={['rarefaction','shock','intermediateHugoniot','shock'][i]} points={points}
        color={[slowWaveArcColors.rarefaction,slowWaveArcColors.localShock,intermediateHugoniotColor(lightTheme),ksReflectedShockColor(lightTheme)][i]}
        {...pickCurve(['Rarefação lenta da KS',null,'Conexão intermediária da KS','Choque rápido refletido da KS'][i])}
        emphasis="solution" depthTest={false} renderOrder={56}/>)}
      {ksPoints.map(([id,,position])=><group key={id} position={position}
        scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
        <ScientificPoint3D radius={.032} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color="#ffffff"
          onSelect={event=>inspectMarker(position,event,{
            PK:'Junção sônica da onda lenta',PMs:'Ponto intermediário na onda lenta',PM:'Ponto intermediário na variedade',
          }[id])}/>
      </group>)}
    </group>}
    {[...btMinusSaturation.map(positions=>[positions,waveColors.saturatedBtMinusBackward]),
      ...btPlusSaturation.map(positions=>[positions,waveColors.saturatedBtPlusForward]),
      ...hysteresisSaturationForward.map(positions=>[positions,waveColors.saturatedHysteresisMinusForward]),
      ...hysteresisSaturationBackward.map(positions=>[positions,waveColors.saturatedHysteresisMinusBackward]),
      ...hysteresisPlusSaturationForward.map(positions=>[positions,waveColors.saturatedHysteresisPlusForward]),
      ...hysteresisPlusSaturationBackward.map(positions=>[positions,waveColors.saturatedHysteresisPlusBackward]),
      [coincidenceSaturationForward,waveColors.saturatedCoincidence],[coincidenceSaturationBackward,waveColors.saturatedCoincidencePlus]]
      .map(([positions,color],index)=>positions?.length>0&&surfaceIsolation==='all'&&<mesh key={`coincidence-saturation-${index}`} raycast={()=>null}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
        <meshBasicMaterial color={color} side={DoubleSide} transparent opacity={surfaceOpacity} depthWrite={false}/>
      </mesh>)}
    {intermediatePatches.map((positions,index)=>positions.length>0&&<mesh key={index} raycast={()=>null}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
      <meshBasicMaterial color="#31cbb8" side={DoubleSide} transparent opacity={surfaceOpacity} depthWrite={false}/>
    </mesh>)}
    {fastArcs.filter(({kind})=>visibleFastArcs[kind]).map(({kind,points},index)=>{
      const decreasing=kind==='rarefaction'
      const arrow=waveArcArrow(points,!decreasing,axisScale)
      const color=reflectedFastArcColors[kind]
      return <group key={index}>
        <WaveLine kind={kind} {...pickCurve('Onda rápida')} points={points.map(q=>[q.tau,q.Y??0,q.zc])} color={color} depthTest={false} renderOrder={52}/>
        {arrow&&<ArrowOnCurve points={points} p={p} color={color} axisScale={axisScale} {...arrow} directionSign={decreasing?-1:1}/>}
      </group>
    })}
    {showReflectedSonicShock&&<group
      onPointerOver={inspectionPicking?event=>{event.stopPropagation();setHoveredReflectedShock(reflectedSonicConnection)}:undefined}
      onPointerOut={inspectionPicking?()=>setHoveredReflectedShock(null):undefined}>
      <WaveLine kind="shock" {...pickCurve('Choque sônico rápido refletido',undefined,event=>{
        if(!inspectionPicking||!event.nativeEvent.ctrlKey)return false
        setPinnedReflectedShock(current=>current===reflectedSonicConnection?null:reflectedSonicConnection)
        return true
      })}
        points={reflectedSonicConnection.shock.map(q=>[q.tau,q.Y,q.zc])} color={reflectedFastArcColors['local-shock']}
        emphasis="solution" depthTest={false} renderOrder={56}/>
    </group>}
    {reflectedSourceCurves.map(arc=>{
      const points=arc.points.map(q=>[q.tau,q.Y??0,q.zc])
      return <group key={arc.kind}>
        <WaveLine kind={arc.kind} raycast={()=>null} points={points} color={reflectedFastArcColors[arc.kind]}
          depthTest={false} renderOrder={62}/>
        {reflectedSourcePinned&&<InspectionCurveTarget points={points} {...pickCurve(reflectedInspectionNames[arc.kind])}/>}
      </group>
    })}
    {previewReflectedInflection&&<group position={[previewReflectedInflection.tau,0,previewReflectedInflection.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.03} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={reflectedFastArcColors.rarefaction} inspectionPriority={reflectedSourcePinned}
        onSelect={reflectedSourcePinned?event=>inspectIntersection({...previewReflectedInflection,Y:0,inspectionLabel:'Inflexão da rarefação rápida refletida'},event):undefined}/>
    </group>}
    {reflectedPK&&<group position={[reflectedPK.tau,0,reflectedPK.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.032} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color="#ffd60a" onSelect={event=>inspectIntersection(reflectedPK,event)}/>
    </group>}
    {middleStretches.filter(({wave})=>wave==='slow'?showForwardShockArc||showLeftSeededRarefaction:showReflectedFastWave).map(({wave,kind,points},index)=>{
      const linePoints=points.map(q=>[q.tau,q.Y,q.zc])
      const color=wave==='slow'?slowWaveArcColors[kind==='composite'?'composite':'localShock']:
        reflectedFastArcColors[kind==='composite'?'composite':'local-shock']
      return <group key={`middle-${index}`} userData={{kind:'middle-stretch',wave}}>
        <WaveLine kind={kind} points={linePoints} color={color} emphasis="solution" depthTest={false} renderOrder={52}/>
        <InspectionCurveTarget points={linePoints} {...pickCurve(wave==='slow'?'Onda lenta ligada ao estado intermediário':'Onda rápida refletida ligada ao estado intermediário')}/>
      </group>
    })}
    {showReflectedFastWave&&drawnReflectedArcs.filter(({kind})=>!hiddenReflectedArcs[kind]).map(({kind,points,endsAtMiddle},index)=>{
      const decreasing=kind==='rarefaction'
      const arrow=waveArcArrow(points,!decreasing,axisScale)
      const color=reflectedFastArcColors[kind]
      const linePoints=points.map(q=>[q.tau,q.Y,q.zc])
      const reflectedPick=pickCurve(reflectedInspectionNames[kind])
      return <group key={index}>
        <WaveLine kind={kind} points={linePoints} color={color}
          emphasis={endsAtMiddle?'solution':'auxiliary'} depthTest={false} renderOrder={52}/>
        <InspectionCurveTarget points={linePoints} {...reflectedPick}/>
        {arrow&&<ArrowOnCurve points={points} p={p} color={color} axisScale={axisScale} {...arrow} directionSign={decreasing?-1:1}/>}
      </group>
    })}
    {fastEndpoints.map((q,index)=><group key={index} position={[q.tau,q.Y,q.zc]} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.033} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={q.color??'#45ef81'} onSelect={event=>inspectIntersection(q,event)}/>
    </group>)}
    {showMiddlePoint&&middlePositions.map((position,i)=><group key={i} position={position} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.043} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color="#ffffff" onSelect={event=>inspectMarker(position,event)}/>
    </group>)}
    {slowMiddlePosition&&<group position={slowMiddlePosition} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.043} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color="#ffffff" onSelect={event=>inspectMarker(slowMiddlePosition,event)}/>
    </group>}
    {ksDs.map(q=><group key={q.zc} position={[q.tau,q.Y,q.zc]} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.032} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.composite} onSelect={event=>inspectMarker([q.tau,q.Y,q.zc],event)}/>
    </group>)}
    {rarefactionJoin&&<group position={rarefactionJoin} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.038} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color="#ffcf70" onSelect={event=>inspectMarker(rarefactionJoin,event)}/>
    </group>}
    {showSlowCompositeConnection&&<>
      <DashDotLine points={compositeForwardArc} color={intermediateHugoniotColor(lightTheme)} lineWidth={2.2} renderOrder={53}/>
      <InspectionCurveTarget points={compositeForwardArc} connectionArc {...pickCurve('Hugoniot forward intermediária')}/>
    </>}
    {backwardArc.length>1&&<WaveLine kind="intermediateHugoniot" emphasis="solution" {...pickCurve('Hugoniot backward intermediária')} points={backwardArc}
      color={intermediateHugoniotColor(lightTheme)} depthTest={false} renderOrder={56}/>}
    {showSonicBackward&&sonicBackwardArc.length>1&&<AuxiliaryArc pick={pickCurve('Arco auxiliar: Hugoniot backward da junção sônica')}
      points={sonicBackwardArc} color="#f472b6"/>}
    {showSonicCharacteristic&&sonicCharacteristicPoint&&<group position={sonicCharacteristicPoint} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color="#f472b6" onSelect={event=>inspectMarker(sonicCharacteristicPoint,event)}/>
    </group>}
    {showSonicRarefaction&&sonicRarefaction?.points.length>1&&<Line {...pickCurve('Rarefação da junção sônica')}
      points={sonicRarefaction.points.map(({tau,zc})=>[tau,0,zc])}
      color={sonicRarefactionColor} lineWidth={3} depthTest={false} renderOrder={55}/>}
    {sonicRarefactionArrow&&<ArrowOnCurve points={sonicRarefaction.points} p={p} color={sonicRarefactionColor}
      axisScale={axisScale} {...sonicRarefactionArrow}/>}
    {showSonicInflection&&sonicInflection&&<group position={[sonicInflection.tau,0,sonicInflection.zc]} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={sonicRarefactionColor}
        onSelect={event=>inspectIntersection({...sonicInflection,Y:0},event)}/>
    </group>}
    {showSonicComposite&&sonicComposite?.points.length>1&&<WaveLine kind="composite" {...pickCurve('Composta da junção sônica')}
      points={sonicComposite.points.map(({tau,Y,zc})=>[tau,Y,zc])}
      color={sonicCompositeColor} depthTest={false} renderOrder={56}/>}
    {showSonicForward&&sonicComposite?.forwardArc.length>1&&<AuxiliaryArc pick={pickCurve('Arco auxiliar: Hugoniot forward da composta')}
      points={sonicComposite.forwardArc} color="#ffcf70"/>}
    {showSonicForwardLead&&sonicForwardLead.length>1&&<AuxiliaryArc pick={pickCurve('Arco auxiliar: Hugoniot forward de Q⁺ ao choque não local')}
      points={sonicForwardLead} color={slowWaveArcColors.localShock}/>}
    {showCompositeBackward&&compositeBackwardArc&&<AuxiliaryArc pick={pickCurve('Arco auxiliar: Hugoniot backward da composta')}
      points={compositeBackwardArc.points} color={compositeBackwardColor}/>}
    {showTerminalNonlocalShock&&terminalShockPoints.length>1&&<WaveLine kind="shock" {...pickCurve('Choque não local')}
      points={terminalShockPoints.map(({tau,Y,zc})=>[tau,Y,zc])}
      color={slowWaveArcColors.nonlocalShock} emphasis="solution" depthTest={false} renderOrder={58}/>}
    {terminalShockArrow&&<ArrowOnCurve points={terminalShockPoints} p={p}
      color={slowWaveArcColors.nonlocalShock} axisScale={axisScale} {...terminalShockArrow}/>}
    {slowNonlocalEnd&&<group position={[slowNonlocalEnd.tau,slowNonlocalEnd.Y,slowNonlocalEnd.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.nonlocalShock}
        onSelect={event=>inspectIntersection(slowNonlocalEnd,event)}/>
    </group>}
    {terminalShockEnd&&<group position={[terminalShockEnd.tau,terminalShockEnd.Y,terminalShockEnd.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.nonlocalShock}
        onSelect={event=>inspectMarker([terminalShockEnd.tau,terminalShockEnd.Y,terminalShockEnd.zc],event)}/>
    </group>}
    {compositeBackwardEnd&&<group position={[compositeBackwardEnd.tau,compositeBackwardEnd.Y,compositeBackwardEnd.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={compositeBackwardColor}
        onSelect={event=>inspectMarker([compositeBackwardEnd.tau,compositeBackwardEnd.Y,compositeBackwardEnd.zc],event)}/>
    </group>}
    {showSonicIntersection&&sonicCompositeEnd&&<group position={[sonicCompositeEnd.tau,sonicCompositeEnd.Y,sonicCompositeEnd.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={sonicCompositeColor}
        onSelect={event=>inspectMarker([sonicCompositeEnd.tau,sonicCompositeEnd.Y,sonicCompositeEnd.zc],event)}/>
    </group>}
    <StateFibres pickCurve={pickCurve} U={riemannStates?.left} p={p} showMinus={showLeftRiemannFibre} showPlus={showReflectedLeftFibre} plusLabel="Hugoniot forward refletida de U L" colorOverride="#ff9f0a"/><StateFibres pickCurve={pickCurve} U={riemannStates?.right} p={p} showMinus={showReflectedRightFibre} showPlus={showRightRiemannFibre} minusLabel="Hugoniot backward refletida de U R" colorOverride="#30d158"/>
    {showForwardNonlocalLead&&forwardNonlocalLead&&<group
      onPointerOver={inspectionPicking?event=>{event.stopPropagation();setHoveredForwardLead(forwardNonlocalLead)}:undefined}
      onPointerOut={inspectionPicking?()=>setHoveredForwardLead(null):undefined}>
      {/* Auxiliary, not a wave: the shock speed falls and rises along it. Fine dots, as the Hugoniot loci. */}
      <Line {...pickCurve('Arco auxiliar: Hugoniot forward de P_s à junção sônica',undefined,event=>{
        if(!inspectionPicking||!event.nativeEvent.ctrlKey)return false
        setPinnedForwardLead(current=>current===forwardNonlocalLead?null:forwardNonlocalLead)
        return true
      })}
        points={forwardNonlocalLead.points.map(q=>[q.tau,q.Y,q.zc])}
        lineWidth={6} color={slowWaveArcColors.localShock} transparent opacity={0} depthTest={false}/>
      {/* Drawn as round dots of fixed screen size; the invisible line above keeps it pickable. */}
      <DottedLine points={forwardNonlocalLead.points.map(q=>[q.tau,q.Y,q.zc])} color={slowWaveArcColors.localShock}
        size={4.5} spacing={9} opacity={.8} depthTest={false} renderOrder={70}/>
    </group>}
    {showForwardSource&&forwardSourceCurves.map((curve,index)=>{
      const points=curve.points.map(q=>[q.tau,q.Y??0,q.zc])
      const composite=curve.kind==='composite'
      return <group key={index}>
        <WaveLine kind={curve.kind} points={points} raycast={()=>null}
          color={composite?slowWaveArcColors.composite:slowWaveArcColors.rarefaction}
          depthTest={false} renderOrder={62}/>
        {forwardSourcePinned&&<InspectionCurveTarget points={points} {...pickCurve(composite?'Composta lenta':'Rarefação lenta')}/>}
      </group>
    })}
    {previewInflection&&<group position={[previewInflection.tau,0,previewInflection.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.03} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.rarefaction} inspectionPriority={forwardSourcePinned}
        onSelect={forwardSourcePinned?event=>inspectIntersection({...previewInflection,Y:0,inspectionLabel:'Inflexão da rarefação lenta'},event):undefined}/>
    </group>}
    {(ksConnection?seededCurves:drawnSeededCurves).filter(q=>q.kind==='composite'?!ksConnection&&showSeededKs:q.kind==='nonlocal'&&showNonlocalShock).filter(q=>q.points.length>1).map((curve,i)=>{
      const color=curve.kind==='nonlocal'?slowWaveArcColors.nonlocalShock:slowWaveArcColors.composite
      const arrow=waveArcArrow(curve.points,false,axisScale)
      return <group key={`ks-${i}`}><WaveLine kind={curve.kind} {...pickCurve(curve.kind==='nonlocal'?'Choque lento não local':'Composta lenta')} points={curve.points.map(q=>[q.tau,q.Y,q.zc])} color={color} emphasis={seededCurves.includes(curve)?'auxiliary':'solution'} depthTest={false} renderOrder={48}/>{arrow&&<ArrowOnCurve points={curve.points} p={p} color={color} axisScale={axisScale} {...arrow}/>}</group>
    })}
    {showForwardShockArc&&(middleCandidate?.kind==='two-shock'?(hasSSSlowSegment?ssLocalShockArcs:ssNativeSlowArcs):drawnForwardShocks).map(points=>{const arrow=middleCandidate?.kind!=='two-shock'&&forwardShockArcs[0]?.at(-1)?.selectedShockEndpoint?null:waveArcArrow(points,false,axisScale);return <group key={points[1].zc}><WaveLine kind="shock" {...pickCurve('Choque lento')} points={points.map(q=>[q.tau,q.Y,q.zc])} color={slowWaveArcColors.localShock} depthTest={false} renderOrder={49}/>{arrow&&<ArrowOnCurve points={points} p={p} color={slowWaveArcColors.localShock} axisScale={axisScale} {...arrow}/>}</group>})}
    {slowShockMinimum&&middleCandidate?.kind!=='two-shock'&&<group position={[slowShockMinimum.tau,slowShockMinimum.Y,slowShockMinimum.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.localShock} onSelect={event=>inspectIntersection(slowShockMinimum,event)}/>
    </group>}
    {visibleJunctionMarkers.map((q,i)=><group renderOrder={61} key={`wave-junction-${i}`} position={[q.tau,q.Y,q.zc]} scale={[axisScale.tau,axisScale.Y,axisScale.zc].map(v=>1/Math.max(Math.abs(v||1),1e-8))}><ScientificPoint3D radius={.03} pixelRadius={WAVE_POINT_PIXEL_RADIUS} hitRadiusScale={inspectionPicking&&q.kind==='inflectionCoincidence'?3:1} shape={q.shape} color={q.color} onSelect={event=>inspectIntersection(q,event)}/></group>)}
    {slowRarefactionCoincidence&&<group position={[slowRarefactionCoincidence.tau,0,slowRarefactionCoincidence.zc]} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.035} pixelRadius={WAVE_POINT_PIXEL_RADIUS} color={slowWaveArcColors.rarefaction}
        onSelect={event=>inspectMarker([slowRarefactionCoincidence.tau,0,slowRarefactionCoincidence.zc],event)}/>
    </group>}
    </group>
    <group name="auxiliary-constructions-after-chain">
    {slowSonicConnection&&showForwardShockArc&&<WaveLine kind="shock" color={slowWaveArcColors.localShock}
      points={slowSonicConnection.shock.map(q=>[q.tau,q.Y,q.zc])} {...pickCurve('Choque sônico lento da KK')}
      depthTest={false} renderOrder={49}/>}
    <SeededRarefactions pickCurve={pickCurve} axisScale={axisScale}
      curves={slowSonicConnection?drawnSeededCurves.map(curve=>curve===slowRarefaction?{...curve,points:slowSonicConnection.rarefaction}:curve):drawnSeededCurves}
      p={p} showFull={showFullPsRarefaction} showLeft={showLeftSeededRarefaction} showRight={showRightSeededRarefaction}/>
    <RarefactionField pickCurve={pickCurve} {...{p,tauMin,tauMax,axisScale,lightTheme}} visible={showRareCurves}/>
    {compositeMarkers.map(q=><group key={q.tex} position={[q.tau,q.Y,q.zc]} scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.026} color={q.color} onSelect={event=>inspectMarker([q.tau,q.Y,q.zc],event)}/>
    </group>)}
    {compositeSeparatrices.flatMap(({segments,stable},i)=>segments.filter(segment=>segment.length>1).map((segment,j)=>
      <Line {...pickCurve(stable?'Separatriz composta estável':'Separatriz composta instável')} key={`composite-separatrix-${i}-${j}`} points={segment.map(({x,y,z})=>[x,y,z])}
        color={stable?waveColors.rarefactionSlow:waveColors.rarefactionFast}
        lineWidth={3.2} depthTest={false} renderOrder={18}/>
    ))}
    <CompositeFields pickCurve={pickCurve} {...{p,axisScale,tauMin,tauMax,YMin,YMax,showKMinusArrows}} geometry={compositeGeometry} showMinus={showKMinus} showPlus={showKPlus}/>
    <RarefactionSingularities pickCurve={inspectionPicking?pickCurve:undefined} data={finiteData} singularities={finiteSingularities} {...{p,tauMin,tauMax,selectedSingularity,setSelectedSingularity,onSelectCurve,axisScale}} visible={showRarefaction||showFiniteStable||showFiniteUnstable} showMarkers={showRarefaction} showStable={showFiniteStable} showUnstable={showFiniteUnstable}/>
    <InfinityRarefactionSingularity pickCurve={inspectionPicking?pickCurve:undefined} separatrices={infinityBranches} {...{p,tauMin,tauMax,selectedSingularity,setSelectedSingularity,onSelectCurve,axisScale}} visible={showInfinityMarkers||showInfinityStable||showInfinityUnstable} showMarkers={showInfinityMarkers} showStable={showInfinityStable} showUnstable={showInfinityUnstable}/>
    {<HopfSurfaces {...{p,tauMin,tauMax,YMin,YMax,axisScale}} showMinus={showHopfMinus&&(surfaceIsolation==='all'||surfaceIsolation==='hopf-minus')} showPlus={showHopfPlus&&(surfaceIsolation==='all'||surfaceIsolation==='hopf-plus')} surfaceOpacity={surfaceOpacity}/>}
    {(surfaceIsolation==='all'||surfaceIsolation==='sonic-minus'||surfaceIsolation==='sonic-plus')&&(showSMinus||showSPlus||showBTMinus||showBTPlus)&&<SonicSurfaces pickCurve={pickCurve} onStatusChange={onSonicStatusChange} {...{p,tauMin,tauMax,YMin,YMax,showBTMinus,showBTPlus}} showMinus={(showSMinus||showBTMinus)&&(surfaceIsolation==='all'||surfaceIsolation==='sonic-minus')} showPlus={(showSPlus||showBTPlus)&&(surfaceIsolation==='all'||surfaceIsolation==='sonic-plus')} showSurfaceMinus={showSMinus} showSurfacePlus={showSPlus} sonicMeshMode={sonicMeshMode} btCurveMode={btCurveMode} sonicRenderMode={sonicRenderMode} surfaceOpacity={surfaceOpacity} onInspectSonic={onInspectSonic}/>}
    <SonicSpecialLoci pickCurve={pickCurve} sharedLoci={sharedLoci} showDS={showDS} showJ={showJ}/>
    {shownTraces.flatMap(({id,name,color,paths})=>paths.map((points,index)=><Line {...pickCurve(name,0)} key={`trace-${id}-${index}`}
      points={points.map(q=>[q.tau,0,q.zc])} color={color} lineWidth={3} depthTest={false} renderOrder={45}/>))}
    {Object.entries(secondaryBifurcations).flatMap(([side,paths])=>paths.map((points,index)=>
      <Line key={'secondary-'+side+'-'+index} points={points} color={secondaryBifurcationColors[side]}
        {...pickCurve(side==='left'?'Bifurcação secundária à esquerda':'Bifurcação secundária à direita')}
        lineWidth={3} depthTest={false} renderOrder={46}/>))}
    {visibleHysteresisMinus.map((points,index)=><Line {...pickCurve('Histerese −')} key={`hysteresis-minus-${index}`}
      points={points} color={waveColors.hysteresisLeft} lineWidth={3} depthTest={false} renderOrder={45}/>)}
    {visibleHysteresisPlus.map((points,index)=><Line {...pickCurve('Histerese +')} key={`hysteresis-plus-${index}`}
      points={points} color={waveColors.hysteresisRight} lineWidth={3} depthTest={false} renderOrder={45}/>)}
    <LiftedSampleMarker sample={liftedInspection?.point} axisScale={axisScale}/>
    <SimilarityXiMarker wave={xiWavePoint} axisScale={axisScale} lightTheme={lightTheme}/>
    {inspectedWaveState?.kind==='regular'&&<>
      {showInspectionHugoniotMinus&&<StateFibres U={inspectedWaveState.Um} p={p} showPlus={false} colorOverride="#ff9f0a"/>}
      {showInspectionHugoniotPlus&&<StateFibres U={inspectedWaveState.Up} p={p} showMinus={false} colorOverride="#30d158"/>}
      {showInspectionHugoniotPlus&&<CharacteristicHugoniotPoints states={{right:inspectedWaveState.Up}} p={p} axisScale={axisScale}
        showBackward showBackwardSlow onSelect={inspectIntersection} inspectionPicking={inspectionPicking} primary={false}/>}
    </>}
    {showInspectionRarefaction&&inspectionPicking&&inspectionPoint&&
      <InspectedRarefaction point={inspectionPoint} {...{p,tauMin,tauMax}}/>}
    {selectedDragCurve&&<CurveInspectionMarker point={inspectionPoint} curve={selectedDragCurve} anchored={inspectionPoint===selectedDragCurve.anchor}
      onMove={(point,route)=>{
        if(selectedDragCurve.options)setDragCurve(current=>current?.options?{...route,id:current.id}:current)
        onInspectCurve(point,route.label,selectedDragCurve.id)
      }}/>}
    {inspectionPoint&&!selectedDragCurve&&inspectionPoint!==nativeInspectionPoint.current&&<group
      position={[inspectionPoint.tau,inspectionPoint.Y,inspectionPoint.zc]}
      scale={[1/axisScale.tau,1/axisScale.Y,1/axisScale.zc]}>
      <ScientificPoint3D radius={.032} color={lightTheme?"#263c52":"#fff"}/>
    </group>}
    <ExceptionalDirectionHandles p={p} tauMin={tauMin} tauMax={tauMax} onSelect={onSelectExceptional} selectedDirection={selectedExceptional} axisScale={axisScale}/>
    </group>
    </group>
    {showAxes&&<Axes {...{tauMin,tauMax,YMin,YMax,axisScale,lightTheme}} onAxisPositions={onAxisPositions}/>}
    <CameraRig ref={cameraRef} fitRequest={chainFitRequest} axisScale={axisScale} fixedDpr={portraitDpr(showKMinus,showKPlus,compositeGeometry)}/>
  </>
}

/**
 * An auxiliary arc (not a wave): small round dots of fixed screen size, over the
 * surfaces, with an invisible line under them that keeps hover and inspection.
 */
function AuxiliaryArc({pick,points,color}){
  const coordinates=points.map(q=>Array.isArray(q)?q:[q.tau,q.Y??0,q.zc])
  return <>
    <Line {...pick} points={coordinates} lineWidth={6} color={color} transparent opacity={0} depthTest={false}/>
    <DottedLine points={coordinates} color={color} size={4.5} spacing={9} opacity={.8} depthTest={false} renderOrder={70}/>
  </>
}

const SceneMathLabel=memo(MathLabel)

const labelTextShadow='-1px 0 #0b1018, 1px 0 #0b1018, 0 -1px #0b1018, 0 1px #0b1018, 0 1px 3px #0b1018'

/** A point label: the symbol in the scene; symbol = intersection and a description on hover. */
function ScenePointLabel({label,hovered,onHover}){
  const parts=label.parts??[{tex:label.tex,color:label.color,fullTex:label.fullTex,description:label.description}]
  const details=parts.filter(part=>part.fullTex||part.description)
  return <div aria-label={`Etiqueta ${parts.map(part=>part.tex).join(', ')}`}
    onPointerEnter={details.length?()=>onHover(true):undefined} onPointerLeave={details.length?()=>onHover(false):undefined}
    style={{position:'absolute',left:label.x,top:label.y,pointerEvents:details.length?'auto':'none',cursor:details.length?'help':undefined,
      zIndex:hovered?34:32,fontSize:13,whiteSpace:'nowrap',textShadow:labelTextShadow}}>
    {parts.map((part,i)=><span key={i} style={{color:part.color}}>{i>0&&<span style={{color:'var(--gwml-text-secondary)'}}> · </span>}
      <SceneMathLabel>{part.tex}</SceneMathLabel></span>)}
    {hovered&&<div className="scenePointLabelCard" role="tooltip">
      {details.map((part,i)=><div key={i}>
        {part.fullTex&&<div style={{color:part.color}}><SceneMathLabel>{part.fullTex}</SceneMathLabel></div>}
        {part.description&&<small>{part.description}</small>}
      </div>)}
    </div>}
  </div>
}

const SceneScreenLabels=forwardRef(function SceneScreenLabels({showAxes},ref){
  const [pointLabelPositions,setPointPositions]=useState([])
  const [axisScreenPositions,setAxisPositions]=useState(null)
  const [hoveredLabel,setHoveredLabel]=useState(null)
  useImperativeHandle(ref,()=>({setPointPositions,setAxisPositions}),[])
  return <>
    <svg aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:31}}>
      {pointLabelPositions.filter(label=>label.callout).map(label=><line key={label.id} x1={label.anchorX} y1={label.anchorY} x2={label.x+9} y2={label.y+10} stroke={label.color} strokeOpacity=".75"/>)}
    </svg>
    {pointLabelPositions.map(label=><ScenePointLabel key={label.id} label={label} hovered={hoveredLabel===label.id}
      onHover={hovered=>setHoveredLabel(hovered?label.id:null)}/>)}
    {showAxes&&axisScreenPositions&&[
      {id:'tau',tex:String.raw`\tau`,name:'Eixo tau'},
      {id:'Y',tex:String.raw`Y`,name:'Eixo Y'},
      {id:'zcPlus',tex:String.raw`z_c=+1`,name:'Eixo z positivo'},
      {id:'zcMinus',tex:String.raw`z_c=-1`,name:'Eixo z negativo'},
    ].map(label=>{
      const axis=axisScreenPositions[label.id]
      if(!axis)return null
      // The label sits at the tip of its axis: the edge facing the axis touches
      // the tip and the label extends outward along the axis direction.
      const ux=axis.ux??0,uy=axis.uy??0
      const reservedWidth=label.id.startsWith('zc')?48:18
      const centerX=axis.x+ux*reservedWidth/2,centerY=axis.y+uy*9
      const top=centerY-9
      const overlaps=pointLabelPositions.some(point=>
        point.x<centerX+reservedWidth/2&&point.x+(point.width??58)>centerX-reservedWidth/2&&point.y<top+18&&point.y+(point.height??24)>top)
      if(overlaps)return null
      return <div key={label.id} aria-label={label.name}
      title={label.id.startsWith('zc')?'z_c=(2/π) arctan z · z=±∞ nos bordos z_c=±1':undefined}
      style={{position:'absolute',left:axis.x,top:axis.y,
        transform:`translate(${(-50+50*ux).toFixed(1)}%,${(-50+50*uy).toFixed(1)}%)`,pointerEvents:'none',zIndex:30,color:'var(--gwml-text-primary)',
        fontSize:14,fontWeight:600,whiteSpace:'nowrap'}}>
      <SceneMathLabel>{label.tex}</SceneMathLabel>
    </div>})}
  </>
})

export default function Scene({waveIsolation='all',onWaveIsolationChange,...props}){
  return <SceneView {...waveIsolationProps(props,waveIsolation)} waveIsolation={waveIsolation} setWaveIsolation={mode=>onWaveIsolationChange?.(mode)}/>
}

function SceneView({joinAtMiddle=true,waveIsolation,setWaveIsolation,experimentSaveTool,physicalTool,intersectionPoints,chainFitRequest,previewWaveStage,showFullSlowComposite,showFullFastComposite,showFullReflectedComposite,showReflectedLeftFibre,showReflectedRightFibre,loadReflectedComposite,fullReflectedCompositeAvailable,middleFibreConnected,lightTheme,secondaryBifurcations,inspectionCurveId,onClearInspection,inspectionPicking,inspectionPoint,onInspectCurve,onOpenInspection,ssLocalShock,hasSSSlowSegment,ssReflectedNonlocal,reflectedSonicReports,reflectedSonicVisibility,reflectedWaveJunctions,middleCandidate,showForwardNonlocalLead,ksConnection,ksArcVisibility={},ksCompositeEndTex,ksCompositeEndAtNonlocal,checkIntermediateAvailability,onTrimmedWaveNotation,compositeSeparatrices=[],compositeEquilibria=[],compositeFolds=[],compositeEvents=[],showKMinusArrows=false,showInfinityMarkers=false,showFastMinus=false,showFastPlus=false,visibleFastArcs={},showKsDs=false,showFastDs=false,showReflectedDs=false,showCurveArrows=false,showRarefactionJoin=true,showCompositeForwardArc=true,showMiddlePoint=false,showSlowMiddlePoint=true,showMiddleFibre=true,hiddenReflectedArcs={},showReflectedMinus=false,showReflectedPlus=false,showReflectedFastWave=false,showIntermediateSurface=false,slowConstruction,showSlowRarefactionCoincidence=false,showForwardShockArc=true,seededCurvesData=null,rightJunctionsData,sharedLoci=[],tauMin,tauMax,YMin=-2,YMax=2,p,point,setPoint,compositeGeometry={minus:[],plus:[]},riemannStates=null,onChangeRiemannState,showFastInflectionJunction,showReflectedInflectionJunction,showBackwardMinusJunction,showInflectionJunction,forwardPlusReport,forwardPlusPointVisibility,sonicConstructionSeed,sonicConstructionGeometry,sonicConstructionVisibility,forwardSonicReport,forwardSonicPointVisibility,showNonlocalShock,showSlowNonlocalEnd=false,slowNonlocalEndTex,showSeededKs=false,showFullPsRarefaction=true,showLeftSeededRarefaction=false,showRightSeededRarefaction=true,showForwardCharacteristicPoint=true,showBackwardCharacteristicPoint=true,showForwardFastCharacteristicPoint=false,showBackwardSlowCharacteristicPoint=false,showLeftRiemannFibre=true,showRightRiemannFibre=true,showSMinus=true,showSPlus=true,sonicMeshMode='original',btCurveMode='continuation',sonicRenderMode='transparent',showDS=true,showJ=true,showKMinus=false,showKPlus=false,showRarefaction=true,showRareCurves=true,showCharacteristicSlow=true,showCharacteristicFast=true,showCoincidence=true,showFiniteStable=true,showFiniteUnstable=true,showInfinityStable=true,showInfinityUnstable=true,showBTMinus=true,showBTPlus=true,showHysteresisMinus=false,showHysteresisPlus=false,showHopfMinus=true,showHopfPlus=true,showCoincidenceSaturationForward=false,showCoincidenceSaturationBackward=false,shownTraces=[],showBtMinusSaturation=false,showBtPlusSaturation=false,showHysteresisSaturationForward=false,showHysteresisSaturationBackward=false,showHysteresisPlusSaturationForward=false,showHysteresisPlusSaturationBackward=false,selectedSingularity=null,setSelectedSingularity,onSelectCurve,liftedInspection=null,xiWavePoint=null,axisScale={tau:1,Y:1,zc:1}}){
  const cameraRef=useRef()
  const screenLabelsRef=useRef(null)
  const [showAxes,setShowAxes]=useWorkspacePreference('scene.showAxes',true)
  const onAxisPositions=useCallback(positions=>screenLabelsRef.current?.setAxisPositions(positions),[])
  const onPointLabelPositions=useCallback(positions=>screenLabelsRef.current?.setPointPositions(positions),[])
  useEffect(()=>{
    const q=liftedInspection?.point
    if(q&&[q.tau,q.Y,q.zc].every(Number.isFinite))
      cameraRef.current?.focus([q.tau*axisScale.tau,q.Y*axisScale.Y,q.zc*axisScale.zc])
  },[liftedInspection,axisScale])

  const [surfaceOpacity,setSurfaceOpacity]=useState(0.75)
  const [surfaceIsolation,setSurfaceIsolation]=useState('all')
  const [sonicLoadStatus,setSonicLoadStatus]=useState(null)
  const sonicKey=JSON.stringify([p,tauMin,tauMax,YMin,YMax,sonicMeshMode])
  const allowsSonicMinus=surfaceIsolation==='all'||surfaceIsolation==='sonic-minus'
  const allowsSonicPlus=surfaceIsolation==='all'||surfaceIsolation==='sonic-plus'
  const sonicVisible=showSMinus&&allowsSonicMinus||showSPlus&&allowsSonicPlus
  const sonicStatus=sonicSurfaceStatus(sonicLoadStatus,sonicKey,sonicVisible)
  // The Hugoniot fibres of the inspected point, one toggle per state:
  // through U₋ (orange) and through U₊ (green).
  const [showInspectionHugoniotMinus,setShowInspectionHugoniotMinus]=useState(false)
  const [showInspectionHugoniotPlus,setShowInspectionHugoniotPlus]=useState(false)
  const [showInspectionRarefaction,setShowInspectionRarefaction]=useState(true)
  const [showFiberInspection,setShowFiberInspection]=useState(false)
  const [inspectInfinity,setInspectInfinity]=useState(false)
  const [selectedExceptional,setSelectedExceptional]=useState(null)
  const [inspectedSonic,setInspectedSonic]=useState(null)
  const fiberInspection=useMemo(()=>showFiberInspection
    ? exceptionalFiberLimit(inspectInfinity ? Infinity : projectiveZ(point.zc),p)
    : null,[showFiberInspection,inspectInfinity,point.zc,p])
  const exceptional=useMemo(()=>showFiberInspection?exceptionalDirections(p):null,[showFiberInspection,p])
  const onSelectExceptional=marker=>{setSelectedExceptional(marker);setShowFiberInspection(true);setInspectInfinity(Boolean(marker.infinity));setPoint(current=>({...current,zc:marker.zc,Y:0}))}
  const seededCurves=useMemo(()=>seededCurvesData??seededRarefactionCurves(riemannStates,p,tauMin,tauMax),[seededCurvesData,riemannStates,p,tauMin,tauMax])
  const intersectionCounts=useMemo(()=>selectedHugoniotCharacteristicMarkers(riemannStates,p,{includeForwardFast:true,includeBackwardSlow:true}),[riemannStates,p])
  const sonicInspection=useMemo(()=>inspectedSonic?inspectSonicPoint(inspectedSonic,p):null,[inspectedSonic,p])
  const showHysteresis=showHysteresisMinus||showHysteresisPlus
  const hysteresis=useMemo(()=>showHysteresis?hysteresisPaths(p,{tauMin,tauMax,YMin,YMax}):null,
    [showHysteresis,p,tauMin,tauMax,YMin,YMax])
  const visibleHysteresisMinus=showHysteresisMinus?hysteresis.minus:[]
  const visibleHysteresisPlus=showHysteresisPlus?hysteresis.plus:[]
  // Saturations of Hys⁻: the forward (π₋) Hugoniot fibres through U₋(P), or the
  // backward (π₊) ones through U₊(P), for every P of each Hys⁻ branch.
  // Saturate the whole hysteresis curve, not the part inside the window: a
  // point of Hys outside the window can have a fibre that crosses it. Its two
  // branches meet through z = ∞, so sample them up to zc = ±0.99999 to close
  // that seam (closer still, the fixed-state solve loses precision).
  const showHysteresisSaturation=showHysteresisSaturationForward||showHysteresisSaturationBackward||
    showHysteresisPlusSaturationForward||showHysteresisPlusSaturationBackward
  const fullHysteresis=useMemo(()=>showHysteresisSaturation?hysteresisPaths(p,{zcLimit:.99999}):null,[showHysteresisSaturation,p])
  const hysteresisSaturationForward=useMemo(()=>showHysteresisSaturationForward?curveSaturation(fullHysteresis?.minus,p,'minus',{tauMin,tauMax,YMin,YMax}):[],
    [showHysteresisSaturationForward,fullHysteresis,p,tauMin,tauMax,YMin,YMax])
  const hysteresisSaturationBackward=useMemo(()=>showHysteresisSaturationBackward?curveSaturation(fullHysteresis?.minus,p,'plus',{tauMin,tauMax,YMin,YMax}):[],
    [showHysteresisSaturationBackward,fullHysteresis,p,tauMin,tauMax,YMin,YMax])
  const hysteresisPlusSaturationForward=useMemo(()=>showHysteresisPlusSaturationForward?curveSaturation(fullHysteresis?.plus,p,'minus',{tauMin,tauMax,YMin,YMax}):[],
    [showHysteresisPlusSaturationForward,fullHysteresis,p,tauMin,tauMax,YMin,YMax])
  const hysteresisPlusSaturationBackward=useMemo(()=>showHysteresisPlusSaturationBackward?curveSaturation(fullHysteresis?.plus,p,'plus',{tauMin,tauMax,YMin,YMax}):[],
    [showHysteresisPlusSaturationBackward,fullHysteresis,p,tauMin,tauMax,YMin,YMax])
  // The other two saturations of BT stay inside those of the coincidence.
  const btMinusSaturation=useMemo(()=>showBtMinusSaturation?btSaturationSurfaces(p,'plus',{tauMin,tauMax,YMin,YMax}):[],
    [showBtMinusSaturation,p,tauMin,tauMax,YMin,YMax])
  const btPlusSaturation=useMemo(()=>showBtPlusSaturation?btSaturationSurfaces(p,'minus',{tauMin,tauMax,YMin,YMax}):[],
    [showBtPlusSaturation,p,tauMin,tauMax,YMin,YMax])
  const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(6)).toString():String(n)
  const slowArc=seededCurves.find(q=>q.family==='slow'&&!q.kind)
  const slowRarefactionCoincidence=showSlowRarefactionCoincidence?slowArc?.coincidence:null
  const ssLocalShockArcs=useMemo(()=>middleCandidate?.kind==='two-shock'&&ssLocalShock?[
    ...piecesBefore(decreasingForwardShockArcs(riemannStates?.left,intersectionCounts.forward.find(q=>q.branch==='slow'),p),ssLocalShock),
    ssLocalShock]:[],[middleCandidate,ssLocalShock,riemannStates?.left,intersectionCounts,p])
  const ssNativeSlowArcs=useMemo(()=>showForwardShockArc&&!hasSSSlowSegment&&middleCandidate?.kind==='two-shock'
    ?decreasingForwardShockArcs(riemannStates?.left,intersectionCounts.forward.find(q=>q.branch==='slow'),p):[],
    [showForwardShockArc,hasSSSlowSegment,middleCandidate,riemannStates?.left,intersectionCounts,p])
  const forwardNonlocalLead=useMemo(()=>slowConstruction==='inflection'
    ?forwardArcToNonlocalStart(riemannStates?.left,intersectionCounts.forward.find(q=>q.branch==='slow'),
      seededCurves.find(curve=>curve.kind==='nonlocal'),forwardSonicReport?.points,p):null,
  [slowConstruction,riemannStates?.left,intersectionCounts,seededCurves,forwardSonicReport,p])
  const sonicLabels=sonicConstructionNotation(sonicConstructionSeed?.index??'n',sonicConstructionEnds(sonicConstructionGeometry))
  const constructionLegend=[
    ['backwardArc','backward','hugoniotLocus','#f472b6'],
    ['rarefaction','rarefaction','rarefaction',slowWaveArcColors.rarefaction],
    ['composite','composite','composite',slowWaveArcColors.composite],
    ['forwardArc','forwardArc','hugoniotLocus','#ffcf70'],
    ['backwardFromComposite','compositeBackward','hugoniotLocus','#86efac'],
    ['forwardLead','forwardLead','hugoniotLocus',slowWaveArcColors.localShock],
    ['terminalNonlocalShock','nonlocalShock','shock',slowWaveArcColors.nonlocalShock],
  ].map(([id,geometryId,kind,color])=>{
    const geometry=geometryId==='forwardArc'?sonicConstructionGeometry?.composite?.forwardArc:sonicConstructionGeometry?.[geometryId]
    const points=Array.isArray(geometry)?geometry:geometry?.points
    return {id:`sonic-construction-${id}`,tex:sonicLabels[id],color,kind,
      visible:Boolean(slowConstruction==='sonic-shock'&&sonicConstructionVisibility?.[id]&&points?.length>1)}
  })
  return <div className="sceneWrap">
    <WorkspaceToolbar className="workspaceToolbar--docked"><div className="workspaceToolbarActions" role="toolbar" aria-label="Ferramentas de navegação 3D">
      <div className="workspaceToolbarGroup" role="group" aria-label="Câmera">
      <button type="button" title="Afastar" aria-label="Afastar" onClick={()=>cameraRef.current?.zoom(1.18)}>−</button><button type="button" title="Aproximar" aria-label="Aproximar" onClick={()=>cameraRef.current?.zoom(0.84)}>+</button>
      <span className="workspaceToolbarWideAction"><button type="button" title="Vista frontal" aria-label="Vista frontal" onClick={()=>cameraRef.current?.front()}><TablerNavIcon name="cameraFront"/></button></span>
      <span className="workspaceToolbarWideAction"><button type="button" title="Vista da direita" aria-label="Vista da direita" onClick={()=>cameraRef.current?.side()}><TablerNavIcon name="cameraRight"/></button></span>
      <span className="workspaceToolbarWideAction"><button type="button" title="Vista superior" aria-label="Vista superior" onClick={()=>cameraRef.current?.top()}><TablerNavIcon name="cameraTop"/></button></span>
      <button type="button" title="Restaurar vista" aria-label="Restaurar vista" onClick={()=>cameraRef.current?.reset()}>↺</button>
      <button type="button" aria-label="Mostrar eixos" title={showAxes?'Ocultar eixos':'Mostrar eixos'} aria-pressed={showAxes} onClick={()=>setShowAxes(value=>!value)}><TablerNavIcon name="axes"/></button>
      <details className="cameraMoreViews">
        <summary title="Outras vistas" aria-label="Outras vistas"><TablerNavIcon name="view"/></summary>
        <div className="cameraMoreMenu">
<button className="workspaceToolbarCompactAction" type="button" title="Vista frontal" aria-label="Vista frontal" onClick={()=>cameraRef.current?.front()}>Vista frontal</button>
<button className="workspaceToolbarCompactAction" type="button" title="Vista da direita" aria-label="Vista da direita" onClick={()=>cameraRef.current?.side()}>Vista da direita</button>
<button className="workspaceToolbarCompactAction" type="button" title="Vista superior" aria-label="Vista superior" onClick={()=>cameraRef.current?.top()}>Vista superior</button>
          <button type="button" onClick={()=>cameraRef.current?.back()}>Trás</button>
          <button type="button" onClick={()=>cameraRef.current?.left()}>Esquerda</button>
          <button type="button" onClick={()=>cameraRef.current?.bottom()}>Inferior</button>
        </div>
      </details></div>
      {/* Wide scene: inline groups. Narrow scene: the same controls in one dropdown. */}
      <ToolbarCollapsible icon="surfaces" label="Isolar onda, superfície e opacidade">
      <div className="workspaceToolbarGroup" role="group" aria-label="Isolar onda">
      <label className="surfaceIsolationControl" title="Isolar uma onda da construção na Variedade"><TablerNavIcon name="waves"/>
        <select aria-label="Isolar onda" value={waveIsolation} onChange={e=>setWaveIsolation(e.target.value)}>
          {WAVE_ISOLATION_MODES.map(({value,label})=><option key={value} value={value}>{label}</option>)}
        </select>
      </label></div>
      <div className="workspaceToolbarGroup" role="group" aria-label="Superfícies">
      <label className="surfaceIsolationControl" title="Isolar superfície"><TablerNavIcon name="surfaces"/>
        <select aria-label="Isolar superfície" value={surfaceIsolation} onChange={e=>setSurfaceIsolation(e.target.value)}>
          <option value="all">Todas</option>
          <option value="characteristic">𝓒 (característica)</option>
          <option value="sonic-minus">𝓢⁻ (à esquerda)</option>
          <option value="sonic-plus">𝓢⁺ (à direita)</option>
          <option value="hopf-minus">Hopf⁻</option>
          <option value="hopf-plus">Hopf⁺</option>
        </select>
      </label>
      <label className="surfaceOpacityControl" title="Opacidade das superfícies"><TablerNavIcon name="opacity"/><input type="range" min="0" max="1" step="0.01" value={surfaceOpacity} onChange={e=>setSurfaceOpacity(Number(e.target.value))} aria-label="Opacidade das superfícies"/><output>{Math.round(surfaceOpacity*100)}%</output></label></div>
      </ToolbarCollapsible>
      <button type="button" title="Inspeção" aria-label="Inspeção" aria-controls="three-d-inspection" aria-pressed={inspectionPicking} onClick={onOpenInspection}>◎</button>
      <button type="button" className="inspectionHugoniotToggle" title="Hugoniot forward de U₋ (fibra de π₋)" aria-label="Hugoniot forward de U₋ (fibra de π₋)"
        aria-pressed={showInspectionHugoniotMinus} onClick={()=>setShowInspectionHugoniotMinus(visible=>!visible)}><TablerNavIcon name="arcs"/><span className="inspectionHugoniotSide" style={{color:'#ff9f0a'}} aria-hidden="true">−</span></button>
      <button type="button" className="inspectionHugoniotToggle" title="Hugoniot backward de U₊ (fibra de π₊)" aria-label="Hugoniot backward de U₊ (fibra de π₊)"
        aria-pressed={showInspectionHugoniotPlus} onClick={()=>setShowInspectionHugoniotPlus(visible=>!visible)}><TablerNavIcon name="arcs"/><span className="inspectionHugoniotSide" style={{color:'#30d158'}} aria-hidden="true">+</span></button>
      <button type="button" className="inspectionHugoniotToggle" title="Rarefação pelo ponto inspecionado (só em 𝒞)" aria-label="Rarefação pelo ponto inspecionado (só em 𝒞)"
        aria-pressed={showInspectionRarefaction} onClick={()=>setShowInspectionRarefaction(visible=>!visible)}><TablerNavIcon name="curves"/><span className="inspectionHugoniotSide" style={{color:slowWaveArcColors.rarefaction}} aria-hidden="true">R</span></button>
      {physicalTool}
      {experimentSaveTool}
    </div></WorkspaceToolbar>
    {/* Canvas, screen labels and floating cards share one coordinate box below the toolbar. */}
    <div className="sceneStage">
    <ScientificLegend environment="3d" showWavePatterns={showForwardShockArc||showLeftSeededRarefaction||showRightSeededRarefaction||showReflectedFastWave||Boolean(ksConnection)} items={[
      ...constructionLegend,
      ...(ksConnection?[
        {id:'ks-fan',tex:String.raw`R_s[P_s,P_K]`,color:slowWaveArcColors.rarefaction,kind:'rarefaction',visible:ksArcVisibility[0]!==false},
        {id:'ks-sonic',tex:String.raw`\mathcal H^{\mathrm{forw}}(U_K)[P_K,P_{M,s}]`,color:slowWaveArcColors.localShock,kind:'hugoniotLocus',visible:ksArcVisibility[1]!==false},
        {id:'ks-middle',tex:String.raw`\mathcal H^{\mathrm{back}}(U_M)[P_{M,s},P_M]`,color:intermediateHugoniotColor(lightTheme),kind:'intermediateHugoniot',visible:ksArcVisibility[2]!==false},
        {id:'ks-fast',tex:String.raw`(S_f)^\dagger[P_M,P_f]`,color:reflectedFastArcColors['local-shock'],kind:'shock',visible:ksArcVisibility[3]!==false},
      ]:[]),
      {id:'middle-fibre',tex:String.raw`\mathcal H^{\mathrm{back}}(U_M)[P_{M,s},P_M]`,color:intermediateHugoniotColor(lightTheme),kind:'intermediateHugoniot',visible:!ksConnection&&showMiddleFibre&&middleFibreConnected},
      {id:'intermediate-surface',tex:notation.intermediateSurface,description:'Superfície intermediária',color:'#b0a6e8',shape:'line',visible:Boolean(showIntermediateSurface&&riemannStates?.left)},
      {id:'ss-local-slow-shock',tex:hasSSSlowSegment?'S_s[P_s,P_{M,s}]':'S_s',description:'Choque local com velocidade decrescente',color:slowWaveArcColors.localShock,kind:'shock',visible:showForwardShockArc&&(hasSSSlowSegment?ssLocalShockArcs:ssNativeSlowArcs).length>0},
      ...(showForwardNonlocalLead&&forwardNonlocalLead?[{id:'forward-to-nonlocal-start',kind:'hugoniotLocus',color:slowWaveArcColors.localShock,
        tex:String.raw`\mathcal H^{\mathrm{forw}}(U_L)[P_s,Q_{${forwardNonlocalLead.index}}^{\mathrm{forw},-}]`,
        description:`Velocidade do choque: ${fmt(forwardNonlocalLead.points[0].speed)} → ${fmt(forwardNonlocalLead.maximumSpeed)} → ${fmt(forwardNonlocalLead.points.at(-1).speed)}`}]:[]),
      {id:'left-fibre',tex:String.raw`\mathcal H^{\mathrm{forw}}(U_L)`,color:'#ff9f0a',kind:'forwardHugoniot',visible:Boolean(riemannStates?.left&&showLeftRiemannFibre)},
      {id:'right-fibre',tex:String.raw`\mathcal H^{\mathrm{back}}(U_R)`,color:'#30d158',kind:'auxiliary',visible:Boolean(riemannStates?.right&&showRightRiemannFibre)},
      {id:'left-fibre-reflected',tex:notation.reflectedLeftFibre,color:'#ff9f0a',kind:'auxiliary',visible:Boolean(riemannStates?.left&&showReflectedLeftFibre)},
      {id:'right-fibre-reflected',tex:notation.reflectedRightFibre,color:'#30d158',kind:'forwardHugoniot',visible:Boolean(riemannStates?.right&&showReflectedRightFibre)},
      {id:'forward-characteristic-points',tex:'P_s',color:'#ff9f0a',shape:'circle',visible:Boolean(intersectionCounts.forward.some(q=>q.branch==='slow')&&showForwardCharacteristicPoint)},
      {id:'backward-characteristic-points',tex:'P_f',color:'#30d158',shape:'circle',visible:Boolean(intersectionCounts.backward.some(q=>q.branch==='fast')&&showBackwardCharacteristicPoint)},
      {id:'forward-fast-characteristic-point',tex:String.raw`\mathcal C_f\cap\mathcal H^{\mathrm{forw}}(U_L)`,color:'#ff9f0a',shape:'circle',visible:Boolean(intersectionCounts.forward.some(q=>q.branch==='fast')&&showForwardFastCharacteristicPoint)},
      {id:'backward-slow-characteristic-point',tex:String.raw`\mathcal C_s\cap\mathcal H^{\mathrm{back}}(U_R)`,color:'#30d158',shape:'circle',visible:Boolean(intersectionCounts.backward.some(q=>q.branch==='slow')&&showBackwardSlowCharacteristicPoint)},
      {id:'seeded-slow-rarefaction',tex:slowConstruction==='inflection'?String.raw`R_s[P_s,J_{1,s}]`:String.raw`R_s[P_s],\ \lambda_s\uparrow`,
        description:slowConstruction==='inflection'?'Primeira inflexão atingida':slowArc?.coincidence?'Rarefação crescente até a coincidência':'Rarefação lenta crescente',
        color:slowWaveArcColors.rarefaction,shape:'line',visible:showLeftSeededRarefaction&&seededCurves.some(q=>q.family==='slow'&&!q.kind&&q.points.length>1)},
      {id:'slow-rarefaction-coincidence',tex:String.raw`E_{1,s}`,description:'Ponto final na coincidência',color:slowWaveArcColors.rarefaction,shape:'circle',visible:Boolean(slowRarefactionCoincidence)},
      {id:'nonlocal-shock',tex:String.raw`S_s^{\mathrm{nl}}`,color:slowWaveArcColors.nonlocalShock,kind:'shock',visible:showNonlocalShock&&seededCurves.some(q=>q.kind==='nonlocal')},
      {id:'full-slow-composite',tex:notation.slowCompositeCurve,color:slowWaveArcColors.composite,kind:'composite',
        visible:showFullSlowComposite&&seededCurves.some(arc=>arc.family==='slow'&&arc.kind==='composite'&&arc.points.length>1)},
      {id:'full-fast-composite',tex:notation.fastCompositeCurve,color:reflectedFastArcColors.composite,kind:'composite',
        visible:showFullFastComposite&&fullReflectedCompositeAvailable},
      {id:'full-reflected-composite',tex:notation.reflectedFastCompositeCurve,color:reflectedFastArcColors.composite,kind:'composite',
        visible:showFullReflectedComposite&&fullReflectedCompositeAvailable},
      {id:'seeded-ks',tex:String.raw`K_s[J_{1,s}]`,color:slowWaveArcColors.composite,kind:'composite',visible:!ksConnection&&showSeededKs&&seededCurves.some(q=>q.kind==='composite')},
      {id:'seeded-full-ps-rarefaction',tex:String.raw`\mathcal R_s(P_s)`,color:slowWaveArcColors.rarefaction,shape:'line',visible:showFullPsRarefaction&&seededCurves.some(q=>q.kind==='full')},
      {id:'seeded-fast-rarefaction',tex:String.raw`\mathcal R_f(P_f)`,color:reflectedFastArcColors.rarefaction,shape:'line',visible:showRightSeededRarefaction&&seededCurves.some(q=>q.family==='fast')},
      {id:'sonic-minus',tex:String.raw`\mathcal S^-`,color:sonicSideColors.minus,shape:'line',visible:showSMinus&&allowsSonicMinus},
      {id:'sonic-plus',tex:String.raw`\mathcal S^+`,color:sonicSideColors.plus,shape:'line',visible:showSPlus&&allowsSonicPlus},
      {id:'coincidence',tex:String.raw`\mathcal E`,color:'#bd95b0',shape:'line',visible:showCoincidence},
      {id:'coincidence-saturation-forward',tex:String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal E)`,color:waveColors.saturatedCoincidence,shape:'line',visible:showCoincidenceSaturationForward},
      {id:'hysteresis-saturation-forward',tex:String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal{H}\mathrm{ys}^-)`,color:waveColors.saturatedHysteresisMinusForward,shape:'line',visible:showHysteresisSaturationForward},
      {id:'hysteresis-saturation-backward',tex:String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal{H}\mathrm{ys}^-)`,color:waveColors.saturatedHysteresisMinusBackward,shape:'line',visible:showHysteresisSaturationBackward},
      {id:'hysteresis-plus-saturation-forward',tex:String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal{H}\mathrm{ys}^+)`,color:waveColors.saturatedHysteresisPlusForward,shape:'line',visible:showHysteresisPlusSaturationForward},
      {id:'hysteresis-plus-saturation-backward',tex:String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal{H}\mathrm{ys}^+)`,color:waveColors.saturatedHysteresisPlusBackward,shape:'line',visible:showHysteresisPlusSaturationBackward},
      {id:'coincidence-saturation-backward',tex:String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal E)`,color:waveColors.saturatedCoincidencePlus,shape:'line',visible:showCoincidenceSaturationBackward},
      ...shownTraces.map(({id,tex,color,paths})=>({id:`trace-${id}`,tex,color,shape:'line',visible:paths.length>0})),
      {id:'bt-minus-saturation',tex:String.raw`\mathrm{sat}_{\mathrm{back}}(\mathcal{BT}^-)`,color:waveColors.saturatedBtMinusBackward,shape:'line',visible:showBtMinusSaturation},
      {id:'bt-plus-saturation',tex:String.raw`\mathrm{sat}_{\mathrm{forw}}(\mathcal{BT}^+)`,color:waveColors.saturatedBtPlusForward,shape:'line',visible:showBtPlusSaturation},
      {id:'ds',tex:String.raw`\mathcal{DS}`,color:'#8da5b5',shape:'line',visible:showDS},
      {id:'inflection',tex:String.raw`\mathcal J`,color:'#8da5b5',shape:'line',visible:showJ},
      {id:'bt-minus',tex:String.raw`\mathcal{BT}^-`,color:'#8da5b5',shape:'line',visible:showBTMinus&&allowsSonicMinus},
      {id:'bt-plus',tex:String.raw`\mathcal{BT}^+`,color:'#8da5b5',shape:'line',visible:showBTPlus&&allowsSonicPlus},
      {id:'secondary-left',tex:'\\mathcal B^{-}',color:secondaryBifurcationColors.left,shape:'line',visible:secondaryBifurcations.left.length>0},
      {id:'secondary-right',tex:'\\mathcal B^{+}',color:secondaryBifurcationColors.right,shape:'line',visible:secondaryBifurcations.right.length>0},
      {id:'hysteresis-minus',tex:String.raw`\mathcal{H}\mathrm{ys}^-`,color:waveColors.hysteresisLeft,shape:'line',visible:visibleHysteresisMinus.length>0},
      {id:'hysteresis-plus',tex:String.raw`\mathcal{H}\mathrm{ys}^+`,color:waveColors.hysteresisRight,shape:'line',visible:visibleHysteresisPlus.length>0},
    ]}/>
    <Canvas onPointerMissed={inspectionPicking?onClearInspection:undefined} dpr={portraitDpr(showKMinus,showKPlus,compositeGeometry)??regularSceneDpr} gl={{powerPreference:'high-performance',antialias:true,alpha:false}} camera={{position:[3,3,3],fov:45}}
      frameloop="demand"><CurveArrowVisibility.Provider value={showCurveArrows}><SceneContent joinAtMiddle={joinAtMiddle} showAxes={showAxes} chainFitRequest={chainFitRequest} intersectionPoints={intersectionPoints} previewWaveStage={previewWaveStage} lightTheme={lightTheme} {...{showFullSlowComposite,showFullFastComposite,showFullReflectedComposite,showReflectedLeftFibre,showReflectedRightFibre,loadReflectedComposite}} secondaryBifurcations={secondaryBifurcations} inspectionCurveId={inspectionCurveId} onClearInspection={onClearInspection} inspectionPicking={inspectionPicking} inspectionPoint={inspectionPoint} showInspectionHugoniotMinus={showInspectionHugoniotMinus} showInspectionHugoniotPlus={showInspectionHugoniotPlus} showInspectionRarefaction={showInspectionRarefaction} onInspectCurve={inspectionPicking?onInspectCurve:null} onSonicStatusChange={setSonicLoadStatus} middleCandidate={middleCandidate} ssLocalShockArcs={ssLocalShockArcs} ssNativeSlowArcs={ssNativeSlowArcs} hasSSSlowSegment={hasSSSlowSegment} ssReflectedNonlocal={ssReflectedNonlocal} {...{reflectedSonicReports,reflectedSonicVisibility,reflectedWaveJunctions}} forwardNonlocalLead={forwardNonlocalLead} showForwardNonlocalLead={showForwardNonlocalLead??showNonlocalShock} ksConnection={ksConnection} ksArcVisibility={ksArcVisibility} ksCompositeEndTex={ksCompositeEndTex} ksCompositeEndAtNonlocal={ksCompositeEndAtNonlocal} checkIntermediateAvailability={checkIntermediateAvailability} onTrimmedWaveNotation={onTrimmedWaveNotation} {...{compositeSeparatrices,compositeEquilibria,compositeFolds,compositeEvents}} showKMinusArrows={showKMinusArrows} showInfinityMarkers={showInfinityMarkers} showFastMinus={showFastMinus} showFastPlus={showFastPlus} visibleFastArcs={visibleFastArcs} showKsDs={showKsDs} showFastDs={showFastDs} showReflectedDs={showReflectedDs} showRarefactionJoin={showRarefactionJoin} showCompositeForwardArc={showCompositeForwardArc} showMiddlePoint={showMiddlePoint} showSlowMiddlePoint={showSlowMiddlePoint} showMiddleFibre={showMiddleFibre} hiddenReflectedArcs={hiddenReflectedArcs} showReflectedMinus={showReflectedMinus} showReflectedPlus={showReflectedPlus} showReflectedFastWave={showReflectedFastWave} showIntermediateSurface={showIntermediateSurface} showForwardShockArc={showForwardShockArc} slowConstruction={slowConstruction} slowRarefactionCoincidence={slowRarefactionCoincidence} seededCurves={seededCurves} rightJunctionsData={rightJunctionsData} sharedLoci={sharedLoci} {...{tauMin,tauMax,p,point,setPoint,cameraRef,compositeGeometry,riemannStates,onChangeRiemannState,showFastInflectionJunction,showReflectedInflectionJunction,showBackwardMinusJunction,showInflectionJunction,forwardPlusReport,forwardPlusPointVisibility,sonicConstructionSeed,sonicConstructionGeometry,sonicConstructionVisibility,forwardSonicReport,forwardSonicPointVisibility,showNonlocalShock,showSlowNonlocalEnd,slowNonlocalEndTex,showSeededKs,showFullPsRarefaction,showLeftSeededRarefaction,showRightSeededRarefaction,showForwardCharacteristicPoint,showBackwardCharacteristicPoint,showForwardFastCharacteristicPoint,showBackwardSlowCharacteristicPoint,showLeftRiemannFibre,showRightRiemannFibre,showSMinus,showSPlus,showDS,showJ,showKMinus,showKPlus,showRarefaction,showRareCurves,showCharacteristicSlow,showCharacteristicFast,showCoincidence,showFiniteStable,showFiniteUnstable,showInfinityStable,showInfinityUnstable,selectedSingularity,setSelectedSingularity,onSelectCurve,YMin,YMax,axisScale,sonicMeshMode,btCurveMode,sonicRenderMode,surfaceOpacity,surfaceIsolation,showBTMinus,showBTPlus,visibleHysteresisMinus,visibleHysteresisPlus,showHopfMinus,showHopfPlus,showCoincidenceSaturationForward,showCoincidenceSaturationBackward,shownTraces,btMinusSaturation,btPlusSaturation,hysteresisSaturationForward,hysteresisSaturationBackward,hysteresisPlusSaturationForward,hysteresisPlusSaturationBackward,onSelectExceptional,selectedExceptional:showFiberInspection?selectedExceptional:null,onInspectPoint:()=>setInspectedSonic(null),onInspectSonic:selected=>{if(inspectionPicking){const {side,...sample}=selected;onInspectCurve(sample,side==='minus'?'Sônica à esquerda':'Sônica à direita')}else setInspectedSonic(selected)},liftedInspection,xiWavePoint,onAxisPositions,onPointLabelPositions}}/></CurveArrowVisibility.Provider></Canvas>
    <SceneScreenLabels ref={screenLabelsRef} showAxes={showAxes}/>
    {['loading','error'].includes(sonicStatus)&&<div className="sonicLoadingStatus" role="status" aria-live="polite">
      {sonicStatus==='error'?'Não foi possível calcular as superfícies sônicas.':
        <><span className="sonicLoadingSpinner" aria-hidden="true"/>Recalculando superfícies sônicas…</>}
    </div>}
    {liftedInspection?.point&&<div className="liftedSampleStatus" role="status">Amostra levantada em 3D · τ={liftedInspection.point.tau.toPrecision(5)} · Y={liftedInspection.point.Y.toPrecision(5)} · z_c={liftedInspection.point.zc.toPrecision(5)} <button type="button" onClick={()=>cameraRef.current?.focus([liftedInspection.point.tau*axisScale.tau,liftedInspection.point.Y*axisScale.Y,liftedInspection.point.zc*axisScale.zc])}>Centralizar amostra</button></div>}
    {inspectedSonic&&<DraggableInspection className="sceneInspectionCompact" aria-label="Inspeção da superfície sônica">
      <FloatingCardHeader title={<><MathLabel>{inspectedSonic.side==='minus'?String.raw`\mathcal S^-`:String.raw`\mathcal S^+`}</MathLabel> {inspectedSonic.side==='minus'?'(sônica à esquerda)':'(sônica à direita)'}</>} onClose={()=>setInspectedSonic(null)} closeLabel="Fechar inspeção da sônica"/>
      <div><MathLabel>{String.raw`\tau`}</MathLabel> = {fmt(inspectedSonic.tau)} · <MathLabel>Y</MathLabel> = {fmt(inspectedSonic.Y)} · <MathLabel>z_c</MathLabel> = {fmt(inspectedSonic.zc)}</div>
      {sonicInspection?.kind==='regular'?<>
        <div><MathLabel>z</MathLabel> = {fmt(sonicInspection.z)}</div>
        <div><MathLabel>{String.raw`\Phi^-`}</MathLabel> = {fmt(sonicInspection.phiMinus)} · <MathLabel>{String.raw`\Phi^+`}</MathLabel> = {fmt(sonicInspection.phiPlus)}</div>
        <div>Ramo espectral {sonicInspection.onSonic?"":"(aproximado pela malha)"}: <strong>{sonicInspection.branch==='slow'||sonicInspection.branch==='fast'?<MathLabel>{String.raw`\mathcal S_${sonicInspection.branch==='slow'?'s':'f'}^{${inspectedSonic.side==='minus'?'-':'+'}}`}</MathLabel>:'coincidência espectral'}</strong></div>
        <div>s = {fmt(sonicInspection.s)} · outro = {fmt(sonicInspection.other)} · G = {fmt(sonicInspection.gap)}</div>
        <div>Resíduo relativo da sônica selecionada: <strong>{sonicInspection.relativeResidual.toExponential(3)}</strong></div>
        <div>Resíduo da equação completa: {sonicInspection.fullResidual.toExponential(3)}</div>
        <div>det M = {fmt(sonicInspection.detM)} · K = {fmt(sonicInspection.K)}</div>
        {sonicInspection.exceptional&&<div>Próximo da degeneração K = det M = 0.</div>}
        <small className="floatingCardNote">Resíduo calculado na superfície implícita, não na interpolação triangular. Um valor não nulo pode indicar erro de discretização; a seleção não certifica pertencimento exato.</small>
      </>:<small className="floatingCardNote">Diagnóstico indisponível nesta carta: {sonicInspection?.kind}.</small>}
    </DraggableInspection>}
    {showFiberInspection&&fiberInspection&&<DraggableInspection className="projectiveFibreInspection" aria-label="Inspeção da fibra projetiva">
      <FloatingCardHeader title="Fibra projetiva" onClose={()=>setShowFiberInspection(false)} closeLabel="Fechar inspeção"/>
      <label><input type="checkbox" checked={inspectInfinity} onChange={e=>{if(e.target.checked)onSelectExceptional({infinity:true,zc:point.zc<0?-1:1});else{setInspectInfinity(false);setSelectedExceptional(null)}}}/> Inspecionar direção infinita (Z=0)</label>
      <div className="floatingCardBlock">Direções excepcionais: {exceptional?.allDirectionsDegenerate?'todas as direções':exceptional?.directions.length ? exceptional.directions.map(({z},i)=><button type="button" key={i} onClick={()=>onSelectExceptional(Number.isFinite(z)?{infinity:false,zc:2*Math.atan(z)/Math.PI,z}:{infinity:true,zc:point.zc<0?-1:1,z:Infinity})}>{Number.isFinite(z)?`z=${fmt(z)}`:'z=∞'}</button>):'nenhuma identificada'}</div>
      <div>Direção: {inspectInfinity?'z=∞':`z=${fmt(projectiveZ(point.zc))}`}</div>
      <div>Classificação: <strong>{fiberInspection.kind}</strong></div>
      {fiberInspection.kind==='degenerate'&&<><div>Ordem comum: {Number.isFinite(fiberInspection.order)?fiberInspection.order:'persistente'}</div><div>Limite: {fiberInspection.limitKind}</div>{fiberInspection.limitEquation&&<div>Reta limite: {fmt(fiberInspection.limitEquation.P)}u + {fmt(fiberInspection.limitEquation.Q)}v + {fmt(fiberInspection.limitEquation.R)} = 0</div>}</>}
      {fiberInspection.kind==='regular'&&<div>Fibra regular: reta no espaço de estados.</div>}
      {fiberInspection.kind==='absent'&&<div>Nenhum estado pertence a esta fibra.</div>}
      <small className="floatingCardNote">Diagnóstico algébrico; nenhuma geometria excepcional é inventada.</small>
    </DraggableInspection>}
    </div>
  </div>
}
