/**
 * Riemann chains W₁ T W₂ with one transitional (saddle → saddle) shock T, viscosity B = I.
 *
 * W₁ is a slow Lax shock or a slow rarefaction leaving U_L (or is empty), T is a
 * transitional shock U₁ → U₂, and W₂ is a fast Lax shock or a fast rarefaction
 * arriving at U_R (or is empty). For each piece of the slow wave curve of U_L the
 * transitional partner U₂(U₁) is followed by continuation of the separation of the
 * invariant manifolds; its crossings with the backward fast wave curve of U_R are
 * refined by Newton's method on (s, φ). The quadratic flux makes every shock exact:
 * its states are points of the rational parametrization of the Hugoniot locus.
 *
 * Numerical evidence only: no interval proof of the saddle connection, and the
 * search is bounded (amplitude, samples), so an empty result proves nothing.
 */
import {flux,jacobian} from '../flux/quadraticFlux.js'
import {stateCharacteristicDirection} from '../rarefaction/stateIntegralCurves.js'
import {directShockDiagnostic} from '../solution/directShockDiagnostic.js'
import {identityViscosity,viscousProfile} from './viscousProfile.js'
import {hugoniotPoint,manifoldSeparations,transitionalShocks} from './transitionalShocks.js'

const valid=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]]
const norm=a=>Math.hypot(a[0],a[1])
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const eigenvalues=(U,p)=>{
  const J=jacobian(U,p),tr=J[0][0]+J[1][1],det=J[0][0]*J[1][1]-J[0][1]*J[1][0],d=tr*tr/4-det
  return d>0?[tr/2-Math.sqrt(d),tr/2+Math.sqrt(d)]:null
}

/** Lax shock of the given family between two states with speed σ (strict inequalities). */
export function laxShock(from,to,speed,p,family,margin=1e-9){
  const a=eigenvalues(from,p),b=eigenvalues(to,p)
  if(!a||!b)return false
  const e=margin*(1+Math.abs(speed))
  // Slow: λ₁(U₊) < σ < λ₁(U₋), σ < λ₂(U₊). Fast: λ₂(U₊) < σ < λ₂(U₋), λ₁(U₋) < σ.
  return family==='slow'?b[0]+e<speed&&speed+e<a[0]&&speed+e<b[1]:
    b[1]+e<speed&&speed+e<a[1]&&a[0]+e<speed
}

/**
 * Shock pieces of a wave curve on the exact Hugoniot locus of `base`, parameter θ.
 * side 'from': base → U (slow, forward); 'into': U → base (fast, backward).
 */
function shockPieces(base,p,{family,side,samples,maxAmplitude}){
  const pieces=[]
  let current=null
  for(let k=0;k<=samples;k++){
    const theta=Math.PI*k/samples,q=k<samples?hugoniotPoint(base,theta,p):null
    const ok=q&&Math.abs(q.r)<=maxAmplitude&&(side==='from'?laxShock(base,q.right,q.speed,p,family):laxShock(q.right,base,q.speed,p,family))
    if(ok){
      current??={type:'shock',family,base,side,samples:[]}
      current.samples.push({s:theta,U:q.right,speed:q.speed})
    }else if(current){if(current.samples.length>=2)pieces.push(current);current=null}
  }
  if(current?.samples.length>=2)pieces.push(current)
  for(const piece of pieces){
    piece.at=theta=>{const q=hugoniotPoint(base,theta,p);return q?{U:q.right,speed:q.speed}:null}
    // The piece that leaves the base state starts at the smallest amplitude.
    piece.local=Math.min(...piece.samples.map(q=>norm(sub(q.U,base))))<=2e-2*(1+norm(base))
  }
  return pieces
}

/**
 * Rarefaction piece through `base`: λ of the family increases away from the base
 * when side is 'from' (U_L → U) and decreases when side is 'into' (U → U_R).
 */
