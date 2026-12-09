import { useState } from 'react'
import TablerNavIcon from './TablerNavIcon.jsx'

/** Shared toolbar strip docked above the 2D plot and the 3D scene. It never
 * covers the data, so it is always shown and needs no collapse control. */
export default function WorkspaceToolbar({ children, className = '' }) {
  return (
    <div className={`workspaceToolbar ${className}`.trim()}>
      <div className="workspaceToolbarContents">{children}</div>
    </div>
  )
}

/** Controls shown inline on a wide plot and gathered in one dropdown behind
 * an icon when the plot is narrow, so the strip keeps a single row. */
export function ToolbarCollapsible({ icon, label, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="toolbarCollapsible" data-open={open} onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}>
      <button type="button" className="toolbarCollapsibleToggle" title={label} aria-label={label}
        aria-expanded={open} onClick={() => setOpen(value => !value)}><TablerNavIcon name={icon}/></button>
      <div className="toolbarCollapsibleBody">{children}</div>
    </div>
  )
}
