import {seededRarefactionCurves} from '../../src/geometry/state/seededRarefactionCurves.js'
import {decreasingForwardShockArcs} from '../../src/geometry/state/fibreGeometry.js'
import {forwardSonicIntersections} from '../../src/geometry/state/forwardSonicIntersections.js'
import {selectedHugoniotCharacteristicMarkers} from '../../src/geometry/state/fibreCharacteristicMarkers.js'
import {rightWaveJunctions} from '../../src/geometry/state/rightWaveJunctions.js'
import {waveThroughInfinity} from '../../src/geometry/state/waveThroughInfinity.js'
import {fastWave} from '../../src/geometry/state/reflectedFastWave.js'
import {sonicEndIds} from '../../src/components/scene/waveIsolation.js'
import {waveState} from '../../src/math/manifold/waveState.js'
import {stateFiberPoint} from '../../src/math/state/fibers.js'
import {jacobian} from '../../src/math/flux/quadraticFlux.js'
import {zFromZc} from '../../src/math/charts/zChart.js'

/** Characteristic speeds of a state from its Jacobian; null in the elliptic region. */
function speeds(U,p){
  const [[a,b],[c,d]]=jacobian(U,p),half=(a+d)/2,discriminant=((a-d)/2)**2+b*c
  if(discriminant<0)return null
  return {slow:half-Math.sqrt(discriminant),fast:half+Math.sqrt(discriminant)}
}
const at=(q,p)=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p)
const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))/(1+Math.hypot(...b))
const apart=(a,b)=>Math.hypot(a.tau-b.tau,(a.Y??0)-(b.Y??0),a.zc-b.zc)/(1+Math.hypot(b.tau,b.Y??0))

/** An arc that crosses z=∞ comes in pieces, one on each side: join them again. */
const joined=arcs=>arcs.length?{...arcs[0],points:arcs.flatMap(arc=>arc.points)}:undefined
const crosses=(a,b)=>Math.abs(a.zc-b.zc)>1
const joinedShocks=arcs=>arcs.reduce((all,points)=>{
  if(all.length&&crosses(all.at(-1).at(-1),points[0])&&Math.min(Math.abs(points[0].zc),Math.abs(all.at(-1).at(-1).zc))>.98)
    all.push([...all.pop(),...points])
  else all.push(points)
  return all
},[])

/** Problems of one wave, checked against the equations and not against the way
 * the app builds it. `sign` is +1 for the slow wave of U_L, whose shocks slow
 * down, and −1 for the fast wave of U_R, whose shocks speed up. */
