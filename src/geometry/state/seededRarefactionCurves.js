import {seededNonlocalShock} from './seededNonlocalShock.js'
import {seededCompositeKs} from './seededCompositeKs.js'
import {completeCompositeCurve} from './completeCompositeCurve.js'
import {increasingInflectionArc} from '../../math/rarefaction/increasingInflectionArc.js'
import {waveThroughInfinity} from './waveThroughInfinity.js'
import {selectedHugoniotCharacteristicMarkers} from './fibreCharacteristicMarkers.js'
import {projectRarefactionOrbitToState,rarefactionOrbitThrough,refineCoincidenceCrossing} from '../../math/rarefaction/orbits.js'
import {NUMERICAL_POLICY} from '../../math/numerics/policy.js'
import {forwardSonicIntersections} from './forwardSonicIntersections.js'
import {sonicShockConstruction} from './reflectedFastWave.js'
import {rightWaveJunctions} from './rightWaveJunctions.js'
import {zFromZc} from '../../math/charts/zChart.js'
import {locateBracketedEvent} from '../../math/numerics/integration.js'
import {sonicData} from '../../math/sonic/sonic.js'

/** Intersections of the sampled orbit, ordered by distance along it from its seed. */
export function integralOrbitIntersections(orbit,p,{inflection,coincidence}={}){
  if(!orbit)return {inflections:[],coincidences:[]}
  const {seed,points}=orbit
  const seedIndex=points.findIndex(q=>q.tau===seed.tau&&q.zc===seed.zc)
  const event=q=>sonicData(q.tau,zFromZc(q.zc),p).K
  const interpolate=(a,b,t)=>({tau:a.tau+t*(b.tau-a.tau),zc:a.zc+t*(b.zc-a.zc)})
  const ordered=crossings=>crossings.sort((a,b)=>Math.abs(a.index-seedIndex)-Math.abs(b.index-seedIndex)).map(q=>q.point)
  const inflections=inflection?ordered(points.slice(1).flatMap((b,i)=>{
    const a=points[i]
    if(![event(a),event(b)].some(value=>value!==0))return []
    const point=locateBracketedEvent(a,b,event,interpolate)
    return point?[{point,index:i+.5}]:[]
  })):[]
  const projected=coincidence?projectRarefactionOrbitToState(points,p):[]
  const coincidences=ordered(projected.slice(1).flatMap((b,i)=>{
    const a=projected[i]
    if(a.gap*b.gap>0||a.gap===0&&b.gap===0)return []
    const point=refineCoincidenceCrossing(a,b,p)
    return point?[{point,index:i+.5}]:[]
  }))
  const unique=crossings=>crossings.filter((q,i,all)=>all.findIndex(r=>Math.hypot(q.tau-r.tau,q.zc-r.zc)<1e-6)===i)
  return {inflections:unique(inflections),coincidences:unique(coincidences)}
}

export function slowChainConstruction(slowArc){
  if(slowArc?.complete||slowArc?.status==='seed-on-inflection')return 'inflection'
  if(slowArc?.status==='characteristic-boundary')return 'sonic-shock'
  return 'inconclusive'
}

/** The whole composite curve 𝒦_s(J_{1,s}): composite points over the entire
 * integral curve through the inflection, on both sides of J_{1,s} and through
 * every fold (double sonic), where the curve turns back. Unlike the wave
 * K_s[J_{1,s}], the source speed need not be monotone. */
