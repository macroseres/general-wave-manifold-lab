import test from 'node:test'
import assert from 'node:assert/strict'
import {equilibriumType,profileField,viscousProfile} from '../src/math/viscous/viscousProfile.js'
import {viscousProfileCriterion} from '../src/math/solution/admissibilityModel.js'
import {assessWaveChain} from '../src/math/solution/waveChainAssessment.js'
import {flux} from '../src/math/flux/quadraticFlux.js'

const zero={a20:0,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:0,b10:0,b01:0}
const burgers={...zero,a20:.5,b02:.5,b01:5}
const rhSpeed=(a,b,p)=>{const Fa=flux(a,p),Fb=flux(b,p),d=[b[0]-a[0],b[1]-a[1]];return ((Fb[0]-Fa[0])*d[0]+(Fb[1]-Fa[1])*d[1])/(d[0]**2+d[1]**2)}

test('equilibria are classified by the signs of λ_i − σ', () => {
  const {derivative}=profileField([1,0],.5,burgers)
  assert.equal(equilibriumType(derivative([1,0]),1e-12).type,'repeller')
  assert.equal(equilibriumType(derivative([0,0]),1e-12).type,'saddle')
})

test('compressive Burgers shocks have profiles, expansive jumps do not', () => {
  const slow=viscousProfile([1,0],[0,0],.5,burgers)
  assert.deepEqual([slow.status,slow.kind],['connected','lax-1'])
  assert.ok(slow.path.length>2)
  const fast=viscousProfile([0,1],[0,0],5.5,burgers)
  assert.deepEqual([fast.status,fast.kind],['connected','lax-2'])
  const expansion=viscousProfile([0,0],[1,0],.5,burgers)
  assert.deepEqual([expansion.status,expansion.reason],['no-profile','endpoint-types'])
})

test('a jump that violates Rankine–Hugoniot is not an equilibrium pair', () => {
  assert.equal(viscousProfile([1,0],[0,0],.7,burgers).status,'not-an-equilibrium')
})

test('a saddle-saddle jump of a decoupled system has no profile', () => {
  // u and v jump together with one speed: u is a 1-shock, v is expansive.
  const from=[1,-4.5],to=[0,-4.0]
  const speed=rhSpeed(from,to,{...burgers,b01:0,b02:0,b10:0})
  const p={...zero,a20:.5,b01:speed}
  const result=viscousProfile(from,to,speed,p)
  assert.notEqual(result.status,'connected')
})

test('the profile criterion feeds the viscous-profile model', () => {
  const wave={index:0,type:'shock',family:'slow',from:[1,0],to:[0,0],speed:.5,
    spectral:{kind:'spectral-interior',name:'one-shock',family:1},conservation:{status:'numerically-compatible'},
    admissibility:{lax:{status:'strict-endpoint-configuration'},liu:{status:'no-sampled-violation'}}}
  assert.equal(viscousProfileCriterion(wave,{p:burgers}).status,'satisfied')
  assert.equal(viscousProfileCriterion(wave,null).reason,'not-evaluated')
  const chain=w=>({construction:{status:'numerical-candidate'},weakSolution:{status:'necessary-rh-checks-passed'},
    chainGeometry:{junctions:[]},waves:[w],validation:null})
  assert.equal(assessWaveChain(chain(wave),'viscous-profile',{p:burgers}).status,'numerically-compatible')
  const expansion=assessWaveChain(chain({...wave,from:[0,0],to:[1,0]}),'viscous-profile',{p:burgers})
  assert.equal(expansion.status,'incompatible')
  assert.match(expansion.reasons[0],/não admitem perfil viscoso/)
})

test('a sonic jump is decided by its non-degenerate neighbours on the Hugoniot branch', () => {
  // Case I-A: the sonic shock of a slow composite next to a transitional shock.
  const p={...zero,a20:-.25,a02:.5,b11:1,b02:-.25,b10:1}
  const from=[-0.491427,-0.0771003]
  const [[a,b],[c,d]]=[[2*p.a20*from[0]+p.a11*from[1],p.a11*from[0]+2*p.a02*from[1]+p.a01],
    [2*p.b20*from[0]+p.b11*from[1]+p.b10,p.b11*from[0]+2*p.b02*from[1]+p.b01]]
  const speed=(a+d)/2-Math.sqrt(((a-d)/2)**2+b*c)
  const {field,derivative}=profileField(from,speed,p)
  let to=[2.4444,-0.969783]
  for(let k=0;k<30;k++){
    const g=field(to),M=derivative(to),det=M[0][0]*M[1][1]-M[0][1]*M[1][0]
    to=[to[0]-(M[1][1]*g[0]-M[0][1]*g[1])/det,to[1]-(M[0][0]*g[1]-M[1][0]*g[0])/det]
  }
  const result=viscousProfile(from,to,speed,p)
  assert.equal(result.kind,'sonic')
  assert.equal(result.status,'no-connection')
  assert.equal(result.neighbours.length,2)
  assert.ok(result.neighbours.every(q=>q.status==='no-connection'&&q.relativeMiss>5e-3))
})
