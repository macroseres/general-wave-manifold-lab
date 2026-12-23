import test from 'node:test'
import assert from 'node:assert/strict'
import {hysteresisCharacteristicCurves,hysteresisPaths} from '../src/geometry/sonic/hysteresis.js'
import {characteristicTraces,visibleCharacteristicTraces} from '../src/components/scene/characteristicTraces.js'
import {characteristicSpectrum} from '../src/math/characteristic/spectrum.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'

const p={a00:0,b00:0,a10:0,a01:0,b10:1,b01:0,a20:4.5,a11:0,a02:.5,b20:0,b11:1,b02:-.1}
const window={tauMin:-1,tauMax:1}

test('Hys_s and Hys_f lift U₊ of Hys⁻, which is U₋ of Hys⁺, to their own family',()=>{
  const paths=hysteresisPaths(p,{samples:6000,zcLimit:.99999})
  const segments=[['minus','Up'],['plus','Um']].map(([side,key])=>paths[side].flatMap(path=>{
    const states=path.map(([tau,Y,zc])=>waveState(tau,Y,zFromZc(zc),p)).filter(q=>q.kind==='regular').map(q=>q[key])
    return states.slice(1).map((state,i)=>[states[i],state])
  }))
  const distance=([u,v],list)=>Math.min(...list.map(([a,b])=>{
    const du=b[0]-a[0],dv=b[1]-a[1],length=du*du+dv*dv
    const t=length?Math.max(0,Math.min(1,((u-a[0])*du+(v-a[1])*dv)/length)):0
    return Math.hypot(a[0]+t*du-u,a[1]+t*dv-v)
  }))
  const curves=hysteresisCharacteristicCurves(p,window)
  for(const branch of ['slow','fast']){
    assert.ok(curves[branch].length)
    for(const curve of curves[branch])curve.forEach((q,i)=>{
      assert.ok(q.tau>=-1&&q.tau<=1)
      if(i)assert.ok(Math.hypot(q.tau-curve[i-1].tau,q.zc-curve[i-1].zc)<.03)
      if(i%10||Math.abs(q.zc)>.98)return
      const state=waveState(q.tau,0,zFromZc(q.zc),p)
      for(const list of segments)assert.ok(distance(state.Up,list)<1e-3)
      if(i&&i<curve.length-1)assert.equal(characteristicSpectrum(q.tau,zFromZc(q.zc),p).branch,branch)
    })
  }
})

test('only the chosen traces are computed, each with its own family',()=>{
  assert.deepEqual(visibleCharacteristicTraces({},p,window),[])
  const all=visibleCharacteristicTraces(Object.fromEntries(characteristicTraces.map(({id})=>[id,true])),p,window)
  assert.deepEqual(all.map(({id})=>id),['BT-s','BT-f','Hys-s','Hys-f'])
  assert.ok(all.every(({paths})=>paths.length))
})