function checkWave({U,p,family,shocks,rarefaction,composite,nonlocal,sonicEnds,sonicStarts,sonicPoints}){
  const slow=family==='slow',sign=slow?1:-1,fixed=slow?'Um':'Up',moving=slow?'Up':'Um'
  const problems=[],add=(rule,detail={})=>problems.push({rule,...detail})
  const own=speeds(U,p)[family],scale=1+Math.abs(own)

  // Every shock joins the fixed state to a state of its Hugoniot curve, with
  // monotone speed, and satisfies the Lax inequalities of its family.
  const checkShock=(name,points,start)=>{
    if(apart(points[0],start)>1e-7)add(`${name}: does not start where the previous arc ends`)
    const states=points.map(q=>at(q,p))
    if(states.some(q=>gap(q[fixed],U)>1e-5))add(`${name}: leaves the fixed state`)
    if(states.some((q,i)=>i&&sign*(q.s-states[i-1].s)>1e-9*(1+Math.abs(q.s))))add(`${name}: speed is not monotone`)
    for(const [i,q] of states.entries()){
      if(!i)continue
      const other=speeds(q[moving],p),tolerance=1e-5*(1+Math.abs(q.s))
      if(!other){add(`${name}: enters the elliptic region`,{index:i,of:points.length});break}
      const inner=sign*(q.s-other[family]),outer=sign*((slow?other.fast:other.slow)-q.s)
      if(sign*(own-q.s)<-tolerance||inner<-tolerance||outer<-tolerance){
        add(`${name}: violates the Lax inequalities`,{index:i,of:points.length});break
      }
    }
  }
  // A shock can only stop on a sonic point, at infinity or at the edge of the chart.
  const checkShockEnd=(name,points)=>{
    const end=points.at(-1),before=points.at(-2),step=Math.abs(end.zc-before.zc)
    const next=stateFiberPoint(U,zFromZc(end.zc+(end.zc-before.zc)),p,slow?'minus':'plus')
    const sonic=sonicPoints.some(q=>Math.abs(q.zc-end.zc)<=2*step+1e-9&&apart(q,end)<.2)
    const pole=next.kind!=='regular'||Math.abs(next.Y)>4*(1+Math.abs(end.Y))||next.Y*end.Y<0||Math.abs(end.Y)>40||
      Math.hypot(...at(end,p)[moving])>40
    if(!sonic&&!pole&&Math.abs(end.zc)<.99)add(`${name}: stops for no reason`)
  }

  const origin=rarefaction?.points[0]
  for(const points of shocks){
    checkShock('local shock',points,origin??points[0])
    checkShockEnd('local shock',points)
  }
  if(shocks.length>1)add('local shock: two branches')
  for(const q of sonicEnds)if(!shocks.some(points=>Math.min(...points.map(r=>apart(q,r)))<.05))
    add('sonic end listed away from the local shock')

  if(rarefaction?.points.length>1){
    const {points,status}=rarefaction,states=points.map(q=>at(q,p))
    if(gap(states[0].Up,U)>1e-7)add('rarefaction: does not start at the state')
    if(points.some(q=>q.Y))add('rarefaction: leaves the characteristic surface')
    // Next to z=∞ the finite coordinates lose digits.
    if(states.some((q,i)=>i&&sign*(q.s-states[i-1].s)<-(Math.abs(points[i].zc)>.999?1e-5:1e-9)*(1+Math.abs(q.s))))add('rarefaction: speed is not monotone')
    if(states.some(q=>{const own=speeds(q.Up,p);return own&&Math.abs(own[family]-q.s)>1e-5*(1+Math.abs(q.s))}))
      add('rarefaction: wrong family')
    const last=speeds(states.at(-1).Up,p)
    if(status==='characteristic-boundary'&&last&&last.fast-last.slow>1e-3*(1+Math.abs(last.slow)))
      add('rarefaction: end is not on the coincidence')
    // Besides the inflection and the coincidence, a fan may only leave to infinity.
    const infinite=Math.abs(points.at(-1).zc)>.99||Math.hypot(...states.at(-1).Up)>20
    if(!['inflection-reached','characteristic-boundary'].includes(status)&&!infinite)add(`rarefaction: ends with ${status}`)
  }else if(rarefaction&&rarefaction.status!=='seed-on-inflection')add(`rarefaction: missing, ${rarefaction.status}`)

  if(composite?.points.length>1){
    const {points}=composite,states=points.map(q=>at(q,p))
    if(apart(points[0],rarefaction.points.at(-1))>1e-7)add('composite: does not start at the inflection')
    if(states.some((q,i)=>i&&sign*(q.s-states[i-1].s)>1e-9*scale))add('composite: speed is not monotone')
    for(const [i,q] of points.entries()){
      if(!i||!q.source)continue
      const source=at({...q.source,Y:0},p)
      if(gap(states[i][fixed],source.Up)>1e-5||Math.abs(states[i].s-source.s)>1e-5*(1+Math.abs(source.s))){
        add('composite: shock is not sonic at its source');break
      }
    }
    if(states.slice(1).some(q=>!speeds(q[moving],p)))add('composite: enters the elliptic region')
    if(points.slice(2).some((q,i)=>!crosses(q,points[i+1])&&apart(q,points[i+1])>.35))add('composite: jump between points')
    // Every point named DS is sonic on both sides.
    for(const q of composite.doubleSonicPoints??[]){
      const state=at(q,p),near=U=>{const own=speeds(U,p);return own&&Math.min(Math.abs(state.s-own.slow),Math.abs(state.s-own.fast))<1e-4*(1+Math.abs(state.s))}
      if(!near(state.Um)||!near(state.Up))add('composite: DS point is not doubly sonic')
    }
    if(composite.status==='double-sonic-fold'){
      if(!composite.doubleSonicPoints?.length)add('composite: fold without its DS point')
      const end=states.at(-1),other=speeds(end[moving],p)
      // The second sonic state may belong to either family.
      if(!other||Math.min(...[other.slow,other.fast].map(s=>Math.abs(end.s-s)))>1e-4*(1+Math.abs(end.s)))add('composite: fold is not on the double sonic')
    }else if(!composite.complete)add(`composite: ends with ${composite.status}`)
  }else if(rarefaction?.status==='inflection-reached')add('composite: missing after the inflection')

  if(nonlocal?.points.length>1){
    const {points}=nonlocal
    checkShock('nonlocal shock',points,composite.points.at(-1))
    if(Math.abs(at(points[0],p).s-own)>1e-5*scale)add('nonlocal shock: does not start at the characteristic speed')
    checkShockEnd('nonlocal shock',points)
    if(sonicStarts&&!sonicStarts.some(q=>apart(q,points[0])<1e-6))add('nonlocal shock: start is not a listed sonic point')
  }else if(composite?.complete)add('nonlocal shock: missing after the composite')
  return problems
}

/** Problems of the slow wave of U_L; null when the state has no slow wave. */
export function slowWaveProblems(U,p){
  const seed=selectedHugoniotCharacteristicMarkers({left:U},p).forward.find(q=>q.branch==='slow')
  if(!seed)return null
  const curves=seededRarefactionCurves({left:U},p,-1.5,1.5).filter(q=>q.family==='slow')
  const shocks=joinedShocks(decreasingForwardShockArcs(U,seed,p)),points=forwardSonicIntersections(U,p,'plus').points
  const ends=sonicEndIds(shocks,points)
  return checkWave({U,p,family:'slow',shocks,rarefaction:joined(curves.filter(q=>!q.kind||q.kind==='rarefaction')),
    composite:joined(curves.filter(q=>q.kind==='composite')),nonlocal:joined(curves.filter(q=>q.kind==='nonlocal')),sonicPoints:points,sonicEnds:points.filter(q=>ends.includes(q.id)),
    sonicStarts:forwardSonicIntersections(U,p).points})
}

/** Problems of the fast wave of U_R. The reflected wave is its image by Y → −Y,
 * which exchanges the two states and keeps the speed. */
export function fastWaveProblems(U,p){
  const seed=selectedHugoniotCharacteristicMarkers({right:U},p).backward.find(q=>q.branch==='fast')
  if(!seed)return null
  const wave=waveThroughInfinity(seed,p,'fast'),rarefaction=joined(wave.fan)
  const {backwardMinus}=rightWaveJunctions({family:'fast',seed,points:rarefaction.points},U,p)
  const arcs=fastWave(U,seed,p,backwardMinus)
  const locals=arcs.filter(arc=>arc.kind==='local-shock')
  return checkWave({U,p,family:'fast',shocks:joinedShocks(locals.map(arc=>arc.points)),rarefaction,
    composite:joined(wave.composite),nonlocal:joined(arcs.filter(arc=>arc.kind==='nonlocal-shock')),
    sonicPoints:backwardMinus,sonicEnds:locals.flatMap(arc=>arc.junction??[])})
}
