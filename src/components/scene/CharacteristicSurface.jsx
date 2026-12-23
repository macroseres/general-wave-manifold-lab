import {locusPresentation} from '../../geometry/sharedProjectedLoci.js'
import ScientificPoint3D from '../ScientificPoint3D.jsx'
import {exceptionalMarkers} from '../../math/characteristic/exceptionalMarkers.js'
import {scientificCurveStyle} from '../../config/scientificCurveRules.js'
import {characteristicSurfaceColors} from '../../config/waveColors.js'
import {useEffect,useMemo} from 'react'
import * as THREE from 'three'
import {characteristicMesh} from '../../geometry/characteristic/mesh.js'
import {Line, clamp} from './shared.jsx'

export function CharacteristicSurface({tauMin,tauMax,p,_point,setPoint,showSlow=true,showFast=true,showCoincidence=true,sharedLoci=[],surfaceOpacity=0.15,onInspectPoint,pickCurve}){
  const leaves=useMemo(()=>characteristicMesh(p,tauMin,tauMax).leaves.map(({branch,coords})=>{
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(coords,3))
    geometry.computeVertexNormals()
    return {branch,geometry}
  }),[p,tauMin,tauMax])
  useEffect(()=>()=>leaves.forEach(({geometry})=>geometry.dispose()),[leaves])
  const coincidence=sharedLoci.find(item=>item.id==='E')
  const coincidenceSegments=useMemo(()=>coincidence?.paths.flatMap(path=>
    path.slice(1).map((point,i)=>[path[i],point]))??[],[coincidence])
  const coincidencePositions=useMemo(()=>new Float32Array(coincidenceSegments.flat(2)),[coincidenceSegments])
  const coincidencePick=pickCurve?.('Lugar de coincidência')
  return <>
    {leaves.filter(item=>item.branch==='slow'?showSlow:showFast).map(item=><mesh key={item.branch} geometry={item.geometry} userData={{inspectionSurface:true}} onClick={e=>{
      if(e.delta>3)return
      e.stopPropagation()
      const local=e.object.worldToLocal(e.point.clone())
      const selected={tau:clamp(local.x,tauMin,tauMax),Y:0,zc:clamp(local.z,-.999,.999)}
      setPoint(selected)
      onInspectPoint?.(selected)
    }}>
      <meshStandardMaterial color={characteristicSurfaceColors[item.branch]} side={THREE.DoubleSide} transparent forceSinglePass opacity={surfaceOpacity} depthWrite={false} depthTest={true} roughness={0.55} metalness={0.0}/>
    </mesh>)}
    {showCoincidence&&coincidence?.paths.map((path,i)=><Line key={i}
      points={path} color={locusPresentation.E.color} {...scientificCurveStyle('locus','3d')} depthTest={false} renderOrder={5}/>)}
    {showCoincidence&&coincidencePositions.length>0&&coincidencePick?.onClick&&<lineSegments
      {...coincidencePick} userData={{inspectionScreenTolerance:5,inspectionPaths:coincidenceSegments,inspectionSegmentPairs:true}}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[coincidencePositions,3]}/></bufferGeometry>
      <lineBasicMaterial visible={false}/>
    </lineSegments>}
  </>
}

export function ExceptionalDirectionHandles({p,tauMin,tauMax,onSelect,selectedDirection,axisScale}) {
  const {markers}=useMemo(()=>exceptionalMarkers(p),[p])
  return <group>{markers.map((marker,i)=>{const selected=selectedDirection&&(marker.infinity?selectedDirection.infinity:!selectedDirection.infinity&&Math.abs(marker.zc-selectedDirection.zc)<1e-8);const zc=marker.zc*(marker.infinity?.995:1);const center=clamp(0,tauMin,tauMax);const inverseScale=[axisScale.tau,axisScale.Y,axisScale.zc].map(v=>1/Math.max(Math.abs(v||1),1e-8));return <group key={`${marker.infinity?'inf':marker.z}-${i}`} position={[center,0,zc]}>
    <group scale={inverseScale}><group>
      <ScientificPoint3D radius={selected?.068:.052} color={selected?"#ffffff":"#ffd166"} onSelect={()=>onSelect(marker)}/>
    </group>
    <mesh raycast={()=>null}><torusGeometry args={[selected?.104:.083,.009,6,28]}/><meshBasicMaterial color={selected?"#fbbf24":"#1f2937"} depthTest={false}/></mesh></group>
    {selected&&<Line points={[[tauMin-center,0,0],[tauMax-center,0,0]]} color="#fbbf24" lineWidth={1.5} transparent opacity={0.75} depthTest={false} renderOrder={20}/> }
  </group>})}</group>
}
