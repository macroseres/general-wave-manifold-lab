import {boxesMeet,segmentBoxes} from './segmentBoxes.js'
import {directShockDiagnostic} from './directShockDiagnostic.js'
import {flux} from '../flux/quadraticFlux.js'
import {hugoniotPoint,hugoniotThetas} from '../viscous/transitionalShocks.js'

const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]]
const finitePoint=q=>q&&Number.isFinite(q.u)&&Number.isFinite(q.v)


const norm=q=>Math.hypot(...q)
const distance=(a,b)=>norm(sub(a,b))
const finite=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)
const lineSolve=(matrix,rhs)=>{
  const a=matrix.map((row,i)=>[...row,rhs[i]])
  for(let k=0;k<4;k++){
    let pivot=k
    for(let i=k+1;i<4;i++)if(Math.abs(a[i][k])>Math.abs(a[pivot][k]))pivot=i
    if(Math.abs(a[pivot][k])<1e-12)return null
    ;[a[k],a[pivot]]=[a[pivot],a[k]]
    const d=a[k][k]
    for(let j=k;j<5;j++)a[k][j]/=d
    for(let i=0;i<4;i++)if(i!==k){
      const d2=a[i][k]
      for(let j=k;j<5;j++)a[i][j]-=d2*a[k][j]
    }
  }
  return a.map(row=>row[4])
}
/** Local four-equation Newton correction of two Rankine–Hugoniot jumps.
 * Does not assert branch completeness or entropy admissibility.
 */
export function refineTwoShockMiddle(left,right,seed,p,{
  residualTolerance=1e-10,maxIterations=32,maxStateDisplacement=.1,
}={}){
  if(![left,right,seed].every(finite)||!Number.isFinite(residualTolerance)||
    residualTolerance<=0||!Number.isFinite(maxStateDisplacement)||maxStateDisplacement<=0)
    return {status:'invalid-input'}
  const first=directShockDiagnostic(left,seed,p),second=directShockDiagnostic(seed,right,p)
  if(first.kind!=='jump'||second.kind!=='jump')return {status:'trivial-jump'}
  let x=[...seed,first.speed,second.speed]
  const residual=y=>{
    const U=y.slice(0,2),fL=flux(left,p),fM=flux(U,p),fR=flux(right,p)
    return [0,1].map(i=>fM[i]-fL[i]-y[2]*(U[i]-left[i]))
      .concat([0,1].map(i=>fR[i]-fM[i]-y[3]*(right[i]-U[i])))
  }
  for(let iteration=0;iteration<=maxIterations;iteration++){
    const r=residual(x),size=norm(r),scale=norm(flux(left,p))+norm(flux(x.slice(0,2),p))+norm(flux(right,p))||1
    if(size<=residualTolerance*scale){
      const middle=x.slice(0,2),a=directShockDiagnostic(left,middle,p),b=directShockDiagnostic(middle,right,p)
      if(!a.rankineHugoniot||!b.rankineHugoniot)return {status:'rh-unverified',residual:size}
      return {status:'refined-candidate',middle,speeds:[a.speed,b.speed],residual:size,
        iterations:iteration,displacement:distance(middle,seed),entropyCertified:false}
    }
    if(iteration===maxIterations)return {status:'iteration-limit',residual:size}
    const J=Array.from({length:4},()=>Array(4))
    for(let j=0;j<4;j++){
      const h=1e-5*(1+Math.abs(x[j])),xp=[...x],xm=[...x]
      xp[j]+=h;xm[j]-=h
      const rp=residual(xp),rm=residual(xm)
      for(let i=0;i<4;i++)J[i][j]=(rp[i]-rm[i])/(2*h)
    }
    const step=lineSolve(J,r.map(v=>-v))
    if(!step)return {status:'singular-corrector',residual:size}
    let accepted=false
    for(let k=0;k<22;k++){
      const alpha=2**(-k),next=x.map((v,i)=>v+alpha*step[i])
      if(distance(next.slice(0,2),seed)>maxStateDisplacement*(1+norm(seed))||
        distance(next.slice(0,2),left)<1e-10||distance(next.slice(0,2),right)<1e-10)continue
      if(norm(residual(next))<size*(1-1e-4*alpha)){x=next;accepted=true;break}
    }
    if(!accepted)return {status:'line-search-failed',residual:size}
  }
}

/**
 * Points of H(U_L) ∩ H(U_R) from the exact rational parametrization of H(U_L):
 * sign changes of the Rankine–Hugoniot residual with U_R along θ (adaptively
 * refined near the poles), bisected. Catches intersections that the sampled
 * projections miss on strongly anisotropic loci.
 */
