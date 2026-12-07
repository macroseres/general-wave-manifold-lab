import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

// An opaque-origin sandbox (allow-scripts only) is blocked by some Chromium
// embedders (net::ERR_BLOCKED_BY_CLIENT), which left the reader blank.
test('documentation reader keeps a same-origin sandbox and checks the message origin', () => {
  const jsx = read('../src/components/DocumentationWorkspace.jsx')
  assert.match(jsx, /<iframe ref=\{readerRef\}[^>]*sandbox="allow-scripts allow-same-origin"/)
  assert.match(jsx, /event\.origin!==window\.location\.origin/)
  assert.doesNotMatch(jsx, /event\.origin!=='null'/)
  assert.match(jsx, /'\?theme='\+theme/)
})

test('library pages apply the theme passed by the app', () => {
  const plugin = read('../scripts/documentation-library.js')
  assert.match(plugin, /new URLSearchParams\(location\.search\)\.get\('theme'\)/)
  const css = read('../src/styles/documentation-library.css')
  assert.match(css, /:root\[data-theme="light"\]/)
  assert.match(css, /:root:not\(\[data-theme\]\)/)
})