function rarefactionPiece(base,p,{family,side,step,maxLength}){
  const start=stateCharacteristicDirection(base,p,family)
  if(!start)return null
  const sense=side==='from'?1:-1
  // Orient the eigenvector so that λ moves in the required sense.
  const probe=h=>stateCharacteristicDirection([base[0]+h*start.direction[0],base[1]+h*start.direction[1]],p,family)?.lambda
  const h0=1e-4*step,plus=probe(h0),minus=probe(-h0)
  if(!Number.isFinite(plus)||!Number.isFinite(minus))return null
  const orientation=Math.sign((plus-minus)*sense)
  if(!orientation)return null
  let reference=start.direction.map(x=>orientation*x)
  const samples=[{s:0,U:[...base],lambda:start.lambda,reference}]
  const direction=(U,ref)=>stateCharacteristicDirection(U,p,family,ref)
  const rk4=(U,ref,h)=>{
    const k1=direction(U,ref)?.direction;if(!k1)return null
    const k2=direction(U.map((x,i)=>x+h/2*k1[i]),k1)?.direction;if(!k2)return null
    const k3=direction(U.map((x,i)=>x+h/2*k2[i]),k2)?.direction;if(!k3)return null
    const k4=direction(U.map((x,i)=>x+h*k3[i]),k3)?.direction;if(!k4)return null
    return U.map((x,i)=>x+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]))
  }
  while(samples.at(-1).s<maxLength){
    const last=samples.at(-1),next=rk4(last.U,last.reference,step)
    const info=next&&direction(next,last.reference)
    if(!info||sense*(info.lambda-last.lambda)<=0)break
    samples.push({s:last.s+step,U:next,lambda:info.lambda,reference:info.direction})
  }
  if(samples.length<2)return null
  const at=s=>{
    if(!(s>=0&&s<=samples.at(-1).s))return null
    const k=Math.min(samples.length-2,Math.floor(s/step)),h=s-samples[k].s
    const U=h>0?rk4(samples[k].U,samples[k].reference,h):samples[k].U
    const info=U&&direction(U,samples[k].reference)
    return info?{U,lambda:info.lambda}:null
  }
  return {type:'rarefaction',family,base,side,samples,at,local:true,step}
}

/** Fan samples of a rarefaction piece between s = 0 and s = end, in propagation order. */
function fanStates(piece,end,count=24){
  const states=Array.from({length:count+1},(_,k)=>piece.at(end*k/count)?.U)
  if(states.some(q=>!q))return null
  return piece.side==='from'?states:states.reverse()
}

/** Root of the separation of branch pairing `key` near θ₀ for the jump from U₁. */
function followRoot(U1,theta0,key,p,{B,width,tolerance=1e-12}){
  const memo=new Map()
  const evaluate=theta=>{
    if(memo.has(theta))return memo.get(theta)
    const q=hugoniotPoint(U1,theta,p)
    const pairs=q&&manifoldSeparations(U1,q.right,q.speed,p,{B,key})
    const value=pairs?.find(x=>x.key===key)?.separation
    const result=Number.isFinite(value)?value:null
    memo.set(theta,result)
    return result
  }
  if(evaluate(theta0)===null)return null
  // Brackets of growing distance from θ₀, alternating sides, nearest first.
  let bracket=null
  for(let j=1;j<=6&&!bracket;j++)for(const sign of [1,-1]){
    const a=theta0+sign*width*(j-1)/6,b=theta0+sign*width*j/6
    const fa=evaluate(a),fb=evaluate(b)
    if(fa!==null&&fb!==null&&fa*fb<=0){bracket=sign>0?[a,b,fa,fb]:[b,a,fb,fa];break}
  }
  if(!bracket)return null
  // Illinois regula falsi: b is the latest iterate, a the retained end of the bracket.
  let [a,b,fa,fb]=bracket
  for(let i=0;i<60&&Math.abs(b-a)>tolerance&&fb!==0;i++){
    let c=(a*fb-b*fa)/(fb-fa)
    if(!(c>Math.min(a,b)&&c<Math.max(a,b)))c=(a+b)/2
    const fc=evaluate(c)
    if(fc===null)return null
    if(fc*fb<0){a=b;fa=fb}else fa/=2
    b=c;fb=fc
  }
  const theta=b
  // A sign change without a small separation is a jump of the branch, not a root.
  if(!(Math.abs(fb)<=1e-6))return null
  const q=hugoniotPoint(U1,theta,p)
  return q?{theta,U2:q.right,speed:q.speed}:null
}

