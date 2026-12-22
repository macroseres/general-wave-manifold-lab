import {btRationalCurves,characteristicRationalCurve} from '../sonic/btDiskProjection.js'
import {hysteresisRationalCurves} from '../sonic/hysteresisDiskProjection.js'
import {add,boundedPolynomialRoots,mul,scale} from './forwardSonicIntersections.js'
import {discriminantPolynomial} from '../../math/flux/affineClassification.js'
import {classifyFluxConic} from '../../math/flux/conicClassification.js'
import {secondaryBifurcationStateLines} from './secondaryBifurcation.js'
import {doubleSonicDirections} from '../../math/sonic/intersections.js'
import {sonicData} from '../../math/sonic/sonic.js'
import {waveState} from '../../math/manifold/waveState.js'
import {equationValue} from './hierarchyEquations.js'

// Hierarchy of curves used to subdivide parameter space, in the order
// derived from the Rankine–Hugoniot map (Isaacson–Marchesin–Palmeira–Plohr
// 1992; TORS, Wave Manifold for Quadratic-Flux Conservation Laws):
// E (coincidence) -> J (inflection) -> B± -> BT± -> Hys± -> DS.
// Level 0 is the type of E; levels 1, 3 and 4 are read on the wave manifold
// (see curveSignature). E and J are rational in the eigen-direction r=(z,1):
// (U(z), V(z))/D(z).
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
// The sweep starts at a generic angle: normal forms put roots exactly at
// θ = 0 (z = ∞), where a sample would sit on the root. Over any half turn
// [θ0, θ0 + π] each odd-order root changes the sign once, for any degree.
const SIGN_SAMPLES=720
const SIGN_START=.0731
const sampleAngle=k=>SIGN_START+Math.PI*k/SIGN_SAMPLES
const SAMPLE_COS=Float64Array.from({length:SIGN_SAMPLES+1},(_,k)=>Math.cos(sampleAngle(k)))
const SAMPLE_SIN=Float64Array.from({length:SIGN_SAMPLES+1},(_,k)=>Math.sin(sampleAngle(k)))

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
  return rationalFromPolynomials(characteristicRationalCurve(p,condition))
}

