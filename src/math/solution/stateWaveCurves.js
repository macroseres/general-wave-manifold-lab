import {hugoniotPoint} from '../viscous/transitionalShocks.js'
import {stateCharacteristicDirection,traceStateRarefaction} from '../rarefaction/stateIntegralCurves.js'
import {monotoneRarefactionSegment,extendedToExtremum} from '../rarefaction/monotoneBranches.js'
import {quadraticSonicPartners} from './sonicPartners.js'

/**
 * Wave curves in the state plane, built only from 2D primitives (no manifold data):
 *
 * - side 'left':  forward slow wave curve W_s(U_L), states U reachable from U_L
 *   by a slow wave group;
 * - side 'right': backward fast wave curve W_f^back(U_R), states U from which
 *   U_R is reachable by a fast wave group.
 *
 * Each branch is typed by the last wave of the group it parametrizes, following
 * Plohr's graphical conventions: 'rarefaction' (solid), 'shock' (dashed) and
 * 'composite' (dash-dot). The construction is Liu's, one level deep:
 *
 * 1. rarefaction branch from the datum while λ is monotone, up to the inflection;
 * 2. composite branch: sonic partners of the fan states, from the inflection back
 *    to the datum (rarefaction followed by a shock with σ = λ at the fan end);
 * 3. nonlocal shock branch: the Hugoniot locus of the datum beyond the composite;
 * 4. local shock branch: the Hugoniot locus of the datum on the other side;
 * 5. after a shock branch turns sonic (σ = λ at the far state), the rarefaction
 *    leaving that state (a shock followed by a fan), up to its inflection.
 *
 * Along shock branches the Lax inequalities of the family and the monotonicity of
 * σ (Liu's condition along the branch) are checked on samples. Numerical evidence,
 * not a certification; every branch records why it stopped.
 */

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const KIND_TYPE={rarefaction:'rarefaction','local-shock':'shock',composite:'composite',
  'nonlocal-shock':'shock','shock-rarefaction':'rarefaction'}

const defaults={step:.03,maxPoints:3000,speedTolerance:1e-9,matchTolerance:.35}

function inBounds(U,bounds){
  return valid(U)&&U[0]>=bounds.uMin&&U[0]<=bounds.uMax&&U[1]>=bounds.vMin&&U[1]<=bounds.vMax
}

function defaultBounds(anchor){
  const r=6*(1+Math.hypot(...anchor))
  return {uMin:anchor[0]-r,uMax:anchor[0]+r,vMin:anchor[1]-r,vMax:anchor[1]+r}
}

/** Margin around the drawing window, so branches leave it instead of ending inside. */
function expandedBounds(bounds){
  const du=(bounds.uMax-bounds.uMin)*.25,dv=(bounds.vMax-bounds.vMin)*.25
  return {uMin:bounds.uMin-du,uMax:bounds.uMax+du,vMin:bounds.vMin-dv,vMax:bounds.vMax+dv}
}

/** Monotone fan from U in the direction where the oriented speed d·λ increases. */
function monotoneFan(U,p,family,side,bounds,options){
  const length=Math.max(bounds.uMax-bounds.uMin,bounds.vMax-bounds.vMin)*2
  let best=null
  for(const sign of [1,-1]){
    const traced=traceStateRarefaction(U,p,family,sign,{step:options.step,maxLength:length,maxSteps:options.maxPoints})
    const inside=[]
    for(const q of traced.points){if(!inBounds(q,bounds))break;inside.push(q)}
    const branch=monotoneRarefactionSegment({side,family,points:inside,parameters:traced.parameters?.slice(0,inside.length)},p)
    if(branch.points.length<2)continue
    const extended=extendedToExtremum(branch)
    if(!best||extended.points.length>best.points.length)
      best={...extended,inflection:branch.extremum?.point??null,
        stop:branch.status==='speed-order-reversal'?'inflection':inside.length<traced.points.length?'window':traced.stop}
  }
  return best
}

/** Shock data of the anchor's Hugoniot locus at angle θ (exact for a quadratic flux). */
function shockAt(anchor,theta,p,family){
  const h=hugoniotPoint(anchor,theta,p)
  if(!h||!valid(h.right))return null
  const V=h.right,own=stateCharacteristicDirection(V,p,family)
  const other=stateCharacteristicDirection(V,p,family==='slow'?'fast':'slow')
  if(!own||!other)return {theta,point:V,speed:h.speed,r:h.r,hyperbolic:false}
  return {theta,point:V,speed:h.speed,r:h.r,lambda:own.lambda,otherLambda:other.lambda,hyperbolic:true}
}

/**
 * Follow the anchor's Hugoniot locus from angle θ0 in the sense `sense`, while the
 * shock (anchor → V for the left side, V → anchor for the right side) satisfies the
 * family's Lax inequalities and σ moves monotonically away from λ(anchor).
 * The oriented speed d·σ (d = +1 left, −1 right) must not increase along the branch.
 */
