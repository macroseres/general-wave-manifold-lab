import {useFrame, useThree} from '@react-three/fiber'
import {Billboard} from '@react-three/drei'
import {useMemo, useRef} from 'react'
import * as THREE from 'three'
import {Line} from './shared.jsx'
import {ScreenPoint} from '../ScientificPoint3D.jsx'

// All axis labels use the same KaTeX/HTML renderer, with anchors
// derived from their corresponding axis segments.
// Project every axis label into the same DOM overlay, avoiding Drei Html
// clipping and inconsistent depth/scale behavior.
function AxisScreenAnchors({tauMax,YMax,axisScale,onPositions}) {
  const {camera,size}=useThree()
  const previous=useRef(null)
  const lastUpdate=useRef(-Infinity)
  const projected=useMemo(()=>new THREE.Vector3(),[])
  const originVector=useMemo(()=>new THREE.Vector3(),[])
  const axes=useMemo(()=>[
    {id:'tau',end:[Math.max(0,tauMax)*axisScale.tau,0,0]},
    {id:'Y',end:[0,Math.max(0,YMax)*axisScale.Y,0]},
    {id:'zcPlus',end:[0,0,axisScale.zc]},
    {id:'zcMinus',end:[0,0,-axisScale.zc]},
  ],[tauMax,YMax,axisScale.tau,axisScale.Y,axisScale.zc])
  const projection=useMemo(()=>new THREE.Matrix4(),[])
  const lastProjection=useRef(null)
  useFrame(({clock,invalidate})=>{
    // Axis labels live in React DOM: updating them on every WebGL frame
    // forces unnecessary React reconciliation while OrbitControls rotates.
    // Cap label refresh at 20 Hz; the WebGL camera remains fully responsive.
    const now=clock.elapsedTime
    // Drawn on demand: a skipped refresh asks for one more frame.
    if(now-lastUpdate.current<0.05){invalidate();return}
    lastUpdate.current=now
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const last=lastProjection.current
    if(last?.axes===axes&&last.width===size.width&&last.height===size.height&&last.matrix.equals(projection))return
    lastProjection.current={axes,width:size.width,height:size.height,matrix:projection.clone()}
    const origin=originVector.set(0,0,0).project(camera)
    const ox=(origin.x+1)*size.width/2
    const oy=(1-origin.y)*size.height/2
    const next={}
    for(const axis of axes){
      const [ex,ey,ez]=axis.end
      // Find the furthest point of this ray that is still inside the canvas.
      let found=null
      for(let i=0;i<=40;i++){
        const t=1-i/40
        projected.set(ex*t,ey*t,ez*t).project(camera)
        if(projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<0.88&&Math.abs(projected.y)<0.88){
          found={x:(projected.x+1)*size.width/2,y:(1-projected.y)*size.height/2}
          break
        }
      }
      if(!found)continue
      const dx=found.x-ox,dy=found.y-oy
      const distance=Math.hypot(dx,dy)
      // The label starts just past the arrowhead, along the axis on screen;
      // ux, uy tell the overlay which edge of the label touches the tip.
      // When a ray is viewed end-on, use a stable screen direction.
      const ux=distance>2?dx/distance:(axis.id==='Y'?0:axis.id==='zcMinus'?-1:1)
      const uy=distance>2?dy/distance:(axis.id==='Y'?-1:0)
      next[axis.id]={
        x:THREE.MathUtils.clamp(found.x+8*ux,32,size.width-32),
        y:THREE.MathUtils.clamp(found.y+8*uy,72,size.height-56),
        ux,uy,
      }
    }
    const old=previous.current
    if(!old||Object.keys(next).some(id=>!old[id]||Math.hypot(next[id].x-old[id].x,next[id].y-old[id].y)>1.5)
      ||Object.keys(old).some(id=>!next[id])){
      previous.current=next
      onPositions(next)
    }
  })
  return null
}

