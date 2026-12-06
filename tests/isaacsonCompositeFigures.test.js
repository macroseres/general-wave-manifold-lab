import test from 'node:test'
import assert from 'node:assert/strict'
import {isaacsonCompositeFigures,figure5Loci,figure5ExtentV} from '../src/experiment/isaacsonCompositeFigures.js'
import {figure3a} from '../src/experiment/isaacsonFigure3a.js'
import {sectorState} from '../src/experiment/isaacsonFigure3Sectors.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {sonicShockAdmissibility} from '../src/math/solution/sonicShockAdmissibility.js'
import {candidatePhysicalGeometry,candidatePhysicalProfiles} from '../src/geometry/physical/riemannCandidatePhysical.js'
import {evaluateSelfSimilarCandidate} from '../src/math/solution/riemannSelfSimilarCandidate.js'

const p=figure3a.coefficients
for(const [family,study] of Object.entries(isaacsonCompositeFigures)){
  test(`Figure 4: one common characteristic ray for the ${family} composite`,()=>{
    const slow=family==='slow'
    const {candidate,shock,shockArc,edgeSpeed,junction}=study
    const [jump]=candidate.segments.filter(q=>q.type==='shock')
    assert.equal(candidate.segments[slow?0:1].type,'rarefaction')
    assert.ok(sonicShockAdmissibility(jump.from,jump.to,p,family,slow?'minus':'plus').passes)
    assert.ok(Math.abs(shock.speed-edgeSpeed)<1e-12)
    assert.deepEqual(slow?jump.from:jump.to,junction)
    for(const to of shockArc.slice(1))assert.ok(directShockDiagnostic(jump.from,to,p).rankineHugoniot)
    const plot=candidatePhysicalGeometry(candidate)
    assert.equal(plot.shocks[0],slow?plot.fans[0].right:plot.fans[0].left)
    assert.ok(plot.fans[0].rays.includes(plot.shocks[0]))
    assert.deepEqual(evaluateSelfSimilarCandidate(candidate,edgeSpeed),jump.to)
    assert.equal(candidatePhysicalProfiles(candidate).shockTraces.length,1)
  })
}

test('Figure 5 has a slow composite locus, the fast sonic boundary and a triple-shock locus',()=>{
  const {slow,fast,triple}=figure5Loci()
  assert.equal(slow.length,81)
  assert.equal(fast.length,81)
  assert.equal(triple.length,81)
  for(let i=1;i<81;i++){
    const v=i/80*sectorState(50)[1]
    const F=[1-v*v/4,v],D=slow[i],B=triple[i]
    const speeds=[directShockDiagnostic(F,D,p),directShockDiagnostic(F,B,p),directShockDiagnostic(D,B,p)]
    for(const report of speeds.slice(0,i===80?2:3)){
      assert.ok(report.rankineHugoniot)
      assert.ok(Math.abs(report.speed-speeds[0].speed)<1e-10)
    }
    const baseV=sectorState(50)[1]+i/80*(figure5ExtentV-sectorState(50)[1])
    assert.ok(sonicShockAdmissibility([1-baseV*baseV/4,baseV],fast[i],p,'fast','plus').passes)
  }
})
