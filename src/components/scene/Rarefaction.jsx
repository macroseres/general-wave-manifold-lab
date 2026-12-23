import {DrawnWave} from './drawnWaves.js'
import {createContext,useContext} from 'react'
import {rarefactionPhaseArrow, rarefactionPhasePoints, waveArcArrow, rarefactionEndpointSpeed} from '../../geometry/state/rarefactionPhaseArrow.js'
import ScientificPoint3D from '../ScientificPoint3D.jsx'
import {rarefactionFieldColors,reflectedFastArcColors,slowWaveArcColors,waveColors} from '../../config/waveColors.js'
import {phasePortraitStyle,scientificCurveStyle} from '../../config/scientificCurveRules.js'
import {useEffect, useMemo} from 'react'
import * as THREE from 'three'
import {rarefactionPortrait,rarefactionThroughPoint} from '../../geometry/state/rarefactionPortrait.js'
import {infinityRarefactionSingularities} from '../../math/rarefaction/singularities.js'
import {Line} from './shared.jsx'



export function SeededRarefactions({pickCurve,curves,p,showLeft,showRight,showFull,axisScale}){
  return <group>{curves.filter(q=>q.points.length>1&&!['composite','nonlocal'].includes(q.kind)).filter(q=>q.kind==='full'?showFull:q.family==='slow'?showLeft:showRight).map(curve=>{
    const color=(curve.family==='slow'?slowWaveArcColors:reflectedFastArcColors).rarefaction,slow=curve.family==='slow'&&curve.kind!=='full'
    const endpointSpeed=q=>rarefactionEndpointSpeed(q,p)
    const lowAtStart=endpointSpeed(curve.points[0])<=endpointSpeed(curve.points.at(-1))
    const arrow=waveArcArrow(curve.points,lowAtStart,axisScale)
    const speedChange=arrow&&endpointSpeed(curve.points[arrow.index+1])-endpointSpeed(curve.points[arrow.index])
    return <group key={`${curve.family}-${curve.kind??'arc'}`} userData={{kind:'seeded-rarefaction',family:curve.family,seed:curve.seed}}>
      <DrawnWave kind="rarefaction" color={color}/>
      <Line {...pickCurve?.(curve.family==='slow'?'Rarefação lenta':'Rarefação rápida',0)} points={rarefactionPhasePoints(curve.points)} color={color}
        {...scientificCurveStyle('rarefaction','3d')} transparent opacity={curve.kind==='full'?.65:1} depthWrite={false} depthTest={false} renderOrder={slow?51:25}/>
      {arrow&&Number.isFinite(speedChange)&&speedChange!==0&&<ArrowOnCurve axisScale={axisScale} points={curve.points} {...arrow} color={color} p={p} directionSign={slow?1:-Math.sign(speedChange)}/>}
    </group>
  })}</group>
}

/** The rarefaction curve through the inspected point, when it lies on 𝒞. It has no
 * arrow: the sense of the field in the chart is not the sense of increasing speed. */
export function InspectedRarefaction({point,p,tauMin,tauMax}){
  const curves=useMemo(()=>rarefactionThroughPoint(point,p,tauMin,tauMax),[point,p,tauMin,tauMax])
  return <group userData={{kind:'inspected-rarefaction'}}>{curves.map(({branch,points},i)=>{
    const color=(branch==='slow'?slowWaveArcColors:reflectedFastArcColors).rarefaction
    return <group key={i}>
      <DrawnWave kind="rarefaction" color={color}/>
      <Line points={rarefactionPhasePoints(points)} color={color}
        {...scientificCurveStyle('rarefaction','3d')} lineWidth={2.3} transparent depthWrite={false} depthTest={false} renderOrder={7}/>
    </group>
  })}</group>
}

export function RarefactionField({pickCurve,p,tauMin,tauMax,visible=true,axisScale,lightTheme}){
  const curves=useMemo(()=>visible?rarefactionPortrait(p,tauMin,tauMax):[],[p,tauMin,tauMax,visible])
  if(!visible)return null
  return <group>{curves.map(({branch,points},i)=>{
    const color=rarefactionFieldColors[lightTheme?'light':'dark'][branch]
    return <group key={i}>
      <Line {...pickCurve?.(branch==='slow'?'Integral lenta da rarefação':'Integral rápida da rarefação',0)}
        points={rarefactionPhasePoints(points,.026)} color={color} {...phasePortraitStyle}
        transparent depthWrite={false} depthTest={false} renderOrder={12}/>
      <ArrowOnCurve axisScale={axisScale} points={points} index={Math.floor(points.length*.55)}
        color={color} p={p} size={.48} subtle/>
    </group>
  })}</group>
}


