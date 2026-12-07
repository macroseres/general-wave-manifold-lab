import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
// A inspeção do ponto 3D foi extraída de App.jsx para PointInspection3D.jsx.
const inspection=readFileSync(new URL('../src/components/PointInspection3D.jsx',import.meta.url),'utf8')
test('inspeção matemática reutiliza MathLabel com expressões LaTeX',()=>{
  assert.match(app,/import \{ MathLabel \} from '\.\/components\/math\/MathLabel\.jsx'/)
  assert.match(inspection,/import \{ MathLabel \} from '\.\/math\/MathLabel\.jsx'/)
  const source=app+inspection
  for(const tex of ['\\bar U','U_-','U_+','\\Phi_-(P)','\\Phi_+(P)','\\mathcal C','\\mathcal E']) assert.ok(source.includes(tex),`faltando ${tex}`)
  for(const tex of ["'\\\\dot\\\\tau'","'\\\\dot z_c'"]) assert.ok(inspection.includes(tex),`faltando ${tex}`)
})
test('rótulos de equações sônicas não usam caracteres Unicode misturados',()=>{
  assert.ok(!app.includes('<b>Φ₋(P):</b>'))
  assert.ok(!app.includes('<b>Φ₊(P):</b>'))
})
