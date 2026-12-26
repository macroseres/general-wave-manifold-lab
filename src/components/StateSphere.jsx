import {memo,useEffect,useEffectEvent,useImperativeHandle,useMemo,useRef,useState} from 'react'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import FigureCapture from './scene/FigureCapture.jsx'
import {OrbitControls} from '@react-three/drei'
import {Color,DoubleSide,Quaternion,Vector3} from 'three'
import {pointCard} from '../config/pointCards.js'
import {scientificCurveStyle} from '../config/scientificCurveRules.js'
import {plainColor,rarefactionFieldColors} from '../config/waveColors.js'
import {locusPresentation} from '../geometry/sharedProjectedLoci.js'
import {SPHERE_INFINITY,closestOnSphereCurve,sphereCameraDistance,sphereCurve,sphereDiscriminantForms,sphereFromRay,sphereGridLine,sphereGridUnit,sphereToState,stateToSphere,stateToTangentPlane,tangentPlaneCurve} from '../geometry/state/stateSphere.js'
import {SPHERE_FLOW_GAP,sphereFlowArrows,sphereFlowLevel,sphereFlowLines,sphereVisibleRadius} from '../geometry/state/sphereFlow.js'
import {drawnSamples} from '../geometry/state/streamlines.js'
import {equilibriumShape} from '../config/viscousPortrait.js'
import {zoomPositionAroundTarget} from './scene/cameraZoom.js'
import {curveOccupancy,labelSize,mergeCoincidentLabels,separateLabels} from './scene/labelLayout.js'
import {PointLabels} from './scene/PointLabels.jsx'
import {screenCurveSegments} from './scene/screenCurves.js'
import {DashDotLine,Line,RoundDots} from './scene/shared.jsx'
import ScientificPoint3D,{ScreenPoint} from './ScientificPoint3D.jsx'

const PLANE_VIEW=[.84,.17,.46]
const MAX_DISTANCE=20
const FOV=30,CURVE_LIFT=1.003
const up=new Vector3(0,1,0)

/** A point of the unit sphere is in front when the camera is above its tangent plane. */
const facing=(position,camera)=>position[0]*camera.position.x+position[1]*camera.position.y+position[2]*camera.position.z>1

/** Fewer samples for a faint line: its round joints overlap, and add up when they are close. */
function thinned(path,step=.025){
  const kept=[path[0]]
  path.forEach((point,i)=>{
    const last=kept.at(-1)
    if(i===path.length-1||Math.hypot(point[0]-last[0],point[1]-last[1],point[2]-last[2])>=step)kept.push(point)
  })
  return kept
}

/** One curve; the sphere hides what is behind it. */
const SphereLine=memo(function SphereLine({paths,color,kind='locus',width,opacity=1,renderOrder=10}){
  const style=scientificCurveStyle(kind,'3d')
  const lineWidth=width??style.lineWidth
  return paths.map((path,i)=>{
    const props={points:path,color,lineWidth,opacity,depthTest:true,renderOrder}
    return kind==='composite'?<DashDotLine key={i} {...props}/>
      :<Line key={i} {...style} {...props} transparent depthWrite={false} raycast={()=>null}/>
  })
})

const lifted=paths=>paths.map(path=>path.map(point=>point.map(value=>value*CURVE_LIFT)))

const SphereCurve=memo(function SphereCurve({points,scale,...style}){
  const paths=useMemo(()=>lifted(sphereCurve(points,scale)),[points,scale])
  return <SphereLine paths={paths} {...style}/>
})

/**
 * The rarefaction field: the integral curves of each family in one drawing, in front only, and the
 * points where they meet the coincidence curve. The far ends run to N.
 */
const SphereField=memo(function SphereField({field,scale,lightTheme}){
  const segments=useMemo(()=>['slow','fast'].map(branch=>({branch,
    points:field.curves.filter(curve=>curve.branch===branch).flatMap(curve=>lifted(sphereCurve(curve.points,scale)))
      .flatMap(path=>thinned(path,.02).flatMap((point,i,all)=>i?[all[i-1],point]:[]))})),[field,scale])
  const marks=useMemo(()=>field.marks.flatMap(q=>stateToSphere(q,scale).map(value=>value*CURVE_LIFT)),[field,scale])
  return <>
    {segments.map(({branch,points})=>points.length>0&&<Line key={branch} segments points={points} color={rarefactionFieldColors[lightTheme?'light':'dark'][branch]}
      lineWidth={1.5} opacity={.45} transparent depthWrite={false} renderOrder={6} raycast={()=>null}/>)}
    {marks.length>0&&<RoundDots key={marks.length} positions={marks} color={locusPresentation.E.color} opacity={.7} diameter={4.5} renderOrder={7} depthTest/>}
  </>
})

