import {jacobian} from '../../math/flux/quadraticFlux.js'
import {waveState} from '../../math/manifold/waveState.js'
import {zFromZc,zcFromZ} from '../../math/charts/zChart.js'
import {frameAngles,rotatedFrame} from '../../math/charts/rotatedFrame.js'
import {fibreDenominatorPolynomial} from '../../math/state/fibreAnalysis.js'
import {cubicRealRoots} from '../../math/numerics/polynomialRoots.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {forwardLiuOnFiniteFibre} from '../../math/solution/forwardLiuOnFiniteFibre.js'
import {compositeRoots} from './seededCompositeKs.js'

/**
 * Stretches of the Hugoniot fibre of the given state U (U_L for the slow wave,
 * U_R for the fast one) that no arc starting at its characteristic point
 * reaches, most often because a pole separates them. The same jump may still
 * lie on the branch of H(U_M) that starts at the other state U_M: it is then an
 * ordinary shock of its family, read from U_M. A point is kept when
 *
 * - its two states satisfy the Lax inequalities of the family, weakly; and
 * - along H(U_M), from U_M to U, the speed satisfies Liu's condition.
 *
 * Reversing x exchanges the two states and turns the slow family into the fast
 * one of the flux −F, so one test serves both.
 */
const sides={slow:{side:'minus',moving:'Up',fixed:'Um'},fast:{side:'plus',moving:'Um',fixed:'Up'}}
const limit=.9999,step=.002,farthest=1e3,liuTolerance={tolerance:1e-6}

function speeds(U,p){
  const [[a,b],[c,d]]=jacobian(U,p),half=(a+d)/2,root=Math.sqrt(((a-d)/2)**2+b*c)
  return Number.isFinite(root)?{slow:half-root,fast:half+root}:null
}
const reversed=p=>Object.fromEntries(Object.entries(p).map(([key,value])=>[key,typeof value==='number'?-value:value]))

function liuFromMiddle(M,U,p){
  const own=forwardLiuOnFiniteFibre({from:M,to:U,family:'fast'},p,liuTolerance)
  if(own||!p.b20)return own?.status==='continuous-liu-compatible'
  // The branch may pass through z=∞, which is regular when b20≠0.
  for(const angle of frameAngles){
    const frame=rotatedFrame(p,angle),turned=forwardLiuOnFiniteFibre({from:frame.stateTo(M),to:frame.stateTo(U),family:'fast'},frame.p,liuTolerance)
    if(turned)return turned.status==='continuous-liu-compatible'
  }
  return false
}

/** Lax at both states and Liu from U_M, for the jump at a point of W. */
export function admissibleFromMiddle(q,p,family){
  const {side,moving,fixed}=sides[family],state=waveState(q.tau,q.Y,zFromZc(q.zc),p)
  if(state.kind!=='regular'||!side)return false
  const M=state[moving],U=state[fixed],atM=speeds(M,p),atU=speeds(U,p),{s}=state
  if(!atM||!atU||Math.hypot(...M)>farthest)return false
  const eps=1e-7*(1+Math.abs(s))
  if(family==='fast')return atM.fast>=s-eps&&s>=atU.fast-eps&&s>Math.max(atM.slow,atU.slow)&&liuFromMiddle(M,U,p)
  return atU.slow>=s-eps&&s>=atM.slow-eps&&s<Math.min(atM.fast,atU.fast)&&liuFromMiddle(M,U,reversed(p))
}

const fibrePoles=p=>cubicRealRoots(...fibreDenominatorPolynomial(p)).filter(Number.isFinite).map(zcFromZ).sort((a,b)=>a-b)

/** Last admissible parameter between an admissible and a rejected one. */
function lastAdmissible(inside,outside,at){
  let best=null
  for(let i=0;i<45;i++){
    const middle=(inside+outside)/2,q=at(middle)
    if(q){inside=middle;best=q}else outside=middle
  }
  return best
}

