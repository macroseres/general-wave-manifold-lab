import {jacobian} from '../flux/quadraticFlux.js'
import {refineWaveIntersection} from './waveIntersectionCorrector.js'
import {integralCurveOnSegment,interpolateCharacteristicSegment,stateCharacteristicDirection} from '../rarefaction/stateIntegralCurves.js'
import {boundedSearchReport,recordSearchAttempt,finishSearchReport} from './boundedSearchReport.js'
import {quadraticSonicPartners} from './sonicPartners.js'
import {sampledRarefactionPrefix} from './rarefactionPairCandidates.js'
import {intersectWavePolylines} from './mixedWaveChains.js'
import {constantContactDirections,constantContactConnection,contactDirectionsAt} from './contactChainCandidates.js'
import {classifyLaxShock} from './twoShockFamilyEvidence.js'
import {sonicShockAdmissibility} from './sonicShockAdmissibility.js'
import {speedScale} from '../numerics/speedScale.js'
import {correctForwardHugoniotPoint} from './forwardHugoniotContinuation.js'
import {exactHugoniotArc,outerSonicStates} from './outerSonicStates.js'
import {riemannMonotoneRarefactions} from '../rarefaction/monotoneBranches.js'
import {scaledConstructionSampling} from './stateConstructionSampling.js'

const coords=q=>Array.isArray(q)?q:[q?.u,q?.v]
const valid=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const defaults={stateTolerance:1e-6,speedTolerance:1e-7,tangentTolerance:.15,
  maxSourceSamples:64,maxCandidates:24,maxBranchCount:12,maxIterations:12,matchTolerance:.35}
const interval=s=>s.type==='rarefaction'?[s.speeds[0],s.speeds.at(-1)]:[s.speed,s.speed]

// How a state between two samples of a fan is read: on the chord, on the cubic
// through both tangents, or on the integral curve itself.
const fanReaders={cubic:interpolateCharacteristicSegment,
  exact:(a,b,t,p,family)=>integralCurveOnSegment(a,b,t,p,family,{steps:16})}

function sourceAt(branch,index,p,reader=interpolateCharacteristicSegment){
  const i=Math.min(branch.points.length-2,Math.max(0,Math.floor(index))),t=index-i
  const a=coords(branch.points[i]),b=coords(branch.points[i+1])
  return p?reader(a,b,t,p,branch.family):a.map((v,j)=>v+t*(b[j]-v))
}

function compositeCurves(branch,p,options,report){
  const curves=[],stride=Math.max(1,Math.ceil((branch.points.length-1)/(options.maxSourceSamples-1)))
  let active=[]
  for(let index=0;index<branch.points.length;index=Math.min(branch.points.length-1,index+stride)){
    const U=coords(branch.points[index]),roots=quadraticSonicPartners(U,p,branch.family,branch.side),next=[],used=new Set()
    for(const curve of active){
      const previous=curve.nodes.at(-1).point
      const candidates=roots.map((q,i)=>({q,i,d:distance(previous,q.point)})).filter(q=>!used.has(q.i)).sort((a,b)=>a.d-b.d)
      const best=candidates[0]
      if(best&&best.d<=options.matchTolerance*(1+Math.hypot(...previous))){
        curve.nodes.push({index,point:best.q.point});used.add(best.i);next.push(curve)
      }
    }
    for(let i=0;i<roots.length;i++)if(!used.has(i)&&curves.length<options.maxBranchCount){
      const curve={type:'K',side:branch.side,family:branch.family,source:branch,nodes:[{index,point:roots[i].point}]}
      curves.push(curve);next.push(curve)
    }
    active=next
    if(index===branch.points.length-1)break
  }
  if(report){report.sonicCurves=(report.sonicCurves??0)+curves.filter(c=>c.nodes.length>=2).length
    if(curves.length>=options.maxBranchCount)report.branchLimitReached=true}
  return curves.filter(c=>c.nodes.length>=2).map(c=>({...c,points:c.nodes.map(q=>q.point)}))
}

// Discovery tools reuse the same sampled K geometry as the default constructor.
export function sampledCompositeCurves(branch,p,options={}){
  return compositeCurves(branch,p,{...defaults,...options})
}