/** Transitional partners U₂(s) of the states U₁(s) of one slow piece, by continuation. */
function trackPartners(piece,p,{B,seeds,maxAmplitude}){
  const tracks=[]
  const s0=piece.samples[0].s,s1=piece.samples.at(-1).s
  const start=piece.at(s0)
  if(!start)return tracks
  const initial=transitionalShocks(start.U,p,{side:'from',B,samples:seeds,maxAmplitude})
  for(const shock of initial.shocks){
    const track=[{s:s0,U1:start.U,theta:shock.theta,U2:shock.to,speed:shock.speed}]
    const key=shock.branches,sense=Math.sign(s1-s0),base=Math.abs(s1-s0)/32
    let s=s0,h=base
    while(sense*(s1-s)>0&&h>=base/256){
      const next=sense>0?Math.min(s1,s+h):Math.max(s1,s-h),U1=piece.at(next)?.U,last=track.at(-1)
      // Secant prediction of θ from the last two points of the track.
      const before=track.at(-2),predicted=before&&last.s!==before.s?
        last.theta+(last.theta-before.theta)*(next-last.s)/(last.s-before.s):last.theta
      const root=U1&&followRoot(U1,predicted,key,p,{B,width:.06,tolerance:1e-9})
      if(!root||Math.abs(root.theta-last.theta)>.1||norm(sub(root.U2,U1))>maxAmplitude||
        norm(sub(root.U2,last.U2))>.05*(1+norm(last.U2))){h/=2;continue}
      track.push({s:next,U1,...root})
      s=next;h=Math.min(base,h*1.5)
    }
    if(track.length>=2)tracks.push({key,points:track})
  }
  return tracks
}

/** Partner of U₁(s) on a track, re-solved near the interpolated direction. */
function partnerAt(piece,track,s,p,B){
  const points=track.points
  let k=points.findIndex(q=>q.s>=s)
  if(k<0)k=points.length-1
  const a=points[Math.max(0,k-1)],b=points[k],t=b.s===a.s?0:(s-a.s)/(b.s-a.s)
  const U1=piece.at(s)?.U
  return U1?{U1,...followRoot(U1,a.theta+t*(b.theta-a.theta),track.key,p,{B,width:.05})}:null
}

const lineCrossings=(A,Bpts)=>{
  const hits=[]
  for(let i=1;i<A.length;i++){
    const a=A[i-1].U,r=sub(A[i].U,a)
    for(let j=1;j<Bpts.length;j++){
      const c=Bpts[j-1].U,d=sub(Bpts[j].U,c),den=cross(r,d)
      if(Math.abs(den)<=1e-14*norm(r)*norm(d))continue
      const e=sub(c,a),t=cross(e,d)/den,u=cross(e,r)/den
      if(t>=0&&t<=1&&u>=0&&u<=1)hits.push({s:A[i-1].s+t*(A[i].s-A[i-1].s),phi:Bpts[j-1].s+u*(Bpts[j].s-Bpts[j-1].s)})
    }
  }
  return hits
}