const headVertexShader=`
  attribute vec3 along;
  attribute vec2 corner;
  uniform float pixels, viewHeight;
  void main() {
    // Length on the sphere of one pixel at the depth of this arrowhead.
    float depth = -(modelViewMatrix * vec4(position, 1.0)).z;
    float unit = 2.0 * depth / (projectionMatrix[1][1] * viewHeight);
    vec3 across = cross(normalize(position), along);
    vec3 place = position + pixels * unit * (corner.x * along + corner.y * across);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
  }
`
const headFragmentShader=`
  uniform vec3 color;
  uniform float opacity;
  void main() {
    gl_FragColor = vec4(color, opacity);
    #include <colorspace_fragment>
  }
`

/** Arrowheads that lie on the sphere and keep their size on the screen at any zoom. */
const SphereHeads=memo(function SphereHeads({arrows,color,pixels=4,opacity=.6}){
  const viewHeight=useThree(state=>state.size.height)
  const {position,along,corner}=useMemo(()=>({
    position:new Float32Array(arrows.flatMap(({at})=>[1,2,3].flatMap(()=>at.map(value=>value*CURVE_LIFT)))),
    along:new Float32Array(arrows.flatMap(q=>[...q.along,...q.along,...q.along])),
    corner:new Float32Array(arrows.flatMap(()=>[1,0,-1,.8,-1,-.8]))}),[arrows])
  const uniforms=useMemo(()=>({color:{value:new Color(color)},opacity:{value:opacity},pixels:{value:pixels},viewHeight:{value:viewHeight}}),[color,opacity,pixels,viewHeight])
  // three.js keeps the uniforms and buffers it was built with: new values need new ones.
  return arrows.length>0&&<mesh renderOrder={7} raycast={()=>null} frustumCulled={false}>
    <bufferGeometry key={`${arrows.length}:${position[0]}:${along[0]}`}>
      <bufferAttribute attach="attributes-position" args={[position,3]}/>
      <bufferAttribute attach="attributes-along" args={[along,3]}/>
      <bufferAttribute attach="attributes-corner" args={[corner,2]}/>
    </bufferGeometry>
    <shaderMaterial key={`${color}:${viewHeight}`} vertexShader={headVertexShader} fragmentShader={headFragmentShader} uniforms={uniforms} side={DoubleSide} transparent depthWrite={false}/>
  </mesh>
})

/**
 * The part of the sphere in view and the level of detail for it; null while the lines of the whole
 * sphere are enough. It changes only when the view rests on a place or a zoom not yet covered.
 */
function useFlowRegion(){
  const [region,setRegion]=useState(null),timer=useRef(0),invalidate=useThree(state=>state.invalidate)
  useEffect(()=>()=>clearTimeout(timer.current),[])
  useFrame(({camera,size})=>{
    const wanted=()=>{
      const distance=camera.position.length(),level=sphereFlowLevel(distance,FOV,size.height,region?.level??0)
      if(!level)return null
      const centre=camera.position.toArray().map(value=>value/distance),radius=sphereVisibleRadius(distance,FOV,size.width/size.height)
      if(region?.level===level){
        const turned=Math.acos(Math.min(1,centre.reduce((sum,value,i)=>sum+value*region.centre[i],0)))
        if(turned+radius<=region.radius)return region
      }
      return {level,centre,radius:Math.min(Math.PI,1.35*radius)}
    }
    if(wanted()===region)return
    clearTimeout(timer.current)
    timer.current=setTimeout(()=>{setRegion(wanted());invalidate()},120)
  })
  return region
}

/** Flow lines of the profile equation of one shock, evenly spaced on the sphere, with their sense. */
const SphereFlow=memo(function SphereFlow({field,drawn,scale,color}){
  const region=useFlowRegion()
  const whole=useMemo(()=>sphereFlowLines(field,scale,{drawn}),[field,drawn,scale])
  const {segments,colors,arrows}=useMemo(()=>{
    const gap=SPHERE_FLOW_GAP/2**(region?.level??0)
    const lines=region?sphereFlowLines(field,scale,{drawn,gap,region,keep:whole}):whole
    const ink=new Color(color).toArray()
    const samples=lines.flatMap(line=>drawnSamples(line,.35*gap).flatMap((i,k,all)=>k?[all[k-1],i].map(j=>({point:line.points[j],weight:line.weights[j]})):[]))
    return {segments:lifted([samples.map(q=>q.point)])[0],colors:samples.map(q=>[...ink,q.weight]),
      arrows:sphereFlowArrows(lines,{gap})}
  },[field,drawn,scale,color,region,whole])
  return segments.length>0&&<>
    <Line segments points={segments} vertexColors={colors} lineWidth={1.2} opacity={.4} transparent depthWrite={false} renderOrder={6} raycast={()=>null}/>
    <SphereHeads arrows={arrows} color={color}/>
  </>
})

