import {waveState} from '../../math/manifold/waveState.js'
import {zFromZc,zcFromZ} from '../../math/charts/zChart.js'
import {compositeLeafIntersections,certifyCompositePoint} from '../../math/state/compositeTrace.js'
import {doubleSonicBasePoints} from '../../math/sonic/intersections.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {localEndpointStates} from '../../math/state/stateRoles.js'

function doubleSonicCrossing(a,b,base,p,side){
  const evaluate=t=>{
    const source={tau:a.source.tau+t*(b.source.tau-a.source.tau),zc:a.source.zc+t*(b.source.zc-a.source.zc)}
    const P=waveState(source.tau,0,zFromZc(source.zc),p)
    const U=localEndpointStates(P)?.[side]
    const Q=U&&stateFiberPoint(U,base.z,p,side)
    return Q?.kind==='regular'?{P,Q,source,residual:Q.tau-base.tau}:null
  }
  let lo=0,hi=1
  const first=evaluate(lo),last=evaluate(hi)
  if(!first||!last||first.residual*last.residual>0)return null
  for(let i=0;i<45;i++){
    const t=(lo+hi)/2,trial=evaluate(t)
    if(!trial)return null
    const {P,Q,source,residual}=trial
    if(Math.abs(residual)<1e-10){
      const certificate=certifyCompositePoint(P,Q,p,side)
      if(!certificate.valid||Math.abs(Q.Y)<1e-8)return null
      return {tau:base.tau,Y:Q.Y,zc:base.zc,speed:P.s,source,certificate}
    }
    if(first.residual*residual<=0)hi=t
    else lo=t
  }
  return null
}

/** Composite roots of a rarefaction source interpolated between two samples. */
export function compositeRoots(a,b,t,p,side){
  const source={tau:a.tau+t*(b.tau-a.tau),zc:a.zc+t*(b.zc-a.zc)}
  const P=waveState(source.tau,0,zFromZc(source.zc),p)
  return compositeLeafIntersections(P,p,side).flatMap(Q=>{
    if(![Q.tau,Q.Y,Q.z].every(Number.isFinite)||Math.abs(Q.Y)<1e-8)return []
    const certificate=certifyCompositePoint(P,Q,p,side)
    return certificate.valid?[{tau:Q.tau,Y:Q.Y,zc:zcFromZ(Q.z),speed:P.s,source,certificate}]:[]
  })
}

/** Solve h=∂h/∂z=0 for h(t,z)=s−λ(source(t)) along the fibre of the source
 * state: the double root where two composite roots merge, by Newton from the
 * midpoint `start` of the last pair, at the fraction `t0` of the source step. */
function doubleRoot(a,b,t0,start,p,side){
  const sourceAt=t=>({tau:a.tau+t*(b.tau-a.tau),zc:a.zc+t*(b.zc-a.zc)})
  const at=(t,z)=>{
    const source=sourceAt(t),P=waveState(source.tau,0,zFromZc(source.zc),p)
    const U=localEndpointStates(P)?.[side],Q=U&&stateFiberPoint(U,z,p,side)
    if(Q?.kind!=='regular')return null
    return {P,Q,source,h:waveState(Q.tau,Q.Y,z,p).s-P.s}
  }
  const z0=zFromZc(start.zc),dz=1e-4*(1+Math.abs(z0)),dt=1e-3
  let t=t0,z=z0
  for(let i=0;i<30;i++){
    const values=[[0,0],[0,-1],[0,1],[1,0],[-1,0],[1,-1],[1,1],[-1,-1],[-1,1]].map(([m,n])=>at(t+m*dt,z+n*dz)?.h)
    if(!values.every(Number.isFinite))return null
    const [h,down,up,after,before,ad,au,bd,bu]=values
    const hz=(up-down)/(2*dz),hzz=(up-2*h+down)/dz**2,ht=(after-before)/(2*dt),hzt=(au-ad-bu+bd)/(4*dt*dz)
    const determinant=ht*hzz-hz*hzt
    if(!determinant)return null
    const stepT=(h*hzz-hz*hz)/determinant,stepZ=(ht*hz-hzt*h)/determinant
    t-=stepT;z-=stepZ
    // The pair merges further along the source, not behind the last one resolved.
    if(!(t>=t0-1e-3&&t<=t0+1&&Math.abs(z-z0)<=.3*(1+Math.abs(z0))))return null
    if(Math.abs(stepT)<1e-8&&Math.abs(stepZ)<1e-7*(1+Math.abs(z))){
      const root=at(t,z)
      return root&&Math.abs(root.Q.Y)>1e-8?{tau:root.Q.tau,Y:root.Q.Y,zc:zcFromZ(z),speed:root.P.s,source:root.source,fold:true}:null
    }
  }
  return null
}

/** The tracked root vanishes where it meets a second root: a fold of the
 * composite, where s = λ(U₋) = λ(U₊), i.e. the double-sonic locus. Advance the
 * source from the last sample with the root towards the first without it. */
