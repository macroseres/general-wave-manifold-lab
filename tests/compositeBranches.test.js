import test from "node:test"
import assert from "node:assert/strict"
import { decomposeCompositeBranches } from "../src/math/state/compositeTrace.js"

test("matches reciprocal-chart roots through projective coordinates",()=>{
  const trace=[
    {intersections:[{reciprocal:true,Z:0.1,Upsilon:2}]},
    {intersections:[{reciprocal:true,Z:0.05,Upsilon:4}]},
    {intersections:[{reciprocal:true,Z:0,Upsilon:5}]},
  ]
  const branches=decomposeCompositeBranches(trace,{maxMatchDistance:1})
  assert.equal(branches.length,1)
  assert.equal(branches[0].points.length,3)
})