/** Newton on G(s, φ) = U₂(s) − W₂(φ). */
function refineCrossing(slow,track,fast,seed,p,B,scale){
  let x=[seed.s,seed.phi]
  const G=y=>{
    const T=partnerAt(slow,track,y[0],p,B),W=fast.at(y[1])
    return T?.U2&&W?{T,W,value:sub(T.U2,W.U)}:null
  }
  for(let iteration=0;iteration<30;iteration++){
    const g=G(x)
    if(!g)return null
    if(norm(g.value)<=1e-11*scale)return {s:x[0],phi:x[1],...g}
    const hs=1e-7*(1+Math.abs(x[0])),hp=1e-7*(1+Math.abs(x[1]))
    const gs=G([x[0]+hs,x[1]]),gp=G([x[0],x[1]+hp])
    if(!gs||!gp)return null
    const J=[[(gs.value[0]-g.value[0])/hs,(gp.value[0]-g.value[0])/hp],[(gs.value[1]-g.value[1])/hs,(gp.value[1]-g.value[1])/hp]]
    const det=J[0][0]*J[1][1]-J[0][1]*J[1][0]
    if(!(Math.abs(det)>1e-300))return null
    const dx=[-(J[1][1]*g.value[0]-J[0][1]*g.value[1])/det,-(-J[1][0]*g.value[0]+J[0][0]*g.value[1])/det]
    let accepted=false
    for(let k=0;k<20&&!accepted;k++){
      const alpha=2**-k,y=[x[0]+alpha*dx[0],x[1]+alpha*dx[1]],gy=G(y)
      if(gy&&norm(gy.value)<norm(g.value)*(1-1e-4*alpha)){x=y;accepted=true}
    }
    if(!accepted)return null
  }
  return null
}

/**
 * Arc of the Hugoniot locus of U₁ from U₁ to the point of direction θ*: θ moves away
 * from θ* until the amplitude r(θ) reaches zero (the locus returns to U₁) without a
 * pole. Points ordered from U₁ to U₂; null when neither side closes.
 */
function hugoniotArc(U1,thetaStar,p,{steps=4000,count=120}={}){
  const start=hugoniotPoint(U1,thetaStar,p)
  if(!start)return null
  for(const sense of [1,-1]){
    const trail=[thetaStar]
    let previous=start.r,closed=false
    for(let k=1;k<=steps;k++){
      const theta=thetaStar+sense*Math.PI*k/steps,q=hugoniotPoint(U1,theta,p)
      if(!q||Math.abs(q.r)>4*Math.abs(start.r))break
      if(q.r*previous<=0){closed=true;break}
      trail.push(theta);previous=q.r
    }
    if(!closed)continue
    const thetas=trail.reverse()
    const stride=Math.max(1,Math.floor(thetas.length/count))
    const points=[[...U1],...thetas.filter((_,i)=>i%stride===0||i===thetas.length-1).map(theta=>hugoniotPoint(U1,theta,p)?.right).filter(valid)]
    points[points.length-1]=[...start.right]
    return points
  }
  return null
}

const letter={shock:'S',rarefaction:'R'}

/** Direction θ ∈ [0, π) of the jump from U₁ to U₂, as hugoniotPoint parametrizes it. */
const directionOf=(U1,U2)=>{
  let theta=Math.atan2(U2[1]-U1[1],U2[0]-U1[0])
  if(theta<0)theta+=Math.PI
  return theta>=Math.PI?theta-Math.PI:theta
}

