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

/**
 * States where the projected J crosses the conic E. Along J(θ) the sign of
 * Δ(J(θ))·D(θ)² is that of a homogeneous polynomial of even degree, so it is
 * well defined on the projective line. A contact is a tangency (C folds over
 * E there): an even root, no sign change. A crossing changes the sign. Counting
 * sign changes avoids splitting multiple roots, which rounding makes fragile.
 */
export function meetings(p,J,touching=[]){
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
      let hi=sampleAngle(k),lo=sampleAngle(k-1),low=previous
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
export function curveSignature(p,{level=5,bifurcation:withBifurcation=true}={}){
  const conic=classifyFluxConic(p).type
  const E=rationalCurve(p,'trace'),J=rationalCurve(p,'K')
  const rationalJ=J?.kind==='rational'?J:null
  const bifurcation=level>=2&&withBifurcation?bifurcationLines(p,rationalJ):null
  const equation=level>=3&&rationalJ?inflectionEquation(rationalJ):null
  const bogdanovTakens=level>=3?extendedCoincidence(p,equation):null
  const hysteresis=level>=4&&rationalJ?extendedInflection(p,equation):null
  // Like B±, DS follows from level 1 in the normal forms: maps leave it out of their keys.
  const doubleSonic=level>=5&&withBifurcation?doubleSonicLines(p,rationalJ):null
  if(!J)return {conic,inflection:null,bifurcation,bogdanovTakens,hysteresis,doubleSonic}
  if(J.kind==='lines')return {conic,inflection:{lines:J.lines},bifurcation,bogdanovTakens,hysteresis,doubleSonic}
  const touching=E?.kind==='rational'?contacts(p,J):[]
  const crossing=meetings(p,J,touching)
  return {
    conic,
    inflection:{branches:Math.max(1,J.poles.length),asymptotes:J.poles.length,contacts:touching.length,crossings:crossing.length,contactPoints:touching.map(({point})=>point),crossingPoints:crossing},
    bifurcation,
    bogdanovTakens,
    hysteresis,
    doubleSonic,
  }
}

// Resultant of two polynomials of degree d (ascending coefficients), up to
// a sign fixed by d, as the determinant of their d×d Bézout matrix:
// (f(x)g(y) - f(y)g(x))/(x - y) = Σ B_ij x^i y^j. Half the size of the
// Sylvester matrix; elimination with partial pivoting in a reused buffer.
let bezout=new Float64Array(0)
function resultant(f,g,d){
  if(bezout.length<d*d)bezout=new Float64Array(d*d)
  const M=bezout
  for(let r=0;r<d;r++)for(let c=0;c<d;c++){
    let sum=0
    for(let k=0;k<=Math.min(r,d-1-c);k++)sum+=f[c+k+1]*g[r-k]-f[r-k]*g[c+k+1]
    M[r*d+c]=sum
  }
  let result=1
  for(let c=0;c<d;c++){
    let pivot=c
    for(let r=c+1;r<d;r++)if(Math.abs(M[r*d+c])>Math.abs(M[pivot*d+c]))pivot=r
    const top=M[pivot*d+c]
    if(!top)return 0
    if(pivot!==c){for(let k=c;k<d;k++){const t=M[c*d+k];M[c*d+k]=M[pivot*d+k];M[pivot*d+k]=t}result=-result}
    result*=top
    for(let r=c+1;r<d;r++){
      const factor=M[r*d+c]/top
      if(factor)for(let k=c;k<d;k++)M[r*d+k]-=factor*M[c*d+k]
    }
  }
  return result
}

// Divide a homogeneous polynomial of the direction (cos θ, sin θ) by the
// linear form vanishing at θ0, solving from the better-conditioned end.
function divideDirection(poly,degree,theta){
  const s=Math.sin(theta),c=Math.cos(theta),q=new Array(degree).fill(0)
  if(Math.abs(c)>=Math.abs(s))for(let i=0;i<degree;i++)q[i]=((i?s*q[i-1]:0)-(poly[i]??0))/c
  else for(let i=degree;i>=1;i--)q[i-1]=((poly[i]??0)+(i<degree?c*q[i]:0))/s
  return q
}

// Drop the base points of a rational curve (directions where U, V and D all
// vanish): they make every resultant against the curve vanish identically.
export function withoutBasePoints(polys,degree){
  // Leading terms at rounding level (all three) are a base point at z = ∞.
  const tiny=64*Number.EPSILON*Math.max(...polys.flat().map(Math.abs))
  let d=0
  for(const poly of polys)for(let i=Math.min(degree,poly.length-1);i>d;i--)if(Math.abs(poly[i])>tiny){d=i;break}
  let current=polys.map(poly=>Array.from({length:d+1},(_,i)=>poly[i]??0))
  // Base points are common roots, so every one is among the roots of the
  // original three; find those once and test them against what is left.
  const candidates=current.flatMap(poly=>projectiveRoots(poly,d))
  for(;d>1;d--){
    // A base point can be a multiple root of D (badly located, error ~ eps^(1/m)):
    // look for it among the roots of all three, and keep the best candidate.
    // Residuals are relative to the size of the terms at that direction, but
    // not below 1e-6 of the whole: where every term is at rounding level (a
    // root at z = 0 or ∞ found by division) the local size is noise too.
    const global=Math.max(...current.flat().map(Math.abs))
    const local=theta=>Math.max(1e-6*global,current.reduce((sum,poly)=>sum+poly.reduce((total,c,i)=>total+Math.abs(c)*Math.abs(Math.cos(theta))**i*Math.abs(Math.sin(theta))**(d-i),0),0))
    const residual=theta=>Math.max(...current.map(poly=>Math.abs(homogeneous(poly,d,theta))))/local(theta)
    let base,best=1e-7
    for(const theta of candidates){const r=residual(theta);if(r<=best){best=r;base=theta}}
    if(base===undefined)break
    current=current.map(poly=>divideDirection(poly,d,base))
  }
  return {polys:current,degree:d}
}


// Sign changes of value(θ) over a half turn of directions. Two crossings
// closer than a sample step cancel out, so where |value| dips between
// samples of the same sign the bracket is resampled finely. A pair found
// there counts only if the value between its roots is not negligible against
// the bracket ends: a true pair a fraction of a step apart peaks at a few
// percent of them, a tangency (double root) split by rounding at ~1e-8.
const REFINE=32
function countCrossings(value,{refine=true,stride=1,sample}={}){
  const n=SIGN_SAMPLES/stride,step=Math.PI/n,values=new Float64Array(n+1)
  for(let k=0;k<=n;k++)values[k]=sample?sample(k*stride):value(SAMPLE_COS[k*stride],SAMPLE_SIN[k*stride])
  let count=0
  for(let k=1;k<=n;k++){
    if(values[k-1]*values[k]<0){count++;continue}
    if(refine&&k<n&&Math.abs(values[k])<Math.abs(values[k-1])&&Math.abs(values[k])<Math.abs(values[k+1])&&values[k-1]*values[k+1]>0){
      let previous=values[k-1],inside=null,peak=0
      const noise=1e-6*Math.min(Math.abs(values[k-1]),Math.abs(values[k+1]))
      for(let r=1;r<=REFINE;r++){
        const theta=sampleAngle((k-1)*stride)+2*step*r/REFINE
        const current=r===REFINE?values[k+1]:value(Math.cos(theta),Math.sin(theta))
        if(previous*current<0){
          if(inside===null){inside=true;peak=0}
          else{if(peak>noise)count+=2;inside=null}
        }else if(inside)peak=Math.max(peak,Math.abs(current))
        previous=current
      }
      k++
    }
  }
  return count
}

// Value of the implicit equation of J at the homogeneous state (a, b, c),
// as the resultant Res_z(c U_J - a D_J, c V_J - b D_J); the factor
// c keeps its sign through the poles of the curve it is evaluated along.
function inflectionEquation(J){
  const reduced=withoutBasePoints(J.polys,J.degree)
  const [UJ,VJ,DJ]=reduced.polys,d=reduced.degree
  const sizeJ=Math.max(...reduced.polys.flat().map(Math.abs))
  const A=new Float64Array(d+1),B=new Float64Array(d+1)
  return (a,b,c)=>{
    for(let i=0;i<=d;i++){A[i]=(c*UJ[i]-a*DJ[i])/sizeJ;B[i]=(c*VJ[i]-b*DJ[i])/sizeJ}
    return resultant(A,B,d)*c
  }
}

/**
 * Level 4: Hys± in the state plane. On the wave manifold Hys± projects onto
 * J on one side; the other side is the extension ext J. Its new information
 * is how many directions it has to infinity and how many times it crosses E
 * and J. ext J comes with base points (common factors of U, V and D) that
 * would flip the sign factor of the resultant; they are divided out first.
 */
function extendedInflection(p,equation){
  const curves=hysteresisRationalCurves(p)
  // A denominator at rounding level is one that vanishes identically.
  const size=polys=>Math.max(...polys.flat().map(Math.abs))
  if(!curves||size([curves.extension[2]])<=1e-9*size(curves.extension))return null
  const nominal=Math.max(...curves.extension.map(poly=>poly.length-1))
  const {polys,degree}=withoutBasePoints(curves.extension,nominal)
  const X=rationalFromPolynomials(polys)
  if(X?.kind!=='rational')return null
  const scale=size(polys)
  const [U,V,D]=polys
  // The points of ext J at the sample directions serve both counts.
  const points=new Float64Array(3*(SIGN_SAMPLES+1))
  for(let k=0;k<=SIGN_SAMPLES;k++){
    const x=SAMPLE_COS[k],y=SAMPLE_SIN[k]
    points[3*k]=homogeneousAt(U,degree,x,y)/scale;points[3*k+1]=homogeneousAt(V,degree,x,y)/scale;points[3*k+2]=homogeneousAt(D,degree,x,y)/scale
  }
  const along=f=>countCrossings((x,y)=>f(homogeneousAt(U,degree,x,y)/scale,homogeneousAt(V,degree,x,y)/scale,homogeneousAt(D,degree,x,y)/scale),
    {sample:k=>f(points[3*k],points[3*k+1],points[3*k+2])})
  const q=discriminantPolynomial(p)
  const coincidence=along((u,v,d)=>q.u2*u*u+q.uv*u*v+q.v2*v*v+(q.u*u+q.v*v)*d+q.c*d*d)
  const inflection=equation?along(equation):null
  return {asymptotes:X.poles.length,coincidence,inflection}
}

/**
 * Level 3: BT± in the state plane. On the wave manifold BT lies over E, so one
 * projection is E itself; the other is the extension ext E, which touches E
 * only at the invariant directions. Its new information is how many
 * directions it has to infinity and how many times it crosses J. The
 * crossings are the sign changes, along ext E, of the implicit equation of J,
 * Res_z(U_J - u D_J, V_J - v D_J), evaluated directly (no fitted polynomial:
 * the three curves meet tangentially at the contacts, where fitting noise
 * splits roots).
 */
function extendedCoincidence(p,equation){
  const curves=btRationalCurves(p)
  if(!curves)return null
  const q=discriminantPolynomial(p)
  const onE=([U,V,D])=>{
    const degree=Math.max(...[U,V,D].map(poly=>poly.length-1))
    const size=Math.max(...[U,V,D].flat().map(Math.abs),1e-300)
    return [.3,1.1,2.4].every(theta=>{
      const [u,v,d]=[U,V,D].map(poly=>homogeneous(poly,degree,theta)/size)
      return Math.abs(q.u2*u*u+q.uv*u*v+q.v2*v*v+(q.u*u+q.v*v)*d+q.c*d*d)<=1e-9*(Math.abs(q.u2)+Math.abs(q.uv)+Math.abs(q.v2)+Math.abs(q.u)+Math.abs(q.v)+Math.abs(q.c))
    })
  }
  const polys=onE(curves.plus)&&!onE(curves.minus)?curves.minus:curves.plus
  const X=rationalFromPolynomials(polys)
  if(X?.kind!=='rational')return null
  let crossings=null
  if(equation){
    const degree=X.degree,size=Math.max(...polys.flat().map(Math.abs))
    // ext E, E and J meet with high-order tangency at the contacts, where
    // rounding splits roots apart: plain sampling, without pair refinement.
    const [U,V,D]=polys
    crossings=countCrossings((x,y)=>equation(homogeneousAt(U,degree,x,y)/size,homogeneousAt(V,degree,x,y)/size,homogeneousAt(D,degree,x,y)/size),{refine:false})
  }
  return {asymptotes:X.poles.length,crossings}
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
  const J=signature.inflection
  if(level>=1)parts.push(!J?'J—':J.lines!==undefined?`J${J.lines} retas`:`J${J.asymptotes}∞·c${J.contacts}·x${J.crossings}`)
  const B=signature.bifurcation
  if(level>=2)parts.push(!B?'B—':`B${B.lines}${B.tangent<B.lines?'~'+B.tangent:''}·${B.crossings.join('')}`)
  const BT=signature.bogdanovTakens
  if(level>=3)parts.push(!BT?'BT—':`BT${BT.asymptotes}∞·x${BT.crossings??'—'}`)
  const H=signature.hysteresis
  if(level>=4)parts.push(!H?'H—':`H${H.asymptotes}∞·xE${H.coincidence}·xJ${H.inflection??'—'}`)
  const DS=signature.doubleSonic
  if(level>=5)parts.push(!DS?'DS—':DS.degenerate?'DS*':`DS${DS.lines}${DS.tangent<DS.lines?'~'+DS.tangent:''}·${DS.crossings.join('')}`)
  return parts.join(' | ')
}

const plural=(n,one,many)=>`${n} ${n===1?one:many}`

/** Plain-language description of level 1: how J sits relative to E. */
export function describeInflection(signature,{short=false}={}){
  const J=signature.inflection
  if(!J)return '𝒥 degenerado neste fluxo'
  if(J.lines!==undefined)return J.lines?`𝒥: ${plural(J.lines,'reta','retas')} pelo umbílico`:'𝒥: nenhuma reta real pelo umbílico'
  if(short)return `𝒥 ${plural(Math.max(1,J.asymptotes),'ramo','ramos')}, ${plural(J.contacts,'contato','contatos')}${J.crossings?`, ${J.crossings} × ℰ`:''}`
  const parts=[`𝒥: ${plural(Math.max(1,J.asymptotes),'ramo','ramos')}`]
  parts.push(J.contacts?`toca ℰ em ${plural(J.contacts,'ponto','pontos')}`:'não toca ℰ')
  if(J.crossings)parts.push(`cruza ℰ em ${plural(J.crossings,'outro ponto','outros pontos')}`)
  return parts.join(', ')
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
  const tangent=B.tangent===B.lines?(B.lines===1?'tangente a ℰ':'tangentes a ℰ'):`${B.tangent} tangente${B.tangent===1?'':'s'} a ℰ`
  if(short)return `${name}: ${lines} ${tangent}`
  if(!B.crossings.length)return `${name}: ${lines} ${tangent}`
  const counts=[...new Set(B.crossings)]
  const crossing=counts.length===1
    ?(B.lines===1?`cruza 𝒥 ${counts[0]===1?'uma vez':counts[0]+' vezes'}${where}`:`cada uma cruza 𝒥 ${counts[0]===1?'uma vez':counts[0]+' vezes'}${where}`)
    :`cruzam 𝒥 ${B.crossings.join(', ')} vezes${where}`
  return `${name}: ${lines} ${tangent}; ${crossing}`
}

/** Plain-language description of level 3: ext E, the projection of BT± off E. */
export function describeBogdanovTakens(signature,{short=false}={}){
  const BT=signature.bogdanovTakens
  if(!BT)return '𝓑𝓣±: —'
  const shape=BT.asymptotes?`${plural(BT.asymptotes,'direção','direções')} ao infinito`:'limitada'
  if(BT.crossings===null)return `𝓑𝓣±: ext ℰ ${shape}`
  const crossing=BT.crossings?`cruza 𝒥 em ${plural(BT.crossings,'ponto','pontos')}`:'não cruza 𝒥'
  return short?`ext ℰ ${BT.asymptotes?BT.asymptotes+' ∞':'limitada'}, ${BT.crossings} × 𝒥`:`𝓑𝓣±: ext ℰ ${shape}, ${crossing}`
}

/** Plain-language description of level 4: ext J, the projection of Hys± off J. */
export function describeHysteresis(signature,{short=false}={}){
  const H=signature.hysteresis
  if(!H)return '𝓗ys±: —'
  const shape=H.asymptotes?plural(H.asymptotes,'direção','direções')+' ao infinito':'limitada'
  if(short)return `ext 𝒥 ${H.asymptotes?H.asymptotes+' ∞':'limitada'}, ${H.coincidence} × ℰ${H.inflection===null?'':', '+H.inflection+' × 𝒥'}`
  const crossings=[H.coincidence?`cruza ℰ em ${plural(H.coincidence,'ponto','pontos')}`:'não cruza ℰ']
  if(H.inflection!==null)crossings.push(H.inflection?`cruza 𝒥 em ${plural(H.inflection,'ponto','pontos')}`:'não cruza 𝒥')
  return `𝓗ys±: ext 𝒥 ${shape}, ${crossings.join(' e ')}`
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
    // Describe the region from a sample well inside it, not from a boundary cell.
    const at=fine.findIndex((v,k)=>v===value&&k%size>0&&k%size<size-1&&
      fine[k-1]===value&&fine[k+1]===value&&fine[k-size]===value&&fine[k+size]===value)
    const k=at<0?fine.indexOf(value):at
    const signature=curveSignature(fluxAt(...toPlane(((k%size)+.437)/size,(Math.floor(k/size)+rowOffset)/size)))
    return {key,index:index+1,share:count/total,signature,description:describeInflection(signature),bifurcation:describeBifurcation(signature),bogdanovTakens:describeBogdanovTakens(signature),hysteresis:describeHysteresis(signature)}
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
      const next=regionOfSigns.get(mask)??regionOf(...point((roots[n].t+roots[n+1].t)/2))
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
    return {key,index:index+1,share:length/(aMax-aMin),signature,description:describeInflection(signature),bifurcation:describeBifurcation(signature),bogdanovTakens:describeBogdanovTakens(signature),hysteresis:describeHysteresis(signature)}
  })
  const indexOf=new Map(regions.map(region=>[region.key,region.index]))
  return {intervals:intervals.map(interval=>({...interval,region:indexOf.get(interval.key)})),boundaries,regions}
}
