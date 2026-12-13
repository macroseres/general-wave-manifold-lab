import {ArrowOnCurve} from './Rarefaction.jsx'
import {regularMinusCompositeDirection} from '../../math/state/composite.js'
import {POINT_MATERIAL,PRIMARY_POINT_PIXEL_RADIUS,ScreenPoint,WAVE_POINT_PIXEL_RADIUS} from '../ScientificPoint3D.jsx'
import {dragCharacteristicState} from '../../geometry/state/dragCharacteristicState.js'
import {waveColors} from '../../config/waveColors.js'
import {STATE_MARKER_SHAPES_3D} from '../../config/scientificMarkerRules.js'
import {phasePortraitStyle,scientificCurveStyle} from '../../config/scientificCurveRules.js'
import {useThree} from '@react-three/fiber'
import {startTransition, useEffect, useMemo, useRef} from 'react'
import * as THREE from 'three'
import {curvePoints3D} from '../../rendering/curvePoints.js'
import {stateFibreGeometry} from '../../geometry/state/fibreGeometry.js'
import {hugoniotLaxGeometry} from '../../geometry/state/hugoniotLaxGeometry.js'
import {selectedHugoniotCharacteristicMarkers} from '../../geometry/state/fibreCharacteristicMarkers.js'
import {Line,DashDotLine} from './shared.jsx'

export function StateFibres({pickCurve,U,p,showMinus=true,showPlus=true,colorOverride=null,minusLabel='Hugoniot forward de Uₗ',plusLabel='Hugoniot backward de Uᵣ'}){
  const visible=showMinus||showPlus
  const data=useMemo(()=>visible&&U?stateFibreGeometry(U,p):{minus:[],plus:[],lifts:[]},[U,p,visible])
  const lax=useMemo(()=>visible&&U?hugoniotLaxGeometry(data,U,p):{minus:[],plus:[]},[data,U,p,visible])
  if(!visible||!U)return null
  const appearance=c=>c?.kind==='lax'&&c.family===1?{color:'#22c55e',width:3.3}:c?.kind==='lax'&&c.family===2?{color:'#a855f7',width:3.3}:c?.kind==='non-lax'?{color:'#94a3b8',width:1.9}:{color:'#fbbf24',width:1.9}
  const curves=[
    ...(showMinus?lax.minus:[]).map((segment,i)=>({...segment,key:`m${i}`})),
    ...(showPlus?lax.plus:[]).map((segment,i)=>({...segment,key:`p${i}`})),
  ]
  const inspectionPaths=curves.map(curve=>curvePoints3D(curve.points,'tauYzc'))
  // Reference fibres use dash-dot-dot. Auxiliary forward/backward curves keep
  // dash-dot/dashed patterns; Lax classification controls colour and weight.
  return <group>
    {curves.map((c,index)=>{
      const points=inspectionPaths[index]
      if(points.length<2)return null
      const a=appearance(c.laxClass)
      const userData={inspectionPaths,inspectionPathIndex:index}
      return c.side!=='plus'
        ?<DashDotLine key={c.key} {...pickCurve?.(minusLabel)} userData={userData} points={points} color={colorOverride??a.color} lineWidth={colorOverride?2.3:a.width} renderOrder={7}/>
        :<Line key={c.key} {...pickCurve?.(plusLabel)} userData={userData} points={points} color={colorOverride??a.color} {...scientificCurveStyle('auxiliary','3d')} lineWidth={colorOverride?2.3:a.width} depthTest={false} renderOrder={7}/>
    })}

  </group>
}


// Imperative adapters for Three.js controls and the canvas cursor.
function setMarkerDragInteraction(controls,canvas,enabled,cursor){
  if(controls&&enabled!==undefined)controls.enabled=enabled
  canvas.style.cursor=cursor
}

