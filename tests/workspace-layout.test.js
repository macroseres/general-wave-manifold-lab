import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const layout = read('../src/styles/workspace-layout.css')
const legacy = read('../src/styles/scientific-ui.css')
const app = read('../src/App.jsx')

test('all four environments use the shared layout contract', () => {
  for (const kind of ['states', '3d', 'physical', 'docs']) {
    assert.match(layout, new RegExp(`workspaceLayout--${kind}`))
  }
  assert.match(app, /WorkspaceLayout as="main"/)
  for (const label of ['Estados', 'Variedade', 'Físico', 'Documentação']) {
    assert.match(app, new RegExp(`>${label}<\\/button>`))
  }
})

test('legacy state styles do not set workspace grid geometry', () => {
  assert.doesNotMatch(legacy, /\.stateWorkspaceGrid[^{}]*\{[^{}]*grid-template-(?:areas|columns|rows)\s*:/)
})

test('the shared layout owns the rail and drawer dimensions', () => {
  assert.match(layout, /--workspace-rail:\s*68px/)
  assert.match(layout, /--workspace-drawer:\s*309\.333px/)
  assert.match(layout, /grid-template-columns:\s*var\(--workspace-rail\)\s+var\(--workspace-drawer\)/)
})

test('inline States layout is selected by the mounted workspace, not by a missing modal header', () => {
  const state = read('../src/components/StateSpaceDialog.jsx')
  assert.match(state, /<WorkspaceLayout kind="states"/)
  assert.match(layout, /\.inlineWorkspaceDialog:has\(\.workspaceLayout--states\) > \.stateExplorationBody/)
  assert.doesNotMatch(layout, /:has\(#state-space-title\)/)
  assert.match(layout, /\.workspaceLayout--states > \.stateToolsDrawer > \.workspaceDrawerScroll > \.stateToolsDrawerContent/)
})


test('physical workspace uses the shared vertical rail without a drawer', () => {
  const physical = read('../src/styles/physical-workspace.css')
  const component = read('../src/components/PhysicalSpaceDialog.jsx')
  assert.match(layout, /\.workspaceLayout--physical\.physicalLayoutBody\s*\{[^}]*grid-template-columns:\s*var\(--workspace-rail\)[^}]*padding:\s*var\(--workspace-pad\)/)
  assert.match(component, /<WorkspaceRail/)
  assert.match(component, /<WorkspaceDrawer as="section" className="physicalTop"/)
  assert.doesNotMatch(component, /<ContinuousSidebarPanel/)
  assert.match(physical, /\.physicalContent\s*\{[^}]*overflow:\s*auto/)
  assert.match(physical, /@container \(max-width: 700px\)\s*\{\s*\.physicalPlots\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/)
})
