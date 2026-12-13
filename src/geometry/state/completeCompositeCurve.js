import {compositeRoots} from './seededCompositeKs.js'

const distance=(a,b)=>Math.hypot(a.tau-b.tau,a.Y-b.Y,a.zc-b.zc)
const scale=q=>1+Math.hypot(q.tau,q.Y)

/** Source point at a continuous parameter t along the sampled source path. */
function sourceAt(path,t){
  const i=Math.min(Math.max(Math.floor(t),0),path.length-2)
  return [path[i],path[i+1],t-i]
}
function rootsAt(path,t,p){
  const [a,b,s]=sourceAt(path,t)
  return compositeRoots(a,b,s,p,'minus')
}
function nearest(roots,q){
  let best=null
  for(const root of roots){
    const d=distance(root,q)
    if(!best||d<best.d)best={q:root,d}
  }
  return best
}

/** Bisect [t, t+dt] for the parameter where the tracked root merges with a
 * second one, and return the double root with its partner branch. */
function locateFold(path,t,dt,tracked,p){
  let lo=0,hi=1,last=tracked,pair=null
  for(let i=0;i<60;i++){
    const mid=(lo+hi)/2,roots=rootsAt(path,t+mid*dt,p),hit=nearest(roots,last)
    if(hit&&hit.d<.05*scale(last)){
      lo=mid;last=hit.q
      const partner=nearest(roots.filter(q=>q!==hit.q),last)
      if(partner&&partner.d<.02*scale(last))pair=[last,partner.q,t+mid*dt]
    }else hi=mid
  }
  if(!pair)return null
  const [q,r,at]=pair
  return {point:{...q,tau:(q.tau+r.tau)/2,Y:(q.Y+r.Y)/2,zc:(q.zc+r.zc)/2,fold:true},t:at}
}

/** Follow one branch of the composite curve from parameter t0 in direction
 * dir. At a fold (double sonic) the curve turns back onto the partner root,
 * with the source moving the other way, and goes on until the source path
 * ends, the curve closes, or it can no longer be followed. */
function traceBranch(path,t0,dir,start,p,{maxPoints=4000,maxFolds=12,turnAtEnds=[false,false]}={}){
  const points=[],folds=[]
  let t=t0,q=start,step=.5,status='source-end'
  const tMax=path.length-1
  while(points.length<maxPoints){
    let next=null,smallest=null,dt=dir*step
    // Shrink the step where the curve moves fast, and before declaring the
    // branch lost. A far root is another branch, never the continuation.
    for(let k=0;k<10&&!next;k++,dt/=2){
      const target=t+dt
      if(target<0||target>tMax)break
      const hit=nearest(rootsAt(path,target,p),q)
      if(hit&&hit.d<.02*scale(q))next={q:hit.q,t:target}
      else smallest=hit&&{q:hit.q,t:target,d:hit.d}
    }
    if(!next&&smallest&&smallest.d<.05*scale(q))next=smallest
    if(next){
      points.push(next.q);q=next.q;t=next.t
      // Back at the start after a fold: the curve is closed.
      if(folds.length&&distance(q,start)<.01*scale(start)){status='closed';break}
      continue
    }
    // Look for a fold up to the end of the source path, not past it.
    const bound=dir<0?0:tMax
    if(Math.abs(bound-t)>1e-9){
      const span=dir*Math.min(step,Math.abs(bound-t))
      const fold=locateFold(path,t,span,q,p)
      if(!fold||folds.length>=maxFolds){status=fold?'fold-limit':'continuation-stopped';break}
      points.push(fold.point);folds.push(fold.point)
      // Back on the partner branch: step the source a little the other way
      // and take, of the two roots next to the fold, the one leaving it away
      // from the branch just followed. Near a fold the roots move like √Δt,
      // so the step is small and the adaptive steps take over from there.
      dir=-dir
      const back=fold.t+dir*Math.min(step/64,Math.abs(span)/2)
      const roots=rootsAt(path,back,p).map(root=>({root,d:distance(root,fold.point)}))
        .sort((a,b)=>a.d-b.d).slice(0,2)
      if(roots.length<2){status='continuation-stopped';break}
      const F=fold.point,incoming=[q.tau-F.tau,q.Y-F.Y,q.zc-F.zc]
      const along=({root})=>(root.tau-F.tau)*incoming[0]+(root.Y-F.Y)*incoming[1]+(root.zc-F.zc)*incoming[2]
      const partner=along(roots[0])<along(roots[1])?roots[0].root:roots[1].root
      points.push(partner);q=partner;t=back
      continue
    }
    // At a source end on the coincidence, λ_s = λ_f: the root with
    // s = λ_s(U₋) meets the one with s = λ_f(U₋), and the curve turns back
    // onto it with the source moving the other way.
    if(!turnAtEnds[bound===0?0:1]||folds.length>=maxFolds){status='source-end';break}
    const roots=rootsAt(path,bound,p).map(root=>({root,d:distance(root,q)})).sort((a,b)=>a.d-b.d)
    if(roots.length<2||roots[1].d>.3*scale(q)){status='source-end';break}
    const [a,b]=roots.map(({root})=>root)
    const turn={...a,tau:(a.tau+b.tau)/2,Y:(a.Y+b.Y)/2,zc:(a.zc+b.zc)/2,fold:true}
    points.push(turn,b);folds.push(turn);q=b;dir=-dir
  }
  return {points,folds,status}
}

/**
 * The complete composite curve 𝒦_s(J): composite points over the whole
 * source path (an integral curve through the inflection J), on both sides of
 * J and through every fold, where it touches the double sonic and turns back.
 */
export function completeCompositeCurve(path,jIndex,p,{turnAtEnds=[false,false]}={}){
  const J=path[jIndex],start={tau:J.tau,Y:0,zc:J.zc,speed:J.speed,source:J}
  const first=traceBranch(path,jIndex,-1,start,p,{turnAtEnds})
  // A closed curve comes back to J from the other side: one trace is all of it.
  if(first.status==='closed')return {points:[start,...first.points,start],folds:first.folds,status:'closed'}
  const second=traceBranch(path,jIndex,1,start,p,{turnAtEnds})
  return {points:[...first.points.reverse(),start,...second.points],folds:[...first.folds,...second.folds],
    status:`${first.status}/${second.status}`}
}
