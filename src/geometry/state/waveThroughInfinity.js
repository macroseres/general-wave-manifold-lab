import {increasingInflectionArc} from '../../math/rarefaction/increasingInflectionArc.js'
import {NUMERICAL_POLICY} from '../../math/numerics/policy.js'
import {frameAnglesFrom,rotatedFrame} from '../../math/charts/rotatedFrame.js'
import {seededCompositeKs} from './seededCompositeKs.js'
import {seededNonlocalShock} from './seededNonlocalShock.js'

/**
 * The fan of one wave with its composite and its nonlocal shock.
 *
 * With b20≠0 a wave may cross z=∞, where the chart ends. The whole group is
 * then built in a rotated state plane and brought back in pieces, one on each
 * side of z=∞: no segment joins zc=−1 to zc=+1. The first piece of each arc
 * carries the data of the whole arc (status, `end`, junction, double sonic
 * points); the others are marked `beyondInfinity`.
 */
const {orbitStep,orbitMaxSteps}=NUMERICAL_POLICY.rarefaction
const sides={slow:{family:'slow',side:'minus',speedSign:-1},fast:{family:'fast',side:'plus',speedSign:1}}

function groupInChart(seed,p,family){
  const fan=increasingInflectionArc(seed,p,-Infinity,Infinity,
    {family,speedSign:-sides[family].speedSign,zcLimit:1,step:orbitStep/4,maxSteps:orbitMaxSteps*4})
  const composite=seededCompositeKs(fan,p,sides[family])
  return {fan,composite,nonlocal:seededNonlocalShock(fan,composite,p,sides[family])}
}

const cut=({fan,composite,nonlocal})=>fan.status==='window-limit'||
  composite?.status==='continuation-stopped'||nonlocal?.status==='projective-cutoff'

/** Pieces of an arc brought back from a rotated frame. A point too close to
 * z=∞ has no finite coordinates and is left out. */
export function piecesFromFrame(points,frame){
  const pieces=[]
  let previous=null
  for(const q of points){
    const point=frame.from(q),source=q.source&&frame.from(q.source)
    if(!point||(q.source&&!source)){previous=null;continue}
    const next={...q,...point,...(source?{source}:{})}
    if(!previous||Math.abs(next.zc-previous.zc)>1||(source&&previous.source&&Math.abs(source.zc-previous.source.zc)>1))pieces.push([])
    pieces.at(-1).push(next)
    previous=next
  }
  return pieces
}

/** Two consecutive ends of an arc on the two sides of z=∞. */
export const facesAcrossInfinity=(a,b)=>a.zc*b.zc<0&&Math.min(Math.abs(a.zc),Math.abs(b.zc))>.98

/** The pieces of `arcs` that lead, across z=∞, to the one starting like `piece`. */
export function piecesBefore(arcs,piece){
  const index=arcs.findIndex(points=>points[0]?.zc===piece[0].zc&&points[0].tau===piece[0].tau)
  let first=index
  while(first>0&&facesAcrossInfinity(arcs[first-1].at(-1),arcs[first][0]))first--
  return arcs.slice(first,index)
}

function arcPieces(arc,frame,fields){
  if(!arc)return []
  const pieces=piecesFromFrame(arc.points.map((q,i)=>({...q,speed:q.speed??arc.speeds?.[i]})),frame)
  const own=q=>q&&(pieces.flat().find(r=>r.speed===q.speed&&Math.abs(r.zc-(frame.from(q)?.zc??NaN))<1e-12)??null)
  return pieces.map((points,i)=>({...arc,...(i?{doubleSonicPoints:undefined,beyondInfinity:true}:
    {end:pieces.at(-1).at(-1),doubleSonicPoints:arc.doubleSonicPoints?.map(own).filter(Boolean)}),
  points,...(arc.speeds?{speeds:points.map(q=>q.speed)}:{}),...fields(arc,frame,own)}))
}

export function waveThroughInfinity(seed,p,family){
  const own=groupInChart(seed,p,family)
  const single=()=>({cut:false,fan:[own.fan],composite:own.composite?[own.composite]:[],nonlocal:own.nonlocal?[own.nonlocal]:[]})
  if(!p.b20||!cut(own))return single()
  for(const angle of frameAnglesFrom(seed.zc)){
    const frame=rotatedFrame(p,angle),turned=frame.to(seed)
    if(!turned)continue
    const group=groupInChart(turned,frame.p,family)
    if(cut(group))continue
    const fan=arcPieces(group.fan,frame,arc=>({coincidence:arc.coincidence&&frame.from(arc.coincidence)}))
    if(!fan.length)continue
    // The exact seed, without the round trip through the rotated frame.
    fan[0].points[0]={...fan[0].points[0],tau:seed.tau,zc:seed.zc}
    return {cut:true,fan,composite:arcPieces(group.composite,frame,()=>({})),
      nonlocal:arcPieces(group.nonlocal,frame,(arc,f,ownPoint)=>({sourceState:f.stateFrom(arc.sourceState),
        junction:arc.junction&&ownPoint(arc.junction),endpoint:arc.endpoint&&ownPoint(arc.endpoint)}))}
  }
  return single()
}
