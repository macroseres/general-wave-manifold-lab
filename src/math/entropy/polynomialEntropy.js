/**
 * Polynomial entropy pairs (η, q) of a quadratic flux F=(f,g).
 *
 * A pair satisfies Dq = Dη DF. For 2x2 systems this exists iff
 *   η_uu f_v + η_uv (g_v − f_u) − η_vv g_u = 0,
 * a linear condition on the coefficients of η. Affine η are trivial pairs and
 * are excluded. Convexity is a separate condition checked on a declared box.
 */
import {add,interval,mul,sub} from '../numerics/outwardInterval.js'

// Polynomial: array of [coefficient,i,j] meaning coefficient·u^i·v^j.
const key=(i,j)=>i+','+j
export function polynomial(terms){
  const map=new Map()
  for(const [c,i,j] of terms){
    if(c===0)continue
    const k=key(i,j)
    map.set(k,[(map.get(k)?.[0]??0)+c,i,j])
  }
  return [...map.values()].filter(t=>t[0]!==0)
}
export const evaluate=(P,[u,v])=>P.reduce((s,[c,i,j])=>s+c*u**i*v**j,0)
export const derivative=(P,axis)=>polynomial(P.flatMap(([c,i,j])=>axis===0
  ?(i?[[c*i,i-1,j]]:[]):(j?[[c*j,i,j-1]]:[])))
const product=(P,Q)=>polynomial(P.flatMap(([a,i,j])=>Q.map(([b,k,l])=>[a*b,i+k,j+l])))
const sum=(...Ps)=>polynomial(Ps.flat())
const scaled=(P,c)=>P.map(([a,i,j])=>[a*c,i,j])

const ipow=(x,n)=>{let r=interval(1);for(let k=0;k<n;k++)r=mul(r,x);return r}
/** Outward-rounded enclosure of P over the box U=[u-interval,v-interval]. */
function evaluateInterval(P,[u,v]){
  let total=interval(0)
  for(const [c,i,j] of P)total=add(total,mul(interval(c),mul(ipow(u,i),ipow(v,j))))
  return total
}

function fluxPartials(p){
  return {
    fu:polynomial([[2*p.a20,1,0],[p.a11,0,1],[p.a10,0,0]]),
    fv:polynomial([[p.a11,1,0],[2*p.a02,0,1],[p.a01,0,0]]),
    gu:polynomial([[2*p.b20,1,0],[p.b11,0,1],[p.b10,0,0]]),
    gv:polynomial([[p.b11,1,0],[2*p.b02,0,1],[p.b01,0,0]]),
  }
}

const monomials=degree=>{
  const list=[]
  for(let d=2;d<=degree;d++)for(let i=d;i>=0;i--)list.push([i,d-i])
  return list
}
const compatibility=(eta,partials)=>sum(
  product(derivative(derivative(eta,0),0),partials.fv),
  product(derivative(derivative(eta,0),1),sub2(partials.gv,partials.fu)),
  scaled(product(derivative(derivative(eta,1),1),partials.gu),-1))
function sub2(P,Q){return sum(P,scaled(Q,-1))}

// Symmetric eigen-decomposition by cyclic Jacobi rotations (small matrices only).
function symmetricEigen(A){
  const n=A.length,a=A.map(r=>[...r]),V=a.map((_,i)=>a.map((__,j)=>i===j?1:0))
  // Relative stop: a matrix whose entries are all tiny still gets rotated.
  const size=a.reduce((s,r)=>s+r.reduce((t,x)=>t+x*x,0),0)
  for(let sweep=0;sweep<100;sweep++){
    let off=0
    for(let p=0;p<n;p++)for(let q=p+1;q<n;q++)off+=a[p][q]**2
    if(off<=1e-30*size)break
    for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
      if(Math.abs(a[p][q])<1e-300)continue
      const theta=(a[q][q]-a[p][p])/(2*a[p][q])
      const t=Math.sign(theta||1)/(Math.abs(theta)+Math.sqrt(theta*theta+1))
      const c=1/Math.sqrt(t*t+1),s=t*c
      for(let k=0;k<n;k++){
        const akp=a[k][p],akq=a[k][q]
        a[k][p]=c*akp-s*akq;a[k][q]=s*akp+c*akq
      }
      for(let k=0;k<n;k++){
        const apk=a[p][k],aqk=a[q][k]
        a[p][k]=c*apk-s*aqk;a[q][k]=s*apk+c*aqk
      }
      for(let k=0;k<n;k++){
        const vkp=V[k][p],vkq=V[k][q]
        V[k][p]=c*vkp-s*vkq;V[k][q]=s*vkp+c*vkq
      }
    }
  }
  return {values:a.map((r,i)=>r[i]),vectors:a.map((_,j)=>V.map(r=>r[j]))}
}

