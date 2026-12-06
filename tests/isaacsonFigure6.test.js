import assert from 'node:assert/strict'
import test from 'node:test'
import {figure6WaveCurves} from '../src/experiment/isaacsonFigure6.js'
import {figure3a} from '../src/experiment/isaacsonFigure3a.js'
import {directShockDiagnostic} from '../src/math/solution/directShockDiagnostic.js'
import {sonicShockAdmissibility} from '../src/math/solution/sonicShockAdmissibility.js'
import {stateCharacteristicDirection} from '../src/math/rarefaction/stateIntegralCurves.js'
import {quadraticSonicPartners} from '../src/math/solution/sonicPartners.js'

const p=figure3a.coefficients
const segment=(data,family,kind)=>data.segments.find(s=>s.family===family&&s.kind===kind)

test('Figure 6(a) joins the slow composite locus to the isolated slow shock at D_L',()=>{
  const data=figure6WaveCurves('a')
  assert.ok(data.eigenvalue>0)
  const slowComposite=segment(data,'slow','composite')
  assert.deepEqual(slowComposite.points[0],segment(data,'slow','rarefaction').points.at(-1))
  const D=slowComposite.points.at(-1)
  assert.deepEqual(D,quadraticSonicPartners(data.left,p,'slow','left')[0].point)
  assert.ok(data.segments.some(s=>s.family==='slow'&&s.kind==='shock'&&s.points.at(-1)===D))
  assert.equal(segment(data,'fast','composite'),undefined)
})

test('Figure 6(b) joins the fast shock and the post-shock rarefaction at C',()=>{
  const data=figure6WaveCurves('b')
  assert.ok(data.eigenvalue<0)
  const shock=segment(data,'fast','shock')
  const composite=segment(data,'fast','composite')
  assert.deepEqual(shock.points.at(-1),data.fastJunction)
  assert.ok(Math.hypot(...composite.points[0].map((v,i)=>v-data.fastJunction[i]))<1e-12)
  assert.ok(sonicShockAdmissibility(data.left,data.fastJunction,p,'fast','plus').passes)
  const lambda=stateCharacteristicDirection(data.fastJunction,p,'fast').lambda
  assert.ok(Math.abs(lambda-directShockDiagnostic(data.left,data.fastJunction,p).speed)<1e-12)
  assert.ok(Math.abs(stateCharacteristicDirection(data.slowCompositeStart,p,'slow').lambda)<1e-12)
})

for(const figure of ['a','b']){
  test(`Figure 6(${figure}) uses Rankine–Hugoniot on both shock families and increasing fan speeds`,()=>{
    const data=figure6WaveCurves(figure)
    for(const s of data.segments){
      if(s.kind==='shock'){
        for(const end of s.points) {
          const diagnostic=directShockDiagnostic(data.left,end,p)
          assert.ok(diagnostic.rankineHugoniot||diagnostic.kind==='coincident')
        }
      }else if(s.kind==='rarefaction'||s.role==='fast-endpoints'){
        const speeds=s.points.map(point=>stateCharacteristicDirection(point,p,s.family).lambda)
        assert.ok(speeds.every((speed,index)=>index===0||speed>speeds[index-1]))
      }
    }
  })
}
