import {zFromZc,zcFromZ} from '../../math/charts/zChart.js'
import {forwardLiuOnFiniteFibre,regularFibreInterval} from '../../math/solution/forwardLiuOnFiniteFibre.js'
import {waveState} from '../../math/manifold/waveState.js'
import {increasingInflectionArc} from '../../math/rarefaction/increasingInflectionArc.js'
import {characteristicSpectrum} from '../../math/characteristic/spectrum.js'
import {doubleSonicDirections,doubleSonicResidual} from '../../math/sonic/intersections.js'
import {seededCompositeKs} from './seededCompositeKs.js'
import {continueNonlocalShock} from './seededNonlocalShock.js'
import {intersectWavePolylines} from '../../math/solution/mixedWaveChains.js'
import {refineRarefactionMiddleJoint} from '../../math/solution/rarefactionJointCorrector.js'
import {interpolateCharacteristicSegment,stateCharacteristicDirection} from '../../math/rarefaction/stateIntegralCurves.js'
import {quadraticSonicPartners} from '../../math/solution/sonicPartners.js'
import {refineWaveIntersection} from '../../math/solution/waveIntersectionCorrector.js'
import {liftHugoniotSample} from '../../math/state/hugoniotWaveLift.js'
import {monotoneShockArcs,stateFibreCharacteristicIntersections} from './fibreGeometry.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {fibreSingularDirections} from '../../math/state/fibreAnalysis.js'
import {fibreCharacteristicMarkers} from './fibreCharacteristicMarkers.js'
import {waveThroughInfinity} from './waveThroughInfinity.js'
import {sonicShockAdmissibility} from '../../math/solution/sonicShockAdmissibility.js'

/** Cut only the reflected nonlocal shock that meets the intermediate fibre. */
export function trimReflectedNonlocalShock(arcs,matchedArc,hit,{right,p}={}){
  if(!hit||(matchedArc?.kind!=='nonlocal-shock'&&(!right||!p)))return arcs
  const [tau,Y,zc]=hit.position
  return arcs.map(arc=>{
    if(arc.kind!=='nonlocal-shock')return arc
    let index=arc===matchedArc?hit.fastSampleIndex:null
    // An SS candidate can supply a separate sampled shock ending at P_M.
    // Check whether the displayed nonlocal branch passes through that lift.
    if(index===null&&right&&p){
      index=sampleIndexAtZc(arc.points,zc,0)
      if(index===null)return arc
      const bracket=arc.points.slice(Math.floor(index),Math.ceil(index)+1)
      const onFibre=q=>{
        const expected=stateFiberPoint(right,zFromZc(q.zc),p,'minus')
        return expected.kind==='regular'&&Math.hypot(q.tau-expected.tau,q.Y-expected.Y)<=1e-6*(1+Math.hypot(q.tau,q.Y))
      }
      if(!onFibre({tau,Y,zc})||!bracket.every(onFibre))return arc
    }
    if(index===null)return arc
    const end=Math.max(0,Math.min(Math.ceil(index),arc.points.length-1))
    return {...arc,points:[...arc.points.slice(0,end),{tau,Y,zc}]}
  })
}

const reflectedWaveOrder=['local-shock','rarefaction','composite','nonlocal-shock']

export function trimReflectedAfterMiddle(arcs,matchedArc,hit){
  if(!hit||!arcs.includes(matchedArc))return arcs
  const order=reflectedWaveOrder.indexOf(matchedArc.kind)
  if(order<0)return arcs
  const [tau,Y,zc]=hit.position
  const end=Math.max(0,Math.min(Math.ceil(hit.fastSampleIndex),matchedArc.points.length-1))
  // A piece of the matched arc beyond z=∞ comes after the junction too.
  const before=(arc,index)=>reflectedWaveOrder.indexOf(arc.kind)<order||
    arc.kind===matchedArc.kind&&(!arc.beyondInfinity||index<=arcs.indexOf(matchedArc))
  return arcs.filter(before).map(arc=>
    arc===matchedArc?{...arc,points:[...arc.points.slice(0,end),{tau,Y,zc}]}:arc)
}

/** Native reflected S–R continuation read from the right: follow the fan
 * to the sonic state, then keep that state fixed on the shock fibre. */
export function reflectedFastSonicConnection(rarefaction,hit,p){
  return nativeSonicConnection(rarefaction,hit?.refined&&hit.position,p,'fast')
}

export function slowCompositeSonicConnection(rarefaction,hit,p){
  return nativeSonicConnection(rarefaction,hit?.refined&&hit.slowPosition,p,'slow')
}