function pointOn(curve,x,p,refineFans,reader=interpolateCharacteristicSegment){
  const i=Math.min(curve.points.length-2,Math.max(0,Math.floor(x))),t=x-i
  const a=coords(curve.points[i]),b=coords(curve.points[i+1]),linear=a.map((v,j)=>v+t*(b[j]-v))
  if(curve.type==='S'){
    const scale=1+Math.hypot(...curve.anchor)+Math.hypot(...linear)
    const correction=correctForwardHugoniotPoint(curve.anchor,linear,p,
      {maxCorrection:Math.max(1e-8,distance(a,b)/4)/scale,tolerance:1e-12})
    return correction.point?{point:correction.point,index:x,at:x}:null
  }
  // An outer K is the fan that leaves its sonic state; its shock is fixed.
  if(curve.type!=='K'||curve.outer){
    const point=refineFans&&(curve.type==='R'||curve.outer)?reader(a,b,t,p,curve.family):linear
    return point?{point,index:x,at:x}:null
  }
  const index=curve.nodes[i].index+t*(curve.nodes[i+1].index-curve.nodes[i].index)
  const sonic=sourceAt(curve.source,index,refineFans?p:null,reader)
  if(!sonic)return null
  const roots=quadraticSonicPartners(sonic,p,curve.family,curve.side)
  roots.sort((a,b)=>distance(a.point,linear)-distance(b.point,linear))
  return roots.length?{point:roots[0].point,index,at:x,sonic,shock:roots[0]}:null
}

// Scalar Hugoniot function of a quadratic flux: g(U)=0 exactly on H(anchor).
// F(U)-F(A)=J((U+A)/2)(U-A) holds exactly for quadratic F and avoids the
// cancellation of F(U)-F(A) when |U| is large (k=-1000 has u≈450).
function hugoniotResidual(U,anchor,p){
  const du=[U[0]-anchor[0],U[1]-anchor[1]],J=jacobian([(U[0]+anchor[0])/2,(U[1]+anchor[1])/2],p)
  const dF=[J[0][0]*du[0]+J[0][1]*du[1],J[1][0]*du[0]+J[1][1]*du[1]]
  return (dF[0]*du[1]-dF[1]*du[0])/((1+Math.hypot(...dF))*(1+Math.hypot(...du)))
}

// quadraticSonicPartners solves its cubic without polishing (see
// polynomialRoots.js), so K points carry errors of order 1e-7. Polish the
// partner direction with Newton on the same homogeneous cubic; used only by the
// tangent path and the exact correction below: established K candidates keep
// the sampled partner.
function polishSonicPartner(U,V,p,family){
  const eigen=stateCharacteristicDirection(U,p,family)
  if(!eigen)return null
  const J=jacobian(U,p),s=eigen.lambda
  const B=r=>[(J[0][0]-s)*r[0]+J[0][1]*r[1],J[1][0]*r[0]+(J[1][1]-s)*r[1]]
  const H=([x,y])=>[2*(p.a20*x*x+p.a11*x*y+p.a02*y*y),2*(p.b20*x*x+p.b11*x*y+p.b02*y*y)]
  const d=[V[0]-U[0],V[1]-U[1]],finite=Math.abs(d[1])>=Math.abs(d[0])
  const direction=x=>finite?[x,1]:[1,x]
  const f=x=>{const r=direction(x),b=B(r),h=H(r);return b[0]*h[1]-b[1]*h[0]}
  let x=finite?d[0]/d[1]:d[1]/d[0]
  for(let k=0;k<8;k++){
    const h=1e-7*(1+Math.abs(x)),slope=(f(x+h)-f(x-h))/(2*h)
    if(!(Math.abs(slope)>0))break
    const step=f(x)/slope
    x-=step
    if(Math.abs(step)<=1e-15*(1+Math.abs(x)))break
  }
  const raw=direction(x),norm=Math.hypot(...raw),r=raw.map(v=>v/norm),h=H(r),b=B(r),den=h[0]**2+h[1]**2
  if(!(den>0))return null
  const a=-2*(b[0]*h[0]+b[1]*h[1])/den,W=U.map((v,i)=>v+a*r[i])
  return W.every(Number.isFinite)&&distance(W,V)<=1e-5*(1+Math.hypot(...V))?W:null
}

function polishedPointOn(curve,x,p,refineFans,reader){
  const e=pointOn(curve,x,p,refineFans,reader)
  if(!e?.shock||!e.sonic)return e
  const W=polishSonicPartner(e.sonic,e.point,p,curve.family)
  return W?{...e,point:W,shock:{...e.shock,point:W}}:e
}

