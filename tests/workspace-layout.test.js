import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const legacy = readFileSync(new URL('../src/styles/scientific-ui.css', import.meta.url), 'utf8')

test('legacy state styles do not set workspace grid geometry', () => {
  assert.doesNotMatch(legacy, /\.stateWorkspaceGrid[^{}]*\{[^{}]*grid-template-(?:areas|columns|rows)\s*:/)
})
