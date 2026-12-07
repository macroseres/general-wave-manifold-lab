import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const source = readFileSync(new URL('../src/components/ParametersWorkspace.jsx', import.meta.url), 'utf8')

// Switching the Parameters side menu remounts the map <svg>. The wheel listener must be
// re-attached to the new element, so the effect depends on the element itself.
test('the parameter map wheel listener follows the mounted map element', () => {
  assert.match(source, /const \[mapElement,setMapElement\]=useState\(null\)/)
  assert.match(source, /ref=\{setMapElement\}/)
  assert.match(source, /const svg=mapElement[\s\S]*?addEventListener\('wheel',wheel,\{passive:false\}\)[\s\S]*?\},\[[^\]]*\bmapElement\b[^\]]*\]\)/)
})