export function CharacteristicHugoniotPoints({states,p,showForward,showBackward,showForwardFast,showBackwardSlow,axisScale,onSelect,onChangeRiemannState,inspectionPicking,primary=true}){
  const {controls,gl,get,setEvents,invalidate}=useThree()
  const drag=useRef(null)
  const suppressDragClick=useRef(false)
  const finishDrag=(event,commit)=>{
    const current=drag.current
    if(!current)return
    event?.stopPropagation()
    setMarkerDragInteraction(controls,gl.domElement,current.controlsEnabled,'')
    drag.current=null
    suppressDragClick.current=Boolean(commit&&current.moved)
    if(!commit||!current.pending)current.marker.position.copy(current.initialPosition)
    if(event?.target.hasPointerCapture?.(event.pointerId))event.target.releasePointerCapture(event.pointerId)
    if(commit&&current.pending)startTransition(()=>onChangeRiemannState?.(current.side,current.pending.state))
  }
  useEffect(()=>{
    const compute=get().events.compute
    setEvents({compute:(event,state,previous)=>{
      if(event.type==='pointerdown')suppressDragClick.current=false
      const current=drag.current
      // Captured pointerup still reaches the marker without raycasting the scene.
      if((event.type==='pointerup'&&current?.moved&&current.pointerId===event.pointerId)||
        (event.type==='click'&&suppressDragClick.current)){
        state.raycaster.camera=null
        return
      }
      compute?.(event,state,previous)
    }})
    return ()=>setEvents({compute})
  },[get,setEvents])
  useEffect(()=>()=>{setMarkerDragInteraction(controls,gl.domElement,drag.current?.controlsEnabled,'')},[controls,gl])
  const points=useMemo(()=>selectedHugoniotCharacteristicMarkers(states,p,{includeForwardFast:true,includeBackwardSlow:true}),[states,p])
  const selected=[...points.forward.filter(q=>q.branch==='slow'?showForward:showForwardFast).map(q=>({...q,side:'left',color:'#ff9f0a'})),
    ...points.backward.filter(q=>q.branch==='fast'?showBackward:showBackwardSlow).map(q=>({...q,side:'right',color:'#30d158'}))]
  // Same convention as the Riemann states: left side (forward of U_L) is a
  // sphere, right side (backward of U_R, e.g. P_f) a diamond.
  const shape=side=>STATE_MARKER_SHAPES_3D[side==='right'?'right':'left']==='octahedron'
    ?<octahedronGeometry args={[.042]}/>:<sphereGeometry args={[.032,28,20]}/>
  return <group>
    {selected.map(q=><group key={`${q.side}-${q.branch}`} position={q.position}
    scale={[axisScale.tau,axisScale.Y,axisScale.zc].map(v=>1/Math.max(Math.abs(v||1),1e-8))}
    renderOrder={64} userData={{kind:'hugoniot-characteristic-intersection',referenceState:q.side,branch:q.branch}}
    onPointerDown={event=>{
      if(drag.current||!onChangeRiemannState||!((q.side==='left'&&q.branch==='slow')||(q.side==='right'&&q.branch==='fast'))||event.button!==0||
        (inspectionPicking&&event.nativeEvent.ctrlKey))return
      event.stopPropagation()
      const hit=event.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3())
      if(!hit)return
      const marker=event.eventObject
      drag.current={side:q.side,branch:q.branch,pointerId:event.pointerId,point:{tau:q.tau,zc:q.zc},
        marker,initialPosition:marker.position.clone(),
        startX:event.clientX,startY:event.clientY,moved:false,
        offset:new THREE.Vector3(q.tau*axisScale.tau,0,q.zc*axisScale.zc).sub(hit),controlsEnabled:controls?.enabled}
      setMarkerDragInteraction(controls,gl.domElement,false,'grabbing')
      event.target.setPointerCapture(event.pointerId)
    }}
    onPointerMove={event=>{
      const current=drag.current
      if(!current||current.pointerId!==event.pointerId||current.side!==q.side||current.branch!==q.branch)return
      event.stopPropagation()
      current.moved||=Math.hypot(event.clientX-current.startX,event.clientY-current.startY)>2
      const hit=event.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3())
      if(!hit)return
      hit.add(current.offset)
      const next=dragCharacteristicState(current.point,{tau:hit.x/axisScale.tau,zc:hit.z/axisScale.zc},p,current.branch,{tauMin:-Infinity,tauMax:Infinity})
      if(!next)return
      current.point=next.point;current.pending=next
      // Only move the marker during the gesture. The committed state updates the fibre on release.
      current.marker.position.set(next.point.tau,0,next.point.zc)
      // The canvas renders on demand, so the moved marker needs a frame.
      invalidate()
    }}
    onPointerUp={event=>finishDrag(event,true)} onPointerCancel={event=>finishDrag(event,false)} onLostPointerCapture={event=>finishDrag(event,false)}
    onPointerOver={event=>{event.stopPropagation();if(onChangeRiemannState&&((q.side==='left'&&q.branch==='slow')||(q.side==='right'&&q.branch==='fast')))setMarkerDragInteraction(null,gl.domElement,undefined,'grab');else setMarkerDragInteraction(null,gl.domElement,undefined,'pointer')}}
    onPointerOut={()=>{if(!drag.current)setMarkerDragInteraction(null,gl.domElement,undefined,'')}}
    onClick={event=>{event.stopPropagation();onSelect?.({tau:q.tau,Y:0,zc:q.zc},event)}}>
    <ScreenPoint radius={.032} ringColor={q.color}
      pixelRadius={primary&&(q.side==='left'&&q.branch==='slow'||q.side==='right'&&q.branch==='fast')?PRIMARY_POINT_PIXEL_RADIUS:WAVE_POINT_PIXEL_RADIUS}
      interactive showCursor={false}>
    <mesh scale={1.14} renderOrder={65}>{shape(q.side)}<meshBasicMaterial color={POINT_MATERIAL.outline} side={THREE.BackSide} transparent opacity={1} depthWrite={false} depthTest={false}/></mesh>
    <mesh renderOrder={66} userData={{inspectionPriority:true}}>{shape(q.side)}<meshStandardMaterial color={q.color} roughness={POINT_MATERIAL.roughness} metalness={POINT_MATERIAL.metalness} emissive={q.color} emissiveIntensity={POINT_MATERIAL.emissiveIntensity}
      transparent opacity={1} depthWrite={false} depthTest={false}/></mesh>
    </ScreenPoint>
  </group>)}</group>
}

