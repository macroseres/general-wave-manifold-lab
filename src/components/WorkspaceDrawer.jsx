import {Children} from 'react'
import WorkspacePanelHeader from './WorkspacePanelHeader.jsx'
import DrawerResizeHandle from './DrawerResizeHandle.jsx'
/**
 * Shared sidebar surface for Documentation, States, 3D and Physical.
 * The workspace layout owns dimensions; this component owns the common
 * drawer semantics and appearance, without interfering with its children.
 */
export default function WorkspaceDrawer({ as: Element = 'div', className = '', children, scrollBody = false, resizable = true, ...props }) {
  const items=Children.toArray(children)
  const headerIndex=items.findIndex(child=>child?.type===WorkspacePanelHeader)
  const content=headerIndex<0
    ?(scrollBody?<div className="workspaceDrawerScroll">{children}</div>:children)
    :<>{items[headerIndex]}<div className="workspaceDrawerScroll">{items.filter((_,index)=>index!==headerIndex)}</div></>
  return <Element {...props} className={`workspacePanelDrawer ${className}`.trim()}>{content}{resizable&&<DrawerResizeHandle/>}</Element>
}