function followShockBranch(anchor,theta0,sense,p,family,side,bounds,options,{start=null,monotoneOnly=false}={}){
  const d=side==='left'?1:-1
  const thetas=[start?start.theta:theta0]
  const anchorLambda=stateCharacteristicDirection(anchor,p,family)?.lambda
  const points=start?[start.point]:[[...anchor]],speeds=start?[start.speed]:[anchorLambda]
  let theta=theta0,dTheta=1e-3,previous=start,stop='max-points'
  const lax=q=>q.hyperbolic&&d*(q.speed-q.lambda)>=-options.speedTolerance&&
    (side==='left'?q.speed<q.otherLambda:q.speed>q.otherLambda)
  for(let k=0;points.length<options.maxPoints;k++){
    let next=null
    // Adaptive angle: keep the spatial step near options.step.
    for(let tries=0;tries<30;tries++){
      const q=shockAt(anchor,theta+sense*dTheta,p,family)
      if(!q){dTheta/=2;continue}
      const jump=distance(q.point,points.at(-1))
      if(jump>options.step*1.5&&dTheta>1e-9){dTheta/=2;continue}
      next=q
      if(jump<options.step*.5)dTheta=Math.min(dTheta*1.6,.05)
      break
    }
    if(!next){stop='hugoniot-gap';break}
    // A pole of r(θ) sends V to infinity and back with the opposite sign of r.
    if(previous&&Math.sign(next.r)!==Math.sign(previous.r)){stop='pole';break}
    if(!inBounds(next.point,bounds)){stop='window';points.push(next.point);speeds.push(next.speed);break}
    if(monotoneOnly){
      // Only the monotonicity of σ is imposed, as on the manifold fibre S_s[P_s].
      if(d*(next.speed-speeds.at(-1))>=0){
        const sonic=speedExtremum(anchor,thetas.at(-2)??thetas.at(-1),next.theta,p,family,d)
        if(sonic&&points.length>1&&distance(sonic.point,points.at(-1))>0){points.push(sonic.point);speeds.push(sonic.speed)}
        return {points,speeds,stop:'sonic',sonic:sonic??previous}
      }
      points.push(next.point);speeds.push(next.speed);thetas.push(next.theta)
      previous=next;theta=next.theta
      continue
    }
    if(!next.hyperbolic){stop='hyperbolicity';break}
    if(d*(next.speed-speeds.at(-1))>options.speedTolerance*(1+Math.abs(next.speed))){stop='liu';break}
    if(!lax(next)){
      // Passed the sonic state σ = λ(V): locate it by bisection on the angle.
      if(d*(next.speed-next.lambda)<0&&previous){
        let a=previous.theta,b=next.theta,sonic=previous
        for(let j=0;j<60;j++){
          const m=(a+b)/2,q=shockAt(anchor,m,p,family)
          if(!q?.hyperbolic)break
          if(d*(q.speed-q.lambda)>=0){a=m;sonic=q}else b=m
        }
        points.push(sonic.point);speeds.push(sonic.speed)
        return {points,speeds,stop:'sonic',sonic}
      }
      stop='lax';break
    }
    points.push(next.point);speeds.push(next.speed);thetas.push(next.theta)
    previous=next;theta=next.theta
    if(d*(anchorLambda-next.speed)<-options.speedTolerance){stop='lax';break}
  }
  return {points,speeds,stop}
}

/** Minimum of d·σ on the Hugoniot angles [a,b] by golden section: the sonic state,
 * where σ = λ at the far state (Bethe–Wendroff). */
function speedExtremum(anchor,a,b,p,family,d){
  const g=(Math.sqrt(5)-1)/2,value=t=>{const q=shockAt(anchor,t,p,family);return q?d*q.speed:Infinity}
  let x1=b-g*(b-a),x2=a+g*(b-a),f1=value(x1),f2=value(x2)
  for(let i=0;i<80&&Math.abs(b-a)>1e-14;i++){
    if(f1<f2){b=x2;x2=x1;f2=f1;x1=b-g*(b-a);f1=value(x1)}
    else{a=x1;x1=x2;f1=f2;x2=a+g*(b-a);f2=value(x2)}
  }
  return shockAt(anchor,(a+b)/2,p,family)
}

function characteristicAngle(anchor,p,family){
  const e=stateCharacteristicDirection(anchor,p,family)
  return e?Math.atan2(e.direction[1],e.direction[0]):null
}