function nativeSonicConnection(rarefaction,endpoint,p,family){
  if(!endpoint||rarefaction?.points.length<2)return null
  const [tau,Y,zc]=endpoint
  const shock=waveState(tau,Y,zFromZc(zc),p)
  if(shock.kind!=='regular')return null
  const fast=family==='fast'
  if(!(fast?sonicShockAdmissibility(shock.Up,shock.Um,p,family,'plus'):
    sonicShockAdmissibility(shock.Um,shock.Up,p,family,'minus')).passes)return null
  const sonic=fibreCharacteristicMarkers(shock.Um,p).find(point=>point.branch===family)
  if(!sonic)return null
  const index=sampleIndexAtZc(rarefaction.points,sonic.zc,0)
  if(index===null||index<=0||!regularFibreInterval(zFromZc(sonic.zc),zFromZc(zc),p))return null
  const positions=sampleFibreArc(shock.Um,sonic.zc,zc,p,'minus')
  if(positions.length<2)return null
  const matches=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))<1e-7
  if(!matches(positions[0],sonic.position)||!matches(positions.at(-1),endpoint))return null
  const point={tau:sonic.tau,Y:0,zc:sonic.zc}
  return {point,rarefaction:[...rarefaction.points.slice(0,Math.ceil(index)),point],
    shock:[point,...positions.slice(1,-1).map(([tau,Y,zc])=>({tau,Y,zc})),{tau,Y,zc}]}
}

function refineTwoCompositeHit(source,arc,states,fast,hit,p){
  const slowCurve={points:states},fastCurve={points:fast}
  const evaluate=(curve,index)=>{
    const slow=curve===slowCurve,points=slow?source:arc
    const i=Math.min(Math.floor(index),points.length-2),fraction=index-i
    const [a,b]=points.slice(i,i+2)
    if(!a?.source||!b?.source)return null
    const state=q=>waveState(q.tau,0,zFromZc(q.zc),p).Up
    const family=slow?'slow':'fast'
    const sonic=interpolateCharacteristicSegment(state(a.source),state(b.source),fraction,p,family)
    if(!sonic)return null
    const target=curve.points[i].map((value,j)=>value+fraction*(curve.points[i+1][j]-value))
    const distance=q=>Math.hypot(q.point[0]-target[0],q.point[1]-target[1])
    const partner=quadraticSonicPartners(sonic,p,family,slow?'left':'right').sort((x,y)=>distance(x)-distance(y))[0]
    if(!partner)return null
    const lift=liftHugoniotSample(sonic,partner.point,p)
    return lift.kind==='regular'?{point:partner.point,index,position:[lift.tau,lift.Y,lift.zc]}:null
  }
  const result=refineWaveIntersection(slowCurve,fastCurve,hit,evaluate,{maxIterations:16,junctionTolerance:1e-10})
  return result&&{middle:result.middle,position:result.B.position,slowPosition:result.A.position,
    slowSampleIndex:result.A.index,fastSampleIndex:result.B.index,refined:true}
}

export function twoShockMiddleLift(candidate,p){
  // A hit of the manifold construction already carries both lifts.
  if(candidate?.kind==='two-shock'&&candidate.status==='native-construction'){
    const {position,slowPosition}=candidate.native??{}
    return position&&slowPosition?{middle:candidate.middle,position,slowPosition}:null
  }
  if(candidate?.kind!=='two-shock'||candidate.status!=='sampled-candidate'||candidate.states?.length!==3)return null
  const [left,middle,right]=candidate.states
  const slow=liftHugoniotSample(left,middle,p)
  const reflected=liftHugoniotSample(right,middle,p)
  if(slow.kind!=='regular'||reflected.kind!=='regular')return null
  const slowLiu=forwardLiuOnFiniteFibre({from:left,to:middle,family:'slow'},p)
  const fastLiu=forwardLiuOnFiniteFibre({from:middle,to:right,family:'fast'},p)
  if(slowLiu?.status!=='continuous-liu-compatible'||fastLiu?.status!=='continuous-liu-compatible')return null
  return {middle,position:[reflected.tau,reflected.Y,reflected.zc],
    slowPosition:[slow.tau,slow.Y,slow.zc]}
}

/** Sample the regular fibre to an endpoint already checked for Liu. */
export function twoShockFibreArc(fixed,seed,endpoint,p){
  if(!seed||!endpoint)return []
  const [tau,Y,endZc]=endpoint
  const startZ=zFromZc(seed.zc),endZ=zFromZc(endZc)
  if(!regularFibreInterval(startZ,endZ,p))return []

  const steps=Math.max(1,Math.ceil(Math.abs(endZc-seed.zc)/.002))
  const points=[{tau:seed.tau,Y:0,zc:seed.zc}]
  for(let i=1;i<steps;i++){
    const zc=seed.zc+(endZc-seed.zc)*i/steps
    const point=stateFiberPoint(fixed,zFromZc(zc),p,'minus')
    if(point.kind!=='regular')return []
    points.push({tau:point.tau,Y:point.Y,zc})
  }
  points.push({tau,Y,zc:endZc,selectedShockEndpoint:true})
  return points
}