/** An equilibrium of the profile equation, by type; those of the shock are larger, to show around the states. */
function SphereEquilibrium({position,type,role,color}){
  const front=useRef(null),shape=equilibriumShape(type),radius=.03,sides=shape==='diamond'?4:40
  useFrame(({camera})=>{
    if(!front.current)return
    front.current.visible=facing(position,camera)
    front.current.quaternion.copy(camera.quaternion)
  })
  const material=<meshBasicMaterial color={color} transparent depthTest={false} depthWrite={false} side={DoubleSide} toneMapped={false}/>
  return <group position={position}><group ref={front}>
    <ScreenPoint radius={radius} pixelRadius={role==='other'?6:11.5}>
      {shape==='cross'?[1,-1].map(sense=><mesh key={sense} rotation={[0,0,sense*Math.PI/4]} renderOrder={58} raycast={()=>null}>
        <planeGeometry args={[2.6*radius,.22*radius]}/>{material}</mesh>)
        :<mesh renderOrder={58} raycast={()=>null}>{shape==='disc'?<circleGeometry args={[radius,sides]}/>:<ringGeometry args={[.78*radius,radius,sides]}/>}{material}</mesh>}
    </ScreenPoint></group></group>
}

const PLANE_LIMIT=3

/** One curve on the tangent plane, thinner than on the sphere. */
const PlaneCurve=memo(function PlaneCurve({points,scale,half,color,kind,opacity=1}){
  const paths=useMemo(()=>tangentPlaneCurve(points,scale,half),[points,scale,half])
  return <SphereLine paths={paths} color={color} kind={kind} width={1.8} opacity={.75*opacity} renderOrder={18}/>
})

/**
 * The state plane itself, touching the sphere at (0, 0), and the lines of the projection: each one
 * leaves N, meets the sphere at the image of a state and the plane at the state.
 */
function TangentPlane({curves,states,scale,unit,half,ink,lightTheme}){
  const grid=useMemo(()=>{
    const count=Math.floor(half*scale/unit+1e-9),lines=[]
    for(let k=-count;k<=count;k++)if(k){
      const t=k*unit/scale
      lines.push([[t,-half,1],[t,half,1]],[[-half,t,1],[half,t,1]])
    }
    return lines
  },[half,scale,unit])
  const axes=useMemo(()=>[[[-half,0,1],[half,0,1]],[[0,-half,1],[0,half,1]]],[half])
  const border=useMemo(()=>[[[-half,-half,1],[half,-half,1],[half,half,1],[-half,half,1],[-half,-half,1]]],[half])
  return <>
    <mesh position={[0,0,1]} renderOrder={17} raycast={()=>null}><planeGeometry args={[2*half,2*half]}/>
      <meshBasicMaterial color={lightTheme?'#ffffff':'#8fb3d1'} transparent opacity={lightTheme?.38:.09} side={DoubleSide} depthWrite={false}/></mesh>
    <SphereLine paths={grid} color={ink} width={1} opacity={.2} renderOrder={17}/>
    <SphereLine paths={axes} color={ink} width={1.4} opacity={.5} renderOrder={17}/>
    <SphereLine paths={border} color={ink} width={1.6} opacity={.6} renderOrder={17}/>
    {curves.map(({id,points,color,kind,opacity})=><PlaneCurve key={id} {...{points,scale,half,color,kind,opacity}}/>)}
    {states.map(({id,point,color,shape})=>{
      const end=stateToTangentPlane(point,scale),ray=[[...SPHERE_INFINITY],end]
      return <group key={id}>
        <Line points={ray} color={color} lineWidth={1.7} transparent opacity={.9} depthTest={false} depthWrite={false} renderOrder={.5} raycast={()=>null}/>
        <Line points={ray} color={color} lineWidth={2} transparent opacity={.9} depthWrite={false} renderOrder={19} raycast={()=>null}/>
        <group position={end}><ScientificPoint3D radius={.03} color={color} shape={shape} pixelRadius={4} depthTest/></group>
      </group>
    })}
  </>
}

