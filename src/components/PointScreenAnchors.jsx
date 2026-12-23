import {useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {Vector3} from 'three'
import {intersectionTex} from '../config/scientificNotation.js'
import {curveOccupancy,labelSize,mergeCoincidentLabels,separateLabels} from './scene/labelLayout.js'
import {screenCurveSegments} from './scene/screenCurves.js'

/** Points named by their symbol alone, with the intersection they lie on. */
const namedIntersections={
  'J_{1,s}':intersectionTex('inflection','s'),
  'E_{1,s}':intersectionTex('coincidence','s'),
  'J_f':intersectionTex('inflection','f'),
  [String.raw`(J_f)^\dagger`]:String.raw`(\mathcal R_f(P_f))^\dagger\cap\mathcal J`,
}

/**
 * Symbol = intersection for the hover card. Every point has the card: a point
 * that is not a known intersection shows its symbol (and its description).
 */
function fullLabelTex(q){
  if(q.fullTex)return q.fullTex
  const intersection=intersectionTex(q.kind,q.family)??namedIntersections[q.tex]
  return intersection&&q.tex?`${q.tex}=${intersection}`:q.tex??null
}

/** Intersections of two loci are landmarks; points of the wave construction come first. */
const labelPriority=q=>q.priority??(q.kind&&!['inflection','coincidence'].includes(q.kind)&&intersectionTex(q.kind,q.family)?0:1)

/** All point labels share a DOM overlay, like axis labels, and follow the camera. */
export default function PointScreenAnchors({labels,axisScale,onPositions}){
  const {camera,size,scene}=useThree(),previous=useRef(''),last=useRef(-Infinity),places=useRef(new Map())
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
      // Only a point that asks to keep its offset has a place of its own.
      const x=anchorX+(q.offsetX??0),y=anchorY+(q.offsetY??0)
      const {width,height}=labelSize(q.tex)
      return [{anchorX,anchorY,keepOffset:q.keepOffset,id:q.id??q.tex,tex:q.tex,color:q.color,x,y,
        width,height,priority:labelPriority(q),fullTex:fullLabelTex(q),description:q.description??q.inspectionLabel??null}]
    })
    const positions=separateLabels(mergeCoincidentLabels(projected),size,{
      curves:curveOccupancy(projected.length?screenCurveSegments(scene,camera,size):[]),previous:places.current})
    places.current=new Map(positions.map(label=>[label.id,label.place]))
    const key=JSON.stringify(positions)
    if(key!==previous.current){previous.current=key;onPositions(positions)}
  })
  return null
}
