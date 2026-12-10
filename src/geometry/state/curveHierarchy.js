import {characteristicRationalCurve} from '../sonic/btDiskProjection.js'
import {add,boundedPolynomialRoots,mul,scale} from './forwardSonicIntersections.js'
import {discriminantPolynomial} from '../../math/flux/affineClassification.js'
import {classifyFluxConic} from '../../math/flux/conicClassification.js'

// Hierarchy of state-space curves used to subdivide parameter space, in the
// order derived from the Rankine–Hugoniot map (Isaacson–Marchesin–Palmeira–
// Plohr 1992; TORS, Wave Manifold for Quadratic-Flux Conservation Laws):
// E (coincidence) -> J (inflection) -> B± -> BT± -> Hys± -> DS.
// Level 0 is the type of E; level 1 is how J sits relative to E.
// Both curves are rational in the eigen-direction r=(z,1): (U(z), V(z))/D(z).
export const curveHierarchy=Object.freeze([
  {id:'E',label:'ℰ',name:'Coincidência'},
  {id:'J',label:'𝒥',name:'Inflexão'},
  {id:'B',label:'B±',name:'Bifurcação secundária'},
  {id:'BT',label:'BT±',name:'Bogdanov–Takens'},
  {id:'Hys',label:'Hys±',name:'Histerese'},
  {id:'DS',label:'DS',name:'Dupla sônica'},
])

const degreeOf=poly=>{
  const scale=Math.max(...poly.map(Math.abs),0)
  let degree=poly.length-1
  while(degree>0&&Math.abs(poly[degree])<=1e-12*scale)degree--
  return scale?degree:-1
}

/** Homogeneous value of a polynomial in z=x/y, of the given degree, at the direction θ. */
const homogeneous=(poly,degree,theta)=>homogeneousAt(poly,degree,Math.cos(theta),Math.sin(theta))

/** Horner form of Σ a_i x^i y^(d-i). */
function homogeneousAt(poly,degree,x,y){
  let sum=poly[degree]??0,yPower=1
  for(let i=degree-1;i>=0;i--){yPower*=y;sum=sum*x+(poly[i]??0)*yPower}
  return sum
}

// Directions sampled along the projective line when counting sign changes.
const SIGN_SAMPLES=720
const SAMPLE_COS=Float64Array.from({length:SIGN_SAMPLES+1},(_,k)=>Math.cos(Math.PI*k/SIGN_SAMPLES))
const SAMPLE_SIN=Float64Array.from({length:SIGN_SAMPLES+1},(_,k)=>Math.sin(Math.PI*k/SIGN_SAMPLES))

/** Roots in [-1, 1], plus tangent (even-order) roots that rounding may have pushed off the axis. */
function chartRoots(poly){
  const roots=boundedPolynomialRoots(poly)
  const slope=poly.slice(1).map((c,i)=>(i+1)*c)
  for(const x of slope.length>1?boundedPolynomialRoots(slope):[]){
    let value=0,size=0
    poly.forEach((c,i)=>{value+=c*x**i;size+=Math.abs(c*x**i)})
    if(Math.abs(value)<=1e-9*size&&!roots.some(r=>Math.abs(r-x)<1e-4))roots.push(x)
  }
  return roots
}

/** Real roots on the projective line, as angles θ in [0, π): z = cot θ, so θ=0 is z=∞. */
function projectiveRoots(poly,degree){
  const actual=degreeOf(poly)
  if(actual<0)return []
  const trimmed=poly.slice(0,actual+1)
  const finite=[
    ...chartRoots(trimmed),
    ...chartRoots([...trimmed].reverse()).filter(w=>Math.abs(w)>1e-13&&Math.abs(w)<1-1e-10).map(w=>1/w),
  ]
  const angles=finite.map(z=>Math.atan2(1,z)%Math.PI)
  if(actual<degree)angles.push(0)
  // A root of multiplicity m moves by about eps^(1/m) under rounding, so a
  // double or triple root can come out split; merge roots closer than that.
  const merge=1e-4
  const sorted=angles.map(angle=>(angle+Math.PI)%Math.PI).sort((a,b)=>a-b).filter((angle,i,list)=>!i||angle-list[i-1]>merge)
  // θ and θ+π are the same direction: merge a root found at both ends.
  if(sorted.length>1&&sorted[0]+Math.PI-sorted.at(-1)<merge)sorted.pop()
  // Two roots with a vanishing bump between them are one split double root.
  const size=theta=>trimmed.reduce((sum,c,i)=>sum+Math.abs(c)*Math.abs(Math.cos(theta))**i*Math.abs(Math.sin(theta))**(degree-i),0)
  return sorted.filter((angle,i)=>{
    if(!i)return true
    const mid=(angle+sorted[i-1])/2
    return angle-sorted[i-1]>1e-2||Math.abs(homogeneous(trimmed,degree,mid))>1e-7*size(mid)
  })
}

