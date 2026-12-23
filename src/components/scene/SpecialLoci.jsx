import {inflectionColor} from '../../config/waveColors.js'
import {scientificCurveStyle, scientificLocusKind} from '../../config/scientificCurveRules.js'
import {finiteLinePaths} from '../../rendering/finiteLinePaths.js'
import {useEffect, useMemo} from 'react'
import * as THREE from 'three'
import {locusPresentation} from '../../geometry/sharedProjectedLoci.js'
import {curvePoints3D} from '../../rendering/curvePoints.js'
import {stitchBtSegments} from '../../geometry/sonic/smoothBtCurve.js'
import {Line} from './shared.jsx'

// The inflection locus may contain many vertices. Native WebGL lines avoid
// the per-segment expanded meshes used by Drei's thick Line2 implementation.
// Keep the mathematical samples intact; split only at invalid coordinates.
function InflectionPath({points,color,onClick,inspectionPaths,inspectionPathIndex}) {
  const geometries=useMemo(()=>finiteLinePaths(
    points
  ).map(path=>{
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(path.flat(),3))
    return geometry
  }),[points])
  useEffect(()=>()=>geometries.forEach(geometry=>geometry.dispose()),[geometries])
  return <group>{geometries.map((geometry,i)=><line key={i} geometry={geometry} onClick={onClick} userData={{inspectionScreenTolerance:5,inspectionPaths,inspectionPathIndex}} frustumCulled={false} renderOrder={6}>
    <lineBasicMaterial color={color} depthTest={false} depthWrite={false} transparent opacity={1}/>
  </line>)}</group>
}

export function SonicSpecialLoci({pickCurve,sharedLoci=[],showDS=true,showJ=true,lightTheme=false}){
  const inflection=sharedLoci.find(item=>item.id==='J')
  const inflectionPaths=useMemo(()=>{
    const edges=(inflection?.paths??[]).flatMap(path=>{
      const points=curvePoints3D(path,'tauYzc')
      return points.slice(1).map((point,i)=>[points[i],point])
    })
    // Connect matching cell endpoints. Drawing each cell as a separate object
    // repeats WebGL and inspection work for the same continuous curve.
    return stitchBtSegments(edges,1e-8)
  },[inflection])
  const doubleSonic=sharedLoci.find(item=>item.id==='DS')
  return <group>
    {showJ&&inflectionPaths.map((path,i)=><InflectionPath {...pickCurve?.('Lugar de inflexão')} key={`J-${i}`} points={path} color={inflectionColor(lightTheme)}
      inspectionPaths={inflectionPaths} inspectionPathIndex={i}/>)}
    {showDS&&doubleSonic?.paths.map((path,i)=><Line {...pickCurve?.('Dupla sônica')} key={`DS-${i}`}
      points={curvePoints3D(path,'tauYzc')} color={locusPresentation.DS.color} {...scientificCurveStyle(scientificLocusKind('DS'),'3d')} depthTest={false} renderOrder={10}/>)}
  </group>
}
