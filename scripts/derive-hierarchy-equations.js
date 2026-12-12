#!/usr/bin/env node
// Derives the exact boundary equations of the curve-hierarchy subregions of the
// elliptic and hyperbolic coincidence forms and writes
// src/geometry/state/hierarchyEquations.js. Run: node scripts/derive-hierarchy-equations.js
//
// The hierarchy is read on the wave manifold W: every curve (E, J, BT±, Hys±)
// is a section of W over the projective line of directions z, and the
// signature is the cyclic order, along z, of the special directions: the
// contacts E ∩ J (c), and where J, BT± and Hys± go to infinity (j, b, h) and
// where Hys± meets J (x). Each is the set of real roots of a polynomial in z
// with coefficients in Z[a20, b02]: the invariant quadratic I (with the fixed
// contact at z = ∞), the denominators of J and BT±, the denominator of ext J
// without its base points I, and the jump of Hys± without its factor I². The
// curves are read from the app's own constructions at sample parameters and
// fitted exactly (integer polynomials, checked to be exact). The cyclic order
// can only change where two roots of one family collide (the discriminant),
// where roots of two families meet (the resultant) or where a root meets the
// contact at z = infinity (the leading coefficient). Those polynomials are
// computed with exact integer arithmetic (Bareiss) and split into known small
// factors and the rest.
import fs from 'node:fs'
import {characteristicRationalCurve,btRationalCurves} from '../src/geometry/sonic/btDiskProjection.js'
import {hysteresisRationalCurves} from '../src/geometry/sonic/hysteresisDiskProjection.js'
import {coincidenceFormFlux} from '../src/math/flux/coincidenceNormalForms.js'

// ---- exact polynomials in (a, b) and in z over them
// Exact polynomials in a,b with BigInt coefficients: Map 'i,j' -> BigInt ; z-polys are arrays of those.
const P={}
const key=(i,j)=>i+','+j
P.zero=()=>new Map()
P.c=(n)=>{const m=new Map();if(BigInt(n)!==0n)m.set('0,0',BigInt(n));return m}
P.add=(x,y)=>{const m=new Map(x);for(const [k,v] of y){const s=(m.get(k)??0n)+v;if(s===0n)m.delete(k);else m.set(k,s)}return m}
P.neg=x=>new Map([...x].map(([k,v])=>[k,-v]))
P.sub=(x,y)=>P.add(x,P.neg(y))
P.mul=(x,y)=>{const m=new Map();for(const [k1,v1] of x){const [i1,j1]=k1.split(',').map(Number);for(const [k2,v2] of y){const [i2,j2]=k2.split(',').map(Number);const k=key(i1+i2,j1+j2);const s=(m.get(k)??0n)+v1*v2;if(s===0n)m.delete(k);else m.set(k,s)}}return m}
P.scale=(x,n)=>{n=BigInt(n);if(n===0n)return new Map();return new Map([...x].map(([k,v])=>[k,v*n]))}
P.isZero=x=>x.size===0
P.content=x=>{let g=0n;const gcd=(p,q)=>{p=p<0n?-p:p;q=q<0n?-q:q;while(q){[p,q]=[q,p%q]}return p};for(const v of x.values())g=gcd(g,v);return g}
P.divInt=(x,n)=>new Map([...x].map(([k,v])=>[k,v/n]))
P.eval=(x,a,b)=>{let s=0;for(const [k,v] of x){const [i,j]=k.split(',').map(Number);s+=Number(v)*a**i*b**j}return s}
P.deg=x=>Math.max(-1,...[...x.keys()].map(k=>k.split(',').map(Number).reduce((s,t)=>s+t,0)))
P.str=(x,va='a',vb='b')=>{if(!x.size)return '0';const terms=[...x].sort((p,q)=>{const [a1,b1]=p[0].split(',').map(Number),[a2,b2]=q[0].split(',').map(Number);return (a2+b2)-(a1+b1)||a2-a1})
 return terms.map(([k,v],t)=>{const [i,j]=k.split(',').map(Number);const mono=(i?va+(i>1?'^'+i:''):'')+(j?vb+(j>1?'^'+j:''):'');const abs=v<0n?-v:v;const coef=(abs===1n&&mono)?'':abs.toString();return (t?(v<0n?' - ':' + '):(v<0n?'-':''))+coef+(coef&&mono?'·':'')+mono}).join('')}
