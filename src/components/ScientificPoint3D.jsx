import {useRef,useState} from 'react'
import {useFrame} from '@react-three/fiber'
import {Billboard,useCursor} from '@react-three/drei'
import {BackSide,Vector3} from 'three'

/** Screen radius (pixels) of the Riemann characteristic points P_s and P_f. */
export const PRIMARY_POINT_PIXEL_RADIUS=6.4
/** Every other point of the 3D scene: the same glyph, a little smaller. */
export const WAVE_POINT_PIXEL_RADIUS=5.4
/** One look for every 3D point, taken from P_s and P_f. */
export const POINT_MATERIAL=Object.freeze({roughness:.32,metalness:.08,emissiveIntensity:.2,outline:'#18222f'})

export function ScreenPoint({radius,ringColor,pixelRadius=4.5,interactive=false,showCursor=true,children}){
  const marker=useRef(null)
  const viewPosition=useRef(new Vector3())
  const [hovered,setHovered]=useState(false)
  useCursor(hovered&&showCursor)
  useFrame(({camera,size})=>{
    if(!marker.current||!size.height)return
    marker.current.getWorldPosition(viewPosition.current).applyMatrix4(camera.matrixWorldInverse)
    const depth=camera.isPerspectiveCamera?Math.max(camera.near,-viewPosition.current.z):1
    const pixels=hovered?pixelRadius*1.25:pixelRadius
    marker.current.scale.setScalar(2*pixels*depth/(size.height*camera.projectionMatrix.elements[5]*radius))
  })
  return <group ref={marker}
    onPointerOver={interactive?()=>setHovered(true):undefined}
    onPointerOut={interactive?()=>setHovered(false):undefined}>
    {children}
    {ringColor&&<mesh rotation={[Math.PI/2,0,0]} renderOrder={67} raycast={()=>null}>
      <torusGeometry args={[radius*1.35,radius*.085,8,32]}/>
      <meshBasicMaterial color={ringColor} transparent opacity={hovered?1:.85}
        toneMapped={false} depthTest={false} depthWrite={false}/>
    </mesh>}
  </group>
}

/**
 * Shared Three.js point glyph, with the look of P_s and P_f: dark outline,
 * ring in the point's colour and a lightly lit body. Shape is presentation
 * only: no projection, selection or mathematical class is inferred here.
 * Only colour, shape and size vary between points. Every glyph grows on
 * hover, selectable or not (the inspection marker covers the point it
 * inspects); only selectable glyphs show the pointer cursor.
 */
export default function ScientificPoint3D({
  radius, color, depthTest=false, shape='circle',
  pixelRadius=WAVE_POINT_PIXEL_RADIUS,
  widthSegments=28, heightSegments=20, onSelect, inspectionPriority=false, hitRadiusScale=1,
}) {
  // Draw fully opaque glyphs in the same pass as the scene overlays.
  const overlay = !depthTest
  const select=onSelect&&((event)=>{
    event.stopPropagation()
    onSelect(event)
  })
  const userData={inspectionPriority:inspectionPriority||Boolean(onSelect)}
  // Shapes: sphere = point of one side or of a curve, diamond = right side
  // (backward of U_R), square = junction or crossing of two loci. An
  // octahedron or a cube of the sphere's radius looks smaller, so enlarge it;
  // the cube faces the camera so it always reads as a square.
  const geometry=shape==='diamond'?<octahedronGeometry args={[radius*1.3]}/>
    :shape==='square'?<boxGeometry args={[radius*1.7,radius*1.7,radius*1.7]}/>
    :<sphereGeometry args={[radius,widthSegments,heightSegments]}/>
  const Body=shape==='square'?Billboard:'group'
  return <ScreenPoint radius={radius} pixelRadius={pixelRadius} ringColor={color} interactive showCursor={Boolean(onSelect)}>
    {select&&hitRadiusScale>1&&<mesh userData={userData} onClick={select}>
      <sphereGeometry args={[radius*hitRadiusScale,12,8]}/>
      <meshBasicMaterial visible={false}/>
    </mesh>}
    <Body>
    <mesh scale={1.14} renderOrder={overlay?61:0} raycast={()=>null}>{geometry}
      <meshBasicMaterial color={POINT_MATERIAL.outline} side={BackSide} depthTest={depthTest} depthWrite={false} transparent={overlay}/></mesh>
    <mesh userData={userData} renderOrder={overlay?62:0} onClick={select}>{geometry}
      <meshStandardMaterial color={color} metalness={POINT_MATERIAL.metalness}
        roughness={POINT_MATERIAL.roughness} depthTest={depthTest} depthWrite={!overlay} transparent={overlay}
        emissive={color} emissiveIntensity={POINT_MATERIAL.emissiveIntensity}/>
  </mesh></Body></ScreenPoint>
}
