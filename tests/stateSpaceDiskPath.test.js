import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULT_DISK_VIEW,diskGrid,pathData} from '../src/geometry/state/stateSpaceView.js'

const g={radial:true,disk:DEFAULT_DISK_VIEW}
const moves=d=>d.split(' ').filter(token=>token==='M').length

test('no disco, uma curva que passa por um polo é interrompida, sem corda pelo centro',()=>{
  // v = 1/u sampled across u = 0: the samples jump from +∞ to −∞.
  const points=[-2,-1,-.5,-.1,-.02,.02,.1,.5,1,2].map(u=>({u,v:1/u}))
  assert.equal(moves(pathData(points,g)),2)
})
test('no disco, uma curva contínua longe do bordo continua num só traço',()=>{
  const points=Array.from({length:30},(_,i)=>({u:Math.cos(i/5),v:Math.sin(i/5)}))
  assert.equal(moves(pathData(points,g)),1)
})
test('no disco, um ponto no infinito noutra direção não é ligado por uma corda',()=>{
  const points=[{u:30,v:0},{u:60,v:0},{u:-1,v:0,atInfinity:true}]
  assert.equal(moves(pathData(points,g)),2)
  assert.equal(moves(pathData([{u:30,v:0},{u:60,v:0},{u:1,v:0,atInfinity:true}],g)),1)
})
test('no disco, amostras muito longe em lados opostos não são ligadas por um diâmetro',()=>{
  const points=[{u:1e6,v:2e5},{u:1.1e6,v:2.2e5},{u:-1e3,v:-2e2},{u:-1.2e3,v:-2.4e2}]
  assert.equal(moves(pathData(points,g)),2)
})
test('no disco, o trecho até um ponto no infinito segue o raio curvado, não uma corda',()=>{
  const d=pathData([{u:.3,v:.2},{u:-1,v:1,atInfinity:true}],g)
  assert.equal(moves(d),1)
  assert.ok(d.split(' L ').length>8)
})
test('a grade do disco usa valores redondos e fica mais fina quando o disco é ampliado',()=>{
  const plain=diskGrid(DEFAULT_DISK_VIEW),magnified=diskGrid({...DEFAULT_DISK_VIEW,k:8})
  assert.equal(plain.step,1)
  assert.ok(plain.values.includes(1)&&plain.values.includes(-2)&&!plain.values.includes(0))
  assert.ok(magnified.step<plain.step)
  assert.ok(magnified.values.every(v=>Math.abs(v/magnified.step-Math.round(v/magnified.step))<1e-9))
})
