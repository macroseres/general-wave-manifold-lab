import {characteristicLiftPolynomial} from '../../math/state/fibers.js'
import {fibreDenominatorPolynomial,fibreSingularDirections} from '../../math/state/fibreAnalysis.js'
import {add,mul,scale} from './forwardSonicIntersections.js'
import {rationalDiskBranches} from './rationalDiskBranches.js'
import {stateFibreGeometry} from './fibreGeometry.js'
import {hugoniotLaxGeometry} from './hugoniotLaxGeometry.js'
import {projectHugoniotLaxGeometryToState} from './hugoniotStateProjection.js'
import {zFromZc} from '../../math/charts/zChart.js'

const zcLimit = .995
const reciprocalOptions = {ZLimit: 1 / zFromZc(zcLimit)}

export function riemannHugoniotCurve(state, p, direction) {
  if (!state) return []
  // Join both charts at the finite chart boundary to avoid drawing two sampled polylines.
  const fibre = stateFibreGeometry(state, p, {zcLimit, reciprocalOptions})
  return projectHugoniotLaxGeometryToState(hugoniotLaxGeometry(fibre, state, p), p)[direction]
}

export function riemannHugoniotCurves(states, p) {
  return {
    left: riemannHugoniotCurve(states?.left, p, 'forward'),
    right: riemannHugoniotCurve(states?.right, p, 'backward'),
  }
}


/** State-space Hugoniot on the radial disk for either orientation of the jump. */
export function riemannHugoniotDisk(state,p){
  if(!state)return []
  const [u,v]=state
  const {a,b,c}=characteristicLiftPolynomial(state,p)
  const d=fibreDenominatorPolynomial(p).reverse()
  const jump=scale([c,b,a],-1)
  const [regular=[]]=d.some(Boolean)
    ?rationalDiskBranches([[add(scale(d,u),mul(jump,[0,1])),add(scale(d,v),jump),d]])
    :[]
  // The two ends of the z chart represent the same projective direction.
  // Join them only when their state limits are finite and coincide.
  const first=regular[0]?.[0],last=regular.at(-1)?.at(-1)
  if(regular.length>1&&first&&last&&!first.atInfinity&&!last.atInfinity&&
     Math.hypot(first.u-last.u,first.v-last.v)<1e-9){
    regular[0]=[...regular.pop(),...regular[0].slice(1)]
  }
  const {finite,infinity}=fibreSingularDirections(state,p)
  const exceptional=[...finite,...(infinity?[infinity]:[])].flatMap(q=>{
    if(q.type!=='singular-parameterization')return []
    const norm=q.kind==='infinity'?1:Math.hypot(q.z,1)
    const du=q.kind==='infinity'?1:q.z/norm,dv=q.kind==='infinity'?0:1/norm
    const points=Array.from({length:63},(_,i)=>{
      const t=Math.tan(Math.PI*((i+1)/64-.5))
      return {u:u+t*du,v:v+t*dv}
    })
    return [[{u:-du,v:-dv,atInfinity:true},...points,{u:du,v:dv,atInfinity:true}]]
  })
  return [...regular,...exceptional].map((points,index)=>({id:`disk-hugoniot-${index}`,clipId:0,points}))
}
