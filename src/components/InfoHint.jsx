import {useId,useRef,useState} from 'react'
import InfoIcon from './InfoIcon.jsx'
import {withMathText} from './math/MathText.jsx'

const BUBBLE_WIDTH=280,MARGIN=8

/**
 * A small "i" that shows an explanation on hover, focus or click, so the
 * side panels keep only controls and results. The text stays in the DOM:
 * screen readers read it through aria-describedby and the English
 * translator sees it. The bubble is fixed to the viewport, so a scrolling
 * or clipped panel does not cut it.
 */
export default function InfoHint({children,label='Mais informações',className='',id:givenId}){
  const generatedId=useId()
  const id=givenId??generatedId
  const button=useRef(null)
  const [pinned,setPinned]=useState(false)
  const [position,setPosition]=useState(null)
  const place=()=>{
    const rect=button.current?.getBoundingClientRect()
    if(!rect)return
    const width=Math.min(BUBBLE_WIDTH,window.innerWidth-2*MARGIN)
    const left=Math.max(MARGIN,Math.min(rect.left-12,window.innerWidth-width-MARGIN))
    const below=rect.bottom+6
    // Open upward near the bottom of the window.
    setPosition(below>window.innerHeight*.7?{left,width,bottom:window.innerHeight-rect.top+6}:{left,width,top:below})
  }
  const hide=()=>{if(!pinned)setPosition(null)}
  const stop=event=>{event.preventDefault();event.stopPropagation()}
  return <span className={`infoHint ${className}`.trim()} onMouseEnter={place} onMouseLeave={hide}>
    <button ref={button} type="button" className="infoHintButton" aria-label={label} aria-describedby={id}
      aria-expanded={Boolean(position)} onFocus={place}
      onBlur={()=>{setPinned(false);setPosition(null)}}
      onKeyDown={event=>{if(event.key==='Escape'){setPinned(false);setPosition(null)}}}
      onClick={event=>{stop(event);if(pinned){setPinned(false);setPosition(null)}else{setPinned(true);place()}}}>
      <InfoIcon/>
    </button>
    <span id={id} role="tooltip" className="infoHintBubble" data-visible={position?'':undefined}
      style={position?{left:position.left,width:position.width,top:position.top,bottom:position.bottom}:undefined}>{withMathText(children)}</span>
  </span>
}
