import {fiber,zcFromZ,zFromZc} from '../../math/charts/zChart.js'
import {signedSwapFlux,signedSwapState} from '../../math/flux/signedSwapReflection.js'
import {waveState} from '../../math/manifold/waveState.js'
import {selectedHugoniotCharacteristicMarkers} from './fibreCharacteristicMarkers.js'
import {decreasingForwardShockArcs,forwardArcToNonlocalStart} from './fibreGeometry.js'
import {fastWave,nativeMiddleConnections,slowCompositeSonicConnection,trimReflectedAfterMiddle,twoShockFibreArc} from './reflectedFastWave.js'
import {buildSeededWaves3D} from './seededRarefactionCurves.js'
import {stateFiberPoint,stateFiberPointReciprocal} from '../../math/state/fibers.js'
import {regularFibreInterval} from '../../math/solution/forwardLiuOnFiniteFibre.js'

/** Continue on the original native composite when its verified terminal
 * junction belongs to the branch already matched at P_{M,s}. */
export function ksCompositeTailToJunction(connection,composite,junction){
  const [start,next]=connection?.compositeRemainder??[]
  if(!next||!composite?.complete||!junction)return null
  const coordinates=({tau,Y,zc})=>[tau,Y,zc]
  const points=composite.points.map(coordinates)
  const end=coordinates(junction)
  const distance=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]))
  if(distance(points.at(-1),end)>1e-7)return null
  const direction=next.map((value,i)=>value-start[i])
  const index=points.findIndex((b,i)=>{
    if(!i)return false
    const a=points[i-1]
    if(a[2]===b[2])return false
    const fraction=(start[2]-a[2])/(b[2]-a[2])
    if(fraction<0||fraction>1)return false
    const delta=b.map((value,j)=>value-a[j])
    const sample=a.map((value,j)=>value+fraction*delta[j])
    return distance(start,sample)<1e-5*(1+Math.hypot(...start))&&
      delta.reduce((sum,value,j)=>sum+value*direction[j],0)>0
  })
  if(index<0||points.slice(index).some((point,i,tail)=>i&&Math.abs(point[2]-tail[i-1][2])>1))return null
  return [start,...points.slice(index,-1),end]
}

function directKSConnection(states,p,target){
  const native=buildSeededWaves3D({states,p,tauMin:-Infinity,tauMax:Infinity,seedId:null})
  const fan=native.curves.find(curve=>curve.family==='slow'&&!curve.kind)
  const composite=native.curves.find(curve=>curve.family==='slow'&&curve.kind==='composite')
  if(!fan||!composite)return null
  const {backward}=selectedHugoniotCharacteristicMarkers(states,p)
  const reflected=fastWave(states.right,backward[0],p,native.rightJunctions.backwardMinus)
    .filter(arc=>arc.kind==='local-shock')
    .map(arc=>({...arc,points:arc.points.map(point=>({...point,Y:-(point.Y??0)}))}))
  const coordinates=({tau,Y=0,zc})=>[tau,Y,zc]
  for(const hit of nativeMiddleConnections([composite.points],reflected,p,target)){
    const sonic=slowCompositeSonicConnection(fan,hit,p)
    if(!sonic||hit.connection.length<2)continue
    const shock=reflected[hit.fastIndex].points.slice(0,Math.ceil(hit.fastSampleIndex)).map(coordinates)
    if(!shock.length)continue
    const PMs=hit.slowPosition,PM=hit.position,PK=coordinates(sonic.point)
    const connection=[PMs,...hit.connection.slice(1,-1).reverse(),PM]
    return {
      arcs:[sonic.rarefaction.map(coordinates),sonic.shock.map(coordinates),connection,[...shock,PM].reverse()],
      sourceArcs:[
        {kind:'rarefaction',points:[PK,...fan.points.slice(sonic.rarefaction.length-1).map(coordinates)]},
        {kind:'composite',points:[...composite.points.slice(0,Math.ceil(hit.slowSampleIndex)).map(coordinates),PMs]},
      ],
      compositeRemainder:[PMs,...composite.points.slice(Math.floor(hit.slowSampleIndex)+1).map(coordinates)],
      PK,PMs,PM,
    }
  }
  return null
}

/** Reuse the native right-reflected construction in exchanged coordinates.
 * The selected middle only identifies the matching native intersection. */
export function nativeKSConnection(states,candidate,p){
  if(candidate?.pattern!=='KS'||!candidate.middle?.every(Number.isFinite)||!states?.left||!states.right)return null
  return exchangedKSConnection(states,p,candidate.middle)??directKSConnection(states,p,candidate.middle)
}

