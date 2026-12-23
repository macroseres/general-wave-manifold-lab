import {betheWendroffData} from '../../math/sonic/betheWendroff.js'
import {derivative,forwardSonicPolynomial,mul,sub} from '../state/forwardSonicIntersections.js'
import {liftRationalStates} from '../state/characteristicLift.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {cubicRealRoots} from '../../math/numerics/polynomialRoots.js'
import {zcFromZ,zFromZc} from '../../math/charts/zChart.js'

function valueAndSlope(coefficients,z){
  let value=0,slope=0
  for(let i=coefficients.length-1;i>=0;i--){
    slope=slope*z+value
    value=value*z+coefficients[i]
  }
  return [value,slope]
}

/** The states of the hysteresis on the side opposite to the inflection, as a
 * rational curve [U(z), V(z), D(z)]: U₊ along Hys⁻, which is also U₋ along Hys⁺. */
export function hysteresisRationalStates(p){
  const C=forwardSonicPolynomial([0,0],p,'plus')
  const [A,B]=[[1,0],[0,1]].map(U=>sub(forwardSonicPolynomial(U,p,'plus'),C))
  const wronskian=(f,g)=>sub(mul(f,derivative(g)),mul(g,derivative(f)))
  const D=wronskian(A,B)
  return D.some(Boolean)?[wronskian(B,C),wronskian(C,A),D]:null
}

/** Trace on 𝒞 of sat_back(Hys⁻), equal to that of sat_forw(Hys⁺). */
export function hysteresisCharacteristicCurves(p,window){
  return liftRationalStates(hysteresisRationalStates(p),p,window)
}

/** On a regular forward fibre, right hysteresis satisfies Phi+ = dPhi+/dz = 0.
 * The cleared sonic polynomial and its derivative are affine in the fixed state.
 * Left hysteresis is obtained by exchanging the endpoints (Y -> -Y).
 */
