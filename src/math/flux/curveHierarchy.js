import {characteristicRationalCurve} from '../../geometry/sonic/btDiskProjection.js'
import {add,boundedPolynomialRoots,mul,scale} from '../../geometry/state/forwardSonicIntersections.js'
import {discriminantPolynomial} from './affineClassification.js'
import {classifyFluxConic} from './conicClassification.js'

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
const homogeneous=(poly,degree,theta)=>{
  const x=Math.cos(theta),y=Math.sin(theta)
  let sum=0
  for(let i=0;i<=degree;i++)sum+=(poly[i]??0)*x**i*y**(degree-i)
  return sum
}

/** Real roots on the projective line, as angles θ in [0, π): z = cot θ, so θ=0 is z=∞. */
function projectiveRoots(poly,degree){
  const actual=degreeOf(poly)
  if(actual<0)return []
  const trimmed=poly.slice(0,actual+1)
  const finite=[
    ...boundedPolynomialRoots(trimmed),
    ...boundedPolynomialRoots([...trimmed].reverse()).filter(w=>Math.abs(w)>1e-13&&Math.abs(w)<1-1e-10).map(w=>1/w),
  ]
  const angles=finite.map(z=>Math.atan2(1,z)%Math.PI)
  if(actual<degree)angles.push(0)
  const sorted=angles.map(angle=>(angle+Math.PI)%Math.PI).sort((a,b)=>a-b).filter((angle,i,list)=>!i||angle-list[i-1]>1e-7)
  // θ and θ+π are the same direction: merge a root found at both ends.
  if(sorted.length>1&&sorted[0]+Math.PI-sorted.at(-1)<1e-7)sorted.pop()
  return sorted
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
  const poles=projectiveRoots(polys[2],degree).filter(theta=>{
    const [U,V]=at(theta)
    return Math.hypot(U,V)>1e-7*scaleAt(theta)
  })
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
  const onE=([u,v])=>{
    const terms=[q.u2*u*u,q.uv*u*v,q.v2*v*v,q.u*u,q.v*v,q.c]
    return Math.abs(terms.reduce((x,y)=>x+y,0))<=1e-8*Math.max(1e-300,...terms.map(Math.abs))
  }
  for(const theta of projectiveRoots(cubic,3)){
    // E's own parametrization can have a base point there, so test J's state on Δ=0.
    const b=J.point(theta)
    if(!b||!onE(b))continue
    if(!result.some(r=>Math.hypot(r.point[0]-b[0],r.point[1]-b[1])<1e-7*Math.max(1,Math.hypot(...b))))result.push({point:b,theta})
  }
  return result
}

/** Divide out (z - z0)^2, the double root of a contact: C folds over E, so the
 * projection of J is tangent to E there. */
function deflateTwice(poly,z0){
  let current=poly
  for(let k=0;k<2;k++){
    const quotient=new Array(Math.max(1,current.length-1)).fill(0)
    let carry=0
    for(let i=current.length-1;i>=1;i--){carry=current[i]+carry*z0;quotient[i-1]=carry}
    current=quotient
  }
  return current
}

/** States where the projected J meets the conic E: real roots of Δ(J(z)) = 0. */
function meetings(p,J,touching=[]){
  const q=discriminantPolynomial(p)
  const [U,V,D]=J.polys
  const terms=[[q.u2,mul(U,U)],[q.uv,mul(U,V)],[q.v2,mul(V,V)],[q.u,mul(U,D)],[q.v,mul(V,D)],[q.c,mul(D,D)]]
  let composed=terms.reduce((sum,[k,poly])=>add(sum,scale(poly,k)),[0]),degree=2*J.degree
  for(const {theta} of touching){
    // A contact at z = ∞ (θ = 0) lowers the projective degree instead.
    if(Math.min(theta,Math.PI-theta)<1e-9)degree-=2
    else composed=deflateTwice(composed,Math.cos(theta)/Math.sin(theta)),degree-=2
  }
  const result=[]
  // Each contact takes two of the 2·deg J roots; what is left are the other meetings.
  if(degree<=0)return []
  for(const theta of projectiveRoots(composed.slice(0,degree+1),degree)){
    const point=J.point(theta)
    if(point&&!result.some(r=>Math.hypot(r[0]-point[0],r[1]-point[1])<1e-7*Math.max(1,Math.hypot(...point))))result.push(point)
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
  const crossing=meetings(p,J,touching).filter(point=>!touching.some(({point:q})=>Math.hypot(q[0]-point[0],q[1]-point[1])<1e-4*Math.max(1,Math.hypot(...point))))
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
 * Level-1 subregions of the elliptic normal form on a grid of (a20, b02):
 * cells keyed by signature, regions ordered by area. Keys covering less than
 * `boundaryShare` of the grid are boundaries (tangencies, degenerate strata).
 */
export function ellipticSubregions(fluxAt,{a20:[aMin,aMax],b02:[bMin,bMax]},{cells=46,boundaryShare=.015}={}){
  const grid=[],counts=new Map(),examples=new Map()
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
    // Sample off the cell centre so that round boundaries (a20 = 1/2, 1) are not hit exactly.
    const a20=aMin+(aMax-aMin)*(i+.437)/cells,b02=bMax-(bMax-bMin)*(j+.437)/cells
    const signature=curveSignature(fluxAt(a20,Math.abs(b02)))
    const key=signatureKey(signature,1)
    grid.push({i,j,key})
    counts.set(key,(counts.get(key)??0)+1)
    if(!examples.has(key))examples.set(key,signature)
  }
  const regions=[...counts].filter(([,count])=>count>=boundaryShare*cells*cells)
    .sort((a,b)=>b[1]-a[1]).map(([key,count],index)=>({key,index:index+1,share:count/(cells*cells),signature:examples.get(key),description:describeInflection(examples.get(key))}))
  const indexOf=new Map(regions.map(region=>[region.key,region.index]))
  return {cells,grid:grid.map(cell=>({...cell,region:indexOf.get(cell.key)??0})),regions}
}