/** Rational curve (U/D, V/D) of z from its polynomials; null when it degenerates. */
export function rationalFromPolynomials(polys){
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

// ---- The hierarchy on the wave manifold
//
// Every curve of the hierarchy is a section of W over the projective line of
// directions z (r = (z, 1)): one point (τ, Y, z) per direction. E and J lie on
// the characteristic surface C (Y = 0); BT± and Hys± leave it, and each is
// known through its two projections U∓ = Ubar ∓ Y r/2. Two points of W with
// the same state but different directions are different points, so where the
// projections of two curves cross in the state plane the curves themselves
// need not meet: the signature reads only what happens on W.

const halfTurn=theta=>((theta%Math.PI)+Math.PI)%Math.PI
const angleGap=(x,y)=>{const d=Math.abs(halfTurn(x)-halfTurn(y));return Math.min(d,Math.PI-d)}
const distinctAngles=list=>list.map(halfTurn).filter((theta,i,all)=>all.findIndex(other=>angleGap(other,theta)<1e-6)===i)

/** Directions where a section of W goes to infinity: a pole of either projection (both stay finite only at a base point). */
function sectionPoles(...projections){
  return distinctAngles(projections.flatMap(polys=>{
    const X=rationalFromPolynomials(polys)
    return X?.kind==='rational'?X.poles:[]
  }))
}

// A turned chart of the z-line: (x, y) = R(φ)(w, 1), so w = ∞ is the
// direction φ. Normal forms put roots at z = ∞ and z = 0; the turn puts the
// chart's infinity in the middle of the widest gap between the invariant
// directions, where the base points sit, so they all have moderate w.
const invariantCubic=p=>[-p.a02,p.b02-p.a11,p.b11-p.a20,p.b20]
function chartTurn(p){
  const angles=projectiveRoots(invariantCubic(p),3).map(halfTurn).sort((x,y)=>x-y)
  let widest=0,turn=.4137
  angles.forEach((theta,k)=>{
    const gap=(k+1<angles.length?angles[k+1]:angles[0]+Math.PI)-theta
    if(gap>widest){widest=gap;turn=theta+gap/2}
  })
  return turn
}

/** Coefficients in w of Σ a_i x^i y^(d-i) with x = c w - s, y = s w + c, c = cos φ, s = sin φ. */
function turnedChart(poly,degree,turn){
  const cos=Math.cos(turn),sin=Math.sin(turn)
  const out=new Array(degree+1).fill(0)
  const xPowers=[[1]],yPowers=[[1]]
  for(let k=1;k<=degree;k++){xPowers.push(mulLinear(xPowers[k-1],-sin,cos));yPowers.push(mulLinear(yPowers[k-1],cos,sin))}
  for(let k=0;k<=degree;k++){
    const a=poly[k]??0
    if(!a)continue
    const x=xPowers[k],y=yPowers[degree-k]
    x.forEach((xi,m)=>y.forEach((yj,n)=>{out[m+n]+=a*xi*yj}))
  }
  return out
}
function mulLinear(poly,c0,c1){
  const out=new Array(poly.length+1).fill(0)
  poly.forEach((c,i)=>{out[i]+=c*c0;out[i+1]+=c*c1})
  return out
}
const chartAngle=(w,turn)=>halfTurn(Math.atan2(1,w)+turn)

/** All real roots in w of a polynomial with finite roots. */
function allRealRoots(poly){
  const degree=degreeOf(poly)
  if(degree<1)return []
  const trimmed=poly.slice(0,degree+1)
  return [
    ...boundedPolynomialRoots(trimmed),
    ...boundedPolynomialRoots([...trimmed].reverse()).filter(w=>Math.abs(w)>1e-13&&Math.abs(w)<1-1e-10).map(w=>1/w),
  ]
}

const chartValue=(chart,w)=>chart.reduceRight((sum,c)=>sum*w+c,0)

/** How often (w - w0) divides a chart polynomial, up to rounding. */
function multiplicity(chart,w0){
  let order=0
  // The scale of the terms near w0, and not below that of the coefficients:
  // at w0 = 0 the value is just the constant term.
  const reach=Math.max(1,Math.abs(w0))
  while(chart.length>1){
    let value=0,size=0
    chart.forEach((c,k)=>{value+=c*w0**k;size+=Math.abs(c)*reach**k})
    if(!(Math.abs(value)<=1e-7*size))break
    const quotient=new Array(chart.length-1)
    let carry=0
    for(let k=chart.length-1;k>=1;k--){carry=chart[k]+carry*w0;quotient[k-1]=carry}
    chart=quotient
    order++
  }
  return order
}
// Rounding splits a root of multiplicity m by about eps^(1/m): the radius,
// relative to 1 + |w0|, within which roots are taken for the base point.
const SPLIT_RADIUS=[1e-8,1e-8,1e-5,1e-4,1e-3]

/**
 * Real directions where a ratio of homogeneous polynomials vanishes: poly
 * over the size of the others, size(values) at a chart point. Off the invariant directions (roots of the
 * cubic z·G_u + G_v) these are the roots of poly. At an invariant direction,
 * a base point of Hys±, numerator and denominator may both vanish: rounding
 * splits such multiple roots, so the roots within the splitting radius are
 * dropped and the ratio itself decides, by whether it shrinks on the way in.
 */
function sectionZeros(p,[poly,degree],others,size){
  if(degree<1||degreeOf(poly)<0)return []
  const turn=chartTurn(p)
  const chart=turnedChart(poly,degree,turn)
  const charts=others.map(([other,d])=>turnedChart(other,d,turn))
  const ratio=w=>Math.abs(chartValue(chart,w))/size(charts.map(other=>chartValue(other,w)))
  let roots=allRealRoots(chart)
  const found=[]
  for(const w0 of allRealRoots(turnedChart(invariantCubic(p),3,turn))){
    const radius=SPLIT_RADIUS[Math.min(multiplicity(chart,w0),SPLIT_RADIUS.length-1)]*(1+Math.abs(w0))
    roots=roots.filter(w=>Math.abs(w-w0)>=radius)
    const shrink=[1,-1].map(side=>ratio(w0+side*2*radius)/ratio(w0+side*20*radius))
    if(shrink.every(value=>value<.3))found.push(chartAngle(w0,turn))
  }
  return distinctAngles([...found,...roots.map(w=>chartAngle(w,turn))])
}

/** Directions where Hys± goes to infinity: its projection ext J = (U, V)/D has a pole. */
function hysteresisPoles(p,[U,V,D]){
  const degree=Math.max(...[U,V,D].map(degreeOf))
  return sectionZeros(p,[D,degree],[[U,degree],[V,degree]],([u,v])=>Math.hypot(u,v))
}

/**
 * Directions where Hys± meets C, at a state of J: its two projections
 * coincide. With U- = (u, v)/d (ext J), U+ - U- = jump·r/(d·(P z + Q)),
 * jump = -2(P u + Q v + R d), as built in hysteresisDiskProjection.js, of
 * degree two more than ext J.
 */
function hysteresisOnC(p,[u,v,d]){
  const P=[-p.a11,p.b11-2*p.a20,2*p.b20],Q=[-2*p.a02,2*p.b02-p.a11,p.b11],R=[-p.a01,p.b01-p.a10,p.b10]
  const degree=Math.max(...[u,v,d].map(degreeOf))
  const jump=add(add(mul(P,u),mul(Q,v)),mul(R,d))
  return sectionZeros(p,[jump,degree+2],[[d,degree],[add(mul(P,[0,1]),Q),3]],([dd,den])=>Math.abs(dd*den))
}

/**
 * Cyclic order of marked directions along the z-line, as the least word over
 * its rotations and reversals. Marks at one direction (in the parabolic form J
 * and BT± go to infinity together, say) make one place, written (bj).
 */
// Marks closer than this are one place. The directions of different families
// are simple roots, found to about 1e-8: a coarser tie (it was 1e-3) merged
// distinct directions in thin cells near points where boundaries meet.
const TIE=1e-6
function cyclicWord(marks,letters){
  const sorted=marks.filter(mark=>letters.includes(mark.letter)).sort((x,y)=>x.theta-y.theta)
  const places=[]
  for(const mark of sorted){
    const last=places.at(-1)
    if(last&&mark.theta-last.theta<TIE)last.letters.push(mark.letter)
    else places.push({theta:mark.theta,letters:[mark.letter]})
  }
  if(places.length>1&&places[0].theta+Math.PI-places.at(-1).theta<TIE)places[0].letters.push(...places.pop().letters)
  const tokens=places.map(({letters})=>letters.length>1?'('+letters.sort().join('')+')':letters[0])
  const turns=list=>list.map((_,k)=>[...list.slice(k),...list.slice(0,k)].join(''))
  return [...turns(tokens),...turns([...tokens].reverse())].sort()[0]??''
}

/**
 * Signature of a flux in the curve hierarchy, read on the wave manifold.
 * Level 0: the conic type of E. Level 1: the directions where J goes to
 * infinity (j) and where it meets E on C (the contacts, c). Level 3: the
 * directions where BT± goes to infinity (b); BT± meets C at the contacts.
 * Level 4: the directions where Hys± goes to infinity (h) and where it meets
 * C, on J (x). Each level also adds its marks to the cyclic order of the
 * directions along z, up to orientation (a change of variables acts on z by
 * a Möbius map, which can reverse it). Levels 2 and 5 (B±, DS) are described
 * in the state plane and do not enter the keys of the maps.
 */
export function curveSignature(p,{level=5,bifurcation:withBifurcation=true}={}){
  const conic=classifyFluxConic(p).type
  const E=rationalCurve(p,'trace'),J=rationalCurve(p,'K')
  const rationalJ=J?.kind==='rational'?J:null
  const bifurcation=level>=2&&withBifurcation?bifurcationLines(p,rationalJ):null
  // Like B±, DS follows from level 1 in the normal forms: maps leave it out of their keys.
  const doubleSonic=level>=5&&withBifurcation?doubleSonicLines(p,rationalJ):null
  if(!rationalJ)return {conic,inflection:J?{lines:J.lines}:null,bifurcation,bogdanovTakens:null,hysteresis:null,order:null,doubleSonic}
  const touching=E?.kind==='rational'?contacts(p,J):[]
  const marks=[...touching.map(({theta})=>({theta,letter:'c'})),...J.poles.map(theta=>({theta,letter:'j'}))]
  let bogdanovTakens=null,hysteresis=null
  const bt=level>=3?btRationalCurves(p):null
  if(bt){
    const poles=sectionPoles(bt.minus,bt.plus)
    marks.push(...poles.map(theta=>({theta,letter:'b'})))
    bogdanovTakens={poles:poles.length}
  }
  const hys=level>=4?hysteresisRationalCurves(p):null
  // Degenerate forms (parabolic with b02 = 0) have no Hys±; after a change of
  // variables its denominator is left as rounding noise.
  const size=poly=>Math.max(...poly.map(Math.abs))
  if(hys&&size(hys.extension[2])>1e-9*Math.max(size(hys.extension[0]),size(hys.extension[1]))){
    const poles=hysteresisPoles(p,hys.extension),onC=hysteresisOnC(p,hys.extension)
    marks.push(...poles.map(theta=>({theta,letter:'h'})),...onC.map(theta=>({theta,letter:'x'})))
    hysteresis={poles:poles.length,onJ:onC.length}
  }
  for(const mark of marks)mark.theta=halfTurn(mark.theta)
  return {
    conic,
    inflection:{poles:J.poles.length,contacts:touching.length,contactPoints:touching.map(({point})=>point)},
    bifurcation,
    bogdanovTakens,
    hysteresis,
    order:{1:cyclicWord(marks,'cj'),3:cyclicWord(marks,'cjb'),4:cyclicWord(marks,'cjbhx')},
    doubleSonic,
  }
}

/**
 * Level 2: the secondary bifurcation lines B± in the state plane (B- and B+,
 * through both projections, as one set of lines). Each one is checked for
 * tangency to E and its crossings with J are counted as sign changes of
 * n·J(θ) - c along J (a tangency is an even root and does not count).
 */
function bifurcationLines(p,J){
  const loci=secondaryBifurcationStateLines(p)
  return describeStateLines(p,J,['left','right'].flatMap(side=>['minus','plus'].flatMap(projection=>loci[side][projection])))
}

/**
 * Level 5: the double-sonic lines DS. A base point (τ, z) of DS has
 * det M = K = 0; its fibre projects, on both sides, onto the line through
 * Ubar (a state of J) along r = (z, 1).
 */
function doubleSonicLines(p,J){
  // Size of K over a few generic fibres, to tell a direction where K ≡ 0.
  const reference=Math.max(...[-1,0,1,2].flatMap(z=>[0,1].map(tau=>{
    const d=sonicData(tau,z,p)
    return d.kind==='regular'&&Number.isFinite(d.K)?Math.abs(d.K):0
  })))
  // det M along r = (z, 1) is a quadratic in z; identically 0 means every fibre is critical.
  const quadratic=Math.max(...['a20','a11','a02','b20','b11','b02'].map(key=>Math.abs(p[key]??0)))**2
  const det=[p.a20*p.b11-p.a11*p.b20,p.a20*p.b02-p.a02*p.b20,p.a11*p.b02-p.a02*p.b11]
  if(det.every(value=>Math.abs(value)<=1e-9*quadratic))return {degenerate:1}
  let degenerate=0
  const lines=doubleSonicDirections(p).flatMap(z=>{
    // Along a direction with det M = 0, K is affine in τ: solve it with a
    // tolerance relative to its size (z can be large after a change of variables).
    const [k0,k1]=[0,1].map(tau=>sonicData(tau,z,p))
    // K ≡ 0 along the direction (or the whole fibre is singular, the same
    // case in other coordinates): a family of double-sonic fibres.
    if(k0.kind==='degenerate'&&k1.kind==='degenerate'){degenerate++;return []}
    if(k0.kind!=='regular'||k1.kind!=='regular')return []
    const slope=k1.K-k0.K,size=Math.max(Math.abs(k0.K),Math.abs(k1.K))
    if(size<=1e-9*reference){degenerate++;return []}
    if(!(Math.abs(slope)>1e-9*size))return []
    const tau=-k0.K/slope,check=sonicData(tau,z,p)
    if(check.kind!=='regular'||Math.abs(check.K)>1e-7*size)return []
    const state=waveState(tau,0,z,p)
    if(!state.Ubar?.every(Number.isFinite))return []
    const length=Math.hypot(z,1)
    return [{point:state.Ubar,direction:[z/length,1/length]}]
  })
  return degenerate?{degenerate}:describeStateLines(p,J,lines)
}

/** A set of state-plane lines, without repeats: each one's tangency to E and its crossings with J. */
function describeStateLines(p,J,candidates){
  const lines=[]
  for(const {point,direction} of candidates){
    const normal=[-direction[1],direction[0]],offset=normal[0]*point[0]+normal[1]*point[1]
    const same=lines.some(line=>Math.abs(line.normal[0]*normal[1]-line.normal[1]*normal[0])<1e-6&&
      Math.abs(Math.abs(line.offset)-Math.abs(offset))<1e-6*Math.max(1,Math.abs(offset))&&
      Math.abs(line.normal[0]*point[0]+line.normal[1]*point[1]-line.offset)<1e-6*Math.max(1,Math.hypot(...point)))
    if(!same)lines.push({normal,offset,point,direction})
  }
  const q=discriminantPolynomial(p)
  const onConic=(u,v)=>q.u2*u*u+q.uv*u*v+q.v2*v*v+q.u*u+q.v*v+q.c
  const described=lines.map(({normal,offset,point:[u,v],direction:[du,dv]})=>{
    // E along the line is a quadratic in t: a zero discriminant is a tangency.
    const f=t=>onConic(u+t*du,v+t*dv),a=(f(1)+f(-1))/2-f(0),b=(f(1)-f(-1))/2,c=f(0)
    // Tangent: the two meeting parameters coincide, |Δt| small against the
    // place where they meet (a ≈ 0 is a line parallel to a parabola's axis).
    const tangent=Math.abs(a)>1e-9*(Math.abs(b)+Math.abs(c)+1e-300)&&Math.abs(b*b-4*a*c)<=1e-6*a*a*(1+(b/(2*a))**2)
    let crossings=null
    if(J){
      const [U,V,D]=J.polys,degree=J.degree
      const poly=Array.from({length:degree+1},(_,i)=>normal[0]*(U[i]??0)+normal[1]*(V[i]??0)-offset*(D[i]??0))
      crossings=0
      let previous=homogeneousAt(poly,degree,SAMPLE_COS[0],SAMPLE_SIN[0])
      for(let k=1;k<=SIGN_SAMPLES;k++){
        const current=homogeneousAt(poly,degree,SAMPLE_COS[k],SAMPLE_SIN[k])
        if(previous*current<0)crossings++
        previous=current
      }
    }
    return {tangent,crossings}
  })
  return {lines:lines.length,tangent:described.filter(line=>line.tangent).length,
    crossings:described.map(line=>line.crossings).filter(count=>count!==null).sort((x,y)=>x-y)}
}

/** Compact key of the signature up to a level, to group parameters into subregions. */
export function signatureKey(signature,level=1){
  const parts=[signature.conic]
  const J=signature.inflection,order=signature.order
  if(level>=1)parts.push(!J?'J—':J.lines!==undefined?`J${J.lines} retas`:`J${J.poles}∞·c${J.contacts}·${order[1]}`)
  const B=signature.bifurcation
  if(level>=2)parts.push(!B?'B—':`B${B.lines}${B.tangent<B.lines?'~'+B.tangent:''}·${B.crossings.join('')}`)
  const BT=signature.bogdanovTakens
  if(level>=3)parts.push(!BT?'BT—':`BT${BT.poles}∞·${order[3]}`)
  const H=signature.hysteresis
  if(level>=4)parts.push(!H?'H—':`H${H.poles}∞·x${H.onJ}·${order[4]}`)
  const DS=signature.doubleSonic
  if(level>=5)parts.push(!DS?'DS—':DS.degenerate?'DS*':`DS${DS.lines}${DS.tangent<DS.lines?'~'+DS.tangent:''}·${DS.crossings.join('')}`)
  return parts.join(' | ')
}

const plural=(n,one,many)=>`${n} ${n===1?one:many}`
const toInfinity=n=>n?`vai ao infinito em ${plural(n,'direção','direções')}`:'fica limitada'

/** Plain-language description of level 1 on W: where J goes to infinity and where it meets E. */
export function describeInflection(signature,{short=false}={}){
  const J=signature.inflection
  if(!J)return '𝒥 degenerado neste fluxo'
  if(J.lines!==undefined)return J.lines?`𝒥: ${plural(J.lines,'reta','retas')} pelo umbílico`:'𝒥: nenhuma reta real pelo umbílico'
  if(short)return `𝒥 ${J.poles} ∞, ${plural(J.contacts,'contato','contatos')}`
  return `𝒥: ${toInfinity(J.poles)}, ${J.contacts?`encontra ℰ em ${plural(J.contacts,'ponto','pontos')}`:'não encontra ℰ'}`
}

/** Plain-language description of level 5: the double-sonic lines DS. */
export function describeDoubleSonic(signature,options){
  if(signature.doubleSonic?.degenerate)return '𝒟𝒮: degenerado, K ≡ 0 ao longo de uma direção'
  return describeLines(signature.doubleSonic,'𝒟𝒮',options,'')
}

/** Plain-language description of level 2: the secondary bifurcation lines B±. */
export function describeBifurcation(signature,options){
  return describeLines(signature.bifurcation,'𝓑±',options)
}

function describeLines(B,name,{short=false}={},where=' fora do contato'){
  if(!B)return `${name}: —`
  if(!B.lines)return `${name}: nenhuma reta real`
  const lines=plural(B.lines,'reta','retas')
  const tangent=B.tangent===B.lines?(B.lines===1?'tangente a ℰ':'tangentes a ℰ'):`${B.tangent} ${B.tangent===1?'tangente a ℰ':'tangentes a ℰ'}`
  if(short)return `${name}: ${lines} ${tangent}`
  if(!B.crossings.length)return `${name}: ${lines} ${tangent}`
  const counts=[...new Set(B.crossings)]
  const crossing=counts.length===1
    ?(B.lines===1?`cruza 𝒥 ${counts[0]===1?'uma vez':counts[0]+' vezes'}${where}`:`cada uma cruza 𝒥 ${counts[0]===1?'uma vez':counts[0]+' vezes'}${where}`)
    :`cruzam 𝒥 ${B.crossings.join(', ')} vezes${where}`
  return `${name}: ${lines} ${tangent}; ${crossing}`
}

/** Plain-language description of level 3 on W: where BT± goes to infinity. */
export function describeBogdanovTakens(signature,{short=false}={}){
  const BT=signature.bogdanovTakens
  if(!BT)return '𝓑𝓣±: —'
  return short?`𝓑𝓣± ${BT.poles} ∞`:`𝓑𝓣±: ${toInfinity(BT.poles)}`
}

/** Plain-language description of level 4 on W: where Hys± goes to infinity and where it meets J. */
export function describeHysteresis(signature,{short=false}={}){
  const H=signature.hysteresis
  if(!H)return '𝓗ys±: —'
  if(short)return `𝓗ys± ${H.poles} ∞, ${H.onJ} × 𝒥`
  return `𝓗ys±: ${toInfinity(H.poles)}, ${H.onJ?`encontra 𝒥 em ${plural(H.onJ,'ponto','pontos')}`:'não encontra 𝒥'}`
}

/** The places of an order word: single letters, or (…) for marks at one direction. */
export const orderTokens=word=>word.match(/\([a-z]+\)|[a-z]/g)??[]

/** The cyclic order of the marked directions along z up to a level: c contact, j J, b BT±, h Hys± to infinity, x Hys± on J. */
export function describeOrder(signature,level=4){
  const word=signature.order?.[level]
  return word?'ordem em z: '+orderTokens(word).join(' '):'ordem em z: —'
}

/**
 * Level-1 subregions of a two-parameter normal form over a window of
 * (a20, b02). A coarse grid is refined only where neighbouring cells differ,
 * so boundaries come out at `cells·refine` resolution for a fraction of the
 * cost. Specks smaller than `speck` fine cells (sampling noise at a boundary)
 * join the surrounding region. Rows run top to bottom (b02 decreasing).
 *
 * With `equations` (the exact boundary polynomials f(a20, b02) of the form,
 * hierarchyEquations.js) the lattice is cut by the signs of the equations
 * instead: within one sign pattern the signature cannot change, so it is
 * read at a few deep samples of each piece (a vote: the crossing counts of
 * the signature can miss two roots closer than its angular step), and the
 * outline runs through the exact zeros of the equations.
 */
export function planeSubregions(fluxAt,{a20:[aMin,aMax],b02:[bMin,bMax]},{cells=48,refine=4,speck=6,even=false,chart=null,equations=null}={}){
  const size=cells*refine
  const keys=[],codes=new Map()
  const code=key=>{if(!codes.has(key)){codes.set(key,keys.length);keys.push(key)}return codes.get(key)}
  // Unit square of the picture -> (a20, b02); `chart` gives another picture
  // (a disk, say) and null outside it.
  const toPlane=chart??((fx,fy)=>[aMin+(aMax-aMin)*fx,bMax-(bMax-bMin)*fy])
  const OUTSIDE=code('fora')
  // Off-centre samples, so that round boundaries (a20 = 1/2, 1) are not hit exactly.
  // The grid is keyed by levels 1 and 3; level 2 (B±) follows from level 1 in
  // the normal forms and is read inside each region below.
  // Memoized: boundary points revisit the lattice samples. A flux even in
  // b02 (`even`) gives the same key at ±b02; with rows centred on their cells
  // the samples of a window symmetric about b02 = 0 pair up exactly.
  const memo=new Map(),rowOffset=even?.5:.437
  const keyAt=(fx,fy)=>{
    const point=toPlane(fx,fy)
    if(!point)return OUTSIDE
    const [a,b]=point
    const id=a.toPrecision(13)+','+(even?Math.abs(b):b).toPrecision(13)
    let value=memo.get(id)
    if(value===undefined){value=code(signatureKey(curveSignature(fluxAt(a,b),{bifurcation:false}),4));memo.set(id,value)}
    return value
  }
  const fine=new Int32Array(size*size)
  // Sign pattern of the equations at each sample (bit k: f_k > 0), -1 outside.
  const signsAt=point=>{
    let mask=0
    equations.forEach((equation,k)=>{if(equationValue(equation,point[0],even?Math.abs(point[1]):point[1])>0)mask|=1<<k})
    return mask
  }
  const signs=equations?.length?new Int32Array(size*size):null
  if(signs)exactLattice()
  else adaptiveLattice()
  function exactLattice(){
    for(let J=0;J<size;J++)for(let I=0;I<size;I++){
      const point=toPlane((I+.437)/size,(J+rowOffset)/size)
      signs[J*size+I]=point?signsAt(point):-1
    }
    // Pieces of one sign pattern, and how deep each sample lies in its piece.
    const piece=new Int32Array(size*size).fill(-1),pieces=[]
    for(let start=0;start<signs.length;start++){
      if(piece[start]>=0)continue
      const list=[start],id=pieces.length
      piece[start]=id
      for(let n=0;n<list.length;n++){
        const at=list[n],x=at%size,y=(at-x)/size
        for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
          if(nx<0||ny<0||nx>=size||ny>=size)continue
          const next=ny*size+nx
          if(piece[next]<0&&signs[next]===signs[start]){piece[next]=id;list.push(next)}
        }
      }
      pieces.push(list)
    }
    const depth=chamferDepth(piece,size)
    for(const list of pieces){
      if(signs[list[0]]<0){for(const at of list)fine[at]=OUTSIDE;continue}
      // The deepest sample and four more from the deeper half, spread over the piece.
      const sorted=[...list].sort((p,q)=>depth[q]-depth[p])
      const deep=sorted.slice(0,Math.max(1,Math.ceil(sorted.length/2))).sort((p,q)=>p-q)
      const votes=new Map()
      for(const at of [sorted[0],...[1,2,3,4].map(k=>deep[Math.floor(k*(deep.length-1)/4)])].slice(0,Math.min(5,list.length))){
        const value=keyAt((at%size+.437)/size,(Math.floor(at/size)+rowOffset)/size)
        votes.set(value,(votes.get(value)??0)+(at===sorted[0]?1.5:1))
      }
      const value=[...votes].sort((p,q)=>q[1]-p[1])[0][0]
      for(const at of list)fine[at]=value
    }
  }
  function adaptiveLattice(){
  const coarse=new Int32Array(cells*cells)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)coarse[j*cells+i]=keyAt((i+.437)/cells,(j+rowOffset)/cells)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)for(let v=0;v<refine;v++)for(let u=0;u<refine;u++)
    fine[(j*refine+v)*size+i*refine+u]=coarse[j*cells+i]
  // Refine the cells next to a change; a feature thinner than a coarse cell
  // (a narrowing strip) is followed from cell to cell while it still shows
  // on the shared border, so it is not cut off where the coarse grid loses it.
  const refined=new Uint8Array(cells*cells),queue=[]
  const neighbours=(i,j)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([di,dj])=>[i+di,j+dj]).filter(([ni,nj])=>ni>=0&&nj>=0&&ni<cells&&nj<cells)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)
    if(neighbours(i,j).some(([ni,nj])=>coarse[nj*cells+ni]!==coarse[j*cells+i]))queue.push([i,j])
  while(queue.length){
    const [i,j]=queue.pop()
    if(refined[j*cells+i])continue
    refined[j*cells+i]=1
    for(let v=0;v<refine;v++)for(let u=0;u<refine;u++){
      const I=i*refine+u,J=j*refine+v
      fine[J*size+I]=keyAt((I+.437)/size,(J+rowOffset)/size)
    }
    for(const [ni,nj] of neighbours(i,j)){
      if(refined[nj*cells+ni])continue
      const other=coarse[nj*cells+ni]
      // Fine samples along the border shared with this neighbour.
      const border=[...Array(refine).keys()].map(k=>ni>i?[i*refine+refine-1,j*refine+k]:ni<i?[i*refine,j*refine+k]:nj>j?[i*refine+k,j*refine+refine-1]:[i*refine+k,j*refine])
      if(border.some(([I,J])=>fine[J*size+I]!==other))queue.push([ni,nj])
    }
  }
  }
  // Fold specks (sampling noise) and signatures covering a sliver of the
  // window (boundary strata) into the surrounding region.
  // The outside of the picture is never folded, nor folded into.
  foldInto(fine,size,list=>list.length<speck,OUTSIDE)
  const share=new Map()
  for(const value of fine)share.set(value,(share.get(value)??0)+1/fine.length)
  foldInto(fine,size,list=>share.get(fine[list[0]])<.004,OUTSIDE)
  const counts=new Map()
  for(const value of fine)if(value!==OUTSIDE)counts.set(value,(counts.get(value)??0)+1)
  const total=[...counts.values()].reduce((sum,count)=>sum+count,0)
  const regions=[...counts].sort((a,b)=>b[1]-a[1]).map(([value,count],index)=>{
    const key=keys[value]
    // Describe the region from a sample well inside it, not from a boundary
    // cell, and whose own signature is the region's: a sample can fall within
    // rounding of a boundary curve.
    const inside=k=>k%size>0&&k%size<size-1&&fine[k-1]===value&&fine[k+1]===value&&fine[k-size]===value&&fine[k+size]===value
    const cells=[]
    fine.forEach((v,k)=>{if(v===value&&inside(k))cells.push(k)})
    if(!cells.length)cells.push(fine.indexOf(value))
    const sampleAt=k=>curveSignature(fluxAt(...toPlane(((k%size)+.437)/size,(Math.floor(k/size)+rowOffset)/size)))
    const tries=cells.filter((_,n)=>n%Math.max(1,Math.floor(cells.length/12))===0).slice(0,12)
    const signature=tries.map(sampleAt).find(candidate=>signatureKey({...candidate,bifurcation:null},4)===key)??sampleAt(cells[0])
    return {key,index:index+1,share:count/total,signature,description:describeInflection(signature),bifurcation:describeBifurcation(signature),bogdanovTakens:describeBogdanovTakens(signature),hysteresis:describeHysteresis(signature),order:describeOrder(signature)}
  })
  const indexOf=new Map([...counts.keys()].map(value=>[value,regions.find(region=>region.key===keys[value]).index]))
  const grid=Uint8Array.from(fine,value=>indexOf.get(value)??0)
  // Labels go in the b02 > 0 half when it is in view: the other half is its mirror
  // (a chart keeps b02 = 0 on its middle row).
  const rows=chart?size/2:bMax>0&&bMin<0?Math.round(bMax/(bMax-bMin)*size):size
  // Sample positions of the fine lattice, and the true boundary between two of them.
  const at=(x,y)=>[(x+.437)/size,(y+rowOffset)/size]
  const regionOf=(fx,fy)=>{
    const value=keyAt(fx,fy)
    return counts.has(value)?indexOf.get(value):0
  }
  const cross=(x0,y0,x1,y1)=>{
    const [p,q]=[at(x0,y0),at(x1,y1)],own=grid[y0*size+x0]
    const exact=signs&&exactCross(x0,y0,x1,y1,p,q,own)
    if(exact)return exact
    // Folded cells (specks) have no true boundary there: use the midpoint.
    if(regionOf(...p)!==own||regionOf(...q)!==grid[y1*size+x1])return [(p[0]+q[0])/2,(p[1]+q[1])/2]
    let lo=0,hi=1
    for(let step=0;step<7;step++){
      const t=(lo+hi)/2
      if(regionOf(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)===own)lo=t;else hi=t
    }
    const t=(lo+hi)/2
    return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  }
  // Region of each sign pattern, after folding: a folded sliver belongs to
  // the region around it, and its own outline is gone.
  const regionOfSigns=new Map()
  if(signs)for(let k=0;k<signs.length;k++)if(!regionOfSigns.has(signs[k]))regionOfSigns.set(signs[k],grid[k])
  // Where the region changes between two samples, the zero of the equation
  // whose sign changes there. Several: the first past which the region is no
  // longer the starting one.
  function exactCross(x0,y0,x1,y1,p,q,own){
    const s0=y0*size+x0,s1=y1*size+x1
    const changed=signs[s0]^signs[s1]
    if(signs[s0]<0||signs[s1]<0||!changed)return null
    const point=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
    const valueAt=(equation,t)=>{const plane=toPlane(...point(t));return plane?equationValue(equation,plane[0],even?Math.abs(plane[1]):plane[1]):NaN}
    const roots=[]
    equations.forEach((equation,k)=>{
      if(!(changed&1<<k))return
      let lo=0,hi=1
      const low=valueAt(equation,0)
      for(let step=0;step<52;step++){
        const mid=(lo+hi)/2,value=valueAt(equation,mid)
        if(Number.isNaN(value))return
        if((value>0)===(low>0))lo=mid;else hi=mid
      }
      roots.push({t:(lo+hi)/2,k})
    })
    if(!roots.length)return null
    roots.sort((s,t)=>s.t-t.t)
    let root=roots.at(-1),mask=signs[s0]
    for(let n=0;n<roots.length-1;n++){
      mask^=1<<roots[n].k
      // The signature between the two zeros decides; the region of the same
      // sign pattern elsewhere only if it is not a region of the map (a folded
      // sliver), since a sliver can be folded either way along its length.
      const between=regionOf(...point((roots[n].t+roots[n+1].t)/2))
      const next=between||(regionOfSigns.get(mask)??0)
      if(next!==own){root=roots[n];break}
    }
    used.set(root.k,(used.get(root.k)??0)+1)
    // On the zero of an equation: the outline keeps it where it is.
    return Object.assign(point(root.t),{exact:true})
  }
  // Equations that bound regions here, with how many lattice steps they cut.
  const used=new Map()
  const contours=regionContours(grid,size,regions.length,{at,cross})
  const boundaries=[...used].sort((p,q)=>p[0]-q[0]).map(([index,steps])=>({index,steps}))
  return {size,grid,regions,labels:regionLabels(grid,size,regions.length,rows),contours,...signs&&{equations:boundaries}}
}