/**
 * Basis of the non-trivial polynomial entropies of degree 2..maxDegree.
 * Returns η polynomials (normalized) and the numerical rank tolerance used.
 * The Gram matrix only proposes null vectors: its eigenvalues are squared
 * singular values, so a threshold there would accept |Mc| up to ~1e-5.
 * Each proposed c must satisfy |Mc| ≤ residualTolerance·|M| directly.
 */
export function polynomialEntropyBasis(p,{maxDegree=4,tolerance=1e-10,residualTolerance=1e-10}={}){
  const partials=fluxPartials(p)
  const unknowns=monomials(maxDegree)
  const columns=unknowns.map(([i,j])=>compatibility([[1,i,j]],partials))
  const rows=[...new Set(columns.flat().map(([,i,j])=>key(i,j)))]
  const M=rows.map(k=>columns.map(col=>col.find(([,i,j])=>key(i,j)===k)?.[0]??0))
  const n=unknowns.length
  const gram=unknowns.map((_,a)=>unknowns.map((__,b)=>M.reduce((s,r)=>s+r[a]*r[b],0)))
  const scale=Math.max(1,...gram.map((r,i)=>r[i]))
  const {values,vectors}=symmetricEigen(gram)
  const size=Math.sqrt(gram.reduce((s,r,i)=>s+r[i],0))
  const times=vec=>M.map(r=>r.reduce((s,x,k)=>s+x*vec[k],0))
  const residual=vec=>Math.hypot(...times(vec))/Math.hypot(...vec)
  // Gram eigenvectors of nearly equal small eigenvalues come out mixed. Split
  // the near-null subspace V again with the Gram matrix of M·V, computed from
  // M·V itself, so an exact null vector is not hidden by a nearby small one.
  const near=vectors.filter((_,k)=>values[k]<=tolerance*scale)
  const images=near.map(times)
  const inner=near.length>1?symmetricEigen(images.map(x=>images.map(y=>x.reduce((s,v,i)=>s+v*y[i],0)))).vectors
    .map(w=>near[0].map((_,i)=>w.reduce((s,c,k)=>s+c*near[k][i],0))):near
  const basis=inner.filter(vec=>residual(vec)<=residualTolerance*Math.max(size,1e-300)).map(vec=>{
    const norm=Math.hypot(...vec)
    const clean=vec.map(x=>Math.abs(x/norm)<1e-12?0:x/norm)
    return polynomial(clean.map((c,k)=>[c,...unknowns[k]]))
  })
  return {basis,unknowns:n,maxDegree}
}

/** Largest coefficient of Dq − Dη DF, relative to the size of Dη DF. */
export function entropyPairResidual(eta,q,p){
  const {fu,fv,gu,gv}=fluxPartials(p)
  const eu=derivative(eta,0),ev=derivative(eta,1)
  const target=[sum(product(eu,fu),product(ev,gu)),sum(product(eu,fv),product(ev,gv))]
  const residual=[sub2(derivative(q,0),target[0]),sub2(derivative(q,1),target[1])]
  const largest=P=>Math.max(0,...P.map(([c])=>Math.abs(c)))
  return Math.max(...residual.map(largest))/Math.max(1e-300,...target.map(largest))
}

/** The flux q of an entropy η, with q(0,0)=0. */
export function entropyFlux(eta,p){
  const {fu,fv,gu,gv}=fluxPartials(p)
  const eu=derivative(eta,0),ev=derivative(eta,1)
  const qu=sum(product(eu,fu),product(ev,gu))
  const qv=sum(product(eu,fv),product(ev,gv))
  const fromU=polynomial(qu.map(([c,i,j])=>[c/(i+1),i+1,j]))
  const rest=sum(qv,scaled(derivative(fromU,1),-1))
  const fromV=polynomial(rest.filter(([,i])=>i===0).map(([c,,j])=>[c/(j+1),0,j+1]))
  return sum(fromU,fromV)
}

const entropyHessian=eta=>{
  const eu=derivative(eta,0),ev=derivative(eta,1)
  return [[derivative(eu,0),derivative(eu,1)],[derivative(ev,0),derivative(ev,1)]]
}

/** Interval proof that η is strictly convex on the box: η_uu>0 and det D²η>0 on every cell. */
// Cells are bisected where the enclosure is too loose; a cell whose enclosure
// excludes convexity, or that is still undecided at maximum depth, refuses the proof.
export function certifyConvexOnBox(eta,box,{cells=8,maxDepth=6,maxCells=20000}={}){
  const H=entropyHessian(eta)
  const [[u0,u1],[v0,v1]]=box
  const stack=[]
  for(let i=0;i<cells;i++)for(let j=0;j<cells;j++)
    stack.push({cell:[[u0+(u1-u0)*i/cells,u0+(u1-u0)*(i+1)/cells],[v0+(v1-v0)*j/cells,v0+(v1-v0)*(j+1)/cells]],depth:0})
  let examined=0
  while(stack.length){
    const {cell,depth}=stack.pop()
    if(++examined>maxCells)return false
    const box=cell.map(([a,b])=>interval(Math.min(a,b),Math.max(a,b)))
    const huu=evaluateInterval(H[0][0],box),huv=evaluateInterval(H[0][1],box),hvv=evaluateInterval(H[1][1],box)
    const det=sub(mul(huu,hvv),mul(huv,huv))
    if(huu[0]>0&&det[0]>0)continue
    if(huu[1]<=0||det[1]<=0||depth>=maxDepth)return false
    const [[a,b],[c,d]]=cell,mu=(a+b)/2,mv=(c+d)/2
    for(const pu of [[a,mu],[mu,b]])for(const pv of [[c,mv],[mv,d]])stack.push({cell:[pu,pv],depth:depth+1})
  }
  return true
}

