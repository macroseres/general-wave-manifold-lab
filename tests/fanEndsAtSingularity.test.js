import test from 'node:test'
import assert from 'node:assert/strict'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {rarefactionSingularities} from '../src/math/rarefaction/singularities.js'
import {seededRarefactionCurves} from '../src/geometry/state/seededRarefactionCurves.js'
import {slowWaveProblems} from './helpers/waveConsistency.js'

// In these fluxes a node of the rarefaction field lies on the coincidence and
// attracts the slow fans of an open set of states. Roundoff used to decide how
// each one ended, and some got a composite made of shocks to elliptic states.
for(const [id,states] of [
  ['iiib',[[1.007037041013612,-.7284516842236983],[.88,-.682],[.936,-.745],[.901,-.736],[1.036,-.763]]],
  ['iiia',[[-1.18,1.417],[-.981,1.248],[-1.109,1.338],[-1.061,1.422],[-1.023,1.377],[-.735697222052001,1.1367889720186541]]],
])test(`${id}: a slow fan attracted by a singularity ends on it`,()=>{
  const p=schaefferShearerExamples.find(q=>q.id===id).coefficients,nodes=rarefactionSingularities(p,-Infinity,Infinity).filter(q=>q.det>0)
  for(const U of states){
    const curves=seededRarefactionCurves({left:U},p,-1.5,1.5).filter(q=>q.family==='slow'),fan=curves.find(q=>!q.kind),end=fan.points.at(-1)
    assert.equal(fan.status,'characteristic-boundary')
    assert.ok(nodes.some(q=>q.tau===end.tau&&q.zc===end.zc))
    assert.deepEqual(fan.coincidence,end)
    assert.ok(fan.speeds.every((s,i)=>!i||s>fan.speeds[i-1]))
    assert.ok(!curves.some(q=>['composite','nonlocal'].includes(q.kind)))
    assert.deepEqual(slowWaveProblems(U,p),[])
  }
})
