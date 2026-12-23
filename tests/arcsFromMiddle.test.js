import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {computePhysicalReference} from '../src/math/solution/physicalReference.js'
import {nativeRiemannConstruction} from '../src/geometry/state/nativeRiemannConstruction.js'
import {waveChainOverview3D} from '../src/geometry/state/waveChainOverview3D.js'
import {riemannProblems} from './helpers/riemannConsistency.js'

const flux=id=>[...symmetricSchaefferShearerExamples,...schaefferShearerExamples].find(q=>q.id===id).coefficients
const middle=kind=>/^middle/.test(kind)

test('a shock that only the Hugoniot curve of U_M reaches is found, once',()=>{
  for(const [p,left,right,pattern] of [
    // The branch of U_R is separated by a pole.
    [flux('iia-symmetric'),[-.5764926132170914,.8886496603436065],[-1.4651586050005436,-.9206742441377949],'SS'],
    // The same branch, beyond where the wave of U_R stops.
    [flux('ib'),[1.1877762399091276,.9552641527053267],[-.875385481573355,-.6037888033798844],'SS'],
    [{...defaultCoefficients,b20:4},[.7079594816118289,.6750074500101655],[-1.1497876791515331,-1.481523499815503],'SR'],
    // A composite: the shock ends on a state of the fan of U_R.
    [flux('iia'),[.34655631140179777,-1.4280742699876774],[1.3557443171067836,.9947376137109183],'RK'],
  ]){
    const {problems,hits}=riemannProblems({left,right},p),solutions=hits.filter(hit=>hit.ordered)
    assert.deepEqual(problems,[])
    assert.deepEqual(solutions.map(hit=>hit.pattern),[pattern])
    const [{slowKind,fastKind,slowStretch,fastStretch}]=solutions
    assert.ok(middle(slowKind)||middle(fastKind))
    assert.equal(Boolean(slowStretch),middle(slowKind));assert.equal(Boolean(fastStretch),middle(fastKind))
  }
})

test('solutions that the state plane misses agree with the numerical solution',()=>{
  for(const [id,left,right] of [['ia-symmetric',[-1.0781435782919375,-.3591203525937723],[.2642339564693319,.9801063800603647]],
    ['iia-symmetric',[.34655631140179777,-1.4280742699876774],[1.3557443171067836,.9947376137109183]]]){
    const p=flux(id),[hit,...others]=nativeRiemannConstruction({left,right},p).hits
    assert.ok(hit.ordered&&hit.refined&&(middle(hit.slowKind)||middle(hit.fastKind)))
    assert.equal(others.length,0)
    const {pattern,states}=computePhysicalReference({kind:'rusanov',left,right,p})
    assert.equal(pattern,hit.pattern)
    assert.ok(Math.hypot(...states[1].map((v,i)=>v-hit.middle[i]))<.01)
  }
})

test('the chain overview accepts a missing connection and one through z=∞',()=>{
  const ends=[{tau:0,Y:0,zc:.1},[0,1,.5],[0,2,-.5],{tau:1,Y:0,zc:.2}]
  const open=waveChainOverview3D({connection:[],ends})
  assert.deepEqual([open.slow,open.middle,open.fast],[false,false,false])
  const slow=[[{tau:0,Y:0,zc:.1},{tau:0,Y:.5,zc:-.999}],[{tau:0,Y:.5,zc:.999},{tau:0,Y:1,zc:.5}]]
  assert.equal(waveChainOverview3D({slow,connection:[],ends}).slow,true)
})
