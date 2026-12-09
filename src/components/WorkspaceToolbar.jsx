/** Shared toolbar strip docked above the 2D plot and the 3D scene. It never
 * covers the data, so it is always shown and needs no collapse control. */
export default function WorkspaceToolbar({ children, className = '' }) {
  return (
    <div className={`workspaceToolbar ${className}`.trim()}>
      <div className="workspaceToolbarContents">{children}</div>
    </div>
  )
}