const neighbouringCells=[-1,0,1].flatMap(i=>[-1,0,1].map(j=>[i,j])).filter(([i,j])=>i||j)
  .sort((a,b)=>Math.abs(a[0])+Math.abs(a[1])-Math.abs(b[0])-Math.abs(b[1]))

/** Crossing of two block curves that both read a fan. The cubic between samples
 * finds it; the integral curve then corrects it, since next to the coincidence
 * the cubic is off by more than the tolerance of the middle state. When the
 * cubic finds nothing in the cell where the chords cross, the exact curves are
 * tried there and in the neighbouring ones. */
function refineOnFans(a,b,hit,p,options){
  const refine=(start,evaluate)=>refineWaveIntersection(a,b,start,evaluate,options)
  const exact=start=>refine(start,(curve,index)=>polishedPointOn(curve,index,p,true,fanReaders.exact))
  const first=refine(hit,(curve,index)=>pointOn(curve,index,p,true,fanReaders.cubic))
  if(first)return exact({aIndex:first.A.at,bIndex:first.B.at})??first
  const own=exact(hit)
  if(own)return own
  for(const [i,j] of neighbouringCells){
    const aIndex=Math.floor(hit.aIndex)+i+.5,bIndex=Math.floor(hit.bIndex)+j+.5
    if(aIndex<0||bIndex<0||aIndex>a.points.length-1||bIndex>b.points.length-1)continue
    const found=exact({aIndex,bIndex})
    if(found)return found
  }
  return null
}

// Gauss-Newton projection onto H(anchor): the sampled sonic partner that
// defines K carries an error of order 1e-7, which is too coarse for the strict
// RH check of the adjacent shock (1e-8).
function projectOntoHugoniot(U,anchor,p,{iterations=8,tolerance=1e-15}={}){
  let x=[...U]
  const raw=V=>{
    const du=[V[0]-anchor[0],V[1]-anchor[1]],J=jacobian([(V[0]+anchor[0])/2,(V[1]+anchor[1])/2],p)
    return (J[0][0]*du[0]+J[0][1]*du[1])*du[1]-(J[1][0]*du[0]+J[1][1]*du[1])*du[0]
  }
  for(let k=0;k<iterations;k++){
    const g=raw(x),h=1e-7*(1+Math.hypot(...x))
    const grad=[(raw([x[0]+h,x[1]])-raw([x[0]-h,x[1]]))/(2*h),(raw([x[0],x[1]+h])-raw([x[0],x[1]-h]))/(2*h)]
    const n2=grad[0]**2+grad[1]**2
    if(!(n2>0))break
    const step=[g*grad[0]/n2,g*grad[1]/n2]
    x=[x[0]-step[0],x[1]-step[1]]
    if(Math.hypot(...step)<=tolerance*(1+Math.hypot(...x)))break
  }
  return x.every(Number.isFinite)?x:null
}

/** Near a tangency between K and H(anchor) the sampled chords cross where the
 * exact curves do not, and the 2D corrector confined to one chord fails. The
 * Hugoniot side is the zero set of the scalar g above, so follow the exact K
 * curve and solve g(K(x))=0 by sign change and bisection. Returns every root. */
function compositeHugoniotRoots(curve,anchor,p,refineFans,{perNode=8,bisections=80}={}){
  const last=curve.points.length-1,lo=0,hi=last,subdivisions=Math.max(1,last*perNode)
  const at=x=>{
    const e=polishedPointOn(curve,x,p,refineFans)
    return e&&valid(e.point)?{e,g:hugoniotResidual(e.point,anchor,p)}:null
  }
  const roots=[]
  let prevX=lo,prev=at(lo)
  for(let j=1;j<=subdivisions;j++){
    const x=lo+(hi-lo)*j/subdivisions,cur=at(x)
    if(prev&&cur&&Math.sign(prev.g)!==Math.sign(cur.g)){
      let a=prevX,b=x,ga=prev.g,mid=null
      for(let k=0;k<bisections&&b-a>1e-14*(1+Math.abs(a));k++){
        const m=(a+b)/2
        mid=at(m)
        if(!mid)break
        if(Math.sign(mid.g)===Math.sign(ga)){a=m;ga=mid.g}else b=m
      }
      if(mid)roots.push(mid.e)
    }
    prevX=x;prev=cur
  }
  return roots
}