/** States U₁(s) of a slow piece with U₁ ∈ H(W): sign changes of the Rankine–Hugoniot residual, bisected. */
function hugoniotRootsOn(slow,W,p){
  const FW=flux(W,p)
  const residual=U=>{const F=flux(U,p);return cross(sub(F,FW),sub(U,W))}
  const roots=[],samples=slow.samples
  const valueAt=x=>{const U=slow.at(x)?.U;return U?residual(U):NaN}
  const bisect=(lo,hi,flo)=>{
    for(let i=0;i<40;i++){
      const mid=(lo+hi)/2,value=valueAt(mid)
      if(!Number.isFinite(value))return
      if(flo*value<=0)hi=mid;else{lo=mid;flo=value}
    }
    const at=slow.at((lo+hi)/2)
    if(at&&norm(sub(at.U,W))>1e-9*(1+norm(W)))roots.push({s:(lo+hi)/2,U1:at.U})
  }
  const values=samples.map(q=>residual(q.U))
  for(let j=1;j<samples.length;j++){
    const a=values[j-1],b=values[j]
    if(a*b<=0&&Number.isFinite(a*b))bisect(samples[j-1].s,samples[j].s,a)
  }
  // Two roots between the same samples (near a fold, where U₁ turns sonic) leave no
  // sign change: a local minimum of |residual| at a sample is searched for a sign flip.
  for(let j=1;j+1<samples.length;j++){
    const [a,b,c]=[values[j-1],values[j],values[j+1]]
    if(!(a*b>0&&b*c>0&&Math.abs(b)<Math.abs(a)&&Math.abs(b)<=Math.abs(c)))continue
    let lo=samples[j-1].s,hi=samples[j+1].s
    const sign=Math.sign(b),g=x=>sign*valueAt(x),ratio=(Math.sqrt(5)-1)/2
    let x1=hi-ratio*(hi-lo),x2=lo+ratio*(hi-lo),g1=g(x1),g2=g(x2)
    for(let i=0;i<60&&Number.isFinite(g1)&&Number.isFinite(g2);i++){
      if(g1<0||g2<0)break
      if(g1<g2){hi=x2;x2=x1;g2=g1;x1=hi-ratio*(hi-lo);g1=g(x1)}else{lo=x1;x1=x2;g1=g2;x2=lo+ratio*(hi-lo);g2=g(x2)}
    }
    const [xm,gm]=g1<=g2?[x1,g1]:[x2,g2]
    if(!(gm<0))continue
    bisect(samples[j-1].s,xm,a)
    bisect(xm,samples[j+1].s,-sign*Math.abs(gm))
  }
  return roots.sort((x,y)=>x.s-y.s)
}

/**
 * Transitional jumps U₁ → U₂ with U₁ on the slow piece and U₂ on the fast piece:
 * along the fast piece (parameter φ) U₁(φ) solves the Rankine–Hugoniot condition
 * on the slow piece, and the separation of the invariant manifolds changes sign.
 * Complements the continuation in θ, which misses roots born inside a piece or
 * crossing the poles of r(θ), where the separation is flat in θ.
 */