/** Local shock branch: the half of H(anchor) through the anchor where σ moves away from λ. */
function localShockBranch(anchor,p,family,side,bounds,options,{monotoneOnly=false}={}){
  const theta0=characteristicAngle(anchor,p,family)
  if(theta0===null)return null
  const d=side==='left'?1:-1,anchorLambda=stateCharacteristicDirection(anchor,p,family).lambda
  for(const sense of [1,-1]){
    const probe=shockAt(anchor,theta0+sense*1e-4,p,family)
    if(!probe?.hyperbolic||d*(anchorLambda-probe.speed)<=0)continue
    return followShockBranch(anchor,theta0,sense,p,family,side,bounds,options,{monotoneOnly})
  }
  return null
}

/**
 * Shock branch S_s(U_L) (side 'left') or S_f^back(U_R) (side 'right') in the state
 * plane, with the stopping rule of the manifold arc S_s[P_s]: follow the anchor's
 * Hugoniot locus from the anchor while d·σ strictly decreases, up to the sonic state
 * (extremum of σ, located by golden section), a pole of the locus or the window.
 * No Lax test is imposed; it is a 2D construction, no manifold data is used.
 */
export function stateShockBranch(anchor,p,side,options={}){
  if(!valid(anchor)||!['left','right'].includes(side))return null
  const settings={...defaults,...options}
  const family=side==='left'?'slow':'fast'
  const bounds=expandedBounds(settings.bounds??defaultBounds(anchor))
  const traced=localShockBranch(anchor,p,family,side,bounds,settings,{monotoneOnly:true})
  if(!traced||traced.points.length<2)return null
  return {side,family,anchor:[...anchor],points:traced.points.map(q=>[...q]),speeds:traced.speeds,stop:traced.stop,
    sonic:traced.stop==='sonic'&&traced.sonic?[...traced.sonic.point]:null}
}

/** Composite branch: sonic partners of the fan states, from the inflection back to the datum. */
function compositeBranch(fan,p,family,side,options){
  if(!fan?.inflection)return null
  const sources=[...fan.points].reverse()
  const points=[fan.inflection],speeds=[fan.speeds.at(-1)],sourcesUsed=[fan.inflection]
  let previous=fan.inflection,stop='datum'
  for(let i=1;i<sources.length;i++){
    const U=sources[i],roots=quadraticSonicPartners(U,p,family,side)
    const best=roots.map(q=>({q,d:distance(q.point,previous)})).sort((a,b)=>a.d-b.d)[0]
    // Continuity with the previous partner; the first one must leave the inflection.
    const limit=points.length===1?Math.max(4*options.step,4*distance(U,fan.inflection)):
      options.matchTolerance*(1+Math.hypot(...previous))
    if(!best||best.d>limit){stop=points.length===1?'no-partner':'partner-lost';break}
    points.push(best.q.point);speeds.push(best.q.speed);sourcesUsed.push(U);previous=best.q.point
  }
  if(points.length<2)return null
  return {points,speeds,sources:sourcesUsed,stop}
}

function branch(kind,traced,extra={}){
  return {kind,type:KIND_TYPE[kind],points:traced.points.map(q=>[...q]),speeds:traced.speeds??[],stop:traced.stop,...extra}
}

/** Fan leaving the sonic state of a shock branch (a shock followed by a rarefaction). */
function shockRarefaction(shock,p,family,side,bounds,options){
  if(shock?.stop!=='sonic')return null
  const fan=monotoneFan(shock.sonic.point,p,family,side,bounds,options)
  return fan&&fan.points.length>1?branch('shock-rarefaction',fan,{sonic:[...shock.sonic.point]}):null
}

export function stateWaveCurve(anchor,p,side,options={}){
  if(!valid(anchor)||!['left','right'].includes(side))return null
  const settings={...defaults,...options}
  const family=side==='left'?'slow':'fast'
  const bounds=expandedBounds(settings.bounds??defaultBounds(anchor))
  const branches=[]
  const fan=monotoneFan(anchor,p,family,side,bounds,settings)
  if(fan)branches.push(branch('rarefaction',fan,{inflection:fan.inflection}))
  const composite=compositeBranch(fan,p,family,side,settings)
  if(composite){
    branches.push(branch('composite',composite,{sources:composite.sources}))
    if(composite.stop==='datum'){
      const end=composite.points.at(-1)
      const theta=Math.atan2(end[1]-anchor[1],end[0]-anchor[0])
      const start=shockAt(anchor,theta,p,family)
      if(start&&distance(start.point,end)<=1e-6*(1+Math.hypot(...end))){
        const d=side==='left'?1:-1
        for(const sense of [1,-1]){
          const probe=shockAt(anchor,theta+sense*1e-4,p,family)
          if(!probe?.hyperbolic||d*(probe.speed-start.speed)>=0)continue
          const nonlocal=followShockBranch(anchor,theta,sense,p,family,side,bounds,settings,{start})
          if(nonlocal.points.length>1){
            branches.push(branch('nonlocal-shock',nonlocal))
            const after=shockRarefaction(nonlocal,p,family,side,bounds,settings)
            if(after)branches.push(after)
          }
          break
        }
      }
    }
  }
  const local=localShockBranch(anchor,p,family,side,bounds,settings)
  if(local&&local.points.length>1){
    branches.push(branch('local-shock',local))
    const after=shockRarefaction(local,p,family,side,bounds,settings)
    if(after)branches.push(after)
  }
  return {side,family,anchor:[...anchor],direction:side==='left'?'forward':'backward',branches}
}