export function exactTwoShockMiddles(left,right,p,{samples=1440,maxAmplitude=null,bisections=60}={}){
  if(!finite(left)||!finite(right))return []
  const amplitude=maxAmplitude??50*(1+norm(left)+norm(right))
  const FR=flux(right,p)
  const residual=U=>{const F=flux(U,p);return cross(sub(F,FR),sub(U,right))}
  const at=theta=>{const q=hugoniotPoint(left,theta,p);return q&&Math.abs(q.r)<=amplitude?q.right:null}
  const middles=[]
  let previous=null
  for(const theta of hugoniotThetas(left,p,{samples,maxAmplitude:amplitude})){
    const U=at(theta),value=U&&residual(U)
    if(!U||!Number.isFinite(value)){previous=null;continue}
    if(previous&&previous.value*value<=0){
      let lo=previous.theta,hi=theta,flo=previous.value,ok=true
      for(let i=0;i<bisections;i++){
        const mid=(lo+hi)/2,M=at(mid)
        if(!M){ok=false;break}
        const fm=residual(M)
        if(flo*fm<=0)hi=mid;else{lo=mid;flo=fm}
      }
      const M=ok&&at((lo+hi)/2)
      // A pole between the samples flips the sign without a root: keep small residuals only.
      if(M&&distance(M,right)>1e-9*(1+norm(right))&&
        Math.abs(residual(M))<=1e-8*(norm(flux(M,p))+norm(FR)||1)*(1+distance(M,right)))middles.push(M)
    }
    previous={theta,value}
  }
  return middles
}

/** Intersections of sampled forward and backward Hugoniot projections.
 * Geometric candidates only: mesh sampling may miss intersections and no
 * entropy, wave-family or viscous-profile admissibility is asserted.
 */
function collectTwoShockCandidates(left,right,forward=[],backward=[],p,{tolerance=1e-8,maxCandidates=40,exact=false}={}){
  if(!left?.every?.(Number.isFinite)||!right?.every?.(Number.isFinite))return {candidates:[],report:{status:'invalid-input',complete:false}}
  const found=[]
  const report={status:'no-candidates-found',sampledIntersections:0,refined:0,
    rejected:[],maxCandidates,complete:false}
  const finish=()=>{report.status=found.some(q=>q.refinement?.status==='refined-candidate')?'candidates-found':
    report.sampledIntersections?'inconclusive':'no-candidates-found';return {candidates:found,report}}
  const add=(seed,refinement,forwardSegment,backwardSegment)=>{
    const middle=refinement.status==='refined-candidate'?refinement.middle:seed
    if(found.some(q=>Math.hypot(q.middle[0]-middle[0],q.middle[1]-middle[1])<=tolerance))return
    const first=directShockDiagnostic(left,middle,p)
    const second=directShockDiagnostic(middle,right,p)
    if(first.kind!=='jump'||second.kind!=='jump')return
    found.push({middle,first,second,ordered:first.speed<second.speed,
      rhBoth:first.rankineHugoniot&&second.rankineHugoniot,
      forwardSegment,backwardSegment,refinement,
      geometryStatus:refinement.status==='refined-candidate'?'corrected-rh-junction':'sampled-only'})
  }
  // Exact intersections the sampled projections did not reach, after them (they are few).
  const addExact=()=>{
    if(!exact||!p)return
    for(const seed of exactTwoShockMiddles(left,right,p)){
      if(found.some(q=>distance(q.middle,seed)<=1e-6*(1+norm(seed))))continue
      const refinement=refineTwoShockMiddle(left,right,seed,p)
      if(refinement.status==='refined-candidate'){report.refined++;report.exactIntersections=(report.exactIntersections??0)+1}
      add(seed,refinement,'exact-hugoniot','exact-hugoniot')
    }
  }
  const backwardBoxes=backward.map(g=>segmentBoxes(g.points))
  for(const f of forward){
    const forwardBoxes=segmentBoxes(f.points)
    for(let i=1;i<(f.points?.length??0);i++){
      const a=f.points[i-1],b=f.points[i];if(!finitePoint(a)||!finitePoint(b))continue
      const A=[a.u,a.v],r=sub([b.u,b.v],A)
      for(const [curve,g] of backward.entries()){
        const boxes=backwardBoxes[curve]
        for(let j=1;j<(g.points?.length??0);j++){
          if(!boxesMeet(forwardBoxes,i,boxes,j))continue
          const c=g.points[j-1],d=g.points[j];if(!finitePoint(c)||!finitePoint(d))continue
          const C=[c.u,c.v],s=sub([d.u,d.v],C),den=cross(r,s)
          const scale=Math.hypot(...r)*Math.hypot(...s)
          if(scale===0||Math.abs(den)<=1e-12*scale)continue
          const diff=sub(C,A),t=cross(diff,s)/den,u=cross(diff,r)/den
          if(t<0||t>1||u<0||u>1)continue
          report.sampledIntersections++
          const seed=[A[0]+t*r[0],A[1]+t*r[1]]
          const refinement=refineTwoShockMiddle(left,right,seed,p)
          if(refinement.status==='refined-candidate')report.refined++
          else report.rejected.push({forwardSegment:f.id,backwardSegment:g.id,seed,status:refinement.status})
          add(seed,refinement,f.id,g.id)
          if(found.length>=maxCandidates){report.limitReached=true;addExact();return finish()}
        }
      }
    }
  }
  addExact()
  return finish()
}

/** Backward-compatible array-only API. */
export function twoShockCandidates(...args){
  return collectTwoShockCandidates(...args).candidates
}

/** Bounded search with explicit diagnostics; absence is not a nonexistence proof. */
export function searchTwoShockCandidates(...args){
  return collectTwoShockCandidates(...args)
}