function compositeFold(a,b,previous,p,side){
  const near=(roots,from)=>roots.map(q=>({q,d:Math.hypot(q.tau-from.tau,q.Y-from.Y,q.zc-from.zc)}))
    .sort((x,y)=>x.d-y.d)[0]
  let lo=0,step=.5,tracked=previous,pair=null,pairAt=0
  // A step that loses the root, or moves it too far to be told from another
  // one, is halved. The root may still exist beyond a step that was too long,
  // so a failure sets no upper bound.
  for(let i=0;i<120&&step>1e-15;i++){
    const t=Math.min(1,lo+step),roots=compositeRoots(a,b,t,p,side),hit=near(roots,tracked)
    // Small steps keep the search on the same branch of roots.
    if(hit&&hit.d<.05*(1+Math.hypot(tracked.tau,tracked.Y))){
      if(!(t>lo))break
      lo=t;tracked=hit.q
      // Only a nearby second root is the other half of the merging pair.
      const partner=near(roots.filter(q=>q!==hit.q),tracked)
      if(partner&&partner.d<.2*(1+Math.hypot(tracked.tau,tracked.Y))){pair=[tracked,partner.q];pairAt=t}
    }
    else step/=2
  }
  if(tracked===previous)return null
  // The root solver loses the pair just before it merges: the double root is
  // close to the midpoint of the last pair it still resolved.
  if(!pair)return {...tracked,fold:true}
  const [q,r]=pair,root=doubleRoot(a,b,pairAt,{zc:(q.zc+r.zc)/2},p,side)
  if(root)return root
  if(Math.hypot(q.tau-r.tau,q.Y-r.Y,q.zc-r.zc)>.02*(1+Math.hypot(q.tau,q.Y)))return {...tracked,fold:true}
  return {...q,tau:(q.tau+r.tau)/2,Y:(q.Y+r.Y)/2,zc:(q.zc+r.zc)/2,fold:true}
}

/** Follow the corresponding saturation on its sonic sheet backwards from the first inflection.
 * Missing or discontinuous roots stop continuation; unrelated roots are not joined.
 */
export function seededCompositeKs(arc,p,{side="minus",speedSign=-1,family="slow",monotone=true}={}){
  if(!arc?.complete||arc.points.length<2)return null
  const source=[...arc.points].reverse(),end=source[0]
  const points=[{...end,Y:0,speed:arc.speeds.at(-1),source:end}],stride=Math.max(1,Math.ceil((source.length-1)/512))
  let status='source-start-reached',lastSource=0
  for(let i=1;i<source.length;i=Math.min(source.length-1,i+stride)){
    const sample=source[i],P=waveState(sample.tau,0,zFromZc(sample.zc),p),previous=points.at(-1)
    const candidates=compositeLeafIntersections(P,p,side).flatMap(Q=>{
      if(![Q.tau,Q.Y,Q.z].every(Number.isFinite)||Math.abs(Q.Y)<1e-8)return []
      const certificate=certifyCompositePoint(P,Q,p,side),state=waveState(Q.tau,Q.Y,Q.z,p)
      if(!certificate.valid||state.kind!=='regular'||Math.abs(state.s-P.s)>1e-7*(1+Math.abs(P.s)))return []
      return [{tau:Q.tau,Y:Q.Y,zc:zcFromZ(Q.z),speed:P.s,source:sample,certificate}]
    })
    const distance=q=>Math.hypot(q.tau-previous.tau,q.Y-previous.Y,q.zc-previous.zc)
    candidates.sort((a,b)=>distance(a)-distance(b))
    const next=candidates[0]
    if(!next){
      // The branch ends where it folds onto a second root: the double sonic.
      const fold=compositeFold(source[lastSource],source[i],previous,p,side)
      if(fold){points.push(fold);status='double-sonic-fold'}
      else status='continuation-stopped'
      break
    }
    if(distance(next)>.3*(1+Math.hypot(previous.tau,previous.Y))||Math.abs(next.zc-previous.zc)>1){status='continuation-stopped';break}
    // The wave needs monotone speeds; the geometric curve does not.
    if(monotone&&!(speedSign*(next.speed-previous.speed)>0)){status='speed-order-unverified';break}
    points.push(next)
    lastSource=i
    if(i===source.length-1)break
  }
  const tauValues=points.map(q=>q.tau)
  const bases=doubleSonicBasePoints(p,{tauMin:Math.min(...tauValues),tauMax:Math.max(...tauValues)})
  const doubleSonicPoints=points.at(-1)?.fold?[points.at(-1)]:[]
  for(let i=points.length-1;i>0;i--){
    const a=points[i-1],b=points[i]
    const crossings=bases.filter(q=>(a.zc-q.zc)*(b.zc-q.zc)<0)
      .map(base=>doubleSonicCrossing(a,b,base,p,side)).filter(Boolean)
      .sort((left,right)=>speedSign*(left.speed-right.speed))
    points.splice(i,0,...crossings)
    doubleSonicPoints.unshift(...crossings)
  }
  return {family,kind:'composite',points,doubleSonicPoints,status,complete:status==='source-start-reached'}
}