/** Resolve an SS endpoint on the native reflected nonlocal branch. */
export function reflectedSSNonlocalPath(right,seed,hit,p,sonicIntersections){
  if(!right||!seed||!hit)return null
  const arcs=fastWave(right,seed,p,sonicIntersections).map(arc=>({
    ...arc,points:arc.points.map(q=>({...q,Y:-(q.Y??0)})),
  }))
  const source=arcs.find(arc=>arc.kind==='nonlocal-shock')
  const rarefaction=arcs.find(arc=>arc.kind==='rarefaction')
  const composite=arcs.find(arc=>arc.kind==='composite')
  if(!source||!rarefaction||!composite)return null
  const trimmed=trimReflectedNonlocalShock([source],null,hit,{right,p})[0]
  const same=(a,b)=>Math.hypot(a.tau-b.tau,a.Y-b.Y,a.zc-b.zc)<=1e-7
  if(trimmed===source||trimmed.points.length<2||
    !same(rarefaction.points.at(-1),composite.points[0])||
    !same(composite.points.at(-1),source.points[0])||
    !regularFibreInterval(zFromZc(source.points[0].zc),zFromZc(hit.position[2]),p))return null
  return {rarefaction,composite,nonlocal:trimmed}
}

export function fastWave(right,seed,p,sonicIntersections=[]){
  if(!seed)return []
  const shocks=monotoneShockArcs(right,seed,p,'plus',1)
  // The exact finite characteristic seed can lie beyond the portrait's sampling cutoff.
  const {fan,composite,nonlocal}=waveThroughInfinity(seed,p,'fast')
  return [
    ...shocks.map(points=>{
      const start=points[0].zc,end=points.at(-1).zc
      const direction=Math.sign(end-start)
      // The sampled increasing prefix can end one step before the exact
      // sonic maximum. Include the verified root in that final bracket.
      const step=Math.abs(end-points.at(-2).zc)
      const junction=sonicIntersections.filter(q=>{
        if(direction*(q.zc-start)<=0||direction*(q.zc-end)>step+1e-12)return false
        if(direction*(q.zc-end)<=0)return true
        return regularFibreInterval(zFromZc(end),zFromZc(q.zc),p)&&
          waveState(q.tau,q.Y,zFromZc(q.zc),p).s>=points.at(-1).s-1e-9*(1+Math.abs(points.at(-1).s))
      })
        .sort((a,b)=>direction*(a.zc-b.zc))[0]
      const localPoints=junction?[...points.filter(q=>direction*(junction.zc-q.zc)>1e-9),junction]:points
      return {kind:'local-shock',points:localPoints,junction}
    }),
    ...fan.map(({points,beyondInfinity})=>({kind:'rarefaction',points,beyondInfinity})),
    ...composite.map(({points,status,doubleSonicPoints,beyondInfinity})=>({kind:'composite',points,status,doubleSonicPoints,beyondInfinity})),
    ...nonlocal.map(({points,sourceState,beyondInfinity})=>({kind:'nonlocal-shock',points,sourceState,beyondInfinity})),
  ].filter(arc=>arc.points?.length>1)

}

function orientedRarefaction(points,side,family,p){
  if(!points.every(q=>Array.isArray(q)&&q.every(Number.isFinite)))return null
  const direction=stateCharacteristicDirection(points[0],p,family)?.direction
  if(!direction)return null
  const sign=Math.sign(direction.reduce((sum,value,i)=>sum+value*(points[1][i]-points[0][i]),0))
  return {points,side,family,sign}
}

export function sampleIndexAtZc(points,zc,seedIndex){
  let closest=null
  for(let i=1;i<points.length;i++){
    const start=points[i-1].zc,end=points[i].zc
    if(start===end)continue
    const fraction=(zc-start)/(end-start)
    if(fraction<0||fraction>1)continue
    const index=i-1+fraction
    if(closest===null||Math.abs(index-seedIndex)<Math.abs(closest-seedIndex))closest=index
  }
  return closest
}

export function trimReflectedLocalShock(arc,hit,right,p){
  if(!hit||!right)return arc
  const [tau,Y,zc]=hit.position
  const index=sampleIndexAtZc(arc.points,zc,0)
  if(index==null||index<=0)return arc
  const z=zFromZc(zc)
  const point=stateFiberPoint(right,z,p,'minus')
  if(point.kind!=='regular'||Math.hypot(point.tau-tau,point.Y-Y)>1e-7*(1+Math.hypot(tau,Y))||
    !regularFibreInterval(zFromZc(arc.points[0].zc),z,p))return arc
  return {...arc,points:[...arc.points.slice(0,Math.ceil(index)),{tau,Y,zc}],endsAtMiddle:true}
}

