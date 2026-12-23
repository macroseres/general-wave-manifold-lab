import {zFromZc,zcFromZ} from '../../math/charts/zChart.js'
import {fibreDenominatorPolynomial} from '../../math/state/fibreAnalysis.js'
import {cubicRealRoots} from '../../math/numerics/polynomialRoots.js'
import {waveState} from '../../math/manifold/waveState.js'
import {backwardSaturationSeeds} from '../../math/state/saturation.js'
import {stateFiberPoint} from '../../math/state/fibers.js'
import {regularFibreInterval} from '../../math/solution/forwardLiuOnFiniteFibre.js'

const POLE_REACH=.03,POLE_RATIO=1.25

function surfaceRows(arc){
  const maxRows=161
  if(arc.length<=maxRows)return arc
  const indices=new Set(Array.from({length:maxRows},(_,i)=>Math.round(i*(arc.length-1)/(maxRows-1))))
  for(let i=0;i<arc.length;i++){
    const q=arc[i]
    // Keep exact junctions and the samples closest to either chart boundary.
    if(q.selectedShockEndpoint||q.preserveSurfaceRow||i<8||i>=arc.length-8)indices.add(i)
  }
  return [...indices].sort((a,b)=>a-b).map(i=>arc[i])
}

function fibreDirections(p,intersectionDirections=[],{toInfinity=false}={}){
  // Optionally run on toward z = ∞ (zc = ±1), halving the distance each step:
  // a regular fibre tends to a finite point there, so the sheet is not cut at
  // zc = ±0.995.
  const tail=[]
  if(toInfinity)for(let distance=.0025;distance>=1e-6;distance/=2)tail.push(-(1-distance),1-distance)
  // The fibres grow like 1/distance next to their poles: close in on each one
  // geometrically, or the sheet is drawn with long chords there.
  const nearPoles=[]
  for(const pole of cubicRealRoots(...fibreDenominatorPolynomial(p)).filter(Number.isFinite).map(zcFromZ))
    for(let distance=POLE_REACH;distance>=1e-5;distance/=POLE_RATIO)
      nearPoles.push(...[pole-distance,pole+distance].filter(zc=>Math.abs(zc)<.995))
  const directions=[...new Set([
    ...nearPoles,
    ...Array.from({length:401},(_,i)=>0.995*(i/200-1)),
    ...intersectionDirections,...tail,
  ])].sort((a,b)=>a-b)
  // The denominator depends only on direction and flux, so certify each
  // interval once for all rows, including intervals containing two poles.
  const regularIntervals=directions.map((zc,i)=>i>0&&
    regularFibreInterval(zFromZc(directions[i-1]),zFromZc(zc),p))
  return {directions,regularIntervals}
}

/** One mesh row: the fibre of pi_side through the fixed state U. */
function fibreRow(U,directions,p,side){
  return directions.map(zc=>{
    const q=stateFiberPoint(U,zFromZc(zc),p,side)
    if(q.kind!=='regular'||![q.tau,q.Y].every(Number.isFinite))return null
    return {position:[q.tau,q.Y,zc],sign:Math.sign(q.denominator)}
  })
}

/** Sample the backward saturation separately for each slow wave arc. */
export function intermediateSurface(arcs,p,intersectionDirections=[]){
  const {directions,regularIntervals}=fibreDirections(p,intersectionDirections)
  return arcs.map(source=>{
    const arc=surfaceRows(source)
    const lifted=arc.map(q=>waveState(q.tau,q.Y??0,zFromZc(q.zc),p))
    const rows=arc.map(()=>null)
    for(const {index,fixedState} of backwardSaturationSeeds(lifted))
      rows[index]=fibreRow(fixedState,directions,p,'plus')
    return meshRows(rows,directions,regularIntervals)
  })
}

/** Choose at most `count` states of a sampled curve as mesh rows, spread half by
 * sample and half by length in the compactified plane U/√(1+|U|²): by sample
 * alone, a curve with branches to infinity gets few rows where it is visible. */
function spreadStates(states,count){
  if(states.length<=count||count<2)return count<2?[]:states
  const disk=states.map(([u,v])=>{const n=Math.sqrt(1+u*u+v*v);return [u/n,v/n]})
  const lengths=[0]
  for(let i=1;i<disk.length;i++)
    lengths.push(lengths[i-1]+Math.hypot(disk[i][0]-disk[i-1][0],disk[i][1]-disk[i-1][1]))
  const total=lengths.at(-1)||1,last=states.length-1
  const position=i=>(i/last+lengths[i]/total)/2
  const rows=[states[0]]
  for(let i=1,next=1;i<=last;i++)if(i===last||position(i)>=next/(count-1)){
    rows.push(states[i])
    while(next/(count-1)<=position(i))next++
  }
  return rows
}

/**
 * Saturation of a curve of states Γ (for example the coincidence ellipse):
 * the union of the fibres of pi_- (side 'minus', forward Hugoniot) or of
 * pi_+ (side 'plus', backward Hugoniot) through every state of Γ.
 */
export function stateSaturationSurface(states,p,side,{window=null,maxRows=161}={}){
  const {directions,regularIntervals}=fibreDirections(p,[],{toInfinity:true})
  const valid=(states??[]).filter(U=>Array.isArray(U)&&U.every(Number.isFinite))
  return meshRows(spreadStates(valid,Math.min(maxRows,valid.length)).map(U=>fibreRow(U,directions,p,side)),directions,regularIntervals,window)
}

/** Clip a convex polygon of [tau,Y,zc] vertices to the scene window
 * (Sutherland–Hodgman against tau and Y bounds), so cut edges are straight. */
function clipToWindow(polygon,window){
  const planes=[[0,window.tauMin,1],[0,window.tauMax,-1],[1,window.YMin,1],[1,window.YMax,-1]]
  let out=polygon
  for(const [axis,bound,sign] of planes){
    if(!Number.isFinite(bound)||out.length<3)continue
    const input=out
    out=[]
    for(let k=0;k<input.length;k++){
      const a=input[k],b=input[(k+1)%input.length]
      const da=sign*(a[axis]-bound),db=sign*(b[axis]-bound)
      if(da>=0)out.push(a)
      if((da>=0)!==(db>=0)){
        const t=da/(da-db)
        out.push(a.map((value,m)=>value+t*(b[m]-value)))
      }
    }
  }
  return out
}

function meshRows(rows,directions,regularIntervals,window=null){
    const positions=[]
    const appendTriangle=(a,b,c)=>{
      // Keep regular triangles on the same side of a fibre pole.
      if(!a||!b||!c||a.sign!==b.sign||a.sign!==c.sign)return
      if(!window){
        positions.push(...a.position,...b.position,...c.position)
        return
      }
      const polygon=clipToWindow([a.position,b.position,c.position],window)
      for(let k=2;k<polygon.length;k++)positions.push(...polygon[0],...polygon[k-1],...polygon[k])
    }
    for(let i=1;i<rows.length;i++){
      if(!rows[i-1]||!rows[i])continue
      for(let j=1;j<directions.length;j++){
        if(!regularIntervals[j])continue
        const a=rows[i-1][j-1],b=rows[i-1][j],c=rows[i][j-1],d=rows[i][j]
        appendTriangle(a,b,c)
        appendTriangle(b,d,c)
      }
    }
    return new Float32Array(positions)
}