function fullCompositeKs(arc,orbit,seed,p){
  if(!arc?.complete||arc.points.length<2||orbit.length<2)return null
  const i=orbit.findIndex(q=>q.tau===seed.tau&&q.zc===seed.zc)
  if(i<0)return null
  const J=arc.points.at(-1),toward=arc.points[1]
  const near=(q,r)=>q?Math.hypot(q.tau-r.tau,q.zc-r.zc):Infinity
  const forward=near(orbit[i+1],toward)<near(orbit[i-1],toward)
  // One source path along the integral curve: far end past P_s, P_s, J_{1,s}, far end past J_{1,s}.
  const pastPs=forward?orbit.slice(0,i):orbit.slice(i+1).reverse()
  const along=forward?orbit.slice(i+1):orbit.slice(0,i).reverse()
  const d=[J.tau-toward.tau,J.zc-toward.zc]
  const pastJ=along.filter(q=>(q.tau-J.tau)*d[0]+(q.zc-J.zc)*d[1]>0)
  const whole=[...pastPs,...arc.points,...pastJ].map(({tau,zc})=>({tau,zc}))
  // The slow integral curve ends on the coincidence: past it the orbit is of
  // the fast family, and its composite points are not on 𝒦_s(J_{1,s}).
  const projected=projectRarefactionOrbitToState(whole,p),jIndex=pastPs.length+arc.points.length-1
  const crossing=(from,step)=>{
    for(let k=from;k+step>=0&&k+step<whole.length;k+=step){
      const a=projected[k],b=projected[k+step]
      if(a.gap*b.gap<0){
        const point=refineCoincidenceCrossing(a,b,p)
        return {index:k,point:point&&{tau:point.tau,zc:point.zc}}
      }
    }
    return null
  }
  const before=crossing(jIndex,-1),after=crossing(jIndex,1)
  const start=before?before.index:0,end=after?after.index:whole.length-1
  const path=[...(before?.point?[before.point]:[]),...whole.slice(start,end+1),...(after?.point?[after.point]:[])]
  return completeCompositeCurve(path,jIndex-start+(before?.point?1:0),p,{turnAtEnds:[Boolean(before?.point),Boolean(after?.point)]})
}

export function seededRarefactionCurves(states,p,tauMin,tauMax,{clipTau=false}={}){
  // Surface sampling bounds do not truncate the mathematical wave construction.
  const min=clipTau?tauMin:-Infinity,max=clipTau?tauMax:Infinity
  const selected=selectedHugoniotCharacteristicMarkers(states,p)
  return [['slow',selected.forward[0]],['fast',selected.backward[0]]].flatMap(([family,point])=>{
    if(!point)return []
    // z itself is passed to the integrators: near z=∞, zc no longer resolves it.
    const seed={tau:point.tau,zc:point.zc},source={...seed,z:point.z}
    if(family==='slow'){
      const {orbitStep,orbitMaxSteps}=NUMERICAL_POLICY.rarefaction
      const wave=clipTau?null:waveThroughInfinity(source,p,'slow')
      if(wave?.cut){
        const points=rarefactionOrbitThrough(source,p,min,max),[fan,...beyond]=wave.fan
        return [{family,seed,...fan},...beyond.map(arc=>({...arc,family,kind:'rarefaction'})),
          ...wave.composite,...wave.nonlocal,...(points.length>1?[{family,kind:'full',seed,points}]:[])]
      }
      const arc=increasingInflectionArc(source,p,min,max,{step:orbitStep/4,maxSteps:orbitMaxSteps*4,zcLimit:1})
      const points=rarefactionOrbitThrough(source,p,min,max)
      const composite=seededCompositeKs(arc,p)
      const nonlocal=seededNonlocalShock(arc,composite,p,{tauMin:min,tauMax:max})
      const full=composite&&fullCompositeKs(arc,points,seed,p)
      return [...(arc.points.length>1||arc.status==='seed-on-inflection'?[{family,seed,...arc}]:[]),...(composite?.points.length>1?[{...composite,fullPoints:full?.points??composite.points,fullStatus:full?.status??composite.status}]:[]),...(nonlocal?[nonlocal]:[]),...(points.length>1?[{family,kind:'full',seed,points}]:[])]
    }
    const points=rarefactionOrbitThrough(source,p,min,max)
    return points.length>1?[{family,seed,points}]:[]
  })
}

export function buildSeededWaves3D({states,p,tauMin,tauMax,seedId}){
  const curves=seededRarefactionCurves(states,p,tauMin,tauMax)
  const forwardPlus=forwardSonicIntersections(states.left,p,'plus')
  const forwardMinus=forwardSonicIntersections(states.left,p)
  const seed=seedId===null?forwardPlus.points.find(point=>point.index===2)??forwardPlus.points[0]:
    forwardPlus.points.find(point=>point.id===seedId)
  const slowArc=curves.find(curve=>curve.family==='slow'&&!curve.kind)
  const sonicGeometry=seed&&slowChainConstruction(slowArc)==='sonic-shock'?
    sonicShockConstruction(seed,states.left,p):null
  const rightJunctions=rightWaveJunctions(curves.find(curve=>curve.family==='fast'),states.right,p)
  return {curves,forwardPlus,forwardMinus,seed,sonicGeometry,rightJunctions}
}
