import assert from 'node:assert/strict'
import test from 'node:test'
import {figure7AxialCandidate,figure7Cases,figure7Guides} from '../src/experiment/isaacsonFigure7.js'
import {figure3a} from '../src/experiment/isaacsonFigure3a.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {candidatePhysicalProfiles} from '../src/geometry/physical/riemannCandidatePhysical.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {compareRiemannCandidates} from '../src/math/solution/riemannCandidateComparison.js'
import {nativeKSConnection} from '../src/geometry/state/nativeKSConnection.js'
import {waveState} from '../src/math/manifold/waveState.js'
import {zFromZc} from '../src/math/charts/zChart.js'

const p=figure3a.coefficients
for(const [id,patterns] of Object.entries({a:['SS','SR'],b:['KS','KR'],c:['KS','KR'],d:['KS','KR']})){
  test(`Figure 7(${id}) changes the Riemann chain as the right state moves`,()=>{
    for(const [index,right] of figure7Cases[id].targets.slice(0,2).entries()){
      const states={left:figure7Cases[id].left,right}
      const result=stateConstructionSearch(states,annotatedConstructionRarefactions(states,p),riemannHugoniotCurves(states,p),p,true)
      const candidate=result.allProfiles.find(q=>q.pattern===patterns[index])
      assert.ok(candidate)
      assert.ok(candidatePhysicalProfiles(candidate)?.points.length>1)
      if(candidate.pattern==='KS'){
        const chain=nativeKSConnection(states,candidate,p)
        assert.ok(chain?.arcs.every(arc=>arc.length>1))
        for(let i=1;i<chain.arcs.length;i++){
          assert.deepEqual(chain.arcs[i-1].at(-1),chain.arcs[i][0])
        }
        for(const [tau,Y,zc] of [chain.PM,chain.PMs]){
          const {Up}=waveState(tau,Y,zFromZc(zc),p)
          assert.ok(Math.hypot(...Up.map((value,i)=>value-candidate.middle[i]))<1e-6)
        }
      }
    }
    assert.ok(figure7Guides(id).every(guide=>guide.points.length>1))
  })
}

test('the axial examples have physical profiles even with a degenerate left state or a single fan',()=>{
  for(const [id,patterns] of Object.entries({e:['SR','RR'],f:['SR','R']})){
    for(const [index,right] of figure7Cases[id].targets.entries()){
      const candidate=figure7AxialCandidate(id,right)
      assert.equal(candidate.pattern,patterns[index])
      const plots=candidatePhysicalProfiles(candidate)
      assert.ok(plots.points.length>1)
      assert.deepEqual([plots.points.at(-1).u,plots.points.at(-1).v],right)
      assert.doesNotThrow(()=>compareRiemannCandidates([candidate],p))
    }
  }
})

test('the distinct middle states of the axial triple shock give identical physical speeds',()=>{
  const left=[1,0],right=[-1,0]
  const profile=figure7AxialCandidate('a',right)
  assert.equal(profile.segments.length,1)
  const speed=profile.segments[0].speed
  for(const middle of [[0,Math.sqrt(3)],[0,-Math.sqrt(3)]]){
    for(const [from,to] of [[left,middle],[middle,right]]){
      const shock=directShockDiagnostic(from,to,p)
      assert.ok(shock.rankineHugoniot)
      assert.ok(Math.abs(shock.speed-speed)<1e-12)
    }
  }
})