/** Two-pass chamfer distance of each sample to the edge of its piece (or of the lattice). */
function chamferDepth(piece,size){
  const depth=new Float64Array(size*size)
  for(let k=0;k<depth.length;k++){
    const x=k%size,y=(k-x)/size
    const inner=x>0&&y>0&&x<size-1&&y<size-1&&piece[k-1]===piece[k]&&piece[k+1]===piece[k]&&piece[k-size]===piece[k]&&piece[k+size]===piece[k]
    depth[k]=inner?Infinity:0
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x
    if(x>0)depth[k]=Math.min(depth[k],depth[k-1]+1)
    if(y>0)depth[k]=Math.min(depth[k],depth[k-size]+1)
  }
  for(let y=size-1;y>=0;y--)for(let x=size-1;x>=0;x--){
    const k=y*size+x
    if(x<size-1)depth[k]=Math.min(depth[k],depth[k+1]+1)
    if(y<size-1)depth[k]=Math.min(depth[k],depth[k+size]+1)
  }
  return depth
}

/** Connected components (4-neighbour) of equal value; those matching `small` take the neighbours' majority value. */
function foldInto(fine,size,small,keep=-1){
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
    if(fine[start]===keep||!small(list))continue
    const votes=new Map()
    for(const at of list){
      const x=at%size,y=(at-x)/size
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
        if(nx<0||ny<0||nx>=size||ny>=size)continue
        const other=fine[ny*size+nx]
        if(other!==fine[start]&&other!==keep)votes.set(other,(votes.get(other)??0)+1)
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
  return best.map((spot,region)=>region>0&&spot&&spot.depth>=3?{region,x:spot.x,y:spot.y}:null).filter(Boolean)
}

/**
 * Outline of each region, as closed loops in [0, 1]² (y down). Marching
 * squares on the region's indicator over the sample lattice, padded with an
 * outside ring so that loops close along the window edge. Where a lattice edge
 * joins two regions, `cross` places the point on the true boundary (by
 * bisection), so the outline follows the boundary rather than the grid.
 * Corners where boundaries meet are put back where the two boundaries cross,
 * not rounded off, so the picture keeps its shape from one zoom to the next.
 * Neighbouring regions share these points, so their loops coincide.
 */
function regionContours(grid,size,count,{at,cross}){
  const inGrid=(x,y)=>x>=0&&y>=0&&x<size&&y<size
  const cache=new Map()
  // Point on the lattice edge from sample (x0, y0) to (x1, y1).
  const edgePoint=(x0,y0,x1,y1)=>{
    const id=x0<x1||y0<y1?`${x0},${y0},${x1},${y1}`:`${x1},${y1},${x0},${y0}`
    if(!cache.has(id)){
      let point
      if(inGrid(x0,y0)&&inGrid(x1,y1))point=x0<x1||y0<y1?cross(x0,y0,x1,y1):cross(x1,y1,x0,y0)
      else{
        // An edge to the outside ring ends on the window edge.
        const [p,q]=[at(x0,y0),at(x1,y1)]
        point=[Math.min(1,Math.max(0,x0===x1?p[0]:(x0<0||x1<0?0:1))),Math.min(1,Math.max(0,y0===y1?p[1]:(y0<0||y1<0?0:1)))]
        if(x0===x1)point[0]=Math.min(1,Math.max(0,(p[0]+q[0])/2))
        if(y0===y1)point[1]=Math.min(1,Math.max(0,(p[1]+q[1])/2))
      }
      cache.set(id,point)
    }
    return {id,point:cache.get(id)}
  }
  const contours=[]
  for(let region=1;region<=count;region++){
    const inside=(x,y)=>inGrid(x,y)&&grid[y*size+x]===region
    const segments=[]
    for(let y=-1;y<size;y++)for(let x=-1;x<size;x++){
      const a=inside(x,y),b=inside(x+1,y),c=inside(x+1,y+1),d=inside(x,y+1)
      const top=()=>edgePoint(x,y,x+1,y),right=()=>edgePoint(x+1,y,x+1,y+1),bottom=()=>edgePoint(x,y+1,x+1,y+1),left=()=>edgePoint(x,y,x,y+1)
      // Oriented so that the region lies on the left of each segment.
      const cases={
        1:[[left,top]],2:[[top,right]],3:[[left,right]],4:[[right,bottom]],
        5:[[left,bottom],[right,top]],6:[[top,bottom]],7:[[left,bottom]],8:[[bottom,left]],
        9:[[bottom,top]],10:[[bottom,right],[top,left]],11:[[bottom,right]],12:[[right,left]],
        13:[[right,top]],14:[[top,left]],
      }[(a?1:0)|(b?2:0)|(c?4:0)|(d?8:0)]
      if(cases)for(const [from,to] of cases)segments.push([from(),to()])
    }
    const next=new Map(segments.map(([from,to])=>[from.id,to]))
    const used=new Set(),loops=[]
    for(const [start] of segments){
      if(used.has(start.id))continue
      const loop=[]
      let current=start
      while(current&&!used.has(current.id)){
        used.add(current.id)
        loop.push(current.point)
        current=next.get(current.id)
      }
      if(loop.length>2)loops.push(smoothLoop(loop,1/size))
    }
    contours.push({region,loops})
  }
  return contours
}

/**
 * Clean-up of a closed loop of boundary points, `cell` apart (points on the
 * window edge stay put). Where the loop turns a corner, marching squares cut
 * it off inside one cell: the corner goes back where the boundaries on either
 * side, extended, meet. Then two passes of neighbour averaging damp zigzags one
 * cell wide (where the bisection meets a degenerate stratum such as
 * a20 = 1/2), leaving the corners in place, and the points that are exact
 * zeros of a boundary equation.
 */
function smoothLoop(loop,cell){
  const onEdge=([x,y])=>x<=0||y<=0||x>=1||y>=1
  const n=loop.length,P=i=>loop[((i%n)+n)%n]
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cross2=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
  // A run of three points on a line (within a tenth of a cell).
  const straight=(a,b,c)=>{const d=sub(c,a),l=Math.hypot(...d);return l>0&&Math.abs(cross2(d,sub(b,a)))/l<.1*cell}
  let current=[],corner=[]
  for(let i=0;i<n;i++){
    const A=P(i),B=P(i+1)
    current.push(A);corner.push(false)
    if(n<8||[P(i-2),P(i-1),A,B,P(i+2),P(i+3)].some(onEdge))continue
    if(!straight(P(i-2),P(i-1),A)||!straight(B,P(i+2),P(i+3)))continue
    const d1=sub(A,P(i-2)),d2=sub(P(i+3),B),l1=Math.hypot(...d1),l2=Math.hypot(...d2)
    // A turn of 35° or more between the two sides.
    if(!(l1>0&&l2>0)||dot(d1,d2)/(l1*l2)>Math.cos(35*Math.PI/180))continue
    const det=cross2(d1,d2)
    if(Math.abs(det)<1e-12)continue
    const s=cross2(sub(B,A),d2)/det,t=cross2(sub(B,A),d1)/det
    const X=[A[0]+s*d1[0],A[1]+s*d1[1]]
    // The corner lies ahead of both sides and within two cells of the cut.
    if(s<=0||t<=0||Math.hypot(...sub(X,A))>2*cell||Math.hypot(...sub(X,B))>2*cell)continue
    current.push(X);corner.push(true)
  }
  for(let pass=0;pass<2;pass++)current=current.map((p,i)=>{
    if(corner[i]||p.exact||onEdge(p))return p
    const q=current[(i+current.length-1)%current.length],r=current[(i+1)%current.length]
    return [(q[0]+2*p[0]+r[0])/4,(q[1]+2*p[1]+r[1])/4]
  })
  // Drop points the chord from the last kept point passes within ~1/4 px of (at 400 px).
  const distance=(p,a,b)=>{
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])
    return length?Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/length:Math.hypot(p[0]-a[0],p[1]-a[1])
  }
  const kept=[current[0]]
  let anchor=0
  for(let i=2;i<=current.length;i++){
    const end=current[i%current.length]
    const bends=onEdge(current[i-1])||current.slice(anchor+1,i).some(p=>distance(p,current[anchor],end)>6e-4)
    if(bends){kept.push(current[i-1]);anchor=i-1}
  }
  return kept
}