// Invisible, wider picking geometry. Kept separate from the visual line so
// selection remains possible at ordinary zoom without changing its appearance.
function CurvePickTarget({points,onPick}){
  const geometry=useMemo(()=>{
    if(points.length<2)return null
    const samples=points.filter((_,i)=>i%Math.max(1,Math.floor(points.length/180))===0)
    if(samples[samples.length-1]!==points[points.length-1])samples.push(points[points.length-1])
    const path=new THREE.CatmullRomCurve3(samples.map(q=>new THREE.Vector3(q.tau,.055,q.zc)))
    return new THREE.TubeGeometry(path,Math.max(8,samples.length*2),.045,5,false)
  },[points])
  useEffect(()=>()=>geometry?.dispose(),[geometry])
  if(!geometry)return null
  return <mesh geometry={geometry} onClick={e=>{e.stopPropagation();onPick(e)}}>
    <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide}/>
  </mesh>
}

// Marcador 3D uniforme: a escala inversa compensa a escala anisotrópica dos eixos.
function SingularityMarker({position,selected=false,onSelect,axisScale={tau:1,Y:1,zc:1}}){
  const inv= [axisScale.tau,axisScale.Y,axisScale.zc].map(v=>1/Math.max(Math.abs(v||1),1e-8))
  return <group position={position} scale={inv} onClick={e=>{e.stopPropagation();onSelect?.()}}>
    <group renderOrder={22}>
      <ScientificPoint3D radius={0.033} widthSegments={28} heightSegments={20}
        color={selected?'#49baff':'#f5f7fb'} onSelect={onSelect}/>
    </group>
    <mesh visible={false}>
      <sphereGeometry args={[0.11,12,10]}/>
      <meshBasicMaterial transparent opacity={0} depthWrite={false}/>
    </mesh>
  </group>
}

export function RarefactionSingularities({pickCurve,p,data,singularities,visible=true,showMarkers=true,showStable=true,showUnstable=true,selectedSingularity,setSelectedSingularity,onSelectCurve,axisScale}){
  if(!visible)return null
  const selectedFinite=selectedSingularity?.kind==='finite'?selectedSingularity.index:null
  return <group>
    {(data?.separatrices??[]).filter(c=>(c.stable?showStable:showUnstable)).map((curve,i)=>{const color=curve.stable?waveColors.rarefactionSlow:waveColors.rarefactionFast,pts=rarefactionPhasePoints(curve.points,.043);return <group key={'s'+i}><Line points={pts} color={color} {...scientificCurveStyle('separatrix','3d')} depthTest={false} renderOrder={18} onClick={pickCurve?pickCurve(curve.stable?'Separatriz estável':'Separatriz instável',0).onClick:e=>{e.stopPropagation();onSelectCurve?.({kind:"separatrix",origin:"finite",stable:curve.stable,singularityIndex:curve.singularityIndex,branch:i,point:{tau:(e.pointOnLine??e.point).x/axisScale.tau,zc:(e.pointOnLine??e.point).z/axisScale.zc}})}}/>{!pickCurve&&<CurvePickTarget points={curve.points} onPick={e=>onSelectCurve?.({kind:"separatrix",origin:"finite",stable:curve.stable,singularityIndex:curve.singularityIndex,branch:i,point:{tau:(e.pointOnLine??e.point).x/axisScale.tau,zc:(e.pointOnLine??e.point).z/axisScale.zc}})}/>}<ArrowOnCurve axisScale={axisScale} p={p} points={curve.points} index={Math.floor(curve.points.length*.45)} color={color}/></group>})}
    {showMarkers&&singularities.map((q,i)=>{const selected=selectedFinite===i;return <group key={i}><SingularityMarker position={[q.tau,0,q.zc]} selected={selected} axisScale={axisScale} onSelect={()=>setSelectedSingularity?.({kind:'finite',index:i})}/></group>})}
  </group>
}


export const CurveArrowVisibility=createContext(true)

