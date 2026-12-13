import test from 'node:test'
import assert from 'node:assert/strict'
import {seededRarefactionCurves,slowChainConstruction} from '../src/geometry/state/seededRarefactionCurves.js'

import {rarefactionOrbitThrough} from '../src/math/rarefaction/orbits.js'
import {rarefactionField,rarefactionDirectionResidual} from '../src/math/rarefaction/field.js'
import {zFromZc} from '../src/math/charts/zChart.js'
import {characteristicSpectrum} from '../src/math/characteristic/spectrum.js'
import {defaultCoefficients,jacobian,oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {rhResidual,waveState} from '../src/math/manifold/waveState.js'
import {rarefactionPhasePoints} from '../src/geometry/state/rarefactionPhaseArrow.js'

const p=oldWavePreset({B2:0}),states={left:[.4895,-.3109],right:[.7063,.7984]}

test('the slow rarefaction selects only the construction supported by its stop condition',()=>{
  const arc=left=>seededRarefactionCurves({left},defaultCoefficients,-1,1).find(curve=>curve.family==='slow'&&!curve.kind)
  assert.equal(slowChainConstruction(arc([.217337815581276,-2.0013260572168274])),'inflection')
  const boundaryArc=arc([.16,-.8])
  assert.equal(slowChainConstruction(boundaryArc),'sonic-shock')
  assert.deepEqual(boundaryArc.points[0],boundaryArc.seed)
  assert.deepEqual(boundaryArc.points.at(-1),boundaryArc.coincidence)
  const gaps=boundaryArc.points.map(q=>characteristicSpectrum(q.tau,zFromZc(q.zc),defaultCoefficients).gap)
  assert.ok(gaps.every(gap=>gap<=0))
  assert.ok(Math.abs(gaps.at(-1))<1e-10)
  assert.ok(boundaryArc.speeds.every((speed,i)=>i===0||speed>boundaryArc.speeds[i-1]))
  for(const status of ['window-limit','step-limit','integration-stopped','characteristic-unverified']){
    assert.equal(slowChainConstruction({status}),'inconclusive')
  }
})

test('seeded integral curves pass through the exact slow-forward and fast-backward reference points',()=>{
  const curves=seededRarefactionCurves(states,p,-2,2).filter(q=>!['composite','nonlocal'].includes(q.kind))
  assert.deepEqual(curves.map(q=>q.family),['slow','slow','fast'])
  for(const curve of curves){
    const matches=curve.points.flatMap((q,i)=>q.tau===curve.seed.tau&&q.zc===curve.seed.zc?[i]:[])
    assert.equal(matches.length,1)
    const index=matches[0]
    assert.deepEqual(rarefactionPhasePoints(curve.points)[index],[curve.seed.tau,0,curve.seed.zc])
    if(curve.family==='slow'&&curve.kind!=='full')assert.equal(index,0)
    else assert.ok(index>0&&index<curve.points.length-1)
    const U=waveState(curve.seed.tau,0,zFromZc(curve.seed.zc),p).Um
    const expected=curve.family==='slow'?states.left:states.right
    assert.ok(Math.hypot(...U.map((v,i)=>v-expected[i]))<1e-9)
    const before=curve.points[Math.max(0,index-1)],after=curve.points[index+1]
    const field=rarefactionField(curve.seed.tau,zFromZc(curve.seed.zc),p)
    assert.ok(((after.tau-before.tau)*field.tauDot+(after.zc-before.zc)*field.zcDot)*(curve.timeDirection??1)>0)
    for(const q of curve.points){
      assert.ok([q.tau,q.zc].every(Number.isFinite))
      assert.ok(Number.isFinite(q.tau)&&Math.abs(q.zc)<.997)
      assert.ok(rarefactionDirectionResidual(q.tau,zFromZc(q.zc),p)<1e-8)
    }
  }
})

test('missing anchors and seeds outside the computational window do not generate substitute curves',()=>{
  assert.deepEqual(seededRarefactionCurves({},p,-2,2),[])
  assert.deepEqual(rarefactionOrbitThrough({tau:4,zc:0},p,-2,2),[])
  assert.deepEqual(rarefactionOrbitThrough({tau:0,zc:NaN},p,-2,2),[])
})


test('Ks begins at inflection, remains on the forward sonic saturation and inherits decreasing speeds',()=>{
  const curves=seededRarefactionCurves({left:[.5,-1]},p,-2,2),arc=curves[0],ks=curves.find(q=>q.kind==='composite')
  assert.ok(ks?.complete)
  assert.equal(ks.points[0].tau,arc.points.at(-1).tau)
  assert.equal(ks.points[0].Y,0)
  assert.equal(ks.points[0].zc,arc.points.at(-1).zc)
  assert.equal(ks.points[0].speed,arc.speeds.at(-1))
  assert.ok(ks.points.length>3)
  for(let i=1;i<ks.points.length;i++){
    const q=ks.points[i],state=waveState(q.tau,q.Y,zFromZc(q.zc),p),source=waveState(q.source.tau,0,zFromZc(q.source.zc),p)
    assert.ok(q.certificate.valid)
    assert.ok(Math.abs(state.s-source.s)<1e-7)
    assert.ok(Math.abs(q.speed-source.s)<1e-12)
    assert.ok(q.speed<ks.points[i-1].speed)
  }
})


test('nonlocal shock starts exactly at the verified composite endpoint and decreases speed on forward UL Hugoniot',()=>{
  const curves=seededRarefactionCurves({left:[.5,-1]},p,-2,2),ks=curves.find(q=>q.kind==='composite'),shock=curves.find(q=>q.kind==='nonlocal')
  assert.ok(shock?.points.length>10)
  assert.deepEqual(shock.points[0],ks.points.at(-1))
  assert.deepEqual(shock.junction,ks.points.at(-1))
  for(let i=0;i<shock.points.length;i++){
    const q=shock.points[i],w=waveState(q.tau,q.Y,zFromZc(q.zc),p)
    assert.ok(Math.hypot(...w.Um.map((v,j)=>v-shock.sourceState[j]))<1e-8)
    assert.ok(rhResidual(w,p)<1e-7)
    assert.ok(Math.abs(w.s-q.speed)<1e-7)
    if(i)assert.ok(q.speed<shock.points[i-1].speed)
  }
})


test('surface tau window does not truncate integral curves, inflection endpoints, composites or nonlocal shocks',()=>{
  const states={left:[.5,-1],right:[-.5,1]},narrow=seededRarefactionCurves(states,p,.49,.50),wide=seededRarefactionCurves(states,p,-2,2)
  assert.deepEqual(narrow,wide)
  const arc=narrow.find(q=>q.family==='slow'&&!q.kind)
  assert.ok(arc.complete)
  assert.ok(arc.points.at(-1).tau>.5)
  const ks=narrow.find(q=>q.kind==='composite')
  assert.ok(ks.complete)
  assert.equal(ks.points[0].tau,arc.points.at(-1).tau)
  for(const curve of narrow)assert.ok(curve.points.some(q=>q.tau<.49||q.tau>.5))
})

test('a composite that folds ends on the double sonic and has no nonlocal shock',()=>{
  const q={a20:4.5,a11:0,a02:.5,a10:0,a01:0,b20:0,b11:1,b02:-.1,b10:1,b01:0}
  const curves=seededRarefactionCurves({left:[.3320987077089391,-.10290348719694763]},q,-1,1)
  const ks=curves.find(curve=>curve.kind==='composite')
  assert.equal(ks.status,'double-sonic-fold')
  assert.equal(ks.complete,false)
  assert.deepEqual(ks.doubleSonicPoints,[ks.points.at(-1)])
  assert.equal(curves.some(curve=>curve.kind==='nonlocal'),false)
  const end=ks.points.at(-1),state=waveState(end.tau,end.Y,zFromZc(end.zc),q)
  // At the fold the shock speed equals the slow speed of both end states.
  const slowSpeed=U=>{
    const J=jacobian(U,q),[[a,b],[c,d]]=Array.isArray(J[0])?J:[[J[0],J[1]],[J[2],J[3]]]
    const tr=a+d,det=a*d-b*c
    return tr/2-Math.sqrt(tr*tr/4-det)
  }
  for(const U of [state.Um,state.Up])assert.ok(Math.abs(slowSpeed(U)-state.s)<1e-4)
})

test('the complete composite is the closed curve through J_{1,s} and its double-sonic folds',()=>{
  const left=[.20130130700897753,-.82026561792346]
  const curves=seededRarefactionCurves({left},defaultCoefficients,-1,1)
  const ks=curves.find(curve=>curve.kind==='composite'),arc=curves.find(curve=>curve.family==='slow'&&!curve.kind)
  assert.equal(ks.status,'source-start-reached')
  assert.equal(ks.fullStatus,'closed')
  // It starts and ends at J_{1,s} and turns back at two folds.
  const J=arc.points.at(-1)
  for(const end of [ks.fullPoints[0],ks.fullPoints.at(-1)])assert.deepEqual([end.tau,end.Y,end.zc],[J.tau,0,J.zc])
  const folds=ks.fullPoints.filter(q=>q.fold)
  assert.equal(folds.length,2)
  const slowSpeed=U=>{
    const M=jacobian(U,defaultCoefficients),[[a,b],[c,d]]=Array.isArray(M[0])?M:[[M[0],M[1]],[M[2],M[3]]]
    const tr=a+d,det=a*d-b*c
    return tr/2-Math.sqrt(tr*tr/4-det)
  }
  for(const q of folds){
    const state=waveState(q.tau,q.Y,zFromZc(q.zc),defaultCoefficients)
    for(const U of [state.Um,state.Up])assert.ok(Math.abs(slowSpeed(U)-state.s)<1e-3)
  }
  // No gaps along the curve.
  for(let k=1;k<ks.fullPoints.length;k++){
    const a=ks.fullPoints[k-1],b=ks.fullPoints[k]
    assert.ok(Math.hypot(a.tau-b.tau,a.Y-b.Y,a.zc-b.zc)<.06)
  }
})

test('the complete composite never jumps to another branch of roots',()=>{
  const left=[.3111534086931077,-.6611496949073349]
  const ks=seededRarefactionCurves({left},defaultCoefficients,-1,1).find(curve=>curve.kind==='composite')
  const points=ks.fullPoints
  for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k]
    assert.ok(Math.hypot(a.tau-b.tau,a.Y-b.Y,a.zc-b.zc)<.1)
  }
  // Each fold is double sonic: s = λ_s(U₋) and s equals an eigenvalue of U₊.
  const eigenvalues=U=>{
    const M=jacobian(U,defaultCoefficients),[[a,b],[c,d]]=Array.isArray(M[0])?M:[[M[0],M[1]],[M[2],M[3]]]
    const tr=a+d,root=Math.sqrt(Math.max(0,tr*tr/4-(a*d-b*c)))
    return [tr/2-root,tr/2+root]
  }
  const folds=points.filter(q=>q.fold)
  assert.ok(folds.length>=1)
  for(const q of folds){
    const state=waveState(q.tau,q.Y,zFromZc(q.zc),defaultCoefficients)
    assert.ok(Math.abs(eigenvalues(state.Um)[0]-state.s)<1e-3)
    assert.ok(Math.min(...eigenvalues(state.Up).map(value=>Math.abs(value-state.s)))<1e-3)
  }
})