/**
 * Level-1 subregions of a one-parameter normal form along a20: the isolated
 * values where the signature degenerates (boundaries, where contacts collapse)
 * and the intervals between them.
 */
export function lineSubregions(fluxAt,[aMin,aMax],{samples=400}={}){
  const signatureAt=a20=>curveSignature(fluxAt(a20))
  const keyAt=a20=>signatureKey(curveSignature(fluxAt(a20),{bifurcation:false}),4)
  // Off-grid samples, so that round boundaries are not hit exactly.
  const at=k=>aMin+(aMax-aMin)*(k+.437)/samples
  const step=(aMax-aMin)/samples
  const candidates=new Set()
  for(let half=Math.ceil(aMin*2);half<=Math.floor(aMax*2);half++)candidates.add(half/2)
  const transitions=[]
  let previous=keyAt(at(0))
  for(let k=1;k<samples;k++){
    const key=keyAt(at(k))
    if(key!==previous){
      const a20=at(k)-step/2,round=Math.round(a20*2)/2
      if(Math.abs(a20-round)<2*step)candidates.add(round)
      else{
        // A plain change between two intervals: locate it by bisection, and
        // go on while what follows is not yet the right side (two changes
        // within one step).
        let from=at(k-1),left=previous
        for(let found=0;found<4&&left!==key;found++){
          let lo=from,hi=at(k)
          for(let n=0;n<14;n++){const mid=(lo+hi)/2;if(keyAt(mid)===left)lo=mid;else hi=mid}
          const next=keyAt(hi)
          transitions.push({a20:+((lo+hi)/2).toFixed(4),left,right:next})
          from=hi;left=next
        }
      }
    }
    previous=key
  }
  // Which levels differ between two keys, for a boundary between intervals.
  const names=['𝒥','𝓑±','𝓑𝓣±','𝓗ys±']
  const changed=(left,right)=>{
    const [a,b]=[left,right].map(key=>key.split(' | '))
    const levels=names.filter((_,level)=>a[level+1]!==b[level+1])
    return 'muda '+(levels.length?levels.join(', '):'o tipo')
  }
  // An isolated boundary has its own signature, different from both sides.
  const boundaries=[...[...candidates].filter(a20=>{
    const here=keyAt(a20)
    return here!==keyAt(a20-2*step)&&here!==keyAt(a20+2*step)
  }).map(a20=>({a20,description:describeInflection(signatureAt(a20))})),
  ...transitions.map(({a20,left,right})=>({a20,description:changed(left,right)}))].sort((a,b)=>a.a20-b.a20)
  const edges=[aMin,...boundaries.map(boundary=>boundary.a20),aMax]
  const intervals=edges.slice(1).map((to,k)=>{
    const from=edges[k],middle=(from+to)/2
    return {from,to,key:keyAt(middle),middle}
  }).filter(interval=>interval.to>interval.from)
  const lengths=new Map()
  for(const interval of intervals)lengths.set(interval.key,(lengths.get(interval.key)??0)+interval.to-interval.from)
  const regions=[...lengths].sort((a,b)=>b[1]-a[1]).map(([key,length],index)=>{
    const signature=signatureAt(intervals.find(interval=>interval.key===key).middle)
    return {key,index:index+1,share:length/(aMax-aMin),signature,description:describeInflection(signature),bifurcation:describeBifurcation(signature),bogdanovTakens:describeBogdanovTakens(signature),hysteresis:describeHysteresis(signature),order:describeOrder(signature)}
  })
  const indexOf=new Map(regions.map(region=>[region.key,region.index]))
  return {intervals:intervals.map(interval=>({...interval,region:indexOf.get(interval.key)})),boundaries,regions}
}
