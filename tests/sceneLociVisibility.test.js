import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import { readSceneSource } from './helpers/sceneSource.js'

const scene = readSceneSource()
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('DS and J in 3D are independently controlled by their visibility flags', () => {
  assert.match(scene, /function SonicSpecialLoci\(\{pickCurve,sharedLoci=\[\],showDS=true,showJ=true\}\)/)
  assert.match(scene, /\{showDS&&doubleSonic\?\.paths\.map\(/)
  assert.match(scene, /\{showJ&&inflectionPaths\.map\(/)
  assert.match(scene, /<SonicSpecialLoci pickCurve=\{pickCurve\} sharedLoci=\{sharedLoci\} showDS=\{showDS\} showJ=\{showJ\}\/>/)
})

test('2D projection visibility uses the same flags', () => {
  assert.match(app, /item\.id==='E'\?showCoincidence:item\.id==='DS'\?showDS:showJ/)
  assert.match(app, /<StateSpaceDialog[^>]*sharedLoci=\{visibleSharedLoci\}/)
})
