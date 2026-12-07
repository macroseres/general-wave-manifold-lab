import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

// The 3D rail shows one category at a time through CSS selectors of the form
// `<drawer> > .workspaceDrawerScroll > details[data-panel-category]`. Without the
// scroll wrapper every category is displayed at once and the rail buttons
// (Superfícies, Curvas, Pontos…) appear to do nothing.
test('3D drawers render the scroll wrapper required by the category filters', () => {
  const css = read('../src/styles/workspace-layout.css') + read('../src/styles/scientific-ui.css')
  assert.match(css, /#three-d-controls\[data-activity="surfaces"\] > \.continuousSidebarPanel > \.workspaceDrawerScroll > details/)
  assert.match(css, /#three-d-inspection>\.workspaceDrawerScroll>details\[data-panel-category\]\{display:none\}/)

  assert.match(read('../src/components/ContinuousSidebarPanel.jsx'), /<WorkspaceDrawer scrollBody\b/)
  assert.match(read('../src/App.jsx'), /<WorkspaceDrawer as="aside" id="three-d-inspection" scrollBody\b/)

  const drawer = read('../src/components/WorkspaceDrawer.jsx')
  assert.match(drawer, /scrollBody\?<div className="workspaceDrawerScroll">/)
})
