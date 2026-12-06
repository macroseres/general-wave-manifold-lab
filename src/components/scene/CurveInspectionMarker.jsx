import {Html} from '@react-three/drei'
import {useThree} from '@react-three/fiber'
import {useEffect,useRef} from 'react'
import {Vector3} from 'three'

export default function CurveInspectionMarker({point,curve,onMove,anchored=false}) {
  const {camera,gl}=useThree()
  const stopDrag=useRef(null)
  useEffect(()=>()=>stopDrag.current?.(),[])
  const nearestOnCurve=(route,x,y,bounds)=>{
    const a=new Vector3(),b=new Vector3()
    let nearest=null,best=Infinity
    for(const [start,end] of route.segments){
      a.copy(start).applyMatrix4(route.matrix).applyMatrix4(camera.matrixWorldInverse)
      b.copy(end).applyMatrix4(route.matrix).applyMatrix4(camera.matrixWorldInverse)
      const depthA=camera.isPerspectiveCamera?-a.z:1
      const depthB=camera.isPerspectiveCamera?-b.z:1
      if(depthA<=0||depthB<=0)continue
      a.applyMatrix4(camera.projectionMatrix)
      b.applyMatrix4(camera.projectionMatrix)
      const ax=(a.x+1)*bounds.width/2,ay=(1-a.y)*bounds.height/2
      const dx=(b.x-a.x)*bounds.width/2,dy=(a.y-b.y)*bounds.height/2
      const lengthSquared=dx*dx+dy*dy
      if(!lengthSquared)continue
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/lengthSquared))
      const distance=(x-ax-t*dx)**2+(y-ay-t*dy)**2
      if(distance>=best)continue
      best=distance
      nearest=start.clone().lerp(end,t*depthA/((1-t)*depthB+t*depthA))
    }
    return nearest?{distance:best,point:{tau:nearest.x,Y:route.physicalY??nearest.y,zc:nearest.z}}:null
  }
  return <Html center position={[point.tau,curve.displayY??point.Y,point.zc]} zIndexRange={[19,18]}>
    <button type="button" className="curveInspectionHandle" data-anchor-point={anchored||undefined} aria-label="Arrastar ponto pela curva"
      onPointerDown={event=>{
        if(event.button!==0)return
        event.stopPropagation()
        event.preventDefault()
        const {pointerId,clientX,clientY,currentTarget}=event
        stopDrag.current?.()
        currentTarget.setPointerCapture(pointerId)
        let route=anchored?null:curve
        const drag=next=>{
          if(next.pointerId!==pointerId||Math.hypot(next.clientX-clientX,next.clientY-clientY)<=3)return
          next.stopPropagation()
          const bounds=gl.domElement.getBoundingClientRect()
          const x=next.clientX-bounds.left,y=next.clientY-bounds.top
          let best=null
          for(const option of route?[route]:(curve.options??[curve])){
            const result=nearestOnCurve(option,x,y,bounds)
            if(!result||(best&&result.distance>=best.distance))continue
            const mapped=result.point
            if(!route&&Math.hypot(mapped.tau-point.tau,mapped.Y-point.Y,mapped.zc-point.zc)<1e-6)continue
            best={...result,option}
          }
          if(best){route=best.option;onMove(best.point,route)}
        }
        const finish=next=>{
          if(next.pointerId!==pointerId)return
          if(next.type==='pointerup')drag(next)
          stopDrag.current?.()
        }
        window.addEventListener('pointermove',drag,true)
        window.addEventListener('pointerup',finish,true)
        window.addEventListener('pointercancel',finish,true)
        stopDrag.current=()=>{
          window.removeEventListener('pointermove',drag,true)
          window.removeEventListener('pointerup',finish,true)
          window.removeEventListener('pointercancel',finish,true)
          stopDrag.current=null
        }
      }}
      onPointerUp={event=>event.stopPropagation()}
      onClick={event=>event.stopPropagation()}/>
  </Html>
}
