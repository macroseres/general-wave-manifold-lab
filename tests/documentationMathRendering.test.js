import test from 'node:test'
import assert from 'node:assert/strict'
import documentationLibrary from '../scripts/documentation-library.js'

// Build the documentation library as `vite build` does and collect every emitted chapter.
function emittedChapters() {
  const emitted = []
  const plugin = documentationLibrary()
  plugin.configResolved({base: '/'})
  plugin.generateBundle.call({emitFile: file => emitted.push(file)})
  return emitted.filter(file => file.fileName.endsWith('.html'))
    .map(file => ({path: file.fileName, html: String(file.source)}))
}

const visibleText = html => (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? '')
  .replace(/<(script|style|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')

test('every documentation chapter renders its TeX delimiters', () => {
  const chapters = emittedChapters()
  assert.ok(chapters.length > 100)
  const leftovers = chapters.flatMap(({path, html}) => {
    const raw = visibleText(html).match(/\\\(|\\\[|\\\\(?:tau|dot|mathcal|det|frac)\b/g)
    return raw ? [`${path}: ${[...new Set(raw)].join(' ')}`] : []
  })
  assert.deepEqual(leftovers, [])
})

test('display equations inside running text and numeric entities are rendered', () => {
  const chapters = new Map(emittedChapters().map(({path, html}) => [path, html]))
  const fibre = chapters.get('biblioteca/architecture/STATE_FIBRE_ANALYSIS.html')
  assert.match(fibre, /<span class="libraryEquation" tabindex="0"><span class="katex-display">/)
  const regularity = chapters.get('biblioteca/architecture/RIEMANN_DESINGULARIZED_REGULARITY.html')
  assert.doesNotMatch(visibleText(regularity), /G_\{finita\}/)
  assert.match(regularity, /<annotation encoding="application\/x-tex">G_\{finita\}=Z G_\{recíproca\}<\/annotation>/)
})