function fibreCrossings(slow,fast,p,{B,maxSamples=160,minSamples=96,bisections=30,scale}){
  // About minSamples–maxSamples values of φ: coarse pieces are subdivided through
  // their exact parametrization (a short fast fan may hold the whole jump).
  const sampled=fast.samples.map(q=>q.s),stride=Math.max(1,Math.ceil(sampled.length/maxSamples))
  const coarse=sampled.filter((_,k)=>k%stride===0||k===sampled.length-1)
  const parts=Math.max(1,Math.ceil(minSamples/Math.max(1,coarse.length-1)))
  const phis=coarse.flatMap((phi,k)=>k+1<coarse.length?Array.from({length:parts},(_,j)=>phi+(coarse[k+1]-phi)*j/parts):[phi])
  // Roots U₁(φ) on the slow piece with their separations; with near (and key), only
  // the root closest to s = near among those where that pairing is defined.
  const evaluate=(phi,near=null,key=null)=>{
    const W=fast.at(phi)?.U
    if(!W)return []
    const roots=hugoniotRootsOn(slow,W,p).map(root=>{
      const d=sub(W,root.U1),F=sub(flux(W,p),flux(root.U1,p))
      const speed=(F[0]*d[0]+F[1]*d[1])/(d[0]*d[0]+d[1]*d[1])
      const pairs=manifoldSeparations(root.U1,W,speed,p,{B})
      return {phi,s:root.s,U1:root.U1,U2:W,speed,pairs:pairs?Object.fromEntries(pairs.map(q=>[q.key,q.separation])):null}
    })
    if(near===null)return roots
    const usable=key?roots.filter(q=>Number.isFinite(q.pairs?.[key])):roots
    return usable.length?[usable.reduce((a,b)=>Math.abs(a.s-near)<=Math.abs(b.s-near)?a:b)]:[]
  }
  // Two roots that merge and vanish between φ samples (a fold, where U₁ turns sonic):
  // the root is followed by bisection in φ up to the fold, where the separation may
  // change sign within a sliver narrower than the grid.
  const foldEdge=(a,phiGone,key)=>{
    let lo=a,hi=phiGone
    for(let i=0;i<40;i++){
      const mid=evaluate((lo.phi+hi)/2,lo.s,key)[0]
      if(mid&&norm(sub(mid.U1,lo.U1))<=.1*scale)lo=mid;else hi=(lo.phi+hi)/2
    }
    return lo
  }
  const crossings=[]
  // Sign change of one pairing between two evaluations of the same root: bisection.
  const refine=(a,b,key)=>{
    const fa=a.pairs?.[key],fb=b?.pairs?.[key]
    if(!(Number.isFinite(fa)&&Number.isFinite(fb))||fa*fb>0||b===a)return
    let lo=a,hi=b,flo=fa,last=Math.min(Math.abs(fa),Math.abs(fb)),ok=true
    for(let i=0;i<bisections;i++){
      const mid=evaluate((lo.phi+hi.phi)/2,(lo.s+hi.s)/2,key)[0],value=mid?.pairs?.[key]
      if(!Number.isFinite(value)){ok=false;break}
      last=Math.abs(value)
      if(flo*value<=0)hi=mid;else{lo=mid;flo=value}
    }
    // A jump of the separation (a branch switching sides) is not a root.
    if(!ok||!(last<=1e-4))return
    const root=Math.abs(lo.pairs[key])<=Math.abs(hi.pairs[key])?lo:hi
    crossings.push({s:root.s,phi:root.phi,key,
      T:{U1:root.U1,U2:root.U2,speed:root.speed,theta:directionOf(root.U1,root.U2)}})
  }
  // The same root of the residual on both ends: nearest s, a small step along the slow piece.
  const partner=(a,list)=>{
    const nearest=list.reduce((x,y)=>!x||Math.abs(y.s-a.s)<Math.abs(x.s-a.s)?y:x,null)
    return nearest&&norm(sub(nearest.U1,a.U1))<=.1*scale?nearest:null
  }
  let before=evaluate(phis[0])
  for(let k=1;k<phis.length;k++){
    const after=evaluate(phis[k])
    // Roots that vanish towards φₖ, or appear from φₖ₋₁, end at a fold: followed to its edge.
    for(const [list,other,towards] of [[before,after,phis[k]],[after,before,phis[k-1]]]){
      for(const a of list){
        if(!a.pairs)continue
        const b=partner(a,other)
        if(b&&list===after)continue
        for(const key of Object.keys(a.pairs))refine(a,b??foldEdge(a,towards,key),key)
      }
    }
    before=after
  }
  return crossings
}