const regionVertexShader=`
  varying vec3 place;
  void main() {
    place = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const regionFragmentShader=`
  uniform vec3 difference, upper, lower, hyperbolic, elliptic, contour;
  uniform float pixels;
  varying vec3 place;
  void main() {
    vec3 q = normalize(place);
    q.z += 1.0;
    float a = dot(difference, q);
    float delta = a * a + 4.0 * dot(upper, q) * dot(lower, q);
    float edge = fwidth(delta);
    float line = edge > 1e-12 ? 1.0 - smoothstep(pixels * 0.6, pixels, abs(delta) / edge) : 0.0;
    vec4 region = delta < 0.0 ? vec4(elliptic, 0.3) : vec4(hyperbolic, 0.07);
    gl_FragColor = mix(region, vec4(contour, 1.0), line);
    #include <colorspace_fragment>
  }
`

/** Where the eigenvalues are real or complex, from the exact sign of the discriminant at every pixel. */
const SphereRegions=memo(function SphereRegions({p,scale}){
  const dpr=useThree(state=>state.viewport.dpr)
  const uniforms=useMemo(()=>{
    const [difference,upper,lower]=sphereDiscriminantForms(p,scale).map(form=>({value:new Vector3(...form)}))
    return {difference,upper,lower,pixels:{value:1.6*dpr},
      hyperbolic:{value:new Color('#0a84ff')},elliptic:{value:new Color('#ff453a')},contour:{value:new Color('#ffd60a')}}
  },[p,scale,dpr])
  // three.js keeps the uniforms it was built with: new values need a new material.
  return <mesh renderOrder={1.5} raycast={()=>null}><sphereGeometry args={[.999,96,64]}/>
    <shaderMaterial key={JSON.stringify([uniforms.difference.value,uniforms.upper.value,uniforms.lower.value,dpr])}
      vertexShader={regionVertexShader} fragmentShader={regionFragmentShader} uniforms={uniforms} transparent depthTest={false} depthWrite={false}/></mesh>
})

/** Sense of travel at the middle of an arc. */
const SphereArrow=memo(function SphereArrow({points,scale,color}){
  const arrow=useMemo(()=>{
    const path=sphereCurve(points,scale).sort((a,b)=>b.length-a.length)[0]
    if(!path||path.length<3)return null
    const at=Math.floor(path.length/2),position=new Vector3(...path[at])
    const direction=new Vector3(...path[at+1]).sub(new Vector3(...path[at-1]))
    if(!(direction.lengthSq()>0))return null
    return {position:position.multiplyScalar(1.008),quaternion:new Quaternion().setFromUnitVectors(up,direction.normalize())}
  },[points,scale])
  return arrow&&<group {...arrow}><ScreenPoint radius={.017} pixelRadius={4}><mesh renderOrder={16} raycast={()=>null}>
    <coneGeometry args={[.017,.055,16]}/><meshBasicMaterial color={color} transparent depthWrite={false}/>
  </mesh></ScreenPoint></group>
})

function SpherePoint({position,color,shape}){
  const front=useRef(null)
  useFrame(({camera})=>{if(front.current)front.current.visible=facing(position,camera)})
  return <group position={position}>
    <group ref={front}><ScientificPoint3D radius={.03} color={color} shape={shape}/></group>
  </group>
}

const RIM=Array.from({length:181},(_,i)=>[Math.cos(i*Math.PI/90),Math.sin(i*Math.PI/90),0])

/** The visible edge of the sphere: the circle where the lines of sight touch it. */
function SphereRim({color}){
  const ring=useRef(null)
  useFrame(({camera})=>{
    const distance=camera.position.length()
    if(!ring.current||!(distance>1))return
    ring.current.position.copy(camera.position).multiplyScalar(1/distance**2)
    ring.current.scale.setScalar(Math.sqrt(1-1/distance**2))
    ring.current.quaternion.copy(camera.quaternion)
  })
  return <group ref={ring}><Line points={RIM} color={color} lineWidth={1.4} transparent opacity={.6} depthTest={false} depthWrite={false} renderOrder={5} raycast={()=>null}/></group>
}

/** Places for the name of a curve: evenly along it, away from its ends and from N, where curves crowd. */
function namePlaces(path){
  const places=[]
  let travelled=.09
  path.forEach((point,i)=>{
    if(i)travelled+=Math.hypot(...point.map((value,k)=>value-path[i-1][k]))
    if(travelled<.15||point[2]<-.93)return
    travelled=0
    places.push(point)
  })
  return places.length?places:[path[Math.floor(path.length/2)]]
}

/**
 * Labels in screen space. A point keeps its label while it is in front; a curve is named at the
 * place in front that is furthest from the other names, and keeps it while it stays in front.
 */
function SphereLabels({points,marks,curves,scale,onLabels}){
  const {camera,size,scene}=useThree(),last=useRef(-Infinity),previous=useRef(''),places=useRef(new Map()),chosen=useRef(new Map())
  const named=useMemo(()=>curves.filter(curve=>curve.tex).map(curve=>({id:curve.id,tex:curve.tex,color:curve.color,description:curve.name,
    candidates:sphereCurve(curve.points,scale).flatMap(namePlaces)})),[curves,scale])
  useFrame(({clock,invalidate})=>{
    if(clock.elapsedTime-last.current<.05){invalidate();return}
    last.current=clock.elapsedTime
    const project=(q,position)=>{
      const v=new Vector3(...position).project(camera)
      const x=Math.round((v.x+1)*size.width/2),y=Math.round((1-v.y)*size.height/2)
      const {width,height}=labelSize(q.tex)
      return {anchorX:x,anchorY:y,x,y,width,height,id:q.id??q.tex,tex:q.tex,color:q.labelColor??q.color,priority:q.priority??1}
    }
    const pointLabels=mergeCoincidentLabels(points.filter(q=>q.tex&&facing(q.position,camera))
      .map(q=>({...project(q,q.position),...pointCard(q)})))
    pointLabels.push(...marks.filter(q=>q.alwaysNamed||facing(q.position,camera)).map(q=>({...project(q,q.position),...pointCard(q)})))
    const taken=pointLabels.map(({anchorX,anchorY})=>[anchorX,anchorY]),curveLabels=[],names=new Set()
    const distance=length=>position=>(position[0]*camera.position.x+position[1]*camera.position.y+position[2]*camera.position.z)/length
    const height=distance(camera.position.length())
    for(const curve of named){
      if(names.has(curve.tex))continue
      const visible=curve.candidates.map((position,index)=>({position,index})).filter(({position})=>height(position)>.4)
      if(!visible.length)continue
      const kept=visible.find(({index})=>index===chosen.current.get(curve.id))
      const room=({position})=>{const at=project(curve,position);return Math.min(200,...taken.map(([x,y])=>Math.hypot(x-at.x,y-at.y)))}
      const best=kept??visible.map(option=>({...option,room:room(option)})).reduce((a,b)=>b.room>a.room?b:a)
      chosen.current.set(curve.id,best.index)
      const label=project(curve,best.position)
      names.add(curve.tex);taken.push([label.x,label.y])
      curveLabels.push({...label,priority:0,fullTex:curve.tex,description:curve.description})
    }
    const labels=[...pointLabels,...curveLabels]
    const positions=separateLabels(labels,size,{curves:curveOccupancy(labels.length?screenCurveSegments(scene,camera,size):[]),previous:places.current})
    places.current=new Map(positions.map(label=>[label.id,label.place]))
    const key=JSON.stringify(positions)
    if(key!==previous.current){previous.current=key;onLabels(positions)}
  })
  return null
}

function SphereLabelLayer({apiRef}){
  const [labels,setLabels]=useState([])
  useImperativeHandle(apiRef,()=>setLabels,[])
  return <PointLabels labels={labels}/>
}

const GRAB_RADIUS=16

/** The state in front under the pointer, or null. */
function stateAt(event,gl,camera,scale){
  const box=gl.domElement.getBoundingClientRect()
  const ray=new Vector3((event.clientX-box.left)/box.width*2-1,1-(event.clientY-box.top)/box.height*2,.5).unproject(camera).sub(camera.position)
  const state=sphereToState(sphereFromRay(camera.position.toArray(),ray.toArray()),scale)
  // Close to N one pixel is a huge step of the state: stop before it.
  return state&&Math.hypot(...state)<=50*scale?state:null
}

/**
 * Inspection: a click without a turn picks the curve or point under it, and the picked place slides
 * along its curve. It also reports the state under the pointer.
 */
function SphereInspection({enabled,points,selected,scale,onPick,onSlide,onHover}){
  const {camera,gl}=useThree(),press=useRef(null)
  const reading=event=>{
    const box=gl.domElement.getBoundingClientRect(),pointer=[event.clientX-box.left,event.clientY-box.top]
    const project=position=>{
      const v=new Vector3(...position).project(camera)
      return [(v.x+1)*box.width/2,(1-v.y)*box.height/2]
    }
    const visible=position=>facing(position,camera)
    const distanceTo=position=>{const [x,y]=project(position);return visible(position)?Math.hypot(x-pointer[0],y-pointer[1]):Infinity}
    return {distanceTo,closest:samples=>closestOnSphereCurve(samples,scale,pointer,project,visible)}
  }
  const down=useEffectEvent(event=>{
    if(!enabled||event.button!==0||press.current)return
    const sliding=Boolean(selected)&&reading(event).distanceTo(stateToSphere(selected,scale))<=10
    press.current={id:event.pointerId,x:event.clientX,y:event.clientY,sliding,moved:false}
    if(!sliding)return
    event.stopPropagation()
    event.preventDefault()
    gl.domElement.closest('.stateSphereStage')?.setPointerCapture?.(event.pointerId)
  })
  const move=useEffectEvent(event=>{
    const current=press.current
    if(!current){onHover?.(event.buttons?null:stateAt(event,gl,camera,scale));return}
    if(current.id!==event.pointerId)return
    if(!current.moved&&Math.hypot(event.clientX-current.x,event.clientY-current.y)<4)return
    current.moved=true
    if(current.sliding){event.stopPropagation();onSlide(reading(event).closest)}
  })
  const up=useEffectEvent(event=>{
    const current=press.current
    if(current?.id!==event.pointerId)return
    press.current=null
    if(current.moved||event.type!=='pointerup')return
    const {distanceTo,closest}=reading(event)
    const point=points.map(q=>({q,distance:distanceTo(q.position)})).filter(({distance})=>distance<=9).sort((a,b)=>a.distance-b.distance)[0]
    if(point)point.q.inspect()
    else onPick(closest,stateAt(event,gl,camera,scale))
  })
  const leave=useEffectEvent(()=>onHover?.(null))
  useEffect(()=>{
    const element=gl.domElement.closest('.stateSphereStage')
    if(!element)return
    const listeners=[['pointerdown',event=>down(event)],['pointermove',event=>move(event)],['pointerup',event=>up(event)],['pointercancel',event=>up(event)],['pointerleave',()=>leave()]]
    listeners.forEach(([type,listener])=>element.addEventListener(type,listener,type!=='pointerleave'))
    return ()=>listeners.forEach(([type,listener])=>element.removeEventListener(type,listener,type!=='pointerleave'))
  },[gl])
  return null
}

/**
 * Moves U_L and U_R with the pointer. A press near a state in front takes it, before the camera
 * controls see the press; anywhere else the sphere turns. The new state is given on release only.
 */
function SphereDrag({states,scale,enabled,onDrag,onDrop}){
  const {camera,gl,invalidate}=useThree(),drag=useRef(null)
  const stage=()=>gl.domElement.closest('.stateSphereStage')
  const near=event=>{
    const box=gl.domElement.getBoundingClientRect()
    return states.filter(({position})=>facing(position,camera)).map(q=>{
      const v=new Vector3(...q.position).project(camera)
      return {...q,distance:Math.hypot(box.left+(v.x+1)*box.width/2-event.clientX,box.top+(1-v.y)*box.height/2-event.clientY)}
    }).filter(q=>q.distance<=GRAB_RADIUS).sort((a,b)=>a.distance-b.distance)[0]
  }
  const finish=(commit)=>{
    const current=drag.current
    if(!current)return
    drag.current=null
    onDrag(null)
    if(commit&&current.state)onDrop(current.side,current.state)
    invalidate()
  }
  const down=useEffectEvent(event=>{
    if(drag.current){event.stopPropagation();return}
    if(!enabled||event.button!==0)return
    const hit=near(event)
    if(!hit)return
    event.stopPropagation()
    event.preventDefault()
    drag.current={side:hit.side,id:event.pointerId,x:event.clientX,y:event.clientY,state:null}
    stage()?.setPointerCapture?.(event.pointerId)
  })
  const move=useEffectEvent(event=>{
    const current=drag.current
    if(!current){
      if(!event.buttons){const element=stage();if(element)element.dataset.overState=String(Boolean(enabled&&near(event)))}
      return
    }
    if(current.id!==event.pointerId)return
    event.stopPropagation()
    if(!current.state&&Math.hypot(event.clientX-current.x,event.clientY-current.y)<3)return
    const state=stateAt(event,gl,camera,scale)
    if(!state)return
    current.state=state
    onDrag({side:current.side,state})
  })
  const up=useEffectEvent(event=>{if(drag.current?.id===event.pointerId)finish(event.type==='pointerup')})
  const key=useEffectEvent(event=>{if(event.key==='Escape'&&drag.current){event.preventDefault();finish(false)}})
  useEffect(()=>{
    const element=gl.domElement.closest('.stateSphereStage')
    if(!element)return
    const listeners=[['pointerdown',event=>down(event)],['pointermove',event=>move(event)],['pointerup',event=>up(event)],['pointercancel',event=>up(event)]]
    const onKey=event=>key(event)
    listeners.forEach(([type,listener])=>element.addEventListener(type,listener,true))
    window.addEventListener('keydown',onKey)
    return ()=>{
      listeners.forEach(([type,listener])=>element.removeEventListener(type,listener,true))
      window.removeEventListener('keydown',onKey)
    }
  },[gl])
  return null
}

function SphereCamera({apiRef,planeHalf=0}){
  const controls=useRef(null),moved=useRef(false)
  const {camera,size,invalidate}=useThree()
  const planeShown=planeHalf>0,shownBefore=useRef(false)
  // With the tangent plane the first view is from the side: N, the sphere and the plane in a row.
  const front=()=>{
    if(planeShown)camera.position.set(...PLANE_VIEW).normalize().multiplyScalar(Math.min(MAX_DISTANCE-1,(planeHalf/.18+1)*Math.max(1,1.25*size.height/size.width)))
    else camera.position.set(0,0,sphereCameraDistance(FOV,size.width/size.height))
    camera.up.set(0,1,0)
    controls.current?.target.set(0,0,0)
    controls.current?.update()
    invalidate()
  }
  // Until the sphere is turned, a new window size keeps it whole and seen from the front.
  useEffect(()=>{
    if(shownBefore.current!==planeShown){shownBefore.current=planeShown;moved.current=false}
    if(!moved.current)front()
  })
  useImperativeHandle(apiRef,()=>({
    reset:()=>{moved.current=false;front()},
    zoom:factor=>{
      const next=zoomPositionAroundTarget(camera.position,undefined,factor)
      const length=next&&Math.hypot(next.x,next.y,next.z)
      if(!(length>1.25&&length<MAX_DISTANCE))return
      moved.current=true
      camera.position.set(next.x,next.y,next.z)
      controls.current?.update()
      invalidate()
    },
  }))
  return <OrbitControls ref={controls} makeDefault enablePan={false} enableDamping dampingFactor={.12}
    rotateSpeed={.7} minDistance={1.25} maxDistance={MAX_DISTANCE} onStart={()=>{moved.current=true}}/>
}

/**
 * The state plane on a sphere (stereographic projection): the same curves and states as the plane
 * and the disk, with (0, 0) in front and infinity behind. It shows Estados only, never the wave manifold.
 */
export default function StateSphere({apiRef,curves,points,field=null,flow=null,equilibria=[],regionsOf=null,tangentPlane=false,scale=1,showAxes=true,lightTheme=false,placement=null,inspecting=false,inspected=null,onInspect,onSlide,onHover,onPlace,onMoveState,previewHugoniot}){
  const labelLayer=useRef(null)
  // Large enough for the Riemann states, within reason.
  const planeHalf=tangentPlane?Math.min(PLANE_LIMIT,Math.max(1.6,...points.filter(q=>q.alwaysNamed).flatMap(q=>q.point.map(value=>1.12*Math.abs(value)/scale)))):0
  const [drag,setDrag]=useState(null)
  const preview=useMemo(()=>drag?previewHugoniot?.(drag.state)??[]:[],[drag,previewHugoniot])
  const ink=lightTheme?'#334155':'#cbd5e1'
  const unit=sphereGridUnit(scale)
  const axes=useMemo(()=>['u','v'].flatMap(axis=>lifted(sphereGridLine(axis,0,scale))),[scale])
  const shownCurves=useMemo(()=>curves.map(curve=>({...curve,color:plainColor(curve.color,lightTheme)})),[curves,lightTheme])
  const shownPoints=[
    ...points.map(q=>({...q,labelColor:lightTheme?'#18222f':undefined,color:plainColor(q.color,lightTheme),position:stateToSphere(q.id===drag?.side?drag.state:q.point,scale)})),
    {id:'infinity',tex:String.raw`N=\infty`,position:[...SPHERE_INFINITY],color:ink,fullTex:String.raw`N:\ |(u,v)|\to\infty`,description:'O infinito do plano de estados'},
  ]
  const shownEquilibria=useMemo(()=>equilibria.map(q=>({...q,color:plainColor(q.color,lightTheme),position:stateToSphere(q.state,scale)})),[equilibria,scale,lightTheme])
  const axisLabels=showAxes?[
    {id:'axis-u',tex:'u',alwaysNamed:tangentPlane,position:tangentPlane?[planeHalf,0,1]:stateToSphere([1.45*scale,0],scale),color:ink,fullTex:'v=0',description:'Eixo u',priority:0},
    {id:'axis-v',tex:'v',alwaysNamed:tangentPlane,position:tangentPlane?[0,planeHalf,1]:stateToSphere([0,1.45*scale],scale),color:ink,fullTex:'u=0',description:'Eixo v',priority:0},
    ...['u','v'].flatMap(axis=>[-4,-2,-1,1,2,4].map(k=>{
      const value=k*unit
      return {id:`tick-${axis}-${k}`,tex:String(value),position:stateToSphere(axis==='u'?[value,0]:[0,value],scale),color:ink,fullTex:`${axis}=${value}`,priority:0}
    })),
  ]:[]
  return <div className="stateSphereStage" role="img" aria-label="Curvas e estados na esfera" data-dragging={drag?'true':undefined} style={{cursor:placement||inspecting?'crosshair':undefined,...(lightTheme?{'--label-halo':'#f4f7fa'}:{})}}>
    <Canvas frameloop="demand" dpr={[1,2]} camera={{fov:FOV,near:.05,far:40,position:[0,0,5]}} gl={{antialias:true,alpha:true}}>
      <FigureCapture/>
      <ambientLight intensity={lightTheme?1.7:1.4}/>
      <directionalLight position={[3,4,6]} intensity={lightTheme?.9:1.1}/>
      <SphereCamera apiRef={apiRef} planeHalf={planeHalf}/>
      <SphereDrag states={shownPoints.filter(q=>q.movable).map(({id,position})=>({side:id,position}))} scale={scale} enabled={!placement&&!inspecting&&Boolean(onMoveState)}
        onDrag={setDrag} onDrop={onMoveState}/>
      <SphereInspection enabled={inspecting&&!placement} points={shownPoints.filter(q=>q.inspect)} selected={inspected} scale={scale}
        onPick={onInspect} onSlide={onSlide} onHover={onHover}/>
      {/* Writes depth only: it is what hides the back of the curves. */}
      <mesh renderOrder={-1} onClick={placement?event=>{
        event.stopPropagation()
        const state=event.delta<=4&&sphereToState(event.point.toArray(),scale)
        if(state)onPlace?.(state)
      }:undefined}><sphereGeometry args={[.997,128,96]}/><meshBasicMaterial colorWrite={false}/></mesh>
      <mesh renderOrder={1} raycast={()=>null}><sphereGeometry args={[.9985,96,64]}/>
        <meshStandardMaterial color={lightTheme?'#cfdbe4':'#22364a'} roughness={.8} transparent opacity={.98} depthTest={false} depthWrite={false}/></mesh>
      {regionsOf&&<SphereRegions p={regionsOf} scale={scale}/>}
      <SphereRim color={ink}/>
      {showAxes&&<SphereLine paths={axes} color={ink} width={1.4} opacity={.55} renderOrder={5}/>}
      {field&&<SphereField field={field} scale={scale} lightTheme={lightTheme}/>}
      {flow&&<SphereFlow {...flow} scale={scale} color={ink}/>}
      {shownCurves.filter(curve=>!drag||curve.side!==drag.side).map(({id,points:samples,color,kind,width,opacity,order})=>
        <SphereCurve key={id} points={samples} scale={scale} {...{color,kind,width,opacity}} renderOrder={order}/>)}
      {preview.map(({id,points:samples})=><SphereCurve key={id} points={samples} scale={scale} color={drag.side==='left'?'#ff9f0a':'#30d158'} kind="reference" width={2} opacity={.8} renderOrder={12}/>)}
      {shownCurves.filter(curve=>curve.arrow).map(curve=><SphereArrow key={curve.id} points={curve.points} scale={scale} color={curve.color}/>)}
      {shownEquilibria.map(({position,type,role,color},i)=><SphereEquilibrium key={i} {...{position,type,role,color}}/>)}
      {shownPoints.map(({id,position,color,shape})=><SpherePoint key={id} {...{position,color,shape}}/>)}
      {tangentPlane&&<TangentPlane curves={drag?shownCurves.filter(curve=>curve.side!==drag.side):shownCurves} scale={scale} unit={unit} half={planeHalf} ink={ink} lightTheme={lightTheme}
        states={shownPoints.filter(q=>q.alwaysNamed&&q.point).map(q=>q.id===drag?.side?{...q,point:drag.state}:q).filter(q=>q.point.every(value=>Math.abs(value)<=planeHalf*scale+1e-9))}/>}
      <SphereLabels points={shownPoints} marks={axisLabels} curves={shownCurves} scale={scale} onLabels={labels=>labelLayer.current?.(labels)}/>
    </Canvas>
    <SphereLabelLayer apiRef={labelLayer}/>
  </div>
}
