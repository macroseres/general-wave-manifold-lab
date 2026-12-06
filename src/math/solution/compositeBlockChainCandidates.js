import {refineWaveIntersection} from './waveIntersectionCorrector.js'
import {interpolateCharacteristicSegment} from '../rarefaction/stateIntegralCurves.js'
import {boundedSearchReport,recordSearchAttempt,finishSearchReport} from './boundedSearchReport.js'
import {quadraticSonicPartners} from './sonicPartners.js'
import {sampledRarefactionPrefix} from './rarefactionPairCandidates.js'
import {intersectWavePolylines} from './mixedWaveChains.js'
import {constantContactDirections,constantContactConnection,contactDirectionsAt} from './contactChainCandidates.js'
import {classifyLaxShock} from './twoShockFamilyEvidence.js'
import {sonicShockAdmissibility} from './sonicShockAdmissibility.js'
import {correctForwardHugoniotPoint} from './forwardHugoniotContinuation.js'

const coords=q=>Array.isArray(q)?q:[q?.u,q?.v]
const valid=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const defaults={stateTolerance:1e-6,speedTolerance:1e-7,tangentTolerance:.15,
  maxSourceSamples:64,maxCandidates:24,maxBranchCount:12,maxIterations:12,matchTolerance:.35}
const interval=s=>s.type==='rarefaction'?[s.speeds[0],s.speeds.at(-1)]:[s.speed,s.speed]