/** Rational curve of E or J with its homogeneous degree; null when it degenerates. */
export function rationalCurve(p,condition){
  const polys=characteristicRationalCurve(p,condition)
  if(!polys)return null
  const degree=Math.max(...polys.map(degreeOf))
  if(degree<0)return null
  // A homogeneous flux (umbilic at the origin) makes U and V vanish: the curve
  // is then a union of lines through the origin, one per real root of D.
  // A constant map (U, V proportional to D) means an umbilic: every direction
  // gives the same state, and J is the union of lines through it, one per real
  // root of D.
  const size=poly=>Math.max(...poly.map(Math.abs),0)
  const D=polys[2],norm=D.reduce((sum,c)=>sum+c*c,0)
  const ratio=poly=>poly.reduce((sum,c,i)=>sum+c*(D[i]??0),0)/norm
  const constant=norm>0&&[0,1].every(k=>size(add(polys[k],scale(D,-ratio(polys[k]))))<=1e-9*Math.max(size(polys[k]),size(D)))
  if(constant)return {kind:'lines',lines:projectiveRoots(D,degreeOf(D)).length,at:[ratio(polys[0]),ratio(polys[1])]}
  const at=theta=>polys.map(poly=>homogeneous(poly,degree,theta))
  const scaleAt=theta=>Math.max(...polys.map(poly=>poly.reduce((sum,c,i)=>sum+Math.abs(c)*Math.abs(Math.cos(theta))**i*Math.abs(Math.sin(theta))**(degree-i),0)),1e-300)
  // Poles of the parametrization that are not base points: directions to infinity.
  // A base point (U, V, D vanish together) can hide or lower a pole, and at the
  // root itself every value is rounding noise; so look at how |J| grows as the
  // direction approaches the root: a pole of order m grows like δ^-m.
  const growth=delta=>theta=>Math.min(...[-delta,delta].map(d=>{
    const [U,V,D]=at(theta+d)
    return Math.hypot(U,V)/Math.max(Math.abs(D),1e-300)
  }))
  const poles=projectiveRoots(polys[2],degree).filter(theta=>growth(1e-4)(theta)>3*growth(1e-2)(theta))
  const exact=theta=>{
    const [U,V,D]=at(theta)
    return Math.abs(D)>1e-9*scaleAt(theta)?[U/D,V/D]:null
  }
  // At a base point U, V and D vanish together; the curve still has a finite limit.
  const point=theta=>{
    const here=exact(theta)
    if(here)return here
    const [a,b]=[exact(theta-1e-6),exact(theta+1e-6)]
    return a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<1e-3*Math.max(1,Math.hypot(...a))?[(a[0]+b[0])/2,(a[1]+b[1])/2]:null
  }
  return {kind:'rational',polys,degree,poles,point}
}

/** Directions where E and J meet on the characteristic surface: at a real
 * invariant direction (root of the cubic z·G_u + G_v), the state of J lies on Δ=0. */
function contacts(p,J){
  const cubic=[-p.a02,p.b02-p.a11,p.b11-p.a20,p.b20]
  const result=[]
  const q=discriminantPolynomial(p)
  const size=Math.max(...[q.u2,q.uv,q.v2,q.u,q.v,q.c].map(Math.abs))
  const onE=([u,v])=>{
    const terms=[q.u2*u*u,q.uv*u*v,q.v2*v*v,q.u*u,q.v*v,q.c]
    // Scale by the conic's size too: at a point like the origin every term is ~0.
    return Math.abs(terms.reduce((x,y)=>x+y,0))<=1e-8*Math.max(size*Math.max(1,u*u+v*v),...terms.map(Math.abs))
  }
  for(const theta of projectiveRoots(cubic,3)){
    // E's own parametrization can have a base point there, so test J's state on Δ=0.
    const b=J.point(theta)
    if(!b||!onE(b))continue
    if(!result.some(r=>Math.hypot(r.point[0]-b[0],r.point[1]-b[1])<1e-7*Math.max(1,Math.hypot(...b))))result.push({point:b,theta})
  }
  return result
}

