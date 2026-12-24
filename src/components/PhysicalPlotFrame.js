import {useLayoutEffect,useRef,useState} from 'react'

/** Margins of the x–t diagram and of the profiles: they share the x axis, so also its ends. */
export const PLOT_LEFT=42,PLOT_RIGHT=20
const DEFAULT_WIDTH=480,MIN_WIDTH=240

/**
 * Width in pixels of the box a plot is drawn in. The plot uses it as the width of its
 * viewBox, so one unit is one pixel and its text keeps its size in a narrow column.
 */
export function usePlotWidth(){
  const box=useRef(null),[width,setWidth]=useState(DEFAULT_WIDTH)
  useLayoutEffect(()=>{
    const element=box.current
    if(!element)return undefined
    const measure=()=>{if(element.clientWidth>0)setWidth(Math.max(MIN_WIDTH,element.clientWidth))}
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(element)
    return ()=>observer.disconnect()
  },[])
  return [box,width]
}

const between=(low,value,high)=>Math.round(Math.max(low,Math.min(high,value)))
export const diagramHeight=width=>between(190,.58*width,340)
export const profileHeight=width=>between(132,.34*width,190)
