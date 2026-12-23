import test from 'node:test'
import assert from 'node:assert/strict'
import {btCharacteristicCurves,btOppositeStates,btSaturationSurfaces} from '../src/geometry/state/btSaturation.js'
import {btDiskProjection} from '../src/geometry/sonic/btDiskProjection.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {characteristicSpectrum} from '../src/math/characteristic/spectrum.js'
import {jacobian} from '../src/math/flux/quadraticFlux.js'
import {zFromZc} from '../src/math/charts/zChart.js'

const p={a00:0,b00:0,a10:0,a01:0,b10:1,b01:0,a20:4.5,a11:0,a02:.5,b20:0,b11:1,b02:-.1}
const window={tauMin:-1,tauMax:1,YMin:-2,YMax:2}

function distance([u,v],paths){
  let best=Infinity
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [a,b]=[path[i-1],path[i]],du=b[0]-a[0],dv=b[1]-a[1],length=du*du+dv*dv
    const t=length?Math.max(0,Math.min(1,((u-a[0])*du+(v-a[1])*dv)/length)):0
    best=Math.min(best,Math.hypot(a[0]+t*du-u,a[1]+t*dv-v))
  }
  return best
}

test('the saturations of BT are the fibres through its states opposite to the contact',()=>{
  const states=btOppositeStates(p)
  for(const [side,key] of [['plus','Up'],['minus','Um']]){
    const meshes=btSaturationSurfaces(p,side,window)
    assert.equal(meshes.length,states.length)
    let checked=0
    for(const positions of meshes)for(let i=0;i<positions.length;i+=3*Math.max(1,Math.floor(positions.length/1200))){
      const [tau,Y,zc]=positions.slice(i,i+3)
      assert.ok(tau>=-1-1e-6&&tau<=1+1e-6&&Y>=-2-1e-6&&Y<=2+1e-6)
      if(Math.abs(zc)>.95)continue
      const state=waveState(tau,Y,zFromZc(zc),p)
      if(state.kind!=='regular')continue
      assert.ok(distance(state[key],states)<.02)
      checked++
    }
    assert.ok(checked>100)
  }
})

test('on its contact side BT lies over the coincidence, so that saturation adds nothing',()=>{
  for(const {u,v} of btDiskProjection(p).minus.flat().filter(q=>!q.atInfinity)){
    const [[a,b],[c,d]]=jacobian([u,v],p)
    assert.ok(Math.abs((a-d)**2+4*b*c)<1e-8*Math.max(1,a*a+d*d+b*b+c*c))
  }
})

test('BT_s and BT_f lift the opposite states to their own characteristic family, without gaps',()=>{
  const states=btOppositeStates(p),curves=btCharacteristicCurves(p,window)
  for(const branch of ['slow','fast']){
    assert.ok(curves[branch].length)
    for(const curve of curves[branch])curve.forEach((q,i)=>{
      assert.ok(q.tau>=-1&&q.tau<=1)
      if(i)assert.ok(Math.hypot(q.tau-curve[i-1].tau,q.zc-curve[i-1].zc)<.03)
      if(Math.abs(q.zc)>.98)return
      const state=waveState(q.tau,0,zFromZc(q.zc),p)
      assert.ok(distance(state.Up,states)<1e-3)
      assert.equal(characteristicSpectrum(q.tau,zFromZc(q.zc),p).branch,branch)
    })
  }
})

test('a pole of the state curve never joins two pieces of BT on the characteristic surface',()=>{
  const curves=btCharacteristicCurves({...p,b20:4},window)
  for(const curve of [...curves.slow,...curves.fast])
    for(let i=1;i<curve.length;i++)assert.ok(Math.hypot(curve[i].tau-curve[i-1].tau,curve[i].zc-curve[i-1].zc)<.03)
})

test('the saturation mesh stays on the surface next to a pole of the fibres',()=>{
  const flux={...p,b20:4} // the fibres have a pole at z=1, zc=.5
  const exact=btOppositeStates(flux)
  for(const [side,key] of [['plus','Up'],['minus','Um']])for(const mesh of btSaturationSurfaces(flux,side,window)){
    let near=0
    const triangles=mesh.length/9
    for(let i=0;i<triangles;i++){
      const [tau,Y,zc]=[0,1,2].map(j=>(mesh[9*i+j]+mesh[9*i+3+j]+mesh[9*i+6+j])/3)
      if(Math.abs(zc-.5)>.02||near++%40)continue
      const state=waveState(tau,Y,zFromZc(zc),flux)
      assert.ok(distance(state[key],exact)<.03,`${side} (${tau},${Y},${zc})`)
    }
    assert.ok(near>100)
  }
})