function exchangedKSConnection(states,p,middle){
  const reflectedStates={left:signedSwapState(states.right),right:signedSwapState(states.left)}
  const reflectedFlux=signedSwapFlux(p)
  const native=buildSeededWaves3D({states:reflectedStates,p:reflectedFlux,tauMin:-Infinity,tauMax:Infinity,seedId:null})
  const markers=selectedHugoniotCharacteristicMarkers(reflectedStates,reflectedFlux)
  const local=decreasingForwardShockArcs(reflectedStates.left,markers.forward[0],reflectedFlux)
  const nonlocal=native.curves.find(curve=>curve.kind==='nonlocal')
  const lead=forwardArcToNonlocalStart(reflectedStates.left,markers.forward[0],nonlocal,native.forwardMinus.points,reflectedFlux)
  const ordinary=lead?[...local,nonlocal.points]:local
  const reflected=fastWave(reflectedStates.right,markers.backward[0],reflectedFlux,native.rightJunctions.backwardMinus)
    .map(arc=>({...arc,points:arc.points.map(q=>({...q,Y:-(q.Y??0)}))}))
  const target=signedSwapState(middle)
  let hit=nativeMiddleConnections(ordinary,reflected,reflectedFlux,target).find(q=>q.sonic)
  const endSeed=selectedHugoniotCharacteristicMarkers(states,p).backward[0]
  const start=markers.forward[0]
  let throughReciprocal=false
  if(!hit&&start&&endSeed&&stateFiberPointReciprocal(reflectedStates.left,0,reflectedFlux,'minus').kind==='regular'&&
    regularFibreInterval(endSeed.z,0,p)){
    const sign=-Math.sign(start.zc)
    const otherSide=[]
    for(let i=1;i<500;i++){
      const zc=sign*(1-i/500),z=zFromZc(zc)
      if(!regularFibreInterval(0,1/z,p))break
      const point=stateFiberPoint(reflectedStates.left,z,reflectedFlux,'minus')
      if(point.kind!=='regular')break
      const sample=waveState(point.tau,point.Y,z,reflectedFlux)
      if(sample.kind!=='regular')break
      otherSide.push({...point,zc,speed:sample.s})
    }
    hit=nativeMiddleConnections([otherSide],reflected,reflectedFlux,target).find(q=>q.sonic)
    throughReciprocal=Boolean(hit)
  }
  const connection=hit?.sonic
  if(!connection)return null
  const bend=hit.connection
  if(bend.length<2)return null
  const [tau,Y,zc]=hit.slowPosition
  const tail=throughReciprocal?[]:[...ordinary[hit.slowIndex].slice(0,Math.ceil(hit.slowSampleIndex)),{tau,Y,zc}]
  const ordinaryShock=!throughReciprocal&&lead&&hit.slowIndex===local.length?[...lead.points.slice(0,-1),...tail]:tail

  // Exchange coordinates on the manifold itself, preserving the two sheets
  // of the projected states. No path from the 2D solver is used here.
  const exchange=({tau,Y=0,zc})=>{
    const z=zFromZc(zc),mappedZ=1/z
    if(!Number.isFinite(mappedZ))return null
    const original=waveState(tau,Y,z,reflectedFlux),section=fiber(mappedZ,0,p)
    if(original.kind!=='regular'||section.kind!=='regular')return null
    const middle=signedSwapState(original.Ubar)
    return [(middle[0]-section.base[0])*section.tangent[0]/section.D+
      (middle[1]-section.base[1])*section.tangent[1]/section.D,-z*Y,zcFromZ(mappedZ)]
  }
  const arcs=[connection.rarefaction,connection.shock,bend.map(([tau,Y,zc])=>({tau,Y,zc})),ordinaryShock.reverse()]
    .map(arc=>arc.map(exchange))
  if(throughReciprocal)arcs[3]=twoShockFibreArc(states.right,endSeed,exchange({tau,Y,zc}),p)
    .reverse().map(q=>[q.tau,q.Y,q.zc])
  if(arcs[3].length<2)return null
  if(arcs.some(arc=>arc.some(q=>!q?.every(Number.isFinite))||arc.some((q,i)=>i&&Math.abs(q[2]-arc[i-1][2])>1)))return null
  const matchedComposite=reflected[hit.fastIndex]
  const sourceArcs=trimReflectedAfterMiddle(reflected,matchedComposite,hit)
    .filter(arc=>arc.kind==='rarefaction'||arc.kind==='composite')
    .map(arc=>({...arc,points:(arc.kind==='rarefaction'
      ?[connection.point,...arc.points.slice(connection.rarefaction.length-1)]:arc.points).map(exchange)}))
    .filter(arc=>arc.points.length>1&&arc.points.every(q=>q?.every(Number.isFinite))&&
      arc.points.every((q,i)=>!i||Math.abs(q[2]-arc.points[i-1][2])<=1))
  const PMs=arcs[1].at(-1)
  const compositeRemainder=[PMs,...matchedComposite.points.slice(Math.floor(hit.fastSampleIndex)+1).map(exchange)]
  const hasRemainder=compositeRemainder.length>1&&compositeRemainder.every((q,i)=>
    q?.every(Number.isFinite)&&(!i||Math.abs(q[2]-compositeRemainder[i-1][2])<=1))
  return {arcs,sourceArcs,compositeRemainder:hasRemainder?compositeRemainder:[],
    PK:arcs[0].at(-1),PMs,PM:arcs[3][0]}
}