// exact division x / y in Z[a,b] (returns null if not divisible): multivariate division by lex leading term
P.lead=x=>{let best=null;for(const k of x.keys()){const [i,j]=k.split(',').map(Number);if(!best||i>best[0]||(i===best[0]&&j>best[1]))best=[i,j]}return best}
P.div=(x,y)=>{let r=new Map(x),q=new Map();const [li,lj]=P.lead(y),lc=y.get(key(li,lj))
 for(let guard=0;guard<100000&&r.size;guard++){const [i,j]=P.lead(r),c=r.get(key(i,j));if(i<li||j<lj)return null;if(c%lc!==0n)return null
  const t=new Map([[key(i-li,j-lj),c/lc]]);q=P.add(q,t);r=P.sub(r,P.mul(t,y))}
 return r.size?null:q}
// z-polynomials: arrays of P
const Z={}
Z.add=(f,g)=>Array.from({length:Math.max(f.length,g.length)},(_,i)=>P.add(f[i]??P.zero(),g[i]??P.zero()))
Z.mul=(f,g)=>{const out=Array.from({length:f.length+g.length-1},()=>P.zero());f.forEach((x,i)=>g.forEach((y,j)=>{out[i+j]=P.add(out[i+j],P.mul(x,y))}));return out}
Z.scale=(f,c)=>f.map(x=>P.mul(x,c))
Z.trim=f=>{let d=f.length-1;while(d>0&&P.isZero(f[d]))d--;return f.slice(0,d+1)}
Z.deriv=f=>f.slice(1).map((x,i)=>P.scale(x,i+1))
Z.eval=(f,a,b)=>f.map(x=>P.eval(x,a,b))
// pseudo-remainder / exact division by g: returns quotient if lc(g)^k * f = q g exactly, with k minimal, and removes content
Z.divExact=(f,g)=>{f=Z.trim(f);g=Z.trim(g);const n=f.length-1,m=g.length-1;if(n<m)return null
 let r=f.map(x=>new Map(x));const q=Array.from({length:n-m+1},()=>P.zero())
 for(let d=n;d>=m;d--){if(P.isZero(r[d]))continue;const t=P.div(r[d],g[m]);if(!t)return null;q[d-m]=t;for(let i=0;i<=m;i++)r[d-m+i]=P.sub(r[d-m+i],P.mul(t,g[i]))}
 return r.every(P.isZero)?q:null}
// resultant via Sylvester with fraction-free Bareiss over Z[a,b]
function sylvester(f,g){f=Z.trim(f);g=Z.trim(g);const n=f.length-1,m=g.length-1,N=n+m
 const M=[];for(let r=0;r<m;r++){const row=Array.from({length:N},()=>P.zero());for(let i=0;i<=n;i++)row[r+i]=f[n-i];M.push(row)}
 for(let r=0;r<n;r++){const row=Array.from({length:N},()=>P.zero());for(let i=0;i<=m;i++)row[r+i]=g[m-i];M.push(row)}
 return bareiss(M)}
function bareiss(M){M=M.map(r=>r.map(x=>new Map(x)));const N=M.length;let prev=P.c(1),sign=1n
 for(let k=0;k<N-1;k++){if(P.isZero(M[k][k])){let s=k+1;while(s<N&&P.isZero(M[s][k]))s++;if(s===N)return P.zero();[M[k],M[s]]=[M[s],M[k]];sign=-sign}
  for(let i=k+1;i<N;i++){for(let j=k+1;j<N;j++){const num=P.sub(P.mul(M[i][j],M[k][k]),P.mul(M[i][k],M[k][j]));const d=P.div(num,prev);if(!d)throw new Error('bareiss');M[i][j]=d}M[i][k]=P.zero()}
  prev=M[k][k]}
 return P.scale(M[N-1][N-1],sign)}
// strip z-poly factors
function stripZ(h,factors){const found=[];for(const [name,f] of factors){let m=0;for(;;){const q=Z.divExact(h,f);if(!q)break;h=q;m++}if(m)found.push(name+'^'+m)}
  // content over all coefficients
  let g=0n;const gcd=(p,q)=>{p=p<0n?-p:p;q=q<0n?-q:q;while(q){[p,q]=[q,p%q]}return p};for(const x of h)for(const v of x.values())g=gcd(g,v)
  if(g>1n)h=h.map(x=>P.divInt(x,g))
  return {h:Z.trim(h),found}}
