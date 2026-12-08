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
