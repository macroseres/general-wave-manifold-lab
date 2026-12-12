import {fiber,zcFromZ} from '../../math/charts/zChart.js'
import {waveState} from '../../math/manifold/waveState.js'
import {characteristicLifts} from '../../math/state/fibers.js'
import {liftHugoniotSample} from '../../math/state/hugoniotWaveLift.js'
import {similarityStateAtXi} from './similarityCursor.js'

// The direction (1,0), z=∞, is read in the z chart at a large z: there the
// fibre and the speed are within rounding of their limits, and zc≈1 is the
// edge of the scene where that direction is drawn.
const INFINITE_LIFT_Z=1e9

/** Wave-manifold points (U,U,λ) over a state U, one per characteristic lift
 * (a lift at z=∞, eigenvector (1,0), is read at z=INFINITE_LIFT_Z). */
export function characteristicWavePoints(U,p){
  if(!Array.isArray(U)||U.length!==2||!U.every(Number.isFinite))return []
  return characteristicLifts(U,p).map(lift=>lift.kind==='finite'?lift.z:INFINITE_LIFT_Z).flatMap(z=>{
    const f=fiber(z,0,p)
    if(f.kind!=='regular')return []
    const tau=((U[0]-f.base[0])*f.tangent[0]+(U[1]-f.base[1])*f.tangent[1])/f.D
    const state=waveState(tau,0,z,p)
    return state.kind==='regular'&&Number.isFinite(state.s)?[{tau,Y:0,z,zc:zcFromZ(z),s:state.s}]:[]
  })
}

/**
 * Point of the wave manifold seen at ξ=x/t (Plohr, §6): every point of W
 * carries a speed σ, and along the selected chain σ=ξ.
 *  - shock or contact (cursor snapped to it): (U₋,U₊,σ) from the Hugoniot lift;
 *  - rarefaction fan: the characteristic point (U,U,λ(U)) with λ(U)=ξ;
 *  - constant state: no wave point has σ=ξ; report the characteristic point
 *    over U whose λ is nearest to ξ, marked `kind:'constant'`.
 * `fanTolerance` is the largest |λ(U)−ξ| still read as inside a fan.
 */
export function similarityWavePointAtXi(candidate,xi,p,{toleranceXi=0,fanTolerance=1e-3}={}){
  const at=similarityStateAtXi(candidate,xi,toleranceXi)
  if(!at)return null
  if(at.jump){
    const lift=liftHugoniotSample(at.left,at.right,p)
    const point=['regular','not-certified'].includes(lift.kind)?{tau:lift.tau,Y:lift.Y,zc:lift.zc}:null
    return {kind:'jump',xi:at.xi,sigma:point?lift.s:at.xi,left:at.left,right:at.right,point,
      certified:lift.kind==='regular',reason:point?undefined:lift.kind}
  }
  const candidates=characteristicWavePoints(at.state,p)
  if(!candidates.length)return {kind:'constant',xi,state:at.state,point:null,sigma:null,reason:'no-characteristic-lift'}
  const nearest=candidates.reduce((best,q)=>Math.abs(q.s-xi)<Math.abs(best.s-xi)?q:best)
  const inFan=Math.abs(nearest.s-xi)<=fanTolerance*Math.max(1,Math.abs(xi))
  return {kind:inFan?'rarefaction':'constant',xi,state:at.state,sigma:nearest.s,
    point:{tau:nearest.tau,Y:0,zc:nearest.zc},certified:true}
}
