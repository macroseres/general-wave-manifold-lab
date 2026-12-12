import { useEffect, useRef, useState } from 'react'
import TablerNavIcon from './TablerNavIcon.jsx'

// Runs onOutside when the pointer goes down outside the element, or Escape
// is pressed, so a toolbar dropdown closes like any menu.
function useDismiss(ref, active, onOutside) {
  useEffect(() => {
    if (!active) return undefined
    const pointer = event => { if (!ref.current?.contains(event.target)) onOutside() }
    const key = event => { if (event.key === 'Escape') onOutside() }
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', pointer, true)
      document.removeEventListener('keydown', key)
    }
  }, [ref, active, onOutside])
}

/** Shared toolbar strip docked above the 2D plot and the 3D scene. It never
 * covers the data, so it is always shown and needs no collapse control.
 * A dropdown made of <details> in it closes on a click outside it. */
export default function WorkspaceToolbar({ children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const close = target => ref.current?.querySelectorAll('details[open]').forEach(details => {
      if (!target || !details.contains(target)) details.open = false
    })
    const pointer = event => close(event.target)
    const key = event => { if (event.key === 'Escape') close(null) }
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', pointer, true)
      document.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <div ref={ref} className={`workspaceToolbar ${className}`.trim()}>
      <div className="workspaceToolbarContents">{children}</div>
    </div>
  )
}

/** Controls shown inline on a wide plot and gathered in one dropdown behind
 * an icon when the plot is narrow, so the strip keeps a single row. */
export function ToolbarCollapsible({ icon, label, children }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useRef(() => setOpen(false)).current
  useDismiss(ref, open, close)
  return (
    <div ref={ref} className="toolbarCollapsible" data-open={open}>
      <button type="button" className="toolbarCollapsibleToggle" title={label} aria-label={label}
        aria-expanded={open} onClick={() => setOpen(value => !value)}><TablerNavIcon name={icon}/></button>
      <div className="toolbarCollapsibleBody">{children}</div>
    </div>
  )
}
