import TablerNavIcon from './TablerNavIcon.jsx'

export function GraphVisibilityHeading(){
  return <div className="graphVisibilityHeading">Visível no gráfico</div>
}

/** Shared drawer heading and collapse action across scientific workspaces. */
export default function WorkspacePanelHeader({ title, onCollapse, collapseLabel = 'Recolher painel', className = '', showVisibilityHeading = false }) {
  return <><div className={`workspacePanelHeader ${className}`.trim()}>
    <strong title={typeof title === 'string' ? title : undefined}>{title}</strong>
    {typeof onCollapse === 'function' && <button type="button" className="workspacePanelClose" onClick={event=>{
      const toggle=event.currentTarget.closest('.workspaceLayout')?.querySelector('.workspaceRailCollapse')
      onCollapse()
      toggle?.focus()
    }} aria-label={collapseLabel} title={collapseLabel}>
      <TablerNavIcon name="close" />
    </button>}
  </div>
    {showVisibilityHeading&&<GraphVisibilityHeading/>}
  </>
}