test('the complete composite closes through the coincidence, where its slow and fast roots meet',()=>{
  const eigenvalues=U=>{
    const M=jacobian(U,defaultCoefficients),[[a,b],[c,d]]=Array.isArray(M[0])?M:[[M[0],M[1]],[M[2],M[3]]]
    const tr=a+d,root=Math.sqrt(Math.max(0,tr*tr/4-(a*d-b*c)))
    return [tr/2-root,tr/2+root]
  }
  for(const left of [[.15418832343921318,-.8975365680197012],[.22785760336139266,-.8013652172316403]]){
    const ks=seededRarefactionCurves({left},defaultCoefficients,-1,1).find(curve=>curve.kind==='composite')
    assert.equal(ks.fullStatus,'closed')
    let slow=0,fast=0
    for(const q of ks.fullPoints){
      const state=waveState(q.tau,q.Y,zFromZc(q.zc),defaultCoefficients),[ls,lf]=eigenvalues(state.Um)
      // Every point is a composite point of its source, of one family or the other.
      assert.ok(Math.min(Math.abs(ls-state.s),Math.abs(lf-state.s))<1e-3)
      if(Math.abs(ls-state.s)<1e-3)slow++;else fast++
    }
    // The closing arc, past the coincidence of the source, is the fast one.
    assert.ok(slow>0&&fast>0)
    for(let k=1;k<ks.fullPoints.length;k++){
      const a=ks.fullPoints[k-1],b=ks.fullPoints[k]
      assert.ok(Math.hypot(a.tau-b.tau,a.Y-b.Y,a.zc-b.zc)<.1)
    }
  }
})
