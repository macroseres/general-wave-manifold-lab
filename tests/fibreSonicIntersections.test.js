import test from 'node:test'
import assert from 'node:assert/strict'
import {backwardSonicIntersections,forwardSonicIntersections,reflectedBackwardSonicIntersections,reflectedForwardSonicIntersections,sonicIntersectionTex} from '../src/geometry/state/forwardSonicIntersections.js'
import {defaultCoefficients as p} from '../src/math/flux/quadraticFlux.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {characteristicSpeeds} from '../src/math/solution/finiteVolumeReference.js'

const UL=[-1,-1.5],UR=[-1,2]

// A point of S^- has s = λ(U^-); a point of S^+ has s = λ(U^+).
function assertOnSonic(w,side){
  const gap=Math.min(...characteristicSpeeds(side==='minus'?w.Um:w.Up,p).map(l=>Math.abs(l-w.s)))
  assert.ok(gap<1e-9,`|s-λ| = ${gap}`)
}

for(const [name,intersections,U] of [['H^back(U_R)',backwardSonicIntersections,UR],['(H^forw(U_L))^†',reflectedForwardSonicIntersections,UL]]){
  test(`${name} meets both sonic surfaces on its own fibre`,()=>{
    for(const side of ['minus','plus']){
      const report=intersections(U,p,side)
      assert.equal(report.sonicSide,side)
      assert.ok(report.points.length>0)
      for(const q of report.points){
        const w=waveState(q.tau,q.Y,q.z,p)
        assert.equal(w.kind,'regular')
        // Both fibres fix the state behind the wave.
        assert.ok(Math.hypot(w.Up[0]-U[0],w.Up[1]-U[1])<1e-9)
        assertOnSonic(w,side)
      }
    }
  })
}

test('the new fibre ∩ sonic points are the reflections of the forward ones on the other sonic',()=>{
  const forward=forwardSonicIntersections(UR,p,'plus'),backward=backwardSonicIntersections(UR,p,'minus')
  assert.deepEqual(backward.points.map(q=>[q.tau,-q.Y,q.zc]),forward.points.map(q=>[q.tau,q.Y,q.zc]))
  assert.equal(new Set([...backward.points,...backwardSonicIntersections(UR,p,'plus').points,
    ...reflectedForwardSonicIntersections(UL,p,'minus').points].map(q=>q.id)).size,6)
})

test('every fibre ∩ sonic name says which point a reflection comes from',()=>{
  const q={index:2}
  assert.equal(sonicIntersectionTex(q,'plus'),String.raw`Q_{2}^{\mathrm{forw},\boldsymbol{+}}`)
  assert.equal(sonicIntersectionTex(q,'plus','backward'),String.raw`Q_{2}^{\mathrm{back},\boldsymbol{+}}`)
  assert.equal(sonicIntersectionTex(q,'plus','reflected-forward'),String.raw`(Q_{2}^{\mathrm{forw},\boldsymbol{-}})^\dagger`)
  assert.equal(sonicIntersectionTex(q,'plus',true),String.raw`(Q_{2}^{\mathrm{back},\boldsymbol{-}})^\dagger`)
  // (H^back(U_R))^† ∩ S^+ is the image of H^back(U_R) ∩ S^- under the dagger.
  const reflected=reflectedBackwardSonicIntersections(UR,p,'plus').points,backward=backwardSonicIntersections(UR,p,'minus').points
  for(const r of reflected){
    const source=backward.find(b=>Math.hypot(b.tau-r.tau,b.Y+r.Y,b.zc-r.zc)<1e-9)
    assert.ok(source)
    assert.equal(sonicIntersectionTex(r,'plus',true),`(${sonicIntersectionTex(source,'minus','backward')})^\\dagger`)
  }
})

test('no two families of sonic points share an id',async()=>{
  const {defaultCoefficients:p}=await import('../src/math/flux/quadraticFlux.js')
  const m=await import('../src/geometry/state/forwardSonicIntersections.js')
  const U=[.3649,-1.113]
  const ids=['plus','minus'].flatMap(side=>[m.forwardSonicIntersections,m.backwardSonicIntersections,
    m.reflectedForwardSonicIntersections,m.reflectedBackwardSonicIntersections].flatMap(f=>f(U,p,side).points.map(q=>q.id)))
  assert.ok(ids.length>=8)
  assert.equal(new Set(ids).size,ids.length)
})