const mk=(terms)=>new Map(terms.map(([i,j,c])=>[i+','+j,BigInt(c)]))
const FACT=[
 ['a',mk([[1,0,1]])],['(2a-1)',mk([[1,0,2],[0,0,-1]])],['(a-1)',mk([[1,0,1],[0,0,-1]])],['(a+1)',mk([[1,0,1],[0,0,1]])],['b',mk([[0,1,1]])],
 ['(2ab²+1)',mk([[1,2,2],[0,0,1]])],['(2ab²-1)',mk([[1,2,2],[0,0,-1]])],['(4ab²+1)',mk([[1,2,4],[0,0,1]])],['(4ab²-1)',mk([[1,2,4],[0,0,-1]])],
 ['(b²+2-2a)',mk([[0,2,1],[0,0,2],[1,0,-2]])],['(b²-2+2a)',mk([[0,2,1],[0,0,-2],[1,0,2]])],['(2a+1)',mk([[1,0,2],[0,0,1]])],
 ['(4ab+2a+1)',mk([[1,1,4],[1,0,2],[0,0,1]])],['(4ab-2a-1)',mk([[1,1,4],[1,0,-2],[0,0,-1]])],['(a-2)',mk([[1,0,1],[0,0,-2]])],['(4a-1)',mk([[1,0,4],[0,0,-1]])],
]
function zContent(h,extra=[]){const found=[];for(const [name,f] of [...FACT,...extra]){let m=0;for(;;){const q=h.map(x=>P.isZero(x)?P.zero():P.div(x,f));if(q.some(x=>x===null))break;h=q;m++}if(m)found.push(name+(m>1?'^'+m:''))}
 let g=0n;const gcd=(p,q)=>{p=p<0n?-p:p;q=q<0n?-q:q;while(q){[p,q]=[q,p%q]}return p};for(const x of h)for(const v of x.values())g=gcd(g,v);if(g>1n)h=h.map(x=>P.divInt(x,g))
 return {h,found,num:g}}
function stripP(x,extra=[]){const found=[];for(const [name,f] of [...FACT,...extra]){let m=0;for(;;){if(P.isZero(x))break;const q=P.div(x,f);if(!q)break;x=q;m++}if(m)found.push(name+(m>1?'^'+m:''))}
 const c=P.content(x);if(c>1n)x=P.divInt(x,c);return {rest:x,found}}


// ---- exact fit of the curves of the app
function lsq(A,y){const n=A[0].length,M=A[0].map((_,i)=>A[0].map((_,j)=>A.reduce((s,r)=>s+r[i]*r[j],0))),v=A[0].map((_,i)=>A.reduce((s,r,k)=>s+r[i]*y[k],0))
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];[v[c],v[p]]=[v[p],v[c]]
  for(let r=0;r<n;r++)if(r!==c){const f=M[r][c]/M[c][c];for(let k=c;k<n;k++)M[r][k]-=f*M[c][k];v[r]-=f*v[c]}}
 return v.map((x,i)=>x/M[i][i])}
const DEG=7,monos=[];for(let d=0;d<=DEG;d++)for(let i=0;i<=d;i++)monos.push([i,d-i])
const samples=[];for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)samples.push([i/2+.13,j/2+.29])
const A=samples.map(([a,b])=>monos.map(([i,j])=>a**i*b**j))
/** Exact Z-polys (common integer scale) from a function (a,b) -> array of float z-polys. */
function exactCurve(f,DEN=1024){
  const vals=samples.map(([a,b])=>f(a,b))
  return vals[0].map((_,comp)=>{
    const L2=Math.max(...vals.map(v=>v[comp].length))
    return Array.from({length:L2},(_,k)=>{
      const c=lsq(A,vals.map(v=>v[comp][k]??0)),m=new Map()
      c.forEach((x,t)=>{const r=Math.round(x*DEN);if(Math.abs(x*DEN-r)>1e-5)throw new Error('not exact '+x);if(r)m.set(monos[t].join(','),BigInt(r))})
      return m
    })
  })
}
function flux(kind,b10){return (a,b)=>coincidenceFormFlux(kind,{a20:a,b02:b,b10})}
const curves={
  J:(kind,b10)=>exactCurve((a,b)=>characteristicRationalCurve(flux(kind,b10)(a,b),'K')),
  E:(kind,b10)=>exactCurve((a,b)=>characteristicRationalCurve(flux(kind,b10)(a,b),'trace')),
  BTp:(kind,b10)=>exactCurve((a,b)=>btRationalCurves(flux(kind,b10)(a,b)).plus),
  BTm:(kind,b10)=>exactCurve((a,b)=>btRationalCurves(flux(kind,b10)(a,b)).minus),
  HX:(kind,b10)=>exactCurve((a,b)=>hysteresisRationalCurves(flux(kind,b10)(a,b)).extension),
}



