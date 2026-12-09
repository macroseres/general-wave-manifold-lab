import {lazy,Suspense,useEffect,useRef} from 'react'
import {drawerWidth,fitDrawerWidth} from './DrawerResizeHandle.jsx'

const PhysicalSpaceDialog=lazy(()=>import('./PhysicalSpaceDialog.jsx'))
export const PHYSICAL_MIN_WIDTH=320
// Narrowest plot or scene the Físico column leaves when it opens.
const MIN_STAGE_WIDTH=560

// The column may take at most 62% of its workspace.
function clampWidth(width,element){
  const total=element?.closest('.workspaceLayout')?.getBoundingClientRect().width??1200
  return Math.round(Math.min(Math.max(PHYSICAL_MIN_WIDTH,width),Math.max(PHYSICAL_MIN_WIDTH,.62*total)))
}

/**
 * Físico: the x–t diagram and profiles of the selected chain, in a column on
 * the right of a workspace (the (u,v) plane in Estados, the scene in Variedade).
 * Its left edge resizes it by dragging or with the arrow keys.
 */
export default function PhysicalColumn({width,onWidthChange,physical,xi,onXiChange,onOpenChains,stageSelector,className=''}){
  const column=useRef(null)
  // On opening, keep the plot (or scene) at least MIN_STAGE_WIDTH wide when
  // needed: first narrow this column, then the side panel, down to their minimums.
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const layout=column.current?.closest('.workspaceLayout'),stage=layout?.querySelector(`:scope > ${stageSelector}`)
      if(!stage)return
      let deficit=MIN_STAGE_WIDTH-stage.getBoundingClientRect().width+Math.max(0,layout.scrollWidth-layout.clientWidth)
      if(deficit<=0)return
      const current=column.current.getBoundingClientRect().width
      const next=Math.max(PHYSICAL_MIN_WIDTH,Math.round(current-deficit))
      if(next<current){onWidthChange(next);deficit-=current-next}
      if(deficit>0&&layout.dataset.panelExpanded==='true')fitDrawerWidth(drawerWidth()-deficit)
    })
    return ()=>cancelAnimationFrame(frame)
  // Only when the column opens: later resizing is the user's choice.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  const startResize=event=>{
    const handle=event.currentTarget,layout=handle.closest('.workspaceLayout')
    if(!layout)return
    event.preventDefault()
    handle.setPointerCapture?.(event.pointerId)
    const right=layout.getBoundingClientRect().right-Number.parseFloat(getComputedStyle(layout).paddingRight||'0')
    const move=moveEvent=>onWidthChange(clampWidth(right-moveEvent.clientX,handle))
    const stop=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop)}
    handle.addEventListener('pointermove',move)
    handle.addEventListener('pointerup',stop)
    handle.addEventListener('pointercancel',stop)
  }
  const resizeByKey=event=>{
    const step=event.shiftKey?60:20,handle=event.currentTarget
    if(event.key==='ArrowLeft')onWidthChange(clampWidth(width+step,handle))
    else if(event.key==='ArrowRight')onWidthChange(clampWidth(width-step,handle))
    else return
    event.preventDefault()
  }
  return <section ref={column} className={`statePhysicalColumn ${className}`.trim()} aria-label="Solução física (x, t)">
    <div className="statePhysicalResize" role="separator" aria-orientation="vertical" aria-label="Largura da coluna física"
      aria-valuenow={width} aria-valuemin={PHYSICAL_MIN_WIDTH} tabIndex={0}
      onPointerDown={startResize} onKeyDown={resizeByKey}/>
    <Suspense fallback={null}><PhysicalSpaceDialog view="plots" {...physical} onOpenChains={onOpenChains} xi={xi} onXiChange={onXiChange}/></Suspense>
  </section>
}