function blockAt(curve,evaluation,middle,anchor,p,options,reject=()=>{}){
  const left=curve.side==='left',from=left?anchor:middle,to=left?middle:anchor
  if(curve.type==='C'){
    const contact=constantContactConnection(from,to,p,curve.family,options,[curve.model])
    if(!contact)reject('contact-connection-unverified')
    return contact?{type:'C',segments:[contact]}:null
  }
  if(curve.type==='S'){
    const q=classifyLaxShock(from,to,p)
    if(!q.families.includes(curve.family))reject('strict-lax-failed')
    return q.families.includes(curve.family)?{type:'S',segments:[{type:'shock',family:curve.family,from:[...from],to:[...to],
      states:[[...from],[...to]],speed:q.shock.speed,relativeResidual:q.shock.relativeResidual}]}:null
  }
  const inner=curve.type==='K'&&!curve.outer
  const source=inner?curve.source:curve
  const junction=inner?evaluation.sonic:middle
  const fan=sampledRarefactionPrefix(source,evaluation.index,junction,p,!left,options)
  if(!fan){reject('fan-prefix-unverified');return null}
  const rare={type:'rarefaction',...fan,from:[...fan.states[0]],to:[...fan.states.at(-1)]}
  if(curve.type==='R')return {type:'R',segments:[rare]}
  if(curve.outer){
    // S1 R1 from U_L or R2 S2 into U_R: the shock joins the datum to the sonic state V.
    const V=curve.sonic.point
    const jump={type:'shock',family:curve.family,from:left?[...anchor]:[...V],to:left?[...V]:[...anchor],
      speed:curve.sonic.speed,relativeResidual:curve.sonic.relativeResidual,sonicSide:curve.sonic.sonicSide,weakLax:curve.sonic.evidence}
    const check=sonicShockAdmissibility(jump.from,jump.to,p,curve.family,jump.sonicSide,
      {tolerance:options.stateTolerance,rhTolerance:options.stateTolerance})
    if(!check.passes){reject('sonic-shock-unverified');return null}
    jump.speed=check.speed;jump.relativeResidual=check.rhResidual;jump.weakLax=check
    // Liu is read along the exact Hugoniot arc of the datum, from the datum to V:
    // forward along H(U_L) for S1 R1, backward along H(U_R) for R2 S2.
    const arc=exactHugoniotArc(anchor,V,p)
    return {type:'K',family:curve.family,segments:left?[jump,rare]:[rare,jump],
      sonicJunction:[...V],construction:left?'shock-rarefaction':'rarefaction-shock',outer:true,
      liuArc:arc?{status:'numerically-connected',reverse:!left,family:curve.family,points:arc}:null}
  }
  const shock=evaluation.shock
  if(!shock||distance(shock.point,middle)>options.stateTolerance){reject('sonic-endpoint-unverified');return null}
  const jump={type:'shock',family:curve.family,from:left?[...junction]:[...middle],to:left?[...middle]:[...junction],
    speed:shock.speed,relativeResidual:shock.relativeResidual,sonicSide:shock.sonicSide,weakLax:shock.evidence}
  const check=sonicShockAdmissibility(jump.from,jump.to,p,curve.family,shock.sonicSide,
    {tolerance:options.stateTolerance,rhTolerance:options.stateTolerance})
  if(!check.passes||Math.abs(check.speed-jump.speed)>options.stateTolerance*speedScale(p,jump.speed,check.speed)){reject('sonic-shock-unverified');return null}
  jump.relativeResidual=check.rhResidual;jump.weakLax=check
  return {type:'K',family:curve.family,segments:left?[rare,jump]:[jump,rare],
    sonicJunction:[...junction],construction:left?'rarefaction-shock':'shock-rarefaction'}
}

/** Search the seven pairs containing K. Every composite orientation is
 * supported: R1 S1 and S1 R1 from U_L, S2 R2 and R2 S2 into U_R. In the
 * inner orientations (R1 S1, S2 R2) the fan touches the datum and the shock
 * is sonic at the fan end; in the outer ones (S1 R1, R2 S2) the shock touches
 * the datum and is sonic at the state V where the fan starts. No entropy
 * assertion.
 */