export function nonlocalShockRarefactionHits(shock,reflected,p){
  if(!shock?.sourceState||shock.points.length<2)return []
  const project=q=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p).Up
  const slow={family:'slow',points:shock.points.map(project)}
  return reflected.flatMap((arc,fastIndex)=>{
    if(arc.kind!=='rarefaction')return []
    const fast={family:'fast',points:arc.points.map(project)}
    const evaluate=(curve,index)=>{
      const i=Math.min(Math.floor(index),curve.points.length-2),fraction=index-i
      if(curve===fast){
        const point=interpolateCharacteristicSegment(fast.points[i],fast.points[i+1],fraction,p,'fast')
        return point?{point,index}:null
      }
      const a=shock.points[i],b=shock.points[i+1],zc=a.zc+fraction*(b.zc-a.zc)
      const q=stateFiberPoint(shock.sourceState,zFromZc(zc),p,'minus')
      return q.kind==='regular'?{point:project({...q,zc}),index,position:[q.tau,q.Y,zc]}:null
    }
    return intersectWavePolylines(slow.points,fast.points).flatMap(hit=>{
      const result=refineWaveIntersection(slow,fast,hit,evaluate,{maxIterations:16,junctionTolerance:1e-10})
      if(!result)return []
      const lift=fibreCharacteristicMarkers(result.middle,p).find(q=>q.branch==='fast')
      if(!lift)return []
      return [{middle:result.middle,position:[lift.tau,0,lift.zc],slowPosition:result.A.position,
        slowBranch:'nonlocal-shock',slowSampleIndex:result.A.index,fastIndex,fastSampleIndex:result.B.index,refined:true}]
    })
  })
}

export function trimSlowNonlocalShockAtMiddle(points,hit){
  if(!hit?.slowPosition||hit.slowBranch!=='nonlocal-shock')return points
  const [tau,Y,zc]=hit.slowPosition
  const end=Math.min(Math.ceil(hit.slowSampleIndex),points.length-1)
  return [...points.slice(0,end),{tau,Y,zc}]
}

/** Stop the matched slow branch at the intermediate junction, retaining earlier waves. */
export function trimSlowWaveCurvesAtMiddle(curves,slowArcs,hit){
  if(!hit?.slowPosition||!Number.isFinite(hit.slowSampleIndex))return curves
  const matched=curves.find(curve=>curve.family==='slow'&&curve.points===slowArcs[hit.slowIndex])
  if(!matched)return curves
  const order=curve=>curve.kind==='nonlocal'?2:curve.kind==='composite'?1:!curve.kind||curve.kind==='rarefaction'?0:-1
  const matchedOrder=order(matched)
  if(matchedOrder<0)return curves
  const [tau,Y,zc]=hit.slowPosition
  const end=Math.min(Math.ceil(hit.slowSampleIndex),matched.points.length-1)
  return curves.flatMap(curve=>{
    if(curve.family!=='slow')return [curve]
    // Past the junction: a later wave, or a later piece of the matched one.
    if(order(curve)>matchedOrder||order(curve)===matchedOrder&&curves.indexOf(curve)>curves.indexOf(matched))return []
    if(curve!==matched)return [curve]
    return [{...curve,points:[...curve.points.slice(0,end),{tau,Y,zc}],endpoint:null,doubleSonicPoints:[]}]
  })
}

function refineCompositeRarefactionHit(source,arc,states,fast,hit,p){
  const slowSegment=Math.min(Math.floor(hit.aIndex),source.length-2)
  if(!source[slowSegment].source||!source[slowSegment+1].source||!arc.every(q=>!(q.Y??0)))return null
  const project=q=>waveState(q.tau,0,zFromZc(q.zc),p).Up
  const evaluate=(curve,index)=>{
    const i=Math.min(Math.floor(index),curve.points.length-2),t=index-i
    const [a,b]=curve.points.slice(i,i+2)
    if(curve.family==='fast'){
      const point=interpolateCharacteristicSegment(a,b,t,p,'fast')
      return point?{point,index}:null
    }
    const sonic=interpolateCharacteristicSegment(project(source[i].source),project(source[i+1].source),t,p,'slow')
    if(!sonic)return null
    const reference=a.map((value,j)=>value+t*(b[j]-value))
    const distance=q=>Math.hypot(...q.point.map((value,j)=>value-reference[j]))
    const root=quadraticSonicPartners(sonic,p,'slow','left').sort((a,b)=>distance(a)-distance(b))[0]
    return root?{point:root.point,index,sonic}:null
  }
  const result=refineWaveIntersection({points:states,family:'slow'},{points:fast,family:'fast'},hit,evaluate,
    {maxIterations:16,junctionTolerance:1e-10})
  if(!result)return null
  const characteristic=(U,family)=>stateFibreCharacteristicIntersections(U,p)
    .find(q=>q.shared&&q.chart==='z'&&q.branch===family)
  const fastLift=characteristic(result.middle,'fast')
  const rarefactionLift=characteristic(result.A.sonic,'slow')
  const slowLift=liftHugoniotSample(result.A.sonic,result.middle,p)
  if(!fastLift||!rarefactionLift||slowLift.kind!=='regular')return null
  return {middle:result.middle,position:[fastLift.tau,0,fastLift.zc],
    slowPosition:[slowLift.tau,slowLift.Y,slowLift.zc],rarefactionZc:rarefactionLift.zc,
    slowSampleIndex:result.A.index,fastSampleIndex:result.B.index,refined:true}
}