/**
 * States where the projected J crosses the conic E. Along J(θ) the sign of
 * Δ(J(θ))·D(θ)² is that of a homogeneous polynomial of even degree, so it is
 * well defined on the projective line. A contact is a tangency (C folds over
 * E there): an even root, no sign change. A crossing changes the sign. Counting
 * sign changes avoids splitting multiple roots, which rounding makes fragile.
 */
function meetings(p,J,touching=[]){
  const q=discriminantPolynomial(p)
  const [U,V,D]=J.polys
  const terms=[[q.u2,mul(U,U)],[q.uv,mul(U,V)],[q.v2,mul(V,V)],[q.u,mul(U,D)],[q.v,mul(V,D)],[q.c,mul(D,D)]]
  const composed=terms.reduce((sum,[k,poly])=>add(sum,scale(poly,k)),[0]),degree=2*J.degree
  const value=theta=>homogeneous(composed,degree,theta)
  const samples=SIGN_SAMPLES,result=[]
  let previous=homogeneousAt(composed,degree,SAMPLE_COS[0],SAMPLE_SIN[0])
  for(let k=1;k<=samples;k++){
    const current=homogeneousAt(composed,degree,SAMPLE_COS[k],SAMPLE_SIN[k])
    if(previous*current<0){
      let hi=Math.PI*k/samples,lo=Math.PI*(k-1)/samples,low=previous
      for(let n=0;n<50;n++){const mid=(lo+hi)/2,v=value(mid);if(low*v<=0)hi=mid;else{lo=mid;low=v}}
      const theta=(lo+hi)/2
      const nearContact=touching.some(contact=>{const d=Math.abs(contact.theta-theta)%Math.PI;return Math.min(d,Math.PI-d)<2e-3})
      const point=nearContact?null:J.point(theta)
      if(point)result.push(point)
    }
    previous=current
  }
  return result
}

/**
 * Signature of a flux in the curve hierarchy, levels 0 and 1.
 * Level 0: the conic type of E. Level 1: J's branches (one per pair of
 * directions to infinity), its contacts with E on the characteristic surface
 * and the other states where the projected J meets E (roots of Δ(J(z)) = 0).
 */
export function curveSignature(p){
  const conic=classifyFluxConic(p).type
  const E=rationalCurve(p,'trace'),J=rationalCurve(p,'K')
  if(!J)return {conic,inflection:null}
  if(J.kind==='lines')return {conic,inflection:{lines:J.lines}}
  const touching=E?.kind==='rational'?contacts(p,J):[]
  const crossing=meetings(p,J,touching)
  return {
    conic,
    inflection:{branches:Math.max(1,J.poles.length),asymptotes:J.poles.length,contacts:touching.length,crossings:crossing.length,contactPoints:touching.map(({point})=>point),crossingPoints:crossing},
  }
}

/** Compact key of the signature up to a level, to group parameters into subregions. */
export function signatureKey(signature,level=1){
  const parts=[signature.conic]
  const J=signature.inflection
  if(level>=1)parts.push(!J?'J—':J.lines!==undefined?`J${J.lines} retas`:`J${J.asymptotes}∞·c${J.contacts}·x${J.crossings}`)
  return parts.join(' | ')
}

const plural=(n,one,many)=>`${n} ${n===1?one:many}`

/** Plain-language description of level 1: how J sits relative to E. */
export function describeInflection(signature){
  const J=signature.inflection
  if(!J)return '𝒥 degenerado neste fluxo'
  if(J.lines!==undefined)return J.lines?`𝒥: ${plural(J.lines,'reta','retas')} pelo umbílico`:'𝒥: nenhuma reta real pelo umbílico'
  const parts=[`𝒥: ${plural(Math.max(1,J.asymptotes),'ramo','ramos')}`]
  parts.push(J.contacts?`toca ℰ em ${plural(J.contacts,'ponto','pontos')}`:'não toca ℰ')
  if(J.crossings)parts.push(`cruza ℰ em ${plural(J.crossings,'outro ponto','outros pontos')}`)
  return parts.join(', ')
}

/**
 * Level-1 subregions of a two-parameter normal form over a window of
 * (a20, b02). A coarse grid is refined only where neighbouring cells differ,
 * so boundaries come out at `cells·refine` resolution for a fraction of the
 * cost. Specks smaller than `speck` fine cells (sampling noise at a boundary)
 * join the surrounding region. Rows run top to bottom (b02 decreasing).
 */
