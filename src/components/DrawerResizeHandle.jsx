import {useEffect,useRef,useState} from 'react'

// One width for the side panel of every workspace, kept between visits.
export const DRAWER_WIDTH={min:220,max:440,default:272,step:16}
const storageKey='gwml.drawerWidth'
const property='--gwml-drawer-width'

export const clampDrawerWidth=width=>Math.round(Math.min(DRAWER_WIDTH.max,Math.max(DRAWER_WIDTH.min,width)))

function storedWidth(){
  try{
    const value=Number(globalThis.localStorage?.getItem(storageKey))
    return Number.isFinite(value)&&value>0?clampDrawerWidth(value):null
  }catch{return null}
}

function applyDrawerWidth(width,{persist=false}={}){
  const root=globalThis.document?.documentElement
  if(!root)return
  if(width===null)root.style.removeProperty(property)
  else root.style.setProperty(property,width+'px')
  if(!persist)return
  try{
    if(width===null)globalThis.localStorage?.removeItem(storageKey)
    else globalThis.localStorage?.setItem(storageKey,String(width))
  }catch{/* storage unavailable: the width lasts for this visit only */}
}

applyDrawerWidth(storedWidth())

const currentWidth=element=>element?.closest('.workspacePanelDrawer')?.getBoundingClientRect().width??DRAWER_WIDTH.default
const widthEvent='gwml-drawer-width'

/** Current side panel width, from the shared CSS variable. */
export function drawerWidth(){
  const value=Number.parseFloat(globalThis.document?.documentElement.style.getPropertyValue(property))
  return Number.isFinite(value)?value:storedWidth()??DRAWER_WIDTH.default
}

/**
 * Narrows the side panel for this visit only (the stored width is kept), so a
 * workspace can make room for its plot when another column opens.
 */
export function fitDrawerWidth(width){
  const next=clampDrawerWidth(width)
  applyDrawerWidth(next)
  globalThis.dispatchEvent?.(new CustomEvent(widthEvent,{detail:next}))
}

/**
 * Vertical separator on the right edge of a workspace drawer. Drag it, or
 * use the arrow keys, to resize the panel; double-click restores the default.
 */
export default function DrawerResizeHandle(){
  const drag=useRef(null)
  const handle=useRef(null)
  const [width,setWidth]=useState(()=>storedWidth()??DRAWER_WIDTH.default)
  useEffect(()=>{
    const follow=event=>setWidth(event.detail)
    globalThis.addEventListener(widthEvent,follow)
    return ()=>globalThis.removeEventListener(widthEvent,follow)
  },[])
  // Some drawers scroll themselves: keep the handle over the visible edge.
  useEffect(()=>{
    const element=handle.current,drawer=element?.parentElement
    if(!drawer)return
    const follow=()=>{element.style.transform=`translateY(${drawer.scrollTop}px)`}
    follow()
    drawer.addEventListener('scroll',follow,{passive:true})
    return ()=>drawer.removeEventListener('scroll',follow)
  },[])
  const resize=(next,options)=>{applyDrawerWidth(next,options);setWidth(next??DRAWER_WIDTH.default)}
  const move=event=>{
    if(!drag.current)return
    resize(clampDrawerWidth(drag.current.width+event.clientX-drag.current.x))
  }
  const end=event=>{
    if(!drag.current)return
    event.currentTarget.releasePointerCapture?.(event.pointerId)
    drag.current=null
    document.documentElement.classList.remove('gwmlResizingDrawer')
    resize(clampDrawerWidth(currentWidth(event.currentTarget)),{persist:true})
  }
  return <div ref={handle} className="workspaceDrawerResize" role="separator" aria-orientation="vertical"
    aria-label="Largura do painel" title="Arraste para ajustar a largura do painel · duplo clique restaura"
    aria-valuemin={DRAWER_WIDTH.min} aria-valuemax={DRAWER_WIDTH.max} aria-valuenow={width} tabIndex={0}
    onPointerDown={event=>{
      if(event.button!==0)return
      event.preventDefault()
      event.currentTarget.setPointerCapture?.(event.pointerId)
      drag.current={x:event.clientX,width:currentWidth(event.currentTarget)}
      document.documentElement.classList.add('gwmlResizingDrawer')
    }}
    onPointerMove={move} onPointerUp={end} onPointerCancel={end}
    onDoubleClick={()=>resize(null,{persist:true})}
    onKeyDown={event=>{
      const delta={ArrowLeft:-DRAWER_WIDTH.step,ArrowRight:DRAWER_WIDTH.step}[event.key]
      if(event.key==='Home'||event.key==='End'){
        event.preventDefault()
        resize(event.key==='Home'?DRAWER_WIDTH.min:DRAWER_WIDTH.max,{persist:true})
        return
      }
      if(!delta)return
      event.preventDefault()
      resize(clampDrawerWidth(currentWidth(event.currentTarget)+delta),{persist:true})
    }}/>
}