/** Assemble and check one chain; returns a 'transitional-chain' candidate or a rejection. */
function assemble(left,right,slow,fast,crossing,p,B,scale){
  const {s,phi,T}=crossing
  const U1=T.U1,U2=T.U2
  const tiny=1e-9*scale
  const segments=[]
  if(norm(sub(U1,left))>tiny){
    if(slow.type==='shock'){
      const d=directShockDiagnostic(left,U1,p)
      if(!d.rankineHugoniot)return {status:'rh-unverified',wave:'W1'}
      segments.push({type:'shock',family:'slow',from:[...left],to:[...U1],speed:d.speed})
    }else{
      const states=fanStates(slow,s)
      if(!states)return {status:'fan-integration-failed',wave:'W1'}
      states[0]=[...left];states[states.length-1]=[...U1]
      const speeds=states.map(U=>stateCharacteristicDirection(U,p,'slow')?.lambda)
      segments.push({type:'rarefaction',family:'slow',from:[...left],to:[...U1],states,speeds})
    }
  }
  // When U₂ lies on a branch of the locus that meets U₁ only through infinity, the
  // jump is drawn as its chord, flagged as such.
  const arc=hugoniotArc(U1,T.theta,p)
  segments.push({type:'shock',family:'transitional',from:[...U1],to:[...U2],speed:T.speed,transitional:true,
    arc:arc?{status:'exact-hugoniot-parametrization',points:arc}:{status:'detached-branch-chord',points:[[...U1],[...U2]]}})
  if(norm(sub(right,U2))>tiny){
    if(fast.type==='shock'){
      const d=directShockDiagnostic(U2,right,p)
      if(!d.rankineHugoniot)return {status:'rh-unverified',wave:'W2'}
      segments.push({type:'shock',family:'fast',from:[...U2],to:[...right],speed:d.speed})
    }else{
      const states=fanStates(fast,phi)
      if(!states)return {status:'fan-integration-failed',wave:'W2'}
      states[0]=[...U2];states[states.length-1]=[...right]
      const speeds=states.map(U=>stateCharacteristicDirection(U,p,'fast')?.lambda)
      segments.push({type:'rarefaction',family:'fast',from:[...U2],to:[...right],states,speeds})
    }
  }
  for(const q of segments)if(q.type==='rarefaction'&&!q.speeds.every((v,i)=>Number.isFinite(v)&&(i===0||v>=q.speeds[i-1]-1e-9*(1+Math.abs(v)))))
    return {status:'fan-reversal',family:q.family,speeds:q.speeds,s}
  const range=q=>q.type==='rarefaction'?[q.speeds[0],q.speeds.at(-1)]:[q.speed,q.speed]
  for(let i=1;i<segments.length;i++){
    const a=range(segments[i-1])[1],b=range(segments[i])[0]
    if(!(a<=b+1e-9*(1+Math.abs(a)+Math.abs(b))))return {status:'unordered-speeds',gap:b-a}
  }
  const profile=viscousProfile(U1,U2,T.speed,p,{B,arrivalFraction:5e-3})
  if(profile.status!=='connected'||profile.kind!=='undercompressive')return {status:'transitional-orbit-unconfirmed',profile:profile.status}
  const pattern=segments.map(q=>q.transitional?'T':letter[q.type]).join('')
  const fans=segments.filter(q=>q.type==='rarefaction'),shocks=segments.filter(q=>q.type==='shock')
  const states=[left,...segments.map(q=>q.to)].map(U=>[...U])
  return {status:'sampled-candidate',kind:'transitional-chain',pattern,left:[...left],middle:[...U1],right:[...right],states,
    segments,fans,shocks,contacts:[],transitional:{from:[...U1],to:[...U2],speed:T.speed,theta:T.theta,branches:crossing.key,
      orbit:profile.path,relativeMiss:profile.relativeMiss},
    fanStates:fans[0]?.states??[],fanSpeeds:fans[0]?.speeds??[],
    evidence:{status:'transitional-chain-numerically-compatible',geometry:'exact-hugoniot-states-and-sampled-fans',
      lax:'strict-lax-at-classical-shocks',fan:fans.length?'sampled-speed-and-tangent-compatible':'not-applicable',
      viscousProfile:'saddle-connection-numerically-confirmed',liu:'not-evaluated',entropyCertified:false},
    provenance:{kind:'transitional-chain',pattern,waves:segments.map((q,i)=>({type:q.type,family:q.family,speed:q.speed,
      from:i===0?'U_L':`U_${i}`,to:i===segments.length-1?'U_R':`U_${i+1}`,speedStart:q.speeds?.[0],speedEnd:q.speeds?.at(-1),
      origin:q.transitional?'saddle-connection-continuation':q.type==='shock'?'exact-hugoniot':'sampled-characteristic-branch'})),entropyCertified:false},
    search:{complete:false,viscosity:'identity'},entropyCertified:false}
}

