import test from 'node:test'
import assert from 'node:assert/strict'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {palmeirasSubcase,palmeirasSubcaseSlice} from '../src/math/flux/palmeirasSubcases.js'

test('every asymmetric preset lies in its labeled open subcase',()=>{
  for(const {B1,B2,label} of schaefferShearerExamples){
    assert.equal(palmeirasSubcase(B1,B2),label)
    assert.equal(palmeirasSubcase(B1,-B2),label)
    const [left,right]=palmeirasSubcaseSlice(B2).bands[label]
    assert.ok(left<B1&&B1<right,label)
  }
})

test('rendered bands agree with the inequalities across horizontal slices',()=>{
  for(const b2 of [.2,.5,1,Math.SQRT2,2,4,20]){
    const {bands}=palmeirasSubcaseSlice(b2)
    for(let i=-100;i<=100;i++){
      const b1=(i+.321)/5
      const labels=Object.keys(bands).filter(key=>bands[key][0]<b1&&b1<bands[key][1])
      assert.deepEqual(labels,[palmeirasSubcase(b1,b2)],`(${b1},${b2})`)
    }
  }
  for(const [b1,b2] of [[0,2],[-1,1],[1,2],[2,2],[-2,2],[-3,Math.SQRT2],[2,0]]){
    assert.equal(palmeirasSubcase(b1,b2),null)
  }
})