// ---- the events of one form
function formEvents(kind,b10){
  const s=kind==='elliptic'?1n:-1n
  // The invariant quadratic times 2: 2(1 - a) z^2 + 2b z - s (z = infinity is the third direction).
  const I=[P.c(-s),new Map([['0,1',2n]]),new Map([['0,0',2n],['1,0',-2n]])]
  const J=curves.J(kind,b10)
  const families={c:I}
  if(J[2].some(x=>!P.isZero(x)))families.j=zContent(Z.trim(J[2])).h
  if(b10){
    families.b=zContent(Z.trim(curves.BTp(kind,b10)[2])).h
    // Hys±: U- = ext J = (u, v)/d; its base points are the invariant directions, d = I·Q.
    const [u,v,d]=curves.HX(kind,b10)
    const Q=stripZ(d,[['I',I]])
    if(Q.found.join()!=='I^1')throw new Error('ext J: '+Q.found)
    families.h=zContent(Q.h).h
    // U+ - U- = jump·r/(d·I), jump = -2(P u + Q v + R d) (hysteresisDiskProjection.js), = I²·H.
    const [Pz,Qz,Rz]=exactCurve((a,b)=>{const p=flux(kind,b10)(a,b);return [[-p.a11,p.b11-2*p.a20,2*p.b20],[-2*p.a02,2*p.b02-p.a11,p.b11],[-p.a01,p.b01-p.a10,p.b10]]})
    const jump=Z.add(Z.add(Z.mul(Pz,u),Z.mul(Qz,v)),Z.mul(Rz,d))
    const H=stripZ(jump,[['I',I]])
    if(H.found.join()!=='I^2')throw new Error('jump: '+H.found)
    families.x=zContent(H.h).h
  }
  const events=new Map()
  const add=(poly,source)=>{
    if(P.deg(poly)<1)return
    const k=JSON.stringify([...poly].sort().map(([a,b])=>[a,b.toString()]))
    if(!events.has(k))events.set(k,{poly,sources:[]})
    events.get(k).sources.push(source)
  }
  const addFactored=(x,source)=>{
    if(P.isZero(x))return
    const r=stripP(x)
    for(const name of r.found)add(FACT.find(([n])=>n===name.replace(/\^\d+$/,''))[1],source)
    add(r.rest,source)
  }
  const letters=Object.keys(families)
  for(const letter of letters){
    const h=Z.trim(families[letter])
    if(h.length>2)addFactored(sylvester(h,Z.deriv(h)),letter+':disc')
    addFactored(h.at(-1),letter+':∞')
  }
  for(let i=0;i<letters.length;i++)for(let k=i+1;k<letters.length;k++)
    addFactored(sylvester(families[letters[i]],families[letters[k]]),letters[i]+'×'+letters[k])
  return [...events.values()]
}

// ---- all forms, one entry per distinct polynomial (sign normalized)
const forms=[['elliptic',1],['hyperbolic',1],['elliptic',0],['hyperbolic',0]]
const result={}
for(const [kind,b10] of forms){
  const list=[]
  for(const e of formEvents(kind,b10)){
    let terms=[...e.poly].map(([k,v])=>[...k.split(',').map(Number),Number(v)]).sort((p,q)=>(q[0]+q[1])-(p[0]+p[1])||q[0]-p[0])
    if(terms[0][2]<0)terms=terms.map(([i,j,c])=>[i,j,-c])
    for(const [,,c] of terms)if(!Number.isSafeInteger(c))throw new Error('coefficient beyond 2^53: '+c)
    const id=JSON.stringify(terms),same=list.find(x=>x.id===id)
    if(same){same.sources.push(...e.sources);continue}
    list.push({id,terms,sources:[...e.sources]})
  }
  let E=list.find(x=>x.id===JSON.stringify([[1,0,2],[0,0,-1]]))
  if(!E){E={id:'',terms:[[1,0,2],[0,0,-1]],sources:[]};list.unshift(E)}
  E.sources.unshift('E:type')
  result[kind+'-'+b10]=list
}
const data=Object.entries(result).map(([k,list])=>`  '${k}':[\n`+list.map(e=>`    {sources:${JSON.stringify([...new Set(e.sources)])},terms:${JSON.stringify(e.terms)}}`).join(',\n')+'\n  ]').join(',\n')
const target=new URL('../src/geometry/state/hierarchyEquations.js',import.meta.url)
// Work on LF text: a checkout with CRLF line ends would otherwise miss both
// markers and the splice would truncate the file. The original ends are kept.
const raw=fs.readFileSync(target,'utf8'),crlf=raw.includes('\r\n')
const current=raw.replace(/\r\n/g,'\n')
const opening='export const hierarchyEquations=Object.freeze({\n'
const start=current.indexOf(opening)
const end=start<0?-1:current.indexOf('\n})\n',start+opening.length)
if(start<0||end<0)throw new Error('hierarchyEquations.js: markers not found; the file was not changed')
const next=current.slice(0,start+opening.length)+data+current.slice(end)
fs.writeFileSync(target,crlf?next.replace(/\n/g,'\r\n'):next)
console.log(Object.entries(result).map(([k,l])=>k+': '+l.length+' equations').join('\n'))
