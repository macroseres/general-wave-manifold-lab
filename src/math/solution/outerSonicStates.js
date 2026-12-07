import {hugoniotPoint} from '../viscous/transitionalShocks.js'
import {stateCharacteristicDirection} from '../rarefaction/stateIntegralCurves.js'
import {sonicShockAdmissibility} from './sonicShockAdmissibility.js'

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

/**
 * Sonic states of the outer composite waves: the shock touches the Riemann
 * datum and is sonic at its other end.
 *
 * - side 'left' (slow family): shock U_L -> V with sigma(U_L,V) = lambda_1(V);
 *   a slow fan then leaves V. In x/t order this is S1 R1.
 * - side 'right' (fast family): shock V -> U_R with sigma(V,U_R) = lambda_2(V);
 *   a fast fan arrives at V. In x/t order this is R2 S2.
 *
 * V lies on the exact Hugoniot locus of the datum, U = anchor + r(theta) d(theta)
 * (rational in theta for a quadratic flux), so the sonic condition is a scalar
 * equation in theta, solved by sign changes and bisection. The shock must pass
 * the weak Lax inequalities with equality at V. Numerical, not certified.
 */
export function outerSonicStates(anchor,p,side,{samples=1440,bisections=60,minimumJump=1e-5,tolerance=1e-7}={}){
  if(!valid(anchor)||!['left','right'].includes(side))return []
  const family=side==='left'?'slow':'fast',sonicSide=side==='left'?'plus':'minus'
  const sample=theta=>{
    const h=hugoniotPoint(anchor,theta,p)
    if(!h||!valid(h.right)||Math.abs(h.r)<minimumJump)return null
    const eigen=stateCharacteristicDirection(h.right,p,family)
    return eigen?{...h,g:h.speed-eigen.lambda,lambda:eigen.lambda}:null
  }
  const result=[]
  let previous=sample(0),previousTheta=0
  for(let k=1;k<=samples;k++){
    const theta=Math.PI*k/samples,current=sample(theta)
    if(previous&&current&&Math.sign(previous.g)!==Math.sign(current.g)&&
      // A pole of r(theta) also flips the sign; a continuous crossing keeps V close.
      distance(previous.right,current.right)<=.25*(1+Math.abs(previous.r)+Math.abs(current.r))){
      let a=previousTheta,b=theta,ga=previous.g,mid=null
      for(let j=0;j<bisections;j++){
        const m=(a+b)/2,q=sample(m)
        if(!q)break
        mid=q
        if(Math.sign(q.g)===Math.sign(ga)){a=m;ga=q.g}else b=m
      }
      if(mid&&Math.abs(mid.g)<=1e-8*(1+Math.abs(mid.speed))){
        const V=mid.right,from=side==='left'?anchor:V,to=side==='left'?V:anchor
        const evidence=sonicShockAdmissibility(from,to,p,family,sonicSide,{tolerance,rhTolerance:tolerance})
        if(evidence.passes&&!result.some(q=>distance(q.point,V)<minimumJump))
          result.push({point:[...V],speed:mid.speed,from:[...from],to:[...to],family,sonicSide,theta:mid.theta,
            relativeResidual:evidence.rhResidual,evidence,source:'exact-hugoniot-sonic-endpoint'})
      }
    }
    previous=current;previousTheta=theta
  }
  return result
}

/**
 * Exact Hugoniot arc of `from` running from `from` to `to` (which must lie on
 * H(from)), sampled through the rational parametrization. The arc is followed
 * from the direction of `to` towards r = 0 without crossing a pole, so it is
 * the connected branch that joins the two states. Returns null otherwise.
 */
export function exactHugoniotArc(from,to,p,{steps=4000,count=160}={}){
  if(!valid(from)||!valid(to))return null
  const theta0=Math.atan2(to[1]-from[1],to[0]-from[0])
  const start=hugoniotPoint(from,theta0,p)
  if(!start||distance(start.right,to)>1e-6*(1+Math.hypot(...to)))return null
  for(const sense of [1,-1]){
    const trail=[theta0]
    let previous=start.r,closed=false
    for(let k=1;k<=steps;k++){
      const theta=theta0+sense*Math.PI*k/steps,q=hugoniotPoint(from,theta,p)
      if(!q||Math.abs(q.r)>4*Math.abs(start.r))break
      if(q.r*previous<=0){closed=true;break}
      trail.push(theta);previous=q.r
    }
    if(!closed)continue
    const thetas=trail.reverse(),stride=Math.max(1,Math.floor(thetas.length/count))
    const points=[[...from],...thetas.filter((_,i)=>i%stride===0||i===thetas.length-1)
      .map(theta=>hugoniotPoint(from,theta,p)?.right).filter(valid)]
    points[points.length-1]=[...to]
    return points
  }
  return null
}