export function Axes({tauMin,tauMax,YMin,YMax,axisScale,onAxisPositions,lightTheme}) {
  const axisLines=[
    {id:'tau',from:[tauMin,0,0],to:[tauMax,0,0],dimension:0,rotation:[0,0,-Math.PI/2]},
    {id:'Y',from:[0,YMin,0],to:[0,YMax,0],dimension:1,rotation:[0,0,0]},
    {id:'zc',from:[0,0,-1],to:[0,0,1],dimension:2,rotation:[Math.PI/2,0,0]},
  ]
  const scale=[axisScale.tau,axisScale.Y,axisScale.zc]
  const worldPoint=point=>point.map((value,i)=>value*scale[i])
  const color=lightTheme?'#334a5f':'#d4e2ed'
  return <group>
    {axisLines.map(({id,from,to,dimension,rotation})=>{
      const start=worldPoint(from),end=worldPoint(to)
      return <group key={id}>
        <Line points={[start,end]} color={color} lineWidth={1.2} opacity={0.78}
          depthTest={false} renderOrder={1}/>
        {end[dimension]>start[dimension]&&<group position={end} rotation={rotation}>
          <ScreenPoint radius={1} pixelRadius={7} showCursor={false}>
            <mesh position={[0,.5,0]} renderOrder={1} raycast={()=>null}>
              <coneGeometry args={[.28,1,12]}/>
              <meshBasicMaterial color={color} transparent opacity={0.78} depthTest={false} depthWrite={false}/>
            </mesh>
          </ScreenPoint>
        </group>}
      </group>
    })}
    <AxisScreenAnchors {...{tauMin,tauMax,YMin,YMax,axisScale}} onPositions={onAxisPositions}/>
  </group>
}

/**
 * Point of W with σ=ξ for the shared ξ=x/t (Plohr, §6); hollow in a constant
 * state. One ring that always faces the camera, so it reads as a flat mark
 * and not as a body with orbits.
 */
export function SimilarityXiMarker({wave,axisScale,lightTheme=false}){
  const q=wave?.point
  if(!q||![q.tau,q.Y,q.zc].every(Number.isFinite))return null
  const ink=lightTheme?'#111827':'#f5f7fb',halo=lightTheme?'#ffffff':'#0b0d12'
  const inv=[axisScale.tau,axisScale.Y,axisScale.zc].map(v=>1/Math.max(Math.abs(v||1),1e-8))
  return <group position={[q.tau,q.Y,q.zc]} scale={inv} renderOrder={70}><Billboard>
    {wave.kind!=='constant'&&<mesh raycast={()=>null} renderOrder={71}><circleGeometry args={[0.045,32]}/><meshBasicMaterial color={ink} depthTest={false} depthWrite={false} transparent/></mesh>}
    <mesh raycast={()=>null} renderOrder={72}><ringGeometry args={[0.08,0.1,48]}/><meshBasicMaterial color={halo} depthTest={false} depthWrite={false} transparent opacity={.6}/></mesh>
    <mesh raycast={()=>null} renderOrder={73}><ringGeometry args={[0.084,0.096,48]}/><meshBasicMaterial color={ink} depthTest={false} depthWrite={false} transparent/></mesh>
  </Billboard></group>
}

export function LiftedSampleMarker({sample,axisScale}){
  if(!sample)return null
  const {tau,Y,zc}=sample
  if(![tau,Y,zc].every(Number.isFinite))return null
  const inv=[axisScale.tau,axisScale.Y,axisScale.zc].map(v=>1/Math.max(Math.abs(v||1),1e-8))
  return <group position={[tau,Y,zc]} scale={inv} renderOrder={45}>
    <mesh raycast={()=>null}><sphereGeometry args={[0.056,24,16]}/><meshBasicMaterial color="#ffffff" depthTest={false}/></mesh>
    <mesh raycast={()=>null}><sphereGeometry args={[0.089,24,16]}/><meshBasicMaterial color="#30c9ff" wireframe transparent opacity={0.95} depthTest={false}/></mesh>
  </group>
}
