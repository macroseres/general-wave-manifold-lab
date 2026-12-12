import {useEffect,useRef} from 'react'

const focusable='button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * Keyboard behaviour of a modal dialog: focus moves into it when it opens,
 * Tab and Shift+Tab stay inside it, Escape closes it, and focus returns to
 * the element that had it before, when that element is still on the page.
 * Returns the ref for the dialog element; `initialFocus` is an optional ref
 * of the control to focus first (default: the first focusable control).
 */
export function useModalDialog(open,onClose,initialFocus=null){
  const ref=useRef(null)
  const close=useRef(onClose)
  useEffect(()=>{close.current=onClose})
  useEffect(()=>{
    if(!open)return undefined
    const previous=document.activeElement
    const dialog=ref.current
    const first=initialFocus?.current??dialog?.querySelector(focusable)??dialog
    first?.focus()
    const onKey=event=>{
      if(event.key==='Escape'){event.preventDefault();close.current?.();return}
      if(event.key!=='Tab'||!dialog)return
      const items=[...dialog.querySelectorAll(focusable)]
      if(!items.length){event.preventDefault();return}
      const head=items[0],tail=items.at(-1),active=document.activeElement
      if(!dialog.contains(active)){event.preventDefault();(event.shiftKey?tail:head).focus()}
      else if(event.shiftKey&&active===head){event.preventDefault();tail.focus()}
      else if(!event.shiftKey&&active===tail){event.preventDefault();head.focus()}
    }
    document.addEventListener('keydown',onKey)
    return ()=>{
      document.removeEventListener('keydown',onKey)
      if(previous instanceof HTMLElement&&previous.isConnected)previous.focus()
    }
  },[open,initialFocus])
  return ref
}