const seeded=seed=>()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648

/**
 * A strictly convex entropy on the box, chosen from the polynomial basis by
 * maximizing the smallest Hessian eigenvalue over a sample grid, then proved
 * convex with interval arithmetic. Returns null when no candidate is proved.
 */
export function convexPolynomialEntropy(p,box,{degrees=[2,3,4,5,6],...options}={}){
  let last=null
  for(const maxDegree of degrees){
    last=convexEntropyOfDegree(p,box,{...options,maxDegree})
    if(last.status==='convex-on-box')return last
  }
  return last
}

function convexEntropyOfDegree(p,box,{maxDegree=4,samples=9,directions=400}={}){
  const {basis}=polynomialEntropyBasis(p,{maxDegree})
  if(!basis.length)return {status:'no-polynomial-entropy',basisSize:0,maxDegree}
  const grid=[]
  for(let i=0;i<samples;i++)for(let j=0;j<samples;j++)
    grid.push([box[0][0]+(box[0][1]-box[0][0])*i/(samples-1),box[1][0]+(box[1][1]-box[1][0])*j/(samples-1)])
  // Hessian entries of each basis element at each grid point: the score is linear in c.
  const values=basis.map(entropyHessian).map(H=>grid.map(U=>[evaluate(H[0][0],U),evaluate(H[0][1],U),evaluate(H[1][1],U)]))
  const score=c=>{
    const norm=Math.hypot(...c)
    if(!(norm>0))return -Infinity
    let worst=Infinity
    for(let g=0;g<grid.length;g++){
      let a=0,b=0,d=0
      for(let k=0;k<c.length;k++){const h=values[k][g];a+=c[k]*h[0];b+=c[k]*h[1];d+=c[k]*h[2]}
      worst=Math.min(worst,((a+d)/2-Math.hypot((a-d)/2,b))/norm)
    }
    return worst
  }
  const rand=seeded(12345)
  let best=null,bestScore=-Infinity
  const candidates=[...basis.map((_,k)=>basis.map((__,l)=>k===l?1:0)),...basis.map((_,k)=>basis.map((__,l)=>k===l?-1:0))]
  for(let t=0;t<(basis.length>1?directions:0);t++)candidates.push(basis.map(()=>2*rand()-1))
  for(const c of candidates){const s=score(c);if(s>bestScore){bestScore=s;best=c}}
  // Coordinate refinement of the best direction.
  for(let step=.5;step>1e-3&&basis.length>1;step/=2)for(let k=0;k<basis.length;k++)for(const sign of [1,-1]){
    const trial=best.map((x,l)=>l===k?x+sign*step:x),s=score(trial)
    if(s>bestScore){bestScore=s;best=trial}
  }
  if(!(bestScore>0))return {status:'no-convex-polynomial-entropy',basisSize:basis.length,maxDegree}
  const norm=Math.hypot(...best)
  const eta=sum(...basis.map((b,k)=>scaled(b,best[k]/norm)))
  // entropyFlux integrates Dη DF and drops any non-integrable part: check
  // that Dq = Dη DF holds, so a near-entropy is never presented as a pair.
  const q=entropyFlux(eta,p),pairResidual=entropyPairResidual(eta,q,p)
  if(!(pairResidual<=1e-9))return {status:'entropy-pair-not-verified',basisSize:basis.length,maxDegree,eta,pairResidual}
  const certified=certifyConvexOnBox(eta,box)
  if(!certified)return {status:'convexity-not-certified',basisSize:basis.length,maxDegree,eta}
  return {status:'convex-on-box',eta,q,pairResidual,box,basisSize:basis.length,maxDegree,degree:Math.max(...eta.map(([,i,j])=>i+j))}
}

/** Entropy production of a jump: E = q(U+)−q(U−) − s(η(U+)−η(U−)); admissible iff E≤0. */
export function entropyProduction(pair,from,to,speed){
  const {eta,q}=pair
  return evaluate(q,to)-evaluate(q,from)-speed*(evaluate(eta,to)-evaluate(eta,from))
}

/** Outward enclosure of the entropy production over state and speed enclosures. */
export function entropyProductionInterval(pair,from,to,speed){
  const {eta,q}=pair
  return sub(sub(evaluateInterval(q,to),evaluateInterval(q,from)),
    mul(speed,sub(evaluateInterval(eta,to),evaluateInterval(eta,from))))
}