export function ArrowOnCurve({points,index,color,p,size=1,directionSign=1,directionOverride,positionOverride,independent=false,subtle=false,axisScale={tau:1,Y:1,zc:1}}){
  const arrowsVisible=useContext(CurveArrowVisibility)
  if(!independent&&!arrowsVisible)return null
  const arrow=directionOverride?{direction:directionOverride}:rarefactionPhaseArrow(points,index,p)
  if(!arrow)return null
  const scales=[axisScale.tau,axisScale.Y,axisScale.zc].map(v=>Math.max(Math.abs(v||1),1e-8))
  // Orient in displayed coordinates, then cancel axis distortion before rotating
  // the solid arrow. The shaft and head keep circular cross-sections at any scale.
  const direction=new THREE.Vector3(...arrow.direction).multiply(new THREE.Vector3(...scales)).multiplyScalar(directionSign).normalize()
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction)
  return <group position={positionOverride??[arrow.point.tau,0,arrow.point.zc]} scale={scales.map(v=>1/v)}>
    <group quaternion={q} scale={size}>
      {!subtle&&<><mesh position={[0,-.022,0]} renderOrder={52.5}>
        <cylinderGeometry args={[.0095,.0095,.076,16]}/>
        <meshBasicMaterial color="#0b1018" transparent depthWrite={false} depthTest={false}/>
      </mesh>
      <mesh position={[0,.031,0]} renderOrder={53.5}>
        <coneGeometry args={[.028,.066,20]}/>
        <meshBasicMaterial color="#0b1018" transparent depthWrite={false} depthTest={false}/>
      </mesh></>}
      <mesh position={[0,-.022,0]} renderOrder={subtle?13:53}>
        <cylinderGeometry args={[.007,.007,.072,24]}/>
        <meshBasicMaterial color={color} transparent opacity={subtle?.42:1} toneMapped={false} depthWrite={false} depthTest={false}/>
      </mesh>
      <mesh position={[0,.031,0]} renderOrder={subtle?14:54}>
        <coneGeometry args={[.024,.058,32]}/>
        <meshBasicMaterial color={color} transparent opacity={subtle?.42:1} toneMapped={false} depthWrite={false} depthTest={false}/>
      </mesh>
    </group>
  </group>
}


export function InfinityRarefactionSingularity({pickCurve,p,separatrices,visible=true,showMarkers=true,showStable=true,showUnstable=true,selectedSingularity,setSelectedSingularity,onSelectCurve,axisScale}){
  const qs=useMemo(()=>infinityRarefactionSingularities(p),[p])
  if(!visible||!qs.length)return null
  const selected=selectedSingularity?.kind==='infinity'
  return <group>
    {separatrices.filter(c=>c.visibleInFiniteChart&&(c.stable?showStable:showUnstable)).map((curve,i)=>{const color=curve.stable?waveColors.rarefactionSlow:waveColors.rarefactionFast,pts=rarefactionPhasePoints(curve.points,.062);return <group key={'infsep'+i}><Line points={pts} color={color} {...scientificCurveStyle('separatrix','3d')} depthTest={false} renderOrder={18} onClick={pickCurve?pickCurve(curve.stable?'Separatriz estável':'Separatriz instável',0).onClick:e=>{e.stopPropagation();onSelectCurve?.({kind:"separatrix",origin:"infinity",stable:curve.stable,branch:i,point:{tau:(e.pointOnLine??e.point).x/axisScale.tau,zc:(e.pointOnLine??e.point).z/axisScale.zc}})}}/>{!pickCurve&&<CurvePickTarget points={curve.points} onPick={e=>onSelectCurve?.({kind:"separatrix",origin:"infinity",stable:curve.stable,branch:i,point:{tau:(e.pointOnLine??e.point).x/axisScale.tau,zc:(e.pointOnLine??e.point).z/axisScale.zc}})}/>}<ArrowOnCurve axisScale={axisScale} p={p} points={curve.points} index={Math.floor(curve.points.length*.38)} color={color}/>{(curve.pieces??[]).filter(piece=>piece!==curve.points).map((piece,j)=><Line key={'piece'+j} points={rarefactionPhasePoints(piece,.062)} color={color} {...scientificCurveStyle('separatrix','3d')} depthTest={false} renderOrder={18}/>)}</group>})}
    {showMarkers&&[-1,1].map((zh,i)=><group key={i}><SingularityMarker position={[0,0,zh*.998]} selected={selected} axisScale={axisScale} onSelect={()=>setSelectedSingularity?.({kind:'infinity'})}/></group>)}
  </group>
}
