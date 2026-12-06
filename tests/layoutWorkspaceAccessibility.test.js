import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')

test('link de salto aponta para a região central identificada', () => {
  assert.match(app, /href="#scientific-workspace"/)
  assert.match(app, /<WorkspaceLayout as="main"[^>]*id="scientific-workspace" tabIndex=\{-1\}/)
  assert.match(css, /\.skipToWorkspace:focus-visible\{transform:translateY\(0\)\}/)
})
test('a Variedade usa a navegação compartilhada para abrir e fechar o painel', () => {
  const rail = readFileSync(new URL('../src/components/WorkspaceRail.jsx', import.meta.url), 'utf8')
  const heading = readFileSync(new URL('../src/components/WorkspacePanelHeader.jsx', import.meta.url), 'utf8')
  assert.match(app, /id="three-d-controls"[^>]*><WorkspaceRail/)
  assert.match(rail, /aria-expanded=\{expanded\}/)
  assert.match(heading, /workspaceRailCollapse/)
  assert.match(heading, /toggle\?\.focus\(\)/)
})
test('manual e documentação permanecem em superfícies distintas', () => {
  // The documentation workspace is lazy-loaded, so it sits inside a Suspense boundary.
  assert.match(app, /activeWorkspace==='docs'&&<Suspense\b[^}]*\}><DocumentationWorkspace\b[^>]*\/>/)
  assert.match(app, /<UserManualDialog\b[^>]*\bopen=\{manualOpen\}/)
})