export function planeSubregions(fluxAt,{a20:[aMin,aMax],b02:[bMin,bMax]},{cells=48,refine=4,speck=6}={}){
  const size=cells*refine
  const keys=[],codes=new Map()
  const code=key=>{if(!codes.has(key)){codes.set(key,keys.length);keys.push(key)}return codes.get(key)}
  // Off-centre samples, so that round boundaries (a20 = 1/2, 1) are not hit exactly.
  const keyAt=(fx,fy)=>code(signatureKey(curveSignature(fluxAt(aMin+(aMax-aMin)*fx,bMax-(bMax-bMin)*fy)),1))
  const coarse=new Int32Array(cells*cells)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)coarse[j*cells+i]=keyAt((i+.437)/cells,(j+.437)/cells)
  const fine=new Int32Array(size*size)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
    const own=coarse[j*cells+i]
    const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([di,dj])=>{
      const ni=i+di,nj=j+dj
      return ni>=0&&nj>=0&&ni<cells&&nj<cells&&coarse[nj*cells+ni]!==own
    })
    for(let v=0;v<refine;v++)for(let u=0;u<refine;u++){
      const I=i*refine+u,J=j*refine+v
      fine[J*size+I]=edge?keyAt((I+.437)/size,(J+.437)/size):own
    }
  }
  // Fold specks (sampling noise) and signatures covering a sliver of the
  // window (boundary strata) into the surrounding region.
  foldInto(fine,size,list=>list.length<speck)
  const share=new Map()
  for(const value of fine)share.set(value,(share.get(value)??0)+1/fine.length)
  foldInto(fine,size,list=>share.get(fine[list[0]])<.004)
  const counts=new Map()
  for(const value of fine)counts.set(value,(counts.get(value)??0)+1)
  const regions=[...counts].sort((a,b)=>b[1]-a[1]).map(([value,count],index)=>{
    const key=keys[value]
    // Describe the region from a sample well inside it, not from a boundary cell.
    const at=fine.findIndex((v,k)=>v===value&&k%size>0&&k%size<size-1&&
      fine[k-1]===value&&fine[k+1]===value&&fine[k-size]===value&&fine[k+size]===value)
    const k=at<0?fine.indexOf(value):at
    const signature=curveSignature(fluxAt(aMin+(aMax-aMin)*((k%size)+.437)/size,bMax-(bMax-bMin)*(Math.floor(k/size)+.437)/size))
    return {key,index:index+1,share:count/fine.length,signature,description:describeInflection(signature)}
  })
  const indexOf=new Map([...counts.keys()].map(value=>[value,regions.find(region=>region.key===keys[value]).index]))
  const grid=Uint8Array.from(fine,value=>indexOf.get(value))
  // Labels go in the b02 > 0 half when it is in view: the other half is its mirror.
  const rows=bMax>0&&bMin<0?Math.round(bMax/(bMax-bMin)*size):size
  return {size,grid,regions,labels:regionLabels(grid,size,regions.length,rows),edges:regionEdges(grid,size)}
}

/** Connected components (4-neighbour) of equal value; those matching `small` take the neighbours' majority value. */
function foldInto(fine,size,small){
  const component=new Int32Array(size*size).fill(-1)
  for(let start=0;start<fine.length;start++){
    if(component[start]>=0)continue
    const stack=[start],list=[]
    component[start]=start
    while(stack.length){
      const at=stack.pop();list.push(at)
      const x=at%size,y=(at-x)/size
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
        if(nx<0||ny<0||nx>=size||ny>=size)continue
        const next=ny*size+nx
        if(component[next]<0&&fine[next]===fine[start]){component[next]=start;stack.push(next)}
      }
    }
    if(!small(list))continue
    const votes=new Map()
    for(const at of list){
      const x=at%size,y=(at-x)/size
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
        if(nx<0||ny<0||nx>=size||ny>=size)continue
        const other=fine[ny*size+nx]
        if(other!==fine[start])votes.set(other,(votes.get(other)??0)+1)
      }
    }
    const winner=[...votes].sort((p,q)=>q[1]-p[1])[0]?.[0]
    if(winner!==undefined)for(const at of list)fine[at]=winner
  }
}

