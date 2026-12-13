import {useMemo,useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {BufferAttribute,BufferGeometry,CanvasTexture,Vector3} from 'three'

let roundDot=null
/** A white disc with a soft edge: every point of the cloud is drawn as a round dot. */
function roundDotTexture(){
  if(roundDot)return roundDot
  const size=64,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const context=canvas.getContext('2d')
  context.fillStyle='#fff'
  context.beginPath()
  context.arc(size/2,size/2,size/2-2,0,2*Math.PI)
  context.fill()
  roundDot=new CanvasTexture(canvas)
  return roundDot
}

/**
 * A curve drawn as round dots of fixed size and spacing on the screen, so it
 * reads as dotted at every zoom. Dots are placed again whenever the camera moves.
 * They are drawn in the transparent pass, so a high renderOrder puts them over
 * the transparent surfaces instead of under them.
 */
export default function DottedLine({points,color,size=6,spacing=11,opacity=1,depthTest=true,renderOrder=0}){
  const {camera,size:viewport}=useThree()
  const geometry=useMemo(()=>new BufferGeometry(),[])
  const world=useMemo(()=>points.map(point=>new Vector3(...point)),[points])
  const previous=useRef(''),cloud=useRef()
  useFrame(({invalidate})=>{
    if(world.length<2||!cloud.current)return
    // The curve is given in the parent's frame (scaled axes): project through it.
    const frame=cloud.current.matrixWorld
    const screen=world.map(point=>{
      const projected=point.clone().applyMatrix4(frame).project(camera)
      return [(projected.x+1)*viewport.width/2,(1-projected.y)*viewport.height/2,projected.z]
    })
    const key=screen.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(';')
    if(key===previous.current)return
    previous.current=key
    // The scene draws on demand: one more frame, in case the frame was not final yet.
    invalidate()
    // Walk the projected polyline and drop a dot every `spacing` pixels.
    const dots=[world[0].clone()]
    let carry=0
    for(let i=1;i<world.length;i++){
      const [x0,y0]=screen[i-1],[x1,y1]=screen[i],length=Math.hypot(x1-x0,y1-y0)
      let at=spacing-carry
      while(at<=length){
        dots.push(world[i-1].clone().lerp(world[i],at/length))
        at+=spacing
      }
      carry=length-(at-spacing)
    }
    geometry.setAttribute('position',new BufferAttribute(new Float32Array(dots.flatMap(dot=>[dot.x,dot.y,dot.z])),3))
    geometry.computeBoundingSphere()
  })
  return <points ref={cloud} geometry={geometry} renderOrder={renderOrder} raycast={()=>null}>
    <pointsMaterial color={color} size={size} sizeAttenuation={false} map={roundDotTexture()} alphaTest={.5}
      transparent opacity={opacity} depthTest={depthTest} depthWrite={false}/>
  </points>
}
