import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../src/styles/scientific-ui.css', import.meta.url), 'utf8')
test('regras de legibilidade matemática não interferem na geometria', () => {
  assert.doesNotMatch(css.slice(css.indexOf('/* Etapa 6 — legibilidade matemática')), /\.chartStable|\.chartUnstable|\.stateRareSlow/)
})