export function hysteresisPaths(p,{
  tauMin=-Infinity,tauMax=Infinity,YMin=-Infinity,YMax=Infinity,
  samples=1600,zcLimit=.999,includeBt=false,
}={}){
  const constant=forwardSonicPolynomial([0,0],p,'plus')
  const coefficient=U=>forwardSonicPolynomial(U,p,'plus').map((value,i)=>value-constant[i])
  const first=coefficient([1,0]),second=coefficient([0,1])
  const plus=[],minus=[]
  let right=[],left=[],previous=null
  const flush=()=>{
    if(right.length>1)plus.push(right)
    if(left.length>1)minus.push(left)
    right=[];left=[];previous=null
  }
  const sampleAt=zc=>{
    const z=zFromZc(zc)
    const [C,dC]=valueAndSlope(constant,z)
    const [A,dA]=valueAndSlope(first,z),[B,dB]=valueAndSlope(second,z)
    const determinant=A*dB-B*dA
    if(Math.abs(determinant)<=1e-11*Math.max(1,Math.abs(A*dB),Math.abs(B*dA)))return null
    const U=[(B*dC-C*dB)/determinant,(C*dA-A*dC)/determinant]
    const point=stateFiberPoint(U,z,p,'minus')
    return point.kind==='regular'&&[point.tau,point.Y].every(Number.isFinite)
      ?{...point,determinant}:null
  }

  // At a secondary bifurcation the fixed-state fibre formula divides by zero.
  // Insert the common finite limit when both sides converge. Leave poles split.
  const critical=cubicRealRoots(p.b20,p.b11-p.a20,p.b02-p.a11,-p.a02)
    .map(zcFromZ).filter(zc=>Math.abs(zc)<zcLimit)
  const removable=new Map()
  for(const zc of critical){
    const nearest=Math.min(zcLimit-Math.abs(zc),...critical.filter(x=>x!==zc).map(x=>Math.abs(x-zc)))
    const h=Math.min(1e-4,nearest/8)
    if(h<1e-8)continue
    const probes=[-h,-h/2,h/2,h].map(offset=>sampleAt(zc+offset))
    if(probes.some(point=>!point))continue
    const [a,b,c,d]=probes
    const average=key=>(4*(b[key]+c[key])-(a[key]+d[key]))/6
    const tau=average('tau'),Y=average('Y')
    const scale=Math.max(1,Math.abs(tau),Math.abs(Y))
    const gap=(q,r)=>Math.hypot(q.tau-r.tau,q.Y-r.Y)
    if(gap(b,c)<=.65*gap(a,d)+1e-8*scale&&
       Math.hypot((b.tau+c.tau)/2-tau,(b.Y+c.Y)/2-Y)<1e-6*scale){
      removable.set(zc,{tau,Y})
    }
  }
  // Sample toward the reciprocal chart boundary without making the interior
  // grid finer. Both signs use the same samples to preserve reflection.
  const tail=[]
  for(let distance=.001;distance>1-zcLimit;distance/=2){
    const edge=Math.min(1-distance/2,zcLimit)
    tail.push(-edge,edge)
    if(edge===zcLimit)break
  }
  const directions=[...new Set([...Array.from({length:samples+1},(_,i)=>-.999+1.998*i/samples),
    ...critical,...tail])].sort((a,b)=>a-b)
  let throughRemovable=false
  for(const zc of directions){
    const limit=removable.get(zc)
    const point=limit??sampleAt(zc)
    if(!point){
      flush()
      throughRemovable=false
      continue
    }
    if(limit)throughRemovable=true
    else{
      if(previous&&!throughRemovable&&(previous.determinant*point.determinant<0||
        previous.denominator*point.denominator<0))flush()
      previous=point
      throughRemovable=false
    }
    const {tau,Y}=point
    const inTau=tau>=tauMin&&tau<=tauMax
    if(inTau&&Y>=YMin&&Y<=YMax)right.push([tau,Y,zc])
    else {if(right.length>1)plus.push(right);right=[]}
    if(inTau&&-Y>=YMin&&-Y<=YMax)left.push([tau,-Y,zc])
    else {if(left.length>1)minus.push(left);left=[]}
  }
  flush()
  const paths={minus,plus}
  if(!includeBt)return paths

  const bt={}
  for(const [side,segments] of Object.entries(paths)){
    const sign=side==='plus'?1:-1
    const spectral=([tau,Y,zc])=>betheWendroffData(tau,Y,zc,p,side)
    const points=[]
    for(const segment of segments){
      let previous=null
      for(const point of segment){
        const trace=spectral(point).trace
        let root=Math.abs(trace)<1e-10?point:null
        if(!root&&previous&&trace*previous.trace<0){
          let lo=previous.zc,hi=point[2],flo=previous.trace
          for(let iteration=0;iteration<40;iteration++){
            const zc=(lo+hi)/2, sample=removable.get(zc)??sampleAt(zc)
            if(!sample)break
            const candidate=[sample.tau,sign*sample.Y,zc]
            const residual=spectral(candidate).trace
            if(!Number.isFinite(residual))break
            if(Math.abs(residual)<1e-10){root=candidate;break}
            if(residual*flo<0)hi=zc
            else{lo=zc;flo=residual}
          }
        }
        if(root){
          const [tau,Y,zc]=root
          if(tau>=tauMin&&tau<=tauMax&&Y>=YMin&&Y<=YMax&&
             Math.abs(spectral(root).det)<1e-8&&!points.some(q=>Math.abs(q.zc-zc)<1e-8)){
            points.push({tau,Y,zc})
          }
        }
        previous={zc:point[2],trace}
      }
    }
    bt[side]=points
  }
  const secondaryCandidates=[...removable].sort(([a],[b])=>a-b)
    .filter(([zc])=>Object.values(paths).some(segments=>segments.some(segment=>segment.some(point=>point[2]===zc))))
    .map(([zc,point])=>({...point,zc}))
  return {...paths,bt,secondaryCandidates}
}
