import {useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {Vector3} from 'three'
import {intersectionTex} from '../config/scientificNotation.js'
import {estimateLabelSize,mergeCoincidentLabels,separateLabels} from './scene/labelLayout.js'

/** Symbol = intersection for the hover card, when the label names an intersection point. */
function fullLabelTex(q){
  if(q.fullTex)return q.fullTex
  const intersection=intersectionTex(q.kind,q.family)
  return intersection&&q.tex?`${q.tex}=${intersection}`:null
}

/** Intersections of two loci are landmarks; points of the wave construction come first. */
const labelPriority=q=>q.priority??(q.kind&&!['inflection','coincidence'].includes(q.kind)&&intersectionTex(q.kind,q.family)?0:1)

/** All point labels share a DOM overlay, like axis labels, and follow the camera. */
export default function PointScreenAnchors({labels,axisScale,onPositions}){
  const {camera,size}=useThree(),previous=useRef(''),last=useRef(-Infinity)
  useFrame(({clock,invalidate})=>{
    // Drawn on demand: a skipped refresh asks for one more frame, so the
    // labels catch up with the last camera position.
    if(clock.elapsedTime-last.current<.05){invalidate();return}
    last.current=clock.elapsedTime
    const project=(tau,Y,zc)=>new Vector3(tau*axisScale.tau,Y*axisScale.Y,zc*axisScale.zc).project(camera)
    const projected=labels.flatMap(q=>{
      const v=project(q.tau,q.Y??0,q.zc)
      if(v.z<-1||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)return []
      const anchorX=Math.round((v.x+1)*size.width/2),anchorY=Math.round((1-v.y)*size.height/2)
      const x=anchorX+(q.offsetX??10),y=anchorY+(q.offsetY??-20)
      let detailPath
      if(q.detailArc){
        const points=q.detailArc.map(point=>{
          const position=project(...point)
          return [position.x*size.width/2,-position.y*size.height/2]
        })
        const length=points.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-points[i][0],y-points[i][1]),0)
        if(!(length>0&&length<18))return []
        const [centerX,centerY]=points[Math.floor(points.length/2)]
        const scale=36/length
        // Rotate the detail to read from left to right while retaining the projected shape.
        const [firstX,firstY]=points[0],[lastX,lastY]=points.at(-1)
        const angle=Math.atan2(lastY-firstY,lastX-firstX),cos=Math.cos(angle),sin=Math.sin(angle)
        detailPath=points.map(([x,y])=>{
          const dx=x-centerX,dy=y-centerY
          return `${(24+(dx*cos+dy*sin)*scale).toFixed(2)},${(8+(-dx*sin+dy*cos)*scale).toFixed(2)}`
        }).join(' ')
      }
      const {width,height}=detailPath?{width:62,height:36}:estimateLabelSize(q.tex)
      return [{anchorX,anchorY,callout:q.callout,keepOffset:q.keepOffset,id:q.id??q.tex,tex:q.tex,color:q.color,x,y,detailPath,
        width,height,priority:labelPriority(q),fullTex:fullLabelTex(q),description:q.description??q.inspectionLabel??null}]
    })
    const positions=separateLabels(mergeCoincidentLabels(projected),size)
    const key=JSON.stringify(positions)
    if(key!==previous.current){previous.current=key;onPositions(positions)}
  })
  return null
}
