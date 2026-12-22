import test from 'node:test'
import assert from 'node:assert/strict'
import {increasingInflectionArc} from '../src/math/rarefaction/increasingInflectionArc.js'
import {rarefactionOrbitThrough} from '../src/math/rarefaction/orbits.js'
import {seededRarefactionCurves,slowChainConstruction} from '../src/geometry/state/seededRarefactionCurves.js'
import {decreasingForwardShockArcs} from '../src/geometry/state/fibreGeometry.js'
import {selectedHugoniotCharacteristicMarkers} from '../src/geometry/state/fibreCharacteristicMarkers.js'
import {characteristicSpectrum,discriminant} from '../src/math/characteristic/spectrum.js'
import {rhResidual,waveState} from '../src/math/manifold/waveState.js'
import {defaultCoefficients as p,jacobian} from '../src/math/flux/quadraticFlux.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {NUMERICAL_POLICY} from '../src/math/numerics/policy.js'

const {orbitStep,orbitMaxSteps}=NUMERICAL_POLICY.rarefaction
const seedOf=(left,flux=p)=>selectedHugoniotCharacteristicMarkers({left},flux).forward[0]
const trace=(left,flux=p)=>increasingInflectionArc(seedOf(left,flux),flux,-Infinity,Infinity,
  {step:orbitStep/4,maxSteps:orbitMaxSteps*4,zcLimit:1})
const stateOf=(q,flux=p)=>characteristicSpectrum(q.tau,zFromZc(q.zc),flux).Ubar
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

// Independent reference: the slow eigenvector field of DF in the state plane.
function stateRarefaction(U,length,step=1e-3){
  const slow=(X,towards)=>{
    const [[a,b],[c,d]]=jacobian(X,p),s=(a+d)/2-Math.sqrt(((a-d)/2)**2+b*c)
    let r=Math.abs(b)+Math.abs(s-a)>Math.abs(c)+Math.abs(s-d)?[b,s-a]:[s-d,c]
    const n=Math.hypot(...r)*(r[0]*towards[0]+r[1]*towards[1]<0?-1:1)
    r=r.map(x=>x/n)
    return {r,s}
  }
  const add=(X,k,h)=>[X[0]+h*k[0],X[1]+h*k[1]]
  let direction=[1,0],X=U
  const first=slow(U,direction).r
  direction=slow(add(U,first,1e-5),first).s>slow(add(U,first,-1e-5),first).s?first:first.map(x=>-x)
  const states=[U]
  for(let i=0;i<length/step;i++){
    const k1=slow(X,direction).r,k2=slow(add(X,k1,step/2),k1).r,k3=slow(add(X,k2,step/2),k1).r,k4=slow(add(X,k3,step),k1).r
    X=X.map((x,j)=>x+step/6*(k1[j]+2*k2[j]+2*k3[j]+k4[j]));direction=k4
    states.push(X)
  }
  return states
}

test('the slow arc is traced from a P_s arbitrarily close to z=infinity',()=>{
  for(const [v,status] of [[-1.03,'inflection-reached'],[-1.0001,'inflection-reached'],[-1.000001,'inflection-reached'],
    [-.994,'characteristic-boundary'],[-.9999,'characteristic-boundary']]){
    const left=[-.783,v],arc=trace(left)
    assert.equal(arc.status,status,`v=${v}`)
    assert.ok(arc.speeds.every((s,i)=>i===0||s>arc.speeds[i-1]))
    const states=arc.points.map(q=>stateOf(q))
    assert.ok(states.every((U,i)=>i===0||distance(U,states[i-1])<.03),`v=${v}: no jump between samples`)
    const reference=stateRarefaction(left,.6)
    for(let i=1;i<states.length;i+=10){
      if(distance(states[i],left)>.5)break
      assert.ok(Math.min(...reference.map(U=>distance(U,states[i])))<6e-4,`v=${v}: on the rarefaction curve`)
    }
  }
})

test('every hyperbolic U_L near the line gets its slow and fast waves',()=>{
  for(const v of [-1.02,-1.001,-.999,-.98]){
    const U=[-.783,v],curves=seededRarefactionCurves({left:U,right:U},p,-1,1)
    assert.notEqual(slowChainConstruction(curves.find(c=>c.family==='slow'&&!c.kind)),'inconclusive')
    assert.ok(curves.some(c=>c.family==='fast'))
    assert.ok(curves.some(c=>c.kind==='full'))
    const [shock]=decreasingForwardShockArcs(U,seedOf(U),p)
    assert.ok(shock.length>20)
    for(const [i,q] of shock.entries()){
      const w=waveState(q.tau,q.Y,zFromZc(q.zc),p)
      assert.ok(i===0||q.s<shock[i-1].s)
      assert.ok(distance(w.Um,U)<1e-5)
      assert.ok(rhResidual(w,p)<1e-5*(1+distance(w.Up,U)**2))
    }
  }
})

test('the integral curve through a seed beyond the sampling limit keeps the seed',()=>{
  const seed=seedOf([-.783,-1.001]),orbit=rarefactionOrbitThrough(seed,p,-1,1)
  assert.equal(orbit.filter(q=>q.tau===seed.tau&&q.zc===seed.zc).length,1)
  assert.ok(orbit.every(q=>Math.abs(q.zc)<1))
  assert.ok(orbit.every((q,i)=>i===0||Math.abs(q.zc-orbit[i-1].zc)<.1),'no chord across z=infinity')
})

test('a step that ends next to the inflection does not stop the arc before it',()=>{
  const other={...p,a20:3.026,b02:1.604}
  // These states stopped with status speed-stopped within 1e-6 of J_{1,s}.
  for(const [left,flux] of [[[-.7441,-1.0397],p]]){
    const arc=trace(left,flux)
    assert.equal(arc.status,'inflection-reached')
    const finer=increasingInflectionArc(seedOf(left,flux),flux,-Infinity,Infinity,{step:.002,maxSteps:20000,zcLimit:1})
    assert.ok(distance(stateOf(arc.points.at(-1),flux),stateOf(finer.points.at(-1),flux))<1e-6)
  }
  let seed=4,count=0
  const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648
  for(const flux of [p,other])for(let i=0;i<1500;i++){
    const left=[random()*3-1.5,random()*3-1.5]
    if(discriminant(left,flux)<1e-3)continue
    const {status}=trace(left,flux);count++
    assert.ok(['inflection-reached','characteristic-boundary'].includes(status),`${left}: ${status}`)
  }
  assert.ok(count>2500)
})
