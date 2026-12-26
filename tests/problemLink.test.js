import test from 'node:test'
import assert from 'node:assert/strict'
import {createExperiment} from '../src/experiment/schema.js'
import {isSameProblem,LINKED_PROBLEM_TITLE,problemHash,readProblemHash} from '../src/experiment/problemLink.js'

const flux={a20:4.5,a11:0,a02:.5,a10:0,a01:1e-7,b20:0,b11:1,b02:-.1,b10:1,b01:1/3}
const states={left:[.17,-.89],right:[.52,.1+.2]}

test('a link keeps the problem to the last digit',()=>{
  const experiment=createExperiment({title:LINKED_PROBLEM_TITLE,flux,states,construction:{pattern:'SR'},
    stateWindow:{uMin:-1,uMax:1,vMin:-2.5,vMax:2}})
  const read=readProblemHash(new URL('https://example.org/'+problemHash(experiment)).hash)
  assert.deepEqual(read,experiment)
  assert.ok(isSameProblem(read,flux,states))
  assert.ok(!isSameProblem(read,{...flux,a20:4},states))
  assert.ok(!isSameProblem(read,flux,{left:states.left,right:null}))
})

test('states, chain and window are optional',()=>{
  const experiment=createExperiment({title:LINKED_PROBLEM_TITLE,flux,states:{left:states.left}})
  assert.deepEqual(readProblemHash(problemHash(experiment)),experiment)
  const searched=createExperiment({title:LINKED_PROBLEM_TITLE,flux,states,construction:{pattern:null}})
  assert.deepEqual(readProblemHash(problemHash(searched)),searched)
})

test('other addresses hold no problem, and a damaged link is an error',()=>{
  assert.equal(readProblemHash(''),null)
  assert.equal(readProblemHash('#biblioteca-NOTACAO.html'),null)
  assert.throws(()=>readProblemHash('#problem?flux=1,2,3'),/flux/)
  assert.throws(()=>readProblemHash('#problem?flux=1,2,3,4,5,6,7,8,9,x'),/flux/)
  assert.throws(()=>readProblemHash(problemHash({flux,states})+'&window=1,0,0,1'))
})
