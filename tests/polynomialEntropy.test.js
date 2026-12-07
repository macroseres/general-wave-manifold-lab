import test from 'node:test'
import assert from 'node:assert/strict'
import {certifyConvexOnBox,convexPolynomialEntropy,derivative,entropyFlux,entropyProduction,entropyProductionInterval,evaluate,polynomial,polynomialEntropyBasis} from '../src/math/entropy/polynomialEntropy.js'
import {polynomialText,problemStateBox,riemannProblemEntropy} from '../src/math/entropy/problemEntropy.js'
import {jacobian,oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {interval} from '../src/math/numerics/outwardInterval.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'

const zero={a20:0,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:0,b10:0,b01:0}
const burgers={...zero,a20:.5,b02:.5,b01:5}
const coupled=oldWavePreset({B1:8,B2:.2})

const compatible=(eta,q,p,U)=>{
  const J=jacobian(U,p),eu=evaluate(derivative(eta,0),U),ev=evaluate(derivative(eta,1),U)
  return Math.abs(evaluate(derivative(q,0),U)-(eu*J[0][0]+ev*J[1][0]))+
    Math.abs(evaluate(derivative(q,1),U)-(eu*J[0][1]+ev*J[1][1]))
}

test('every basis entropy has a flux q with Dq = Dη DF', () => {
  for(const p of [burgers,coupled]){
    const {basis}=polynomialEntropyBasis(p,{maxDegree:5})
    assert.ok(basis.length>0)
    for(const eta of basis){
      const q=entropyFlux(eta,p)
      for(const U of [[.3,-.7],[-1.2,.4],[2,1]])assert.ok(compatible(eta,q,p,U)<1e-9)
    }
  }
})

test('a decoupled Burgers system has a globally convex quadratic entropy', () => {
  const pair=convexPolynomialEntropy(burgers,[[-2,2],[-2,2]])
  assert.equal(pair.status,'convex-on-box')
  assert.equal(pair.degree,2)
  // u_L=1 -> u_R=0 at s=1/2 is the admissible Burgers shock: entropy is dissipated.
  const shock=entropyProduction(pair,[1,0],[0,0],.5)
  const expansion=entropyProduction(pair,[0,0],[1,0],.5)
  assert.ok(shock<0)
  assert.ok(expansion>0)
})

test('the generic quadratic flux has no quadratic entropy but local polynomial ones', () => {
  assert.equal(polynomialEntropyBasis(coupled,{maxDegree:2}).basis.length,0)
  assert.equal(convexPolynomialEntropy(coupled,[[-1.5,1.5],[-1.5,1.5]]).status==='convex-on-box',false)
  const local=convexPolynomialEntropy(coupled,[[.8,1.2],[.8,1.2]])
  assert.equal(local.status,'convex-on-box')
  assert.equal(certifyConvexOnBox(local.eta,local.box),true)
})

test('convexity is refused for a saddle', () => {
  assert.equal(certifyConvexOnBox(polynomial([[1,2,0],[-1,0,2]]),[[-1,1],[-1,1]]),false)
  assert.equal(certifyConvexOnBox(polynomial([[1,2,0],[1,0,2]]),[[-1,1],[-1,1]]),true)
})

test('interval entropy production encloses the point value', () => {
  const pair=convexPolynomialEntropy(burgers,[[-2,2],[-2,2]])
  const value=entropyProduction(pair,[1,.2],[0,.1],.5)
  const bound=entropyProductionInterval(pair,[interval(1),interval(.2)],[interval(0),interval(.1)],interval(.5))
  assert.ok(bound[0]<=value&&value<=bound[1])
})

test('the problem box contains data, middle states and fan samples', () => {
  const box=problemStateBox({left:[0,0],right:[1,1]},[{status:'sampled-candidate',segments:[
    {type:'rarefaction',from:[0,0],to:[2,-1],states:[[0,0],[1,-.5],[2,-1]]},{type:'shock',from:[2,-1],to:[1,1],speed:1}]}])
  assert.ok(box[0][0]<0&&box[0][1]>2&&box[1][0]<-1&&box[1][1]>1)
  assert.equal(riemannProblemEntropy({left:null,right:null},[],burgers).status,'missing-states')
})

test('polynomial text is readable', () => {
  assert.equal(polynomialText(polynomial([[.5,2,0],[.5,0,2]])),'0.5 u^2 + 0.5 v^2')
  assert.equal(polynomialText(polynomial([[-1,1,1],[2,3,0]])),'2 u^3 − u v')
})

test('the entropy model rejects an entropy-producing jump and needs a pair', () => {
  const pair=convexPolynomialEntropy(burgers,[[-2,2],[-2,2]])
  const wave=(from,to,speed)=>({index:0,type:'shock',family:'slow',sonicSide:null,from,to,speed,
    spectral:{kind:'spectral-interior',name:'one-shock',family:1},conservation:{status:'numerically-compatible'},
    admissibility:{lax:{status:'strict-endpoint-configuration'},liu:{status:'no-sampled-violation'}}})
  const chain=w=>({construction:{status:'numerical-candidate'},weakSolution:{status:'necessary-rh-checks-passed'},
    chainGeometry:{junctions:[]},waves:[w],validation:null})
  assert.equal(assessWaveChain(chain(wave([1,0],[0,0],.5)),'entropy',{entropy:pair}).status,'numerically-compatible')
  const expansion=assessWaveChain(chain(wave([0,0],[1,0],.5)),'entropy',{entropy:pair})
  assert.equal(expansion.status,'incompatible')
  assert.match(expansion.reasons[0],/entropia positiva/)
  assert.equal(assessWaveChain(chain(wave([1,0],[0,0],.5)),'entropy').status,'inconclusive')
})
