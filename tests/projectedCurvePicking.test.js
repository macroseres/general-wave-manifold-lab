import test from 'node:test'
import assert from 'node:assert/strict'
import {closestPointOnProjectedCurve,curveDistance,projectedCurveHits,nextProjectedCurveHit} from '../src/math/state/projectedCurvePicking.js'
test('o marcador segue o segmento entre amostras afastadas',()=>{
  const curve={screenPoints:[[0,10],[100,10]],points:[{u:0,v:2},{u:10,v:2}]}
  assert.deepEqual(closestPointOnProjectedCurve([40,12],curve),{x:40,y:10,distance:2,state:[4,2]})
})
test('distância ao segmento, inclusive segmentos degenerados',()=>{
  assert.equal(curveDistance([5,3],[[0,0],[10,0]]),3)
  assert.equal(curveDistance([3,4],[[0,0],[0,0]]),5)
})
test('duas curvas coincidentes mantêm identidades distintas e são alternáveis',()=>{
  const curves=[{key:'pi-minus:A',screenPoints:[[0,0],[10,0]]},{key:'pi-plus:B',screenPoints:[[10,0],[0,0]]}]
  const hits=projectedCurveHits([5,0],curves)
  assert.equal(hits.length,2)
  const first=nextProjectedCurveHit(hits,null)
  const second=nextProjectedCurveHit(hits,first)
  assert.notEqual(first,second)
  assert.equal(nextProjectedCurveHit(hits,second),first)
})
test('não seleciona curvas afastadas',()=>{
  assert.deepEqual(projectedCurveHits([5,30],[{key:'a',screenPoints:[[0,0],[10,0]]}],11),[])
})