function refineShockCompositeHit(source,arc,states,fast,hit,p,family){
  const i=Math.min(Math.floor(hit.bIndex),arc.length-2)
  const j=Math.min(Math.floor(hit.aIndex),source.length-2)
  if(source[j]?.source||source[j+1]?.source||!Number.isFinite(source[j]?.speed??source[j]?.s)||
    !Number.isFinite(source[j+1]?.speed??source[j+1]?.s)||!arc[i]?.source||!arc[i+1]?.source)return null
  const left=waveState(source[0].tau,source[0].Y,zFromZc(source[0].zc),p).Um
  if(!left)return null
  const characteristic=q=>waveState(q.tau,0,zFromZc(q.zc),p).Up
  const [first,last]=[characteristic(arc[i].source),characteristic(arc[i+1].source)]
  const slow={points:states},reflected={points:fast}
  const evaluate=(curve,index)=>{
    if(curve===slow){
      const j=Math.min(Math.floor(index),source.length-2),a=source[j],b=source[j+1]
      const zc=a.zc+(index-j)*(b.zc-a.zc),z=zFromZc(zc)
      const q=stateFiberPoint(left,z,p,'minus')
      return q.kind==='regular'?{index,point:waveState(q.tau,q.Y,z,p).Up,position:[q.tau,q.Y,zc]}:null
    }
    const fraction=index-i
    const sonic=interpolateCharacteristicSegment(first,last,fraction,p,family)
    if(!sonic)return null
    if(fraction===0&&arc[i].Y===0)return {index,point:sonic,position:[arc[i].tau,0,arc[i].zc]}
    const target=fast[i].map((x,j)=>x+fraction*(fast[i+1][j]-x))
    const distance=q=>Math.hypot(q.point[0]-target[0],q.point[1]-target[1])
    const partner=quadraticSonicPartners(sonic,p,family,family==='slow'?'left':'right').sort((a,b)=>distance(a)-distance(b))[0]
    if(!partner)return null
    const lift=liftHugoniotSample(sonic,partner.point,p)
    return lift.kind==='regular'?{index,point:partner.point,position:[lift.tau,lift.Y,lift.zc]}:null
  }
  const result=refineWaveIntersection(slow,reflected,hit,evaluate,{maxIterations:16,junctionTolerance:1e-10})
  if(!result)return null
  if(family==='slow')return {middle:result.middle,position:result.A.position,slowPosition:result.B.position,
    slowSampleIndex:result.B.index,fastSampleIndex:result.A.index,refined:true}
  return {middle:result.middle,position:result.B.position,slowPosition:result.A.position,
    slowSampleIndex:result.A.index,fastSampleIndex:result.B.index,refined:true}
}

