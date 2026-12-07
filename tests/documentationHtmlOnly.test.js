import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join, relative, sep} from 'node:path'

const docs = fileURLToPath(new URL('../docs', import.meta.url))
const files = readdirSync(docs, {recursive: true, withFileTypes: true})
  .filter(entry => entry.isFile())
  .map(entry => relative(docs, join(entry.parentPath ?? entry.path, entry.name)).split(sep).join('/'))

test('the documentation is written only in HTML (no Markdown or LaTeX sources)', () => {
  assert.deepEqual(files.filter(file => /\.(md|tex)$/i.test(file)), [])
})

test('no documentation chapter links to a Markdown or LaTeX file', () => {
  const links = files.filter(file => file.endsWith('.html')).flatMap(file =>
    [...readFileSync(join(docs, file), 'utf8').matchAll(/href="([^"#?]+\.(?:md|tex))(?:[#?][^"]*)?"/gi)]
      .map(match => `${file} -> ${match[1]}`))
  assert.deepEqual(links, [])
})