/** One label per region, at the point of its largest piece farthest from any other region. */
function regionLabels(grid,size,count,rows=size){
  const distance=new Float64Array(size*size)
  for(let k=0;k<grid.length;k++){
    const x=k%size,y=(k-x)/size
    const inner=x>0&&y>0&&x<size-1&&y<rows-1&&grid[k-1]===grid[k]&&grid[k+1]===grid[k]&&grid[k-size]===grid[k]&&grid[k+size]===grid[k]
    distance[k]=inner?Infinity:0
  }
  // Two-pass chamfer distance to the region's boundary (the window edge counts too).
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x
    if(x>0)distance[k]=Math.min(distance[k],distance[k-1]+1)
    if(y>0)distance[k]=Math.min(distance[k],distance[k-size]+1)
  }
  for(let y=size-1;y>=0;y--)for(let x=size-1;x>=0;x--){
    const k=y*size+x
    if(x<size-1)distance[k]=Math.min(distance[k],distance[k+1]+1)
    if(y<size-1)distance[k]=Math.min(distance[k],distance[k+size]+1)
  }
  const best=new Array(count+1).fill(null)
  for(let k=0;k<grid.length;k++){
    const region=grid[k]
    if(!best[region]||distance[k]>best[region].depth)best[region]={depth:distance[k],x:(k%size+.5)/size,y:(Math.floor(k/size)+.5)/size}
  }
  // A region too thin to hold a label is named in the legend only.
  return best.map((spot,region)=>spot&&spot.depth>=3?{region,x:spot.x,y:spot.y}:null).filter(Boolean)
}

/** Boundary segments between fine cells of different regions, merged into runs, in [0, 1]. */
function regionEdges(grid,size){
  const segments=[]
  for(let y=0;y<size;y++){
    let start=-1
    for(let x=0;x<=size;x++){
      const differs=x<size&&y<size-1&&grid[y*size+x]!==grid[(y+1)*size+x]
      if(differs&&start<0)start=x
      if(!differs&&start>=0){segments.push([start/size,(y+1)/size,x/size,(y+1)/size]);start=-1}
    }
  }
  for(let x=0;x<size-1;x++){
    let start=-1
    for(let y=0;y<=size;y++){
      const differs=y<size&&grid[y*size+x]!==grid[y*size+x+1]
      if(differs&&start<0)start=y
      if(!differs&&start>=0){segments.push([(x+1)/size,start/size,(x+1)/size,y/size]);start=-1}
    }
  }
  return segments
}

/**
 * Level-1 subregions of a one-parameter normal form along a20: the isolated
 * values where the signature degenerates (boundaries, where contacts collapse)
 * and the intervals between them.
 */
export function lineSubregions(fluxAt,[aMin,aMax],{samples=400}={}){
  const signatureAt=a20=>curveSignature(fluxAt(a20))
  const keyAt=a20=>signatureKey(signatureAt(a20),1)
  // Off-grid samples, so that round boundaries are not hit exactly.
  const at=k=>aMin+(aMax-aMin)*(k+.437)/samples
  const step=(aMax-aMin)/samples
  const candidates=new Set()
  for(let half=Math.ceil(aMin*2);half<=Math.floor(aMax*2);half++)candidates.add(half/2)
  let previous=keyAt(at(0))
  for(let k=1;k<samples;k++){
    const key=keyAt(at(k))
    if(key!==previous){
      const a20=at(k)-step/2,round=Math.round(a20*2)/2
      candidates.add(Math.abs(a20-round)<2*step?round:+a20.toFixed(4))
    }
    previous=key
  }
  // A boundary has its own signature, different from both sides.
  const boundaries=[...candidates].sort((a,b)=>a-b).filter(a20=>{
    const here=keyAt(a20)
    return here!==keyAt(a20-2*step)&&here!==keyAt(a20+2*step)
  }).map(a20=>({a20,description:describeInflection(signatureAt(a20))}))
  const edges=[aMin,...boundaries.map(boundary=>boundary.a20),aMax]
  const intervals=edges.slice(1).map((to,k)=>{
    const from=edges[k],middle=(from+to)/2
    return {from,to,key:keyAt(middle),middle}
  }).filter(interval=>interval.to>interval.from)
  const lengths=new Map()
  for(const interval of intervals)lengths.set(interval.key,(lengths.get(interval.key)??0)+interval.to-interval.from)
  const regions=[...lengths].sort((a,b)=>b[1]-a[1]).map(([key,length],index)=>{
    const signature=signatureAt(intervals.find(interval=>interval.key===key).middle)
    return {key,index:index+1,share:length/(aMax-aMin),signature,description:describeInflection(signature)}
  })
  const indexOf=new Map(regions.map(region=>[region.key,region.index]))
  return {intervals:intervals.map(interval=>({...interval,region:indexOf.get(interval.key)})),boundaries,regions}
}