function shocksFromMiddle(U,p,family,known){
  const {side}=sides[family],poles=fibrePoles(p)
  const ranges=known.map(points=>[points[0].zc,points.at(-1).zc].sort((a,b)=>a-b))
  const at=zc=>{
    if(ranges.some(([a,b])=>zc>=a&&zc<=b))return null
    const q=stateFiberPoint(U,zFromZc(zc),p,side)
    if(q.kind!=='regular'||Math.abs(q.Y)<1e-9)return null
    const point={tau:q.tau,Y:q.Y,zc,s:waveState(q.tau,q.Y,zFromZc(zc),p).s}
    return admissibleFromMiddle(point,p,family)?point:null
  }
  const ends=[-limit,...poles,limit],arcs=[]
  for(let i=1;i<ends.length;i++){
    const [a,b]=[ends[i-1],ends[i]],width=b-a
    if(!(width>1e-6))continue
    // Finer next to the poles, where the states leave to infinity.
    const count=Math.ceil(width/step),near=Array.from({length:8},(_,k)=>width/count/2**(k+1))
    const grid=[...near.map(d=>a+d).reverse(),...Array.from({length:count-1},(_,k)=>a+width*(k+1)/count),...near.map(d=>b-d)]
    let arc=null,previous=null
    for(const zc of grid){
      const q=at(zc)
      if(q&&!arc){
        arc=[];arcs.push(arc)
        const start=previous===null?null:lastAdmissible(zc,previous,at)
        if(start&&start.zc!==zc)arc.push(start)
      }
      if(q)arc.push(q)
      else if(arc){
        const end=lastAdmissible(previous,zc,at)
        if(end&&end.zc!==arc.at(-1).zc)arc.push(end)
        arc=null
      }
      previous=zc
    }
  }
  return arcs
}

function compositesFromMiddle(fan,p,family,known){
  const {side}=sides[family]
  // A composite already traced has its point at the nearest source.
  const covered=q=>known.some(points=>{
    let best=null
    for(const r of points)if(r.source&&(!best||Math.abs(r.source.zc-q.source.zc)<Math.abs(best.source.zc-q.source.zc)))best=r
    return best&&Math.abs(best.source.zc-q.source.zc)<.01&&Math.abs(best.zc-q.zc)<.02
  })
  const at=(a,b,t)=>compositeRoots(a,b,t,p,side).filter(q=>!covered(q)&&admissibleFromMiddle(q,p,family))
  const apart=(a,b)=>Math.hypot(a.tau-b.tau,a.Y-b.Y,a.zc-b.zc)/(1+Math.hypot(a.tau,a.Y))
  const nearest=(roots,q)=>roots.map(r=>({r,d:apart(r,q)})).filter(({d})=>d<.2).sort((a,b)=>a.d-b.d)[0]?.r
  // Next to a pole the partner moves fast: the source step is halved to follow it.
  const follow=(q,a,b,from=0,to=1,depth=0)=>{
    const direct=nearest(at(a,b,to),q)
    if(direct)return [direct]
    if(depth>9)return null
    const half=follow(q,a,b,from,(from+to)/2,depth+1),rest=half&&follow(half.at(-1),a,b,(from+to)/2,to,depth+1)
    return rest?[...half,...rest]:null
  }
  // Every fan sample is closer than needed: the exact arcs are used later.
  const samples=[fan[0]]
  for(const q of fan)if(Math.hypot(q.tau-samples.at(-1).tau,q.zc-samples.at(-1).zc)>.01)samples.push(q)
  if(samples.at(-1)!==fan.at(-1))samples.push(fan.at(-1))
  const arcs=[]
  let open=[]
  for(const [i,point] of samples.entries()){
    const roots=at(point,point,0),next=[],before=samples[i-1]
    for(const arc of open){
      const path=follow(arc.at(-1),before,point),index=path?roots.findIndex(q=>apart(q,path.at(-1))<1e-9):-1
      if(index>=0){roots.splice(index,1);arc.push(...path);next.push(arc);continue}
      const last=arc.at(-1),end=lastAdmissible(0,1,t=>nearest(at(before,point,t),last))
      if(end)arc.push(end)
    }
    for(const q of roots){
      const start=before&&lastAdmissible(1,0,t=>nearest(at(before,point,t),q)),arc=start?[start,q]:[q]
      arcs.push(arc);next.push(arc)
    }
    open=next
  }
  return arcs
}

/** Arcs to add to `arcs`, the wave of U already traced: shocks of U, and
 * composites with the states of its fan. */
export function arcsFromMiddle(U,p,family,arcs){
  if(!U)return []
  const of=(...kinds)=>arcs.filter(arc=>kinds.includes(arc.kind)).map(arc=>arc.points)
  return [
    ...shocksFromMiddle(U,p,family,of('local-shock','nonlocal-shock')).map(points=>({kind:'middle-shock',points,sourceState:U})),
    ...of('rarefaction').flatMap(fan=>compositesFromMiddle(fan,p,family,of('composite'))).map(points=>({kind:'middle-composite',points})),
  ].filter(arc=>arc.points.length>1)
}
