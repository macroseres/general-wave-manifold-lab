import WorkspaceDrawer from './WorkspaceDrawer.jsx'

/** Continuous tool drawer, sharing the same shell as the documentation index. */
export default function ContinuousSidebarPanel({ children, className = '' }) {
  // The scroll wrapper is required: the 3D layout shows only the active
  // category through `.continuousSidebarPanel > .workspaceDrawerScroll > details`.
  return <WorkspaceDrawer scrollBody className={`continuousSidebarPanel ${className}`.trim()}>{children}</WorkspaceDrawer>
}
