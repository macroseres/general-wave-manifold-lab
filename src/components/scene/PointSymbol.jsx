import {memo,useLayoutEffect,useRef} from 'react'
import {invalidate} from '@react-three/fiber'
import {MathLabel} from '../math/MathLabel.jsx'
import {rememberLabelWidth} from './labelLayout.js'

/** Symbol of a point label. Its real width replaces the estimate, so every label ends up at the same distance. */
export const PointSymbol=memo(function PointSymbol({tex}){
  const box=useRef(null)
  useLayoutEffect(()=>{
    const element=box.current
    const read=()=>{if(rememberLabelWidth(tex,element.getBoundingClientRect().width))invalidate()}
    read()
    // The math font may arrive after the first measure.
    const observer=new ResizeObserver(read)
    observer.observe(element)
    return ()=>observer.disconnect()
  },[tex])
  return <span ref={box} style={{display:'inline-block'}}><MathLabel>{tex}</MathLabel></span>
})