function sourceAt(branch,index,p){
  const i=Math.min(branch.points.length-2,Math.max(0,Math.floor(index))),t=index-i
  const a=coords(branch.points[i]),b=coords(branch.points[i+1])
  return p?interpolateCharacteristicSegment(a,b,t,p,branch.family):a.map((v,j)=>v+t*(b[j]-v))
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

function pointOn(curve,x,p,refineFans){
  const i=Math.min(curve.points.length-2,Math.max(0,Math.floor(x))),t=x-i
  const a=coords(curve.points[i]),b=coords(curve.points[i+1]),linear=a.map((v,j)=>v+t*(b[j]-v))
  if(curve.type==='S'){
    const scale=1+Math.hypot(...curve.anchor)+Math.hypot(...linear)
    const correction=correctForwardHugoniotPoint(curve.anchor,linear,p,
      {maxCorrection:Math.max(1e-8,distance(a,b)/4)/scale,tolerance:1e-12})
    return correction.point?{point:correction.point,index:x}:null
  }
  if(curve.type!=='K'){
    const point=refineFans&&curve.type==='R'?interpolateCharacteristicSegment(a,b,t,p,curve.family):linear
    return point?{point,index:x}:null
  }
  const index=curve.nodes[i].index+t*(curve.nodes[i+1].index-curve.nodes[i].index)
  const sonic=sourceAt(curve.source,index,refineFans?p:null)
  if(!sonic)return null
  const roots=quadraticSonicPartners(sonic,p,curve.family,curve.side)
  roots.sort((a,b)=>distance(a.point,linear)-distance(b.point,linear))
  return roots.length?{point:roots[0].point,index,sonic,shock:roots[0]}:null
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
  const source=curve.type==='K'?curve.source:curve
  const junction=curve.type==='K'?evaluation.sonic:middle
  const fan=sampledRarefactionPrefix(source,evaluation.index,junction,p,!left,options)
  if(!fan){reject('fan-prefix-unverified');return null}
  const rare={type:'rarefaction',...fan,from:[...fan.states[0]],to:[...fan.states.at(-1)]}
  if(curve.type==='R')return {type:'R',segments:[rare]}
  const shock=evaluation.shock
  if(!shock||distance(shock.point,middle)>options.stateTolerance){reject('sonic-endpoint-unverified');return null}
  const jump={type:'shock',family:curve.family,from:left?[...junction]:[...middle],to:left?[...middle]:[...junction],
    speed:shock.speed,relativeResidual:shock.relativeResidual,sonicSide:shock.sonicSide,weakLax:shock.evidence}
  const check=sonicShockAdmissibility(jump.from,jump.to,p,curve.family,shock.sonicSide,
    {tolerance:options.stateTolerance,rhTolerance:options.stateTolerance})
  if(!check.passes||Math.abs(check.speed-jump.speed)>options.stateTolerance*(1+Math.abs(jump.speed))){reject('sonic-shock-unverified');return null}
  jump.relativeResidual=check.rhResidual;jump.weakLax=check
  return {type:'K',family:curve.family,segments:left?[rare,jump]:[jump,rare],
    sonicJunction:[...junction],construction:left?'rarefaction-shock':'shock-rarefaction'}
}

/** Search the seven pairs containing K. Supported K orientations are R-S on
 * the slow left family and S-R on the fast right family. No entropy assertion.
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
  }
  if(![...sides.left,...sides.right].some(q=>q.type==='K')){note('RK, SK, CK, KR, KS, KC, KK','no-sampled-composite-curve');return []}
  const allPoints=[...sides.left,...sides.right].flatMap(q=>q.points.map(coords)).filter(valid)
  const globalContacts=constantContactDirections(p)
  for(const side of ['left','right']){
    const anchor=states[side]
    const models=contactDirectionsAt(anchor,p,opts,globalContacts)
    const span=1+Math.max(...allPoints.map(q=>distance(q,anchor)))
    for(const model of models){
      sides[side].push({type:'C',side,family:side==='left'?'slow':'fast',model,
        points:[-span,span].map(t=>anchor.map((v,i)=>v+t*model.direction[i]))})
    }
  }
  const result=[]
  for(const a of sides.left)for(const b of sides.right){
    if(a.type!=='K'&&b.type!=='K')continue
    const pattern=a.type+b.type
    if(opts.onlyPattern&&pattern!==opts.onlyPattern)continue
    const hits=intersectWavePolylines(a.points,b.points)
    if(!hits.length)note(pattern,'no-sampled-intersection')
    for(const hit of hits){
      // Keep the established sampled refinement for these blocks at large |k|,
      // where the existing seeds were tuned against the sampled junction.
      const refineComposite=['KC','CK','KK','KS','SK'].includes(pattern)&&
        Math.abs(p.b02)<=5&&Math.abs(p.a20)<=5
      const mixedFan=pattern==='KR'||pattern==='RK'||refineComposite
      const junctionTolerance=mixedFan||a.type==='S'||b.type==='S'?Math.min(opts.stateTolerance,1e-10):opts.stateTolerance
      const refine=refineFans=>refineWaveIntersection(a,b,hit,(curve,index)=>pointOn(curve,index,p,refineFans),{...opts,junctionTolerance})
      const refined=refine(mixedFan)??(mixedFan?refine(false):null)
      if(!refined){note(pattern,'intersection-refinement-failed',{middle:hit.point});continue}
      // Keep the exactly reconstructed sonic partner as the shared junction
      // when the opposing wave is a sampled fan.
      const middle=mixedFan&&pattern!=='KK'?(a.type==='K'?refined.A.point:refined.B.point):refined.middle
      let failure=null
      const reject=status=>{failure??=status}
      const A=blockAt(a,refined.A,middle,left,p,opts,reject),B=blockAt(b,refined.B,middle,right,p,opts,reject)
      if(!A||!B){note(pattern,failure??'block-unverified',{middle});continue}
      const leftSegment=A.segments.at(-1),rightSegment=B.segments[0]
      // In KK, both adjacent segments are sonic shocks. Their characteristic
      // speeds can disagree with RH by more than the minimum ordering gap.
      const leftSpeed=pattern==='KK'?leftSegment.weakLax.speed:interval(leftSegment)[1]
      const rightSpeed=pattern==='KK'?rightSegment.weakLax.speed:interval(rightSegment)[0]
      const gap=rightSpeed-leftSpeed
      if(!(gap>opts.speedTolerance*(1+Math.abs(leftSpeed)))){note(pattern,'speed-ordering-unverified',{middle,speedGap:gap});continue}
      if(result.some(q=>q.pattern===pattern&&distance(q.middle,middle)<=opts.stateTolerance&&
        q.blocks.every((block,i)=>block.type!=='K'||distance(block.sonicJunction,[A,B][i].sonicJunction)<=opts.stateTolerance))){note(pattern,'duplicate-middle',{middle});continue}
      const segments=[...A.segments,...B.segments],fans=segments.filter(q=>q.type==='rarefaction')
      result.push({kind:'composite-chain',status:'sampled-candidate',pattern,left:[...left],middle:[...middle],right:[...right],
        blocks:[A,B],segments,fans,shocks:segments.filter(q=>q.type==='shock'),contacts:segments.filter(q=>q.type==='contact'),
        evidence:{status:'composite-blocks-numerically-compatible',geometry:'state-sonic-equations-and-sampled-curves',
          lax:'weak-lax-at-sonic-shocks',fan:'sampled-speed-and-tangent-compatible',liu:'not-evaluated',entropyCertified:false},
        provenance:{kind:'composite-chain',pattern,intersection:'locally-refined-block-intersection',
          waves:segments.map((q,i)=>({type:q.type,family:q.family,speed:q.speed,
            from:i===0?'U_L':`U_${i}`,to:i===segments.length-1?'U_R':`U_${i+1}`,
            speedStart:q.speeds?.[0],speedEnd:q.speeds?.at(-1),
            origin:q.type==='shock'?'state-sonic-or-hugoniot':'sampled-characteristic-branch'})),entropyCertified:false},
        search:{complete:false,options:{...opts},orientations:['slow-RS','fast-SR']},entropyCertified:false})
      note(pattern,'sampled-candidate',{middle,speedGap:gap})
      if(result.length>=opts.maxCandidates){if(report)report.limitReached=true;return result}
    }
  }
  return result
}

export function searchCompositeBlockChains(states,rarefactions,hugoniot,p,options={}){
  const report=boundedSearchReport()
  return finishSearchReport(report,compositeBlockChainCandidates(states,rarefactions,hugoniot,p,options,report))
}