export function CompositeFields({pickCurve,geometry={minus:[],plus:[]},showMinus=true,showPlus=true,showKMinusArrows,p,axisScale,tauMin,tauMax,YMin,YMax}){
  const arrows=useMemo(()=>showKMinusArrows?geometry.minus.flatMap(branch=>branch.segments.flatMap(segment=>{
    if(segment.length<2)return []
    let length=0
    const distances=segment.map((sample,i)=>{
      if(i){
        const previous=segment[i-1]
        length+=Math.hypot((sample.x-previous.x)*axisScale.tau,(sample.y-previous.y)*axisScale.Y,(sample.z-previous.z)*axisScale.zc)
      }
      return length
    })
    if(length<.12)return []
    const samples=segment.map((sample,i)=>({sample,distance:Math.abs(distances[i]-length/2)}))
      .sort((a,b)=>a.distance-b.distance)
    for(const {sample} of samples){
      if(!sample.generator||sample.x<tauMin||sample.x>tauMax||sample.y<YMin||sample.y>YMax)continue
      const direction=regularMinusCompositeDirection(sample.generator,sample.mathematical,p)
      if(direction)return [{point:sample,direction}]
    }
    return []
  })):[],[showKMinusArrows,geometry.minus,p,axisScale,tauMin,tauMax,YMin,YMax])
  const visiblePaths=useMemo(()=>[geometry.minus,geometry.plus].map((groups,side)=>
    groups.flatMap(branch=>branch.segments.filter(points=>{
      if(points.length<2)return false
      if(side===1||points.some(point=>point.fold))return true
      let length=0
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        length+=Math.hypot((b.x-a.x)*axisScale.tau,(b.y-a.y)*axisScale.Y,(b.z-a.z)*axisScale.zc)
      }
      return length>=.055
    }).map(points=>curvePoints3D(points,'xyz')))
  ),[geometry.minus,geometry.plus,axisScale])
  const batchedPositions=useMemo(()=>visiblePaths.map(paths=>new Float32Array(paths.flatMap(path=>
    path.slice(1).flatMap((point,i)=>[...path[i],...point])
  ))),[visiblePaths])
  const draw=(side,color,prefix,visible)=>{
    const picking=pickCurve?.(side===0?'Curva integral de K₋':'Curva integral de K₊')
    if(!picking?.onClick){
      const positions=batchedPositions[side]
      return positions.length>0&&<lineSegments visible={visible} renderOrder={8}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions,3]}/>
        </bufferGeometry>
        <lineBasicMaterial color={color} opacity={phasePortraitStyle.opacity} transparent depthTest={false} depthWrite={false}/>
      </lineSegments>
    }
    if(!visible)return null
    return visiblePaths[side].map((points,i)=>
      <Line key={`${prefix}-${i}`} {...picking} points={points} color={color}
        {...phasePortraitStyle} transparent
        depthTest={false} depthWrite={false} renderOrder={8}/>
    )
  }
  return <group>{draw(0,waveColors.compositeSlow,'km',showMinus)}{draw(1,waveColors.compositeFast,'kp',showPlus)}{arrows.map(({point,direction},i)=><ArrowOnCurve key={i} independent axisScale={axisScale} positionOverride={[point.x,point.y,point.z]} directionOverride={direction} color={waveColors.compositeSlow} size={.48} subtle/>)}</group>
}
