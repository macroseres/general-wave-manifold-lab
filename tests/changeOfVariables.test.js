import test from 'node:test'
import assert from 'node:assert/strict'
import {changeFlux,composeMatrices,matrixShortcuts,transportRiemannStates,transportState} from '../src/math/flux/changeOfVariables.js'
import {reduceToCoincidenceForms} from '../src/math/flux/coincidenceNormalForms.js'
import {jacobian,defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {createFluxState,fluxReducer} from '../src/state/fluxHistory.js'

const eigenvalues=J=>{const tr=J[0][0]+J[1][1],det=J[0][0]*J[1][1]-J[0][1]*J[1][0],r=Math.sqrt(tr*tr/4-det);return [tr/2-r,tr/2+r]}
const p={...defaultCoefficients,a10:.3,a01:.2,b01:-.4}

test('characteristic speeds change as k (lambda - d) at the transported state', () => {
  const change={A:[[1.2,-.3],[.4,.8]],t:[.5,-.2],speed:.7,scale:-2}
  const q=changeFlux(p,change).coefficients
  const U=[.9,.4],V=transportState(U,change)
  const before=eigenvalues(jacobian(U,p)).map(l=>change.scale*(l-change.speed)).sort((a,b)=>a-b)
  const after=eigenvalues(jacobian(V,q)).sort((a,b)=>a-b)
  before.forEach((value,i)=>assert.ok(Math.abs(value-after[i])<1e-9))
})

test('transported states satisfy U = A V + U0', () => {
  const change={A:[[1.2,-.3],[.4,.8]],t:[.5,-.2]}
  const states=transportRiemannStates({left:[1,2],right:null},change)
  const [v1,v2]=states.left
  assert.ok(Math.abs(1.2*v1-.3*v2+.5-1)<1e-12&&Math.abs(.4*v1+.8*v2-.2-2)<1e-12)
  assert.equal(states.right,null)
})

test('a representative seen in Transformar gives the representative itself', () => {
  for(const rep of reduceToCoincidenceForms(p,1e-8).filter(item=>item.available)){
    const q=changeFlux(p,{A:rep.A,t:rep.translation,speed:rep.speed,scale:rep.scale}).coefficients
    for(const key of Object.keys(rep.flux))assert.ok(Math.abs(q[key]-rep.flux[key])<1e-8,key)
  }
})

test('shortcuts compose on the right of A', () => {
  const swap=matrixShortcuts.find(item=>item.id==='swap').matrix()
  assert.deepEqual(composeMatrices([[1,2],[3,4]],swap),[[2,1],[4,3]])
  assert.throws(()=>changeFlux(p,{A:[[1,0],[0,1]],scale:0}))
})

test('the history restores the Riemann states of a change of variables', () => {
  const before={left:[1,0],right:[0,1]},after={left:[2,0],right:[0,2]}
  let s=createFluxState(p)
  s=fluxReducer(s,{type:'set',next:{...p,a20:1},origin:'Transformar',states:{before,after}})
  assert.deepEqual(s.history.entries.map(entry=>entry.states),[before,after])
  s=fluxReducer(s,{type:'set',next:{...p,a20:2},origin:'Mapa'})
  assert.equal(s.history.entries[2].states,undefined)
})
