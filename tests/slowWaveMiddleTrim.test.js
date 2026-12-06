import test from 'node:test'
import assert from 'node:assert/strict'
import {trimSlowWaveCurvesAtMiddle} from '../src/geometry/state/reflectedFastWave.js'

test('intermediate junction cuts only the matching slow continuation and retains the exact endpoint',()=>{
  const point=x=>({tau:x,Y:x/2,zc:x/10})
  const rare={family:'slow',points:[point(0),point(1)]}
  const composite={family:'slow',kind:'composite',points:[point(1),point(2),point(3)],doubleSonicPoints:[point(3)]}
  const nonlocal={family:'slow',kind:'nonlocal',points:[point(3),point(4)]}
  const fast={family:'fast',points:[point(5),point(6)]}
  const curves=[rare,composite,nonlocal,fast],arcs=curves.map(q=>q.points)
  const trimmed=trimSlowWaveCurvesAtMiddle(curves,arcs,{slowIndex:1,slowSampleIndex:1.25,slowPosition:[2.25,1.125,.225]})
  assert.equal(trimmed[0],rare)
  assert.deepEqual(trimmed[1].points,[point(1),point(2),{tau:2.25,Y:1.125,zc:.225}])
  assert.deepEqual(trimmed[1].doubleSonicPoints,[])
  assert.equal(trimmed[2],fast)
  assert.equal(composite.points.length,3)
  assert.equal(trimSlowWaveCurvesAtMiddle(curves,arcs,null),curves)
  assert.equal(trimSlowWaveCurvesAtMiddle(curves,arcs,{slowIndex:9,slowSampleIndex:1,slowPosition:[1,2,3]}),curves)
})