/** In the common right projection, a hit belongs to the generating backward fibre. */
export function sampledIntermediateIntersections(slowArcs,reflected,p){
  const project=arc=>arc.map(q=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p).Up)
  const slow=slowArcs.map(project)
  const hits=[]
  for(const [fastIndex,arc] of reflected.entries()){
    const fast=project(arc)
    for(const [slowIndex,states] of slow.entries()){
      const source=slowArcs[slowIndex]
      const intersections=intersectWavePolylines(states,fast)
      // Two independently lifted RH endpoints can differ by roundoff or by
      // the solver's tolerance. Compare their projections at the terminal samples.
      if(source.at(-1)?.selectedShockEndpoint&&arc.at(-1)?.selectedShockEndpoint){
        const a=states.at(-1),b=fast.at(-1)
        if(a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-6*(1+Math.hypot(...a))){
          intersections.unshift({point:a.map((value,i)=>(value+b[i])/2),
            aIndex:states.length-1,bIndex:fast.length-1})
        }
      }
      for(const {point,aIndex,bIndex} of intersections){
        const compositeHit=refineTwoCompositeHit(source,arc,states,fast,{aIndex,bIndex},p)??
          refineCompositeRarefactionHit(source,arc,states,fast,{aIndex,bIndex},p)??
          refineShockCompositeHit(source,arc,states,fast,{aIndex,bIndex},p,'fast')??
          refineShockCompositeHit(arc,source,fast,states,{aIndex:bIndex,bIndex:aIndex},p,'slow')
        if(compositeHit){
          if(!hits.some(q=>Math.hypot(...q.middle.map((v,i)=>v-compositeHit.middle[i]))<1e-7)){
            hits.push({slowIndex,fastIndex,...compositeHit})
          }
          continue
        }
        if(source.every(q=>!(q.Y??0))&&arc.every(q=>!(q.Y??0))){
          const left=orientedRarefaction(states,'left','slow',p)
          const right=orientedRarefaction(fast,'right','fast',p)
          const result=refineRarefactionMiddleJoint(left,right,p,{aIndex,bIndex})
          if(result.status==='refined-candidate'){
            const lifts=stateFibreCharacteristicIntersections(result.middle,p).filter(q=>q.shared&&q.chart==='z')
            const slowLift=lifts.find(q=>q.branch==='slow'),fastLift=lifts.find(q=>q.branch==='fast')
            const slowSampleIndex=slowLift?sampleIndexAtZc(source,slowLift.zc,aIndex):null
            const fastSampleIndex=fastLift?sampleIndexAtZc(arc,fastLift.zc,bIndex):null
            if(slowSampleIndex!==null&&fastSampleIndex!==null){
              if(!hits.some(q=>Math.hypot(q.middle[0]-result.middle[0],q.middle[1]-result.middle[1])<1e-7)){
                hits.push({slowIndex,fastIndex,slowSampleIndex,fastSampleIndex,
                  middle:result.middle,position:[fastLift.tau,0,fastLift.zc],
                  slowPosition:[slowLift.tau,0,slowLift.zc],rarefactionZc:null,refined:true})
              }
              continue
            }
          }
        }
        if(hits.some(q=>Math.hypot(q.middle[0]-point[0],q.middle[1]-point[1])<1e-7))continue
        const i=Math.min(Math.floor(bIndex),arc.length-2),t=bIndex-i
        const a=arc[i],b=arc[i+1]
        const zc=a.zc+t*(b.zc-a.zc)
        const fibrePoint=stateFiberPoint(point,zFromZc(zc),p,'plus')
        if(fibrePoint.kind!=='regular')continue
        const j=Math.min(Math.floor(aIndex),source.length-2)
        const fraction=aIndex-j
        const slowZc=source[j].zc+fraction*(source[j+1].zc-source[j].zc)
        const slowPoint=stateFiberPoint(point,zFromZc(slowZc),p,'plus')
        const start=source[j].source,end=source[j+1].source
        hits.push({
          slowIndex,fastIndex,slowSampleIndex:aIndex,fastSampleIndex:bIndex,
          middle:point,position:[fibrePoint.tau,fibrePoint.Y,zc],
          slowPosition:slowPoint.kind==='regular'?[slowPoint.tau,slowPoint.Y,slowZc]:null,
          rarefactionZc:start&&end?start.zc+fraction*(end.zc-start.zc):null,
        })
      }
    }
  }
  return hits
}

/** Restrict the forward fibre to the slow characteristic lift linked by K_s. */
export function slowCompositeForwardArc(hit,p){
  if(!hit?.slowPosition||hit.rarefactionZc==null)return []
  const [tau,Y,startZc]=hit.slowPosition
  const state=waveState(tau,Y,zFromZc(startZc),p)
  if(state.kind!=='regular')return []
  const lifts=stateFibreCharacteristicIntersections(state.Um,p)
    .filter(q=>q.shared&&q.chart==='z'&&q.branch==='slow')
  lifts.sort((a,b)=>Math.abs(a.zc-hit.rarefactionZc)-Math.abs(b.zc-hit.rarefactionZc))
  const end=lifts[0]
  return end?sampleFibreArc(state.Um,startZc,end.zc,p,'minus'):[]
}

export function middleBackwardArc(hit,p){
  if(!hit?.slowPosition)return []
  const start=hit.position[2],end=hit.slowPosition[2]
  const points=regularFibreInterval(zFromZc(start),zFromZc(end),p)
    ?sampleFibreArc(hit.middle,start,end,p,'plus'):fibreArcThroughInfinity(hit.middle,start,end,p,'plus')
  if(points.length<2)return []
  const matches=(point,expected)=>Math.hypot(...point.map((value,i)=>value-expected[i]))<=1e-7*(1+Math.hypot(...expected))
  return matches(points[0],hit.position)&&matches(points.at(-1),hit.slowPosition)?points:[]
}

/** The other way round the fibre, through z=∞, which is regular when b20≠0.
 * A non-finite vertex separates the two sides. */
function fibreArcThroughInfinity(U,startZc,endZc,p,side){
  const limit=.9999*(Math.sign(startZc-endZc)||1)
  if(!p.b20||Math.abs(startZc)>.9999||Math.abs(endZc)>.9999||
    !regularFibreInterval(zFromZc(startZc),zFromZc(limit),p)||!regularFibreInterval(zFromZc(-limit),zFromZc(endZc),p))return []
  const before=sampleFibreArc(U,startZc,limit,p,side),after=sampleFibreArc(U,-limit,endZc,p,side)
  return before.length&&after.length?[...before,[NaN,NaN,NaN],...after]:[]
}

