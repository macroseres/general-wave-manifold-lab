import {seededNonlocalShock} from './seededNonlocalShock.js'
import {seededCompositeKs} from './seededCompositeKs.js'
import {increasingInflectionArc} from '../../math/rarefaction/increasingInflectionArc.js'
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

export function seededRarefactionCurves(states,p,tauMin,tauMax,{clipTau=false}={}){
  // Surface sampling bounds do not truncate the mathematical wave construction.
  const min=clipTau?tauMin:-Infinity,max=clipTau?tauMax:Infinity
  const selected=selectedHugoniotCharacteristicMarkers(states,p)
  return [['slow',selected.forward[0]],['fast',selected.backward[0]]].flatMap(([family,point])=>{
    if(!point)return []
    const seed={tau:point.tau,zc:point.zc}
    if(family==='slow'){
      const {orbitStep,orbitMaxSteps}=NUMERICAL_POLICY.rarefaction
      const arc=increasingInflectionArc(seed,p,min,max,{step:orbitStep/4,maxSteps:orbitMaxSteps*4})
      const points=rarefactionOrbitThrough(seed,p,min,max)
      const composite=seededCompositeKs(arc,p)
      const nonlocal=seededNonlocalShock(arc,composite,p,{tauMin:min,tauMax:max})
      return [...(arc.points.length>1||arc.status==='seed-on-inflection'?[{family,seed,...arc}]:[]),...(composite?.points.length>1?[composite]:[]),...(nonlocal?[nonlocal]:[]),...(points.length>1?[{family,kind:'full',seed,points}]:[])]
    }
    const points=rarefactionOrbitThrough(seed,p,min,max)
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
