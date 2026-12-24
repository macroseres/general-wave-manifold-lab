import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoefficients as p,jacobian} from '../src/math/flux/quadraticFlux.js'
import {isParabolic,isStrictlyStable} from '../src/math/viscous/viscosityMatrix.js'
import {shockPortrait} from '../src/math/viscous/shockPortrait.js'
import {profileCurve} from '../src/math/viscous/profileCurve.js'
import {hugoniotPoint} from '../src/math/viscous/transitionalShocks.js'

test('B is accepted when its eigenvalues have positive real part',()=>{
  for(const B of [[[1,0],[0,1]],[[1,3],[-3,1]],[[1,.9],[.9,1]]])assert.ok(isParabolic(B))
  for(const B of [[[1,0],[0,-1]],[[-1,0],[0,-1]],[[1,1],[1,1]],[[0,0],[0,0]],[[1,NaN],[0,1]]])assert.ok(!isParabolic(B))
})

/** Smallest decay rate of the modes kB + iA over sampled wave numbers k. */
function slowestDecay(A,B){
  let least=Infinity
  for(let e=-3;e<=3;e+=.05){
    const k=10**e,trace=[k*(B[0][0]+B[1][1]),A[0][0]+A[1][1]]
    const product=([a,b],[c,d])=>[a*c-b*d,a*d+b*c]
    const entry=(i,j)=>[k*B[i][j],A[i][j]]
    const main=product(entry(0,0),entry(1,1)),cross=product(entry(0,1),entry(1,0)),square=product(trace,trace)
    const root=[square[0]-4*(main[0]-cross[0]),square[1]-4*(main[1]-cross[1])]
    least=Math.min(least,(trace[0]-Math.sqrt((Math.hypot(...root)+root[0])/2))/2)
  }
  return least
}

test('strict stability agrees with the decay of every mode',()=>{
  let seed=3
  const random=()=>(seed=seed*16807%2147483647)/2147483647,seen=new Set()
  for(let i=0;i<400;i++){
    const B=[[3*random(),4*random()-2],[4*random()-2,3*random()]],U=[3*random()-1.5,3*random()-1.5]
    if(!isParabolic(B)||B[0][0]*B[1][1]-B[0][1]*B[1][0]<.01)continue
    const decay=slowestDecay(jacobian(U,p),B)
    if(Math.abs(decay)<1e-6)continue
    assert.equal(isStrictlyStable(U,p,B),decay>0)
    seen.add(decay>0)
  }
  assert.equal(seen.size,2)
})

const from=[.17,-.89],q=hugoniotPoint(from,Math.atan2(.307999+.89,.351527-.17),p)

test('a shock may lose its viscous profile when B changes, with the same equilibria',()=>{
  const identity=shockPortrait(from,q.right,q.speed,p),other=shockPortrait(from,q.right,q.speed,p,[[1,0],[0,.1]])
  assert.equal(identity.status,'connected')
  assert.equal(identity.identityStatus,'connected')
  assert.equal(other.status,'no-connection')
  assert.equal(other.identityStatus,'connected')
  assert.deepEqual(other.unstable,[])
  assert.deepEqual(other.equilibria.map(e=>e.state),identity.equilibria.map(e=>e.state))
  assert.equal(shockPortrait(from,q.right,q.speed,p,[[1,0],[0,-1]]),null)
})

test('a small viscosity does not magnify the rounding of the end states',()=>{
  const right=q.right.map(x=>x+2e-8)
  assert.equal(shockPortrait(from,right,q.speed,p).status,'connected')
  assert.ok(['connected','no-connection'].includes(shockPortrait(from,right,q.speed,p,[[.01,0],[0,1]]).status))
})

test('B = c I only stretches the profile by c',()=>{
  const length=B=>{const {orbit,field}=shockPortrait(from,q.right,q.speed,p,B),{samples}=profileCurve(orbit,field);return samples.at(-1).zeta-samples[0].zeta}
  const ratio=length([[2,0],[0,2]])/length([[1,0],[0,1]])
  assert.ok(Math.abs(ratio-2)<.02,`${ratio}`)
})
