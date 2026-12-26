import {useEffect,useRef,useState} from 'react'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'
import {PLOT_MARGIN} from './ParameterPlot.jsx'
import {describeBogdanovTakens,describeHysteresis,describeInflection,describeOrder} from '../geometry/state/curveHierarchy.js'

/**
 * Reading under the cursor, shared by every map in Parâmetros: a heads-up
 * box with the point, its region and what holds there. `read(px, py)` takes a
 * point of the plot (pixels from its top-left corner) and gives
 * {tex, label, color, signature?, rows?}, or null; the box is placed in
 * `frame`, which must be positioned.
 */
export function useMapReadout(frame,read){
  const [hover,setHover]=useState(null)
  const pending=useRef(0),latest=useRef(read)
  latest.current=read
  useEffect(()=>()=>cancelAnimationFrame(pending.current),[])
  const move=event=>{
    const svg=event.currentTarget.ownerSVGElement??event.currentTarget,{clientX,clientY}=event
    cancelAnimationFrame(pending.current)
    pending.current=requestAnimationFrame(()=>{
      const matrix=svg.getScreenCTM?.(),box=frame?.getBoundingClientRect()
      if(!matrix||!box){setHover(null);return}
      const q=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse())
      const reading=latest.current(q.x-PLOT_MARGIN.left,q.y-PLOT_MARGIN.top)
      setHover(reading&&placed(reading,clientX,clientY,box))
    })
  }
  const leave=()=>{cancelAnimationFrame(pending.current);setHover(null)}
  return {hover,move,leave}
}

/** A reading with the cursor position in `box` (a DOMRect), for MapReadout. */
export function placed(reading,clientX,clientY,box){
  return {...reading,left:clientX-box.left,top:clientY-box.top,width:box.width,height:box.height}
}

// The curve hierarchy as rows [level, text]; levels with nothing to say
// (a hierarchy reduced to lines through an umbilic) are left out.
function hierarchyRows(signature){
  if(!signature)return []
  return [describeInflection(signature),describeBogdanovTakens(signature),describeHysteresis(signature),signature.order&&describeOrder(signature)]
    .filter(Boolean).map(line=>{
      const at=line.indexOf(': ')
      return at<0?['',line]:[line.slice(0,at),line.slice(at+2)]
    }).filter(([,text])=>text&&text!=='—')
}

const WIDTH=300,GAP=14

/** The box: the point, its region (colour and name), then labelled rows. */
export function MapReadout({hover}){
  if(!hover)return null
  const rows=[...(hover.rows??[]),...hierarchyRows(hover.signature)]
  // Beside the cursor, on the side with more room (it stays inside the frame
  // on narrow screens), and above it in the lower part of the frame.
  const roomRight=hover.width-hover.left-GAP-4,roomLeft=hover.left-GAP-4
  const onRight=roomRight>=WIDTH||roomRight>=roomLeft
  const below=!(hover.height&&hover.top>hover.height*.62)
  const style={...(onRight?{left:hover.left+GAP}:{right:hover.width-hover.left+GAP}),
    maxWidth:Math.max(150,Math.min(WIDTH,onRight?roomRight:roomLeft)),
    ...(below?{top:hover.top+GAP}:{bottom:hover.height-hover.top+GAP})}
  return <div className="parameterMapReadout" role="status" aria-live="off" style={style}>
    <div className="parameterMapReadoutPoint"><MathLabel>{hover.tex}</MathLabel></div>
    <div className="parameterMapReadoutRegion">{hover.color&&<i style={{background:hover.color}}/>}<span>{hover.label}</span></div>
    {rows.length>0&&<dl>{rows.map(([level,text])=><div key={level+text}><dt><MathText>{level}</MathText></dt><dd>{level==='ordem em z'?<MathLabel>{text.replaceAll(' ','\\;')}</MathLabel>:<MathText>{text}</MathText>}</dd></div>)}</dl>}
  </div>
}