/** W_s(U_L) and W_f^back(U_R); a missing state gives a missing curve. */
export function stateWaveCurves(states,p,options={}){
  return {left:states?.left?stateWaveCurve(states.left,p,'left',options):null,
    right:states?.right?stateWaveCurve(states.right,p,'right',options):null}
}

/** Nearest point of a wave curve to U, with the branch that carries it. */
export function nearestOnWaveCurve(curve,U){
  if(!valid(U))return null
  let best=null
  for(const b of curve?.branches??[])for(let i=1;i<b.points.length;i++){
    const a=b.points[i-1],c=b.points[i],ab=[c[0]-a[0],c[1]-a[1]],len=ab[0]**2+ab[1]**2
    const t=len>0?Math.max(0,Math.min(1,((U[0]-a[0])*ab[0]+(U[1]-a[1])*ab[1])/len)):0
    const q=[a[0]+t*ab[0],a[1]+t*ab[1]],dist=distance(q,U)
    if(!best||dist<best.distance)best={distance:dist,point:q,kind:b.kind,type:b.type}
  }
  return best
}

function segmentCrossing(a,b,c,d){
  const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0]
  if(Math.abs(den)<=1e-300)return null
  const q=[c[0]-a[0],c[1]-a[1]],t=(q[0]*s[1]-q[1]*s[0])/den,w=(q[0]*r[1]-q[1]*r[0])/den
  if(t<0||t>1||w<0||w>1)return null
  return {point:[a[0]+t*r[0],a[1]+t*r[1]],t,w}
}

/**
 * Intersections of W_s(U_L) and W_f^back(U_R) in the state plane: the candidate
 * intermediate states U_M of the wave-curve method, each with the branch of
 * either curve that carries it. Sampled polylines only, so a crossing is located
 * to the sampling resolution; touching branches are not detected.
 */
export function waveCurveIntersections(left,right,{tolerance=1e-6}={}){
  const leftBranches=left?.branches??[],rightBranches=right?.branches??[]
  if(!leftBranches.length||!rightBranches.length)return []
  // Spatial hash of the backward curve's segments.
  const segments=[]
  for(const [j,b] of rightBranches.entries())for(let k=1;k<b.points.length;k++)
    segments.push({branch:j,k,a:b.points[k-1],b:b.points[k]})
  if(!segments.length)return []
  const lengths=segments.map(q=>distance(q.a,q.b)).sort((x,y)=>x-y)
  const cell=Math.max(4*lengths[Math.floor(lengths.length/2)],1e-9)
  const key=(i,j)=>i+','+j,grid=new Map()
  for(const [n,q] of segments.entries()){
    for(let i=Math.floor(Math.min(q.a[0],q.b[0])/cell);i<=Math.floor(Math.max(q.a[0],q.b[0])/cell);i++)
      for(let j=Math.floor(Math.min(q.a[1],q.b[1])/cell);j<=Math.floor(Math.max(q.a[1],q.b[1])/cell);j++){
        const k=key(i,j);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(n)
      }
  }
  const found=[]
  for(const [i0,b] of leftBranches.entries())for(let k=1;k<b.points.length;k++){
    const a=b.points[k-1],c=b.points[k],tested=new Set()
    for(let i=Math.floor(Math.min(a[0],c[0])/cell);i<=Math.floor(Math.max(a[0],c[0])/cell);i++)
      for(let j=Math.floor(Math.min(a[1],c[1])/cell);j<=Math.floor(Math.max(a[1],c[1])/cell);j++)
        for(const n of grid.get(key(i,j))??[]){
          if(tested.has(n))continue
          tested.add(n)
          const q=segments[n],hit=segmentCrossing(a,c,q.a,q.b)
          if(!hit)continue
          // The data themselves are endpoints of their own curves, not intermediate states.
          if(distance(hit.point,left.anchor)<=tolerance*(1+Math.hypot(...left.anchor))||
            distance(hit.point,right.anchor)<=tolerance*(1+Math.hypot(...right.anchor)))continue
          if(found.some(f=>distance(f.point,hit.point)<=Math.max(tolerance,1e-9)*(1+Math.hypot(...hit.point))))continue
          const rb=rightBranches[q.branch]
          found.push({point:hit.point,left:{kind:b.kind,type:b.type,index:i0},right:{kind:rb.kind,type:rb.type,index:q.branch}})
        }
  }
  return found
}