/** Match a native surface intersection to a selected intermediate state. */
export function nativeMiddleConnections(slowArcs,reflectedArcs,p,target,extraHits=[],{keepSeparatedComposites=false}={}){
  if(!target?.every(Number.isFinite))return []
  const distance=hit=>Math.hypot(...hit.middle.map((value,i)=>value-target[i]))
  const tolerance=1e-6*(1+Math.hypot(...target))
  return [...sampledIntermediateIntersections(slowArcs,reflectedArcs.map(arc=>arc.points),p),...extraHits]
    .filter(hit=>hit.slowPosition&&distance(hit)<=tolerance)
    .flatMap(hit=>{
      const connection=middleBackwardArc(hit,p)
      const coincident=Math.hypot(...hit.position.map((value,i)=>value-hit.slowPosition[i]))<=1e-7
      const reflectedArc=reflectedArcs[hit.fastIndex]
      const separated=keepSeparatedComposites&&connection.length<2&&!coincident&&hit.refined&&
        reflectedArc?.kind==='composite'&&separatedFibreLifts(hit,p)
      if(connection.length<2&&!coincident&&!separated)return []
      const sonic=reflectedArc?.kind==='composite'
        ?reflectedFastSonicConnection(reflectedArcs.find(arc=>arc.kind==='rarefaction'),hit,p):null
      if(reflectedArc?.kind==='composite'&&!sonic)return []
      return [{...hit,sonic,connection,separated}]
    })
    .sort((a,b)=>Number(Boolean(a.separated))-Number(Boolean(b.separated))||
      Number(Boolean(b.refined))-Number(Boolean(a.refined))||distance(a)-distance(b))
}

/** The hit of a native candidate placed on the arcs of the scene. Its two points
 * are already exact; only the arcs that carry them are looked up. */
export function hitOnSceneArcs(candidate,slowArcs,reflectedArcs){
  const {position,slowPosition}=candidate?.native??{}
  if(!position||!slowPosition)return null
  const carrier=(arcs,[tau,Y,zc])=>{
    let best=null
    for(const [arc,points] of arcs.entries()){
      const index=sampleIndexAtZc(points,zc,0)
      if(index===null)continue
      const i=Math.min(Math.floor(index),points.length-2),t=index-i,[a,b]=[points[i],points[i+1]]
      const gap=Math.hypot(a.tau+t*(b.tau-a.tau)-tau,(a.Y??0)+t*((b.Y??0)-(a.Y??0))-Y)
      if(!best||gap<best.gap)best={arc,index,gap}
    }
    return best&&best.gap<=1e-2*(1+Math.hypot(tau,Y))?best:null
  }
  const slow=carrier(slowArcs,slowPosition),fast=carrier(reflectedArcs.map(arc=>arc.points),position)
  return slow&&fast?{middle:candidate.middle,position,slowPosition,refined:true,
    slowIndex:slow.arc,slowSampleIndex:slow.index,fastIndex:fast.arc,fastSampleIndex:fast.index}:null
}

function separatedFibreLifts(hit,p){
  const [min,max]=[zFromZc(hit.position[2]),zFromZc(hit.slowPosition[2])].sort((a,b)=>a-b)
  const {finite,infinity}=fibreSingularDirections(hit.middle,p)
  const inside=finite.some(({z})=>z>min&&z<max)
  const outside=infinity||finite.some(({z})=>z<min||z>max)
  return Boolean(inside&&outside)
}

/** Follow the fixed right projection from a sonic point to the nearest
 * characteristic lift on the same regular finite branch. */
export function backwardArcToCharacteristic(point,p){
  if(!point)return []
  const z=zFromZc(point.zc)
  const state=waveState(point.tau,point.Y,z,p)
  if(state.kind!=='regular')return []
  const end=stateFibreCharacteristicIntersections(state.Up,p)
    .filter(q=>q.shared&&q.chart==='z'&&regularFibreInterval(z,q.z,p))
    .sort((a,b)=>Math.abs(a.zc-point.zc)-Math.abs(b.zc-point.zc))[0]
  if(!end)return []
  const arc=sampleFibreArc(state.Up,point.zc,end.zc,p,'plus')
  if(arc.length>1){
    arc[0]=[point.tau,point.Y,point.zc]
    arc[arc.length-1]=[end.tau,0,end.zc]
  }
  return arc
}

export function nonlocalRarefactionToInflection(characteristicPoint,p){
  const [tau,,zc]=characteristicPoint
  const {branch:family}=characteristicSpectrum(tau,zFromZc(zc),p)
  return increasingInflectionArc({tau,zc},p,-Infinity,Infinity,{family,zcLimit:1})
}