export function compositeBlockChainCandidates(states,rarefactions,hugoniot,p,options={},report=null){
  const note=(pattern,status,detail)=>recordSearchAttempt(report,pattern,status,detail)
  const {left,right}=states??{},opts={...defaults,...options}
  if(!valid(left)||!valid(right)||!Number.isInteger(opts.maxSourceSamples)||opts.maxSourceSamples<2||
    !Number.isInteger(opts.maxCandidates)||opts.maxCandidates<1||
    !['stateTolerance','speedTolerance','tangentTolerance','matchTolerance'].every(k=>Number.isFinite(opts[k])&&opts[k]>0)||
    !Number.isInteger(opts.maxBranchCount)||opts.maxBranchCount<1||!Number.isInteger(opts.maxIterations)||opts.maxIterations<1){note('Entradas','invalid-input');return []}
  const sides={left:[],right:[]}
  for(const side of ['left','right']){
    const family=side==='left'?'slow':'fast',anchor=states[side]
    for(const branch of rarefactions??[])if(branch.side===side&&branch.family===family&&branch.points?.length>1&&
      valid(coords(branch.points[0]))&&distance(coords(branch.points[0]),anchor)<=opts.stateTolerance){
      sides[side].push({...branch,type:'R'},...compositeCurves(branch,p,opts,report))
    }
    sides[side].push(...(hugoniot?.[side]??[]).filter(q=>q.points?.length>1).map(q=>({...q,type:'S',side,family,anchor})))
    if(opts.outerComposites!==false)for(const sonic of outerSonicStates(anchor,p,side)){
      let outer=0
      for(const branch of riemannMonotoneRarefactions({[side]:sonic.point},p,scaledConstructionSampling(states)))
        if(branch.side===side&&branch.family===family&&branch.points?.length>1){
          sides[side].push({...branch,type:'K',outer:true,sonic});outer++
        }
      if(report&&outer)report.outerComposites=(report.outerComposites??0)+outer
    }
  }
  if(![...sides.left,...sides.right].some(q=>q.type==='K')){note('RK, SK, CK, KR, KS, KC, KK','no-sampled-composite-curve');return []}
  const allPoints=[...sides.left,...sides.right].flatMap(q=>q.points.map(coords)).filter(valid)
  const globalContacts=constantContactDirections(p)
  for(const side of ['left','right']){
    const anchor=states[side]
    const models=contactDirectionsAt(anchor,p,opts,globalContacts)
    const span=1+allPoints.reduce((m,q)=>Math.max(m,distance(q,anchor)),0)
    for(const model of models){
      sides[side].push({type:'C',side,family:side==='left'?'slow':'fast',model,
        points:[-span,span].map(t=>anchor.map((v,i)=>v+t*model.direction[i]))})
    }
  }
  const result=[],hugoniotRootsDone=new Set()
  for(const a of sides.left)for(const b of sides.right){
    if(a.type!=='K'&&b.type!=='K')continue
    const pattern=a.type+b.type
    if(opts.onlyPattern&&pattern!==opts.onlyPattern)continue
    const hits=intersectWavePolylines(a.points,b.points)
    if(!hits.length)note(pattern,'no-sampled-intersection')
    const work=hits.map(hit=>({hit}))
    // KS and SK: add the exact roots of the Hugoniot function along K, once per K curve.
    if((pattern==='KS'||pattern==='SK')){
      const kCurve=a.type==='K'?a:b
      if(!hugoniotRootsDone.has(kCurve)){
        hugoniotRootsDone.add(kCurve)
        const anchor=a.type==='K'?right:left
        {const exact=compositeHugoniotRoots(kCurve,anchor,p,true);for(const e of exact.length?exact:compositeHugoniotRoots(kCurve,anchor,p,false))work.push({root:e})}
      }
    }
    for(const {hit,root} of work){
      // Keep the established sampled refinement for these blocks at large |k|,
      // where the existing seeds were tuned against the sampled junction.
      const refineComposite=['KC','CK','KK','KS','SK'].includes(pattern)&&
        Math.abs(p.b02)<=5&&Math.abs(p.a20)<=5
      const mixedFan=pattern==='KR'||pattern==='RK'||refineComposite
      const junctionTolerance=mixedFan||a.type==='S'||b.type==='S'?Math.min(opts.stateTolerance,1e-10):opts.stateTolerance
      const junctions=[]
      if(root){
        const middle=projectOntoHugoniot(root.point,a.type==='K'?right:left,p)
        if(!middle||distance(middle,root.point)>opts.stateTolerance){note(pattern,'hugoniot-projection-failed',{middle:root.point});continue}
        const other={point:middle}
        junctions.push({refined:a.type==='K'?{A:root,B:other}:{A:other,B:root},middle,exactHugoniot:true})
      }else{
      const refined=(mixedFan?refineOnFans(a,b,hit,p,{...opts,junctionTolerance}):null)??
        refineWaveIntersection(a,b,hit,(curve,index)=>pointOn(curve,index,p,false),{...opts,junctionTolerance})
      if(refined){
        // Keep the exactly reconstructed sonic partner as the shared junction
        // when the opposing wave is a sampled fan.
        junctions.push({refined,middle:mixedFan&&pattern!=='KK'?(a.type==='K'?refined.A.point:refined.B.point):refined.middle})
      }
      if(!junctions.length){note(pattern,'intersection-refinement-failed',{middle:hit.point});continue}
      }
      for(const {refined,middle,exactHugoniot} of junctions){
      let failure=null
      const reject=status=>{failure??=status}
      const A=blockAt(a,refined.A,middle,left,p,opts,reject),B=blockAt(b,refined.B,middle,right,p,opts,reject)
      if(!A||!B){note(pattern,failure??'block-unverified',{middle});continue}
      const leftSegment=A.segments.at(-1),rightSegment=B.segments[0]
      // In KK, both adjacent segments are sonic shocks. Their characteristic
      // speeds can disagree with RH by more than the minimum ordering gap.
      const leftSpeed=pattern==='KK'&&leftSegment.weakLax?leftSegment.weakLax.speed:interval(leftSegment)[1]
      const rightSpeed=pattern==='KK'&&rightSegment.weakLax?rightSegment.weakLax.speed:interval(rightSegment)[0]
      const gap=rightSpeed-leftSpeed
      if(!(gap>opts.speedTolerance*speedScale(p,leftSpeed,rightSpeed))){note(pattern,'speed-ordering-unverified',{middle,speedGap:gap});continue}
      if(result.some(q=>q.pattern===pattern&&distance(q.middle,middle)<=opts.stateTolerance&&
        q.blocks.every((block,i)=>block.type!=='K'||distance(block.sonicJunction,[A,B][i].sonicJunction)<=opts.stateTolerance))){note(pattern,'duplicate-middle',{middle});continue}
      const segments=[...A.segments,...B.segments],fans=segments.filter(q=>q.type==='rarefaction')
      const internalLiuArcs=[A,B].flatMap((block,blockIndex)=>block.liuArc?[{blockIndex,
        segmentIndex:(blockIndex?A.segments.length:0)+block.segments.findIndex(q=>q.type==='shock'),arc:block.liuArc}]:[])
      result.push({kind:'composite-chain',status:'sampled-candidate',pattern,left:[...left],middle:[...middle],right:[...right],
        blocks:[A,B],segments,fans,shocks:segments.filter(q=>q.type==='shock'),contacts:segments.filter(q=>q.type==='contact'),
        evidence:{status:'composite-blocks-numerically-compatible',geometry:'state-sonic-equations-and-sampled-curves',
          lax:'weak-lax-at-sonic-shocks',fan:'sampled-speed-and-tangent-compatible',liu:'not-evaluated',
          ...(internalLiuArcs.length?{internalLiuArcs}:{}),entropyCertified:false},
        provenance:{kind:'composite-chain',pattern,intersection:exactHugoniot?'hugoniot-root-on-composite':'locally-refined-block-intersection',
          waves:segments.map((q,i)=>({type:q.type,family:q.family,speed:q.speed,
            from:i===0?'U_L':`U_${i}`,to:i===segments.length-1?'U_R':`U_${i+1}`,
            speedStart:q.speeds?.[0],speedEnd:q.speeds?.at(-1),
            origin:q.type==='shock'?'state-sonic-or-hugoniot':'sampled-characteristic-branch'})),entropyCertified:false},
        search:{complete:false,options:{...opts},orientations:['slow-RS','slow-SR','fast-SR','fast-RS']},entropyCertified:false})
      note(pattern,'sampled-candidate',{middle,speedGap:gap})
      if(result.length>=opts.maxCandidates){if(report)report.limitReached=true;return result}
      }
    }
  }
  return result
}

export function searchCompositeBlockChains(states,rarefactions,hugoniot,p,options={}){
  const report=boundedSearchReport()
  return finishSearchReport(report,compositeBlockChainCandidates(states,rarefactions,hugoniot,p,options,report))
}
