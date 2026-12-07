import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import { readSceneSource } from './helpers/sceneSource.js'
const scene=readSceneSource()
const dialog=readFileSync(new URL('../src/components/StateSpaceDialog.jsx',import.meta.url),'utf8')
const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
test('U_L binds forward and U_R backward in 3D; reflected branches have their own flags',()=>{
 assert.match(scene,/U=\{riemannStates\?\.left\}[^>]*showMinus=\{showLeftRiemannFibre\}[^>]*showPlus=\{showReflectedLeftFibre\}/)
 assert.match(scene,/U=\{riemannStates\?\.right\}[^>]*showMinus=\{showReflectedRightFibre\}[^>]*showPlus=\{showRightRiemannFibre\}/)
 assert.match(app,/<Scene\b[\s\S]*?\briemannStates\b[\s\S]*?\/>/)
})
test('state projections use variable opposite endpoint for each fixed Riemann state',()=>{
 assert.match(dialog,/riemannHugoniotCurve\(leftState,p,'forward'\)/)
 assert.match(dialog,/riemannHugoniotCurve\(rightState,p,'backward'\)/)
 assert.match(dialog,/stateProjection==='plus'\?riemannHugoniot\?\.left:riemannHugoniot\?\.right/)
})