/** Stop at the first verified event in the order of composite continuation. */
export function nonlocalCompositeArc(rarefaction,characteristicPoint,p){
  if(!characteristicPoint)return null
  const composite=seededCompositeKs(rarefaction,p)
  if(!composite)return null
  const [tau,Y,zc]=characteristicPoint
  const seedZ=zFromZc(zc)
  const seed=waveState(tau,Y,seedZ,p)
  const doubleSonicPoints=new Set(composite.doubleSonicPoints)
  const onForwardBranch=point=>{
    const z=zFromZc(point.zc)
    const state=waveState(point.tau,point.Y,z,p)
    return seed.kind==='regular'&&state.kind==='regular'&&
      Math.hypot(state.Um[0]-seed.Um[0],state.Um[1]-seed.Um[1])<=1e-7&&
      regularFibreInterval(seedZ,z,p)
  }
  let intersection=null
  const endIndex=composite.points.findIndex((point,index)=>{
    if(index===0)return false
    if(doubleSonicPoints.has(point)){
      intersection='double-sonic'
      return true
    }
    if(!onForwardBranch(point))return false
    intersection='forward-hugoniot'
    return true
  })
  const end=composite.points[endIndex]
  const forwardArc=end&&onForwardBranch(end)?sampleFibreArc(seed.Um,zc,end.zc,p,'minus'):[]
  if(forwardArc.length>1){
    forwardArc[0]=characteristicPoint
    forwardArc[forwardArc.length-1]=[end.tau,end.Y,end.zc]
  }
  return {points:end?composite.points.slice(0,endIndex+1):composite.points,intersection,forwardArc}
}

/** The backward fibre fixes the right state of the compound junction. */
export function backwardArcFromComposite(junction,slowSeed,p){
  if(!junction)return null
  const startZ=zFromZc(junction.zc)
  const start=waveState(junction.tau,junction.Y,startZ,p)
  if(start.kind!=='regular')return null

  const events=[]
  for(const z of doubleSonicDirections(p)){
    const point=stateFiberPoint(start.Up,z,p,'plus')
    if(point.kind==='regular'&&Math.abs(point.Y)>1e-8&&doubleSonicResidual(point.tau,point.Y,z,p)<=1e-7){
      events.push({...point,z,zc:zcFromZ(z),intersection:'double-sonic'})
    }
  }
  if(slowSeed){
    const seedZ=zFromZc(slowSeed.zc)
    const {Um}=waveState(slowSeed.tau,0,seedZ,p)
    const lift=liftHugoniotSample(Um,start.Up,p)
    const candidates=lift.kind==='coincidence'
      ? stateFibreCharacteristicIntersections(Um,p).filter(point=>point.shared&&point.chart==='z')
        .map(point=>({...point,Y:0}))
      : lift.kind==='regular'?[lift]:[]
    for(const point of candidates){
      if(regularFibreInterval(seedZ,point.z,p))events.push({...point,intersection:'forward-hugoniot'})
    }
  }
  const end=events.filter(point=>Math.abs(point.zc-junction.zc)>1e-8&&regularFibreInterval(startZ,point.z,p))
    .sort((a,b)=>Math.abs(a.zc-junction.zc)-Math.abs(b.zc-junction.zc))[0]
  if(!end)return null
  const points=sampleFibreArc(start.Up,junction.zc,end.zc,p,'plus')
  if(!points.length)return null
  points[0]=[junction.tau,junction.Y,junction.zc]
  points[points.length-1]=[end.tau,end.Y,end.zc]
  return {points,end}
}

export function nonlocalShockFromBackwardIntersection(arc,left,p){
  if(arc?.end.intersection!=='forward-hugoniot'||!left)return null
  const {tau,Y,z,zc}=arc.end
  const {s:speed}=waveState(tau,Y,z,p)
  const [previousTau,previousY,previousZc]=arc.points.at(-2)
  return continueNonlocalShock(left,{tau,Y,zc,speed},{tau:previousTau,Y:previousY,zc:previousZc},p)
}

export function sonicShockConstruction(seed,left,p){
  const backward=backwardArcToCharacteristic(seed,p)
  const characteristic=backward.at(-1)
  const rarefaction=characteristic?nonlocalRarefactionToInflection(characteristic,p):null
  const composite=nonlocalCompositeArc(rarefaction,characteristic,p)
  const slowSeed=fibreCharacteristicMarkers(left,p).find(point=>point.branch==='slow')
  const compositeBackward=composite?.intersection==='forward-hugoniot'
    ?backwardArcFromComposite(composite.points.at(-1),slowSeed,p):null
  const nonlocalShock=nonlocalShockFromBackwardIntersection(compositeBackward,left,p)
  // Auxiliary arc of H^forw(U_L) from Q_k^{forw,+} to where the nonlocal shock starts:
  // both points lie on the forward fibre of U_L.
  const forwardLead=nonlocalShock&&left?sampleFibreArc(left,seed.zc,compositeBackward.end.zc,p,'minus'):[]
  return {backward,characteristic,rarefaction,composite,compositeBackward,nonlocalShock,forwardLead}
}

function sampleFibreArc(U,startZc,endZc,p,side){
  if(Math.abs(endZc-startZc)<1e-8)return []
  const points=[]
  let previous
  for(let i=0;i<=128;i++){
    const zc=i===128?endZc:startZc+(endZc-startZc)*i/128
    const q=stateFiberPoint(U,zFromZc(zc),p,side)
    if(q.kind!=='regular'||(previous&&previous.denominator*q.denominator<=0))return []
    points.push([q.tau,q.Y,zc])
    previous=q
  }
  return points
}
