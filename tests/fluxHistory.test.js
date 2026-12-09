import test from 'node:test'
import assert from 'node:assert/strict'
import {createFluxState,fluxReducer,HISTORY_LIMIT} from '../src/state/fluxHistory.js'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'

const set=(state,patch,origin,coalesce)=>fluxReducer(state,{type:'set',next:old=>({...old,...patch}),origin,coalesce})

test('flux history records origins, undoes and redoes', ()=>{
  let s=createFluxState(defaultCoefficients)
  s=set(s,{a20:1},'Transformar')
  s=set(s,{a20:2},'Palmeiras')
  assert.deepEqual(s.history.entries.map(e=>e.origin),['Fluxo inicial','Transformar','Palmeiras'])
  s=fluxReducer(s,{type:'go',index:1})
  assert.equal(s.p.a20,1)
  s=fluxReducer(s,{type:'go',index:2})
  assert.equal(s.p.a20,2)
  // a new change after undo drops the redo branch
  s=fluxReducer(s,{type:'go',index:0})
  s=set(s,{a20:5},'Mapa')
  assert.deepEqual(s.history.entries.map(e=>e.origin),['Fluxo inicial','Mapa'])
})

test('flux history coalesces typing and ignores no-op changes', ()=>{
  let s=createFluxState(defaultCoefficients)
  s=set(s,{a20:1},'Edição de coeficientes',true)
  s=set(s,{a20:12},'Edição de coeficientes',true)
  s=set(s,{a20:12},'Palmeiras')
  assert.equal(s.history.entries.length,2)
  assert.equal(s.history.entries[1].flux.a20,12)
})

test('flux history keeps a bounded number of entries', ()=>{
  let s=createFluxState(defaultCoefficients)
  for(let i=1;i<=HISTORY_LIMIT+10;i++)s=set(s,{a20:i},'Mapa')
  assert.equal(s.history.entries.length,HISTORY_LIMIT)
  assert.equal(s.history.index,HISTORY_LIMIT-1)
  assert.equal(s.p.a20,HISTORY_LIMIT+10)
})
