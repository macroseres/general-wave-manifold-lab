import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const dialog=readFileSync(new URL('../src/components/StateSpaceDialog.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/styles/scientific-ui.css',import.meta.url),'utf8')

test('the 2D toolbar offers Plohr viewing modes as one exclusive selector',()=>{
  const select=dialog.match(/<select aria-label="Modo de visualização"[\s\S]*?<\/select>/)?.[0]
  assert.ok(select)
  assert.deepEqual([...select.matchAll(/value="([^"]+)"/g)].map(m=>m[1]),['all','wave-curves','wave-group','curves-group'])
  // Modes with the wave group need a selected solution.
  assert.match(select,/value="wave-group" disabled=\{!activeProfile\}/)
})

test('isolating modes keep only the frame, the states and the marked layers',()=>{
  assert.match(dialog,/data-plot-mode=\{plotIsolated\?plotMode:undefined\}/)
  assert.match(dialog,/data-plot-keep="" clipPath="url\(#sharedLociClip\)" aria-label="Curvas de onda"/)
  assert.match(dialog,/data-plot-keep="" pointerEvents="none" aria-label="Grupo de ondas da solução selecionada"/)
  assert.match(css,/\[data-plot-mode\] > :not\(\[data-plot-keep\]\)/)
  // Shared clip paths must stay effective while their host layer is hidden.
  assert.match(css,/\[data-plot-mode\] clipPath \*/)
  assert.match(dialog,/PLOT_MODE_LEGEND=new Set\(\['left','right','wave-curve-slow','wave-curve-fast','wave-curve-crossing','wave-group'\]\)/)
})

test('the wave-curve crossing U_M is marked from the curves and kept in the isolating modes',()=>{
  assert.match(dialog,/waveCurveIntersections\(waveCurves\.left,waveCurves\.right\)/)
  assert.match(dialog,/<g data-plot-keep="" pointerEvents="none" aria-label="Interseções das curvas de onda">/)
  assert.match(dialog,/'wave-curve-crossing'/)
  // In the isolating modes the wave group carries its own labels.
  assert.match(dialog,/\(plotIsolated\|\|!showChain\)&&middleStates\.map/)
})