/**
 * Bounded search of Riemann chains with one transitional shock (B = I).
 * Returns {candidates, report} like the other constructors.
 */
export function searchTransitionalChains(states,p,{B=identityViscosity,shockSamples=720,seeds=120,maxAmplitude=null,
  rarefactionSteps=160,maxCandidates=12,fibres=true}={}){
  const left=states?.left,right=states?.right
  if(!valid(left)||!valid(right))return {candidates:[],report:{status:'invalid-input',complete:false}}
  const scale=1+Math.max(norm(left),norm(right))
  const amplitude=maxAmplitude??4*scale
  const step=amplitude/rarefactionSteps
  const slowPieces=[...shockPieces(left,p,{family:'slow',side:'from',samples:shockSamples,maxAmplitude:amplitude}),
    rarefactionPiece(left,p,{family:'slow',side:'from',step,maxLength:amplitude})].filter(Boolean)
  const fastPieces=[...shockPieces(right,p,{family:'fast',side:'into',samples:shockSamples,maxAmplitude:amplitude}),
    rarefactionPiece(right,p,{family:'fast',side:'into',step,maxLength:amplitude})].filter(Boolean)
  const report={status:'no-candidates-found',complete:false,slowPieces:slowPieces.length,fastPieces:fastPieces.length,
    tracks:0,crossings:0,refined:0,fibreCrossings:0,rejected:[],options:{shockSamples,seeds,maxAmplitude:amplitude,rarefactionSteps}}
  const candidates=[]
  for(const slow of slowPieces){
    // Each piece is followed from its sample closest to U_L.
    const piece=slow.type==='shock'&&norm(sub(slow.samples.at(-1).U,left))<norm(sub(slow.samples[0].U,left))
      ?{...slow,samples:[...slow.samples].reverse()}:slow
    const tracks=trackPartners(piece,p,{B,seeds,maxAmplitude:amplitude})
    report.tracks+=tracks.length
    for(const track of tracks){
      const curve=track.points.map(q=>({s:q.s,U:q.U2}))
      for(const fast of fastPieces){
        for(const seed of lineCrossings(curve,fast.samples)){
          report.crossings++
          const crossing=refineCrossing(piece,track,fast,seed,p,B,scale)
          if(!crossing){report.rejected.push({status:'newton-failed',pattern:letter[slow.type]+'T'+letter[fast.type]});continue}
          report.refined++
          const candidate=assemble(left,right,piece,fast,{...crossing,key:track.key},p,B,scale)
          if(candidate.status!=='sampled-candidate'){report.rejected.push({...candidate,pattern:letter[slow.type]+'T'+letter[fast.type]});continue}
          if(candidates.some(q=>q.pattern===candidate.pattern&&q.states.length===candidate.states.length&&
            q.states.every((U,i)=>norm(sub(U,candidate.states[i]))<=1e-6*scale)))continue
          candidates.push(candidate)
          if(candidates.length>=maxCandidates){report.limitReached=true;break}
        }
      }
    }
    if(!fibres)continue
    for(const fast of fastPieces){
      for(const crossing of fibreCrossings(piece,fast,p,{B,scale})){
        report.fibreCrossings++
        const candidate=assemble(left,right,piece,fast,crossing,p,B,scale)
        if(candidate.status!=='sampled-candidate'){report.rejected.push({...candidate,pattern:letter[slow.type]+'T'+letter[fast.type]});continue}
        if(candidates.some(q=>q.pattern===candidate.pattern&&q.states.length===candidate.states.length&&
          q.states.every((U,i)=>norm(sub(U,candidate.states[i]))<=1e-4*scale)))continue
        candidates.push(candidate)
        if(candidates.length>=maxCandidates){report.limitReached=true;break}
      }
    }
  }
  report.status=candidates.length?'candidates-found':report.crossings||report.fibreCrossings?'inconclusive':'no-candidates-found'
  return {candidates,report}
}
