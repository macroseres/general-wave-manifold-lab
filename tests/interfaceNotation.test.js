import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import catalog from '../src/localization/en.json' with {type:'json'}
import {coefficientTex,mathSegments} from '../src/components/math/notation.js'

const tex=text=>mathSegments(text).filter(segment=>segment.tex!==undefined).map(segment=>segment.tex.replaceAll(' ',''))

test('the notation of an interface text is read as LaTeX',()=>{
  assert.deepEqual(tex('Tipo de Δ = 0'),[String.raw`\Delta=0`])
  assert.deepEqual(tex('de U₋ a U₊, a partir de U_L'),['U_{-}','U_{+}','U_L'])
  assert.deepEqual(tex('B₁=−1 · B₂=0,2'),['B_{1}=-1','B_{2}=0{,}2'])
  assert.deepEqual(tex('a₂₀ = ½ · parabólica'),[String.raw`a_{20}=\tfrac12`])
  assert.deepEqual(tex(String.raw`um par $(\eta,q)$ dado`),[String.raw`(\eta,q)`])
  assert.equal(coefficientTex('a20'),'a_{20}')
})

test('plain words and numbers are left alone',()=>{
  for(const text of ['Ramos de choque','Shift + setas','Caso I–IV','Hopf na carta','{} amostras'])assert.deepEqual(tex(text),[],text)
})

test('every formula found in the catalog is valid LaTeX and nothing is lost',()=>{
  for(const text of Object.entries(catalog).flat())for(const segment of mathSegments(text)){
    if(segment.tex!==undefined)assert.doesNotThrow(()=>katex.renderToString(segment.tex,{strict:'ignore'}),`${text} → ${segment.tex}`)
  }
})

test('both languages show the same formulas',()=>{
  // Only the decimal mark differs.
  const formulas=text=>tex(text).map(formula=>formula.replaceAll('{,}','.')).sort()
  for(const [key,value] of Object.entries(catalog))assert.deepEqual(formulas(value),formulas(key),key)
})
