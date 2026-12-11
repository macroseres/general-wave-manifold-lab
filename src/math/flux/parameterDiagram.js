import {classifyFluxConic} from './conicClassification.js'
import {discriminantPolynomial} from './affineClassification.js'

// Each pixel represents the real zero-locus type of D(u,v), not a dynamical bifurcation class.
export const conicCategory = type => {
  if(type === 'elipse' || type === 'ponto isolado') return 'compacto'
  if(type === 'elipse imaginária' || type === 'retas paralelas imaginárias' || type === 'constante não nula') return 'vazio'
  if(type === 'hipérbole' || type === 'duas retas concorrentes') return 'hiperbólico'
  if(type === 'parábola') return 'parabólico'
  if(type === 'duas retas paralelas' || type === 'reta dupla' || type === 'reta') return 'retas'
  return 'degenerado'
}
export function sampleParameterDiagram(p, horizontal, vertical, xMin, xMax, yMin, yMax, resolution=41) {
  if(horizontal === vertical) throw new Error('Selecione parâmetros distintos')
  if(!Number.isInteger(resolution) || resolution<2 || resolution>151) throw new Error('Resolução inválida')
  const cells=[]
  for(let j=0;j<resolution;j++){
    const y=yMax-(j+.5)*(yMax-yMin)/resolution
    for(let i=0;i<resolution;i++){
      const x=xMin+(i+.5)*(xMax-xMin)/resolution
      const type=classifyFluxConic({...p,[horizontal]:x,[vertical]:y}).type
      cells.push({i,j,x,y,type,category:conicCategory(type)})
    }
  }
  return cells
}

/**
 * The same slice sampled finely for drawing: one byte per pixel, an index into
 * `types` (row 0 at yMax, as in sampleParameterDiagram). No objects per pixel.
 */
export function sampleParameterImage(p, horizontal, vertical, xMin, xMax, yMin, yMax, resolution=240, rows=resolution) {
  if(horizontal === vertical) throw new Error('Selecione parâmetros distintos')
  if(![resolution,rows].every(n=>Number.isInteger(n)&&n>=2&&n<=600)) throw new Error('Resolução inválida')
  const types=[],index=new Map(),pixels=new Uint8Array(resolution*rows),q={...p}
  for(let j=0;j<rows;j++){
    q[vertical]=yMax-(j+.5)*(yMax-yMin)/rows
    for(let i=0;i<resolution;i++){
      q[horizontal]=xMin+(i+.5)*(xMax-xMin)/resolution
      const type=classifyFluxConic(q).type
      let k=index.get(type)
      if(k===undefined){k=types.length;types.push(type);index.set(type,k)}
      pixels[j*resolution+i]=k
    }
  }
  return {resolution,rows,types,pixels}
}

/**
 * The slice drawn in a disk: toPlane maps picture fractions (x from the left,
 * y from the top) to the two coefficients, null outside the disk. Pixels
 * outside get the index OUTSIDE.
 */
export const OUTSIDE=255
export function sampleParameterDiskImage(p, horizontal, vertical, toPlane, resolution=240) {
  if(horizontal === vertical) throw new Error('Selecione parâmetros distintos')
  if(!Number.isInteger(resolution)||resolution<2||resolution>600) throw new Error('Resolução inválida')
  const types=[],index=new Map(),pixels=new Uint8Array(resolution*resolution).fill(OUTSIDE),q={...p}
  for(let j=0;j<resolution;j++)for(let i=0;i<resolution;i++){
    const point=toPlane((i+.5)/resolution,(j+.5)/resolution)
    if(!point)continue
    q[horizontal]=point[0];q[vertical]=point[1]
    const type=classifyFluxConic(q).type
    let k=index.get(type)
    if(k===undefined){k=types.length;types.push(type);index.set(type,k)}
    pixels[j*resolution+i]=k
  }
  return {resolution,rows:resolution,types,pixels}
}

/**
 * Type discriminant of the conic Delta(u,v)=0: delta = B^2-4AC of its
 * quadratic part. delta<0 ellipse type, delta>0 hyperbola type, delta=0
 * parabola type. It depends only on the six quadratic flux coefficients.
 */
export function conicTypeDiscriminant(p) {
  const q=discriminantPolynomial(p)
  return q.uv*q.uv-4*q.u2*q.v2
}

/**
 * Whether a conic type belongs to a highlighted category of the map legend
 * (conicCategory), 'all' meaning no highlight. The parabolic category has
 * codimension one: the map shows it as the curve delta = 0.
 */
export function matchesConicTarget(type, target) {
  return target==='all'||conicCategory(type)===target
}

/**
 * The curve delta=0 inside a slice, by marching squares on a regular grid.
 * Segments are in plot fractions: x from the left, y from the top. When delta
 * vanishes on the whole slice, identical is true and there are no segments.
 */
export function parabolaCurve(p, horizontal, vertical, xMin, xMax, yMin, yMax, resolution=121) {
  const n=resolution,values=[]
  let scale=0
  for(let j=0;j<=n;j++){
    const y=yMax-j*(yMax-yMin)/n,row=[]
    for(let i=0;i<=n;i++){
      const value=conicTypeDiscriminant({...p,[horizontal]:xMin+i*(xMax-xMin)/n,[vertical]:y})
      row.push(value);scale=Math.max(scale,Math.abs(value))
    }
    values.push(row)
  }
  if(scale<1e-12)return {segments:[],identical:true}
  const segments=[]
  const crossing=(a,b,pa,pb)=>{const t=a/(a-b);return [pa[0]+t*(pb[0]-pa[0]),pa[1]+t*(pb[1]-pa[1])]}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>({v:values[b][a],q:[a/n,b/n]}))
    const points=[]
    for(let k=0;k<4;k++){
      const a=corners[k],b=corners[(k+1)%4]
      if((a.v<0)!==(b.v<0))points.push(crossing(a.v,b.v,a.q,b.q))
    }
    // A saddle cell has four crossings; pair them along the edges in order.
    for(let k=0;k+1<points.length;k+=2)segments.push([points[k],points[k+1]])
  }
  return {segments,identical:false}
}

/**
 * The curve delta=0 in the disk picture, by marching squares on picture
 * fractions; cells touching the outside of the disk are skipped.
 */
export function parabolaDiskCurve(p, horizontal, vertical, toPlane, resolution=161) {
  const n=resolution,values=[]
  let scale=0
  for(let j=0;j<=n;j++){
    const row=[]
    for(let i=0;i<=n;i++){
      const point=toPlane(i/n,j/n)
      const value=point?conicTypeDiscriminant({...p,[horizontal]:point[0],[vertical]:point[1]}):null
      if(value!==null)scale=Math.max(scale,Math.abs(value))
      row.push(value)
    }
    values.push(row)
  }
  if(scale<1e-12)return {segments:[],identical:true}
  const segments=[]
  const crossing=(a,b,pa,pb)=>{const t=a/(a-b);return [pa[0]+t*(pb[0]-pa[0]),pa[1]+t*(pb[1]-pa[1])]}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>({v:values[b][a],q:[a/n,b/n]}))
    if(corners.some(c=>c.v===null||!Number.isFinite(c.v)))continue
    const points=[]
    for(let k=0;k<4;k++){
      const a=corners[k],b=corners[(k+1)%4]
      if((a.v<0)!==(b.v<0))points.push(crossing(a.v,b.v,a.q,b.q))
    }
    for(let k=0;k+1<points.length;k+=2)segments.push([points[k],points[k+1]])
  }
  return {segments,identical:false}
}

/**
 * Snap a slice point to the nearest point of delta=0 and refine it by
 * bisection along the coordinate with a sign change. Returns null when the
 * curve does not cross the slice.
 */
export function snapToParabola(p, horizontal, vertical, bounds, segments, target) {
  if(!segments.length)return null
  const [xMin,xMax,yMin,yMax]=bounds
  let best=null
  for(const [a,b] of segments){
    const d=[b[0]-a[0],b[1]-a[1]],length=d[0]*d[0]+d[1]*d[1]
    const t=length?Math.max(0,Math.min(1,((target[0]-a[0])*d[0]+(target[1]-a[1])*d[1])/length)):0
    const q=[a[0]+t*d[0],a[1]+t*d[1]],distance=Math.hypot(q[0]-target[0],q[1]-target[1])
    if(!best||distance<best.distance)best={q,distance}
  }
  let x=xMin+best.q[0]*(xMax-xMin),y=yMax-best.q[1]*(yMax-yMin)
  const delta=(x,y)=>conicTypeDiscriminant({...p,[horizontal]:x,[vertical]:y})
  const bisect=(f,lo,hi)=>{let flo=f(lo);if((flo<0)===(f(hi)<0))return null;for(let k=0;k<80;k++){const mid=(lo+hi)/2,fm=f(mid);if(fm===0)return mid;if((fm<0)===(flo<0)){lo=mid;flo=fm}else hi=mid}return (lo+hi)/2}
  const hx=(xMax-xMin)/60,hy=(yMax-yMin)/60
  const refinedY=bisect(value=>delta(x,value),y-hy,y+hy)
  if(refinedY!==null)y=refinedY
  else{const refinedX=bisect(value=>delta(value,y),x-hx,x+hx);if(refinedX!==null)x=refinedX}
  return {x,y,fraction:[(x-xMin)/(xMax-xMin),(yMax-y)/(yMax-yMin)]}
}

/**
 * Pick the pair of coefficients whose slice around p shows the most conic
 * types, preferring the most balanced split. A coarse grid keeps the search
 * cheap; it only suggests a slice and certifies nothing about the family.
 */
export function suggestInformativeSlice(p, keys, span=2, resolution=17, target='all') {
  if(target!=='all')return suggestTargetSlice(p,keys,span,resolution,target)
  let best=null
  for(let a=0;a<keys.length;a++)for(let b=a+1;b<keys.length;b++){
    const [h,v]=[keys[a],keys[b]]
    const cells=sampleParameterDiagram(p,h,v,p[h]-span,p[h]+span,p[v]-span,p[v]+span,resolution)
    const counts={}
    for(const cell of cells)counts[cell.category]=(counts[cell.category]||0)+1
    const types=Object.keys(counts).length
    const balance=1-Math.max(...Object.values(counts))/cells.length
    if(!best||types>best.types||(types===best.types&&balance>best.balance+1e-9))best={axes:[h,v],types,balance}
  }
  return best
}

// For one category: the slice where it is present and most balanced against
// the others; for the parabolic one, the slice crossed longest by delta=0.
function suggestTargetSlice(p, keys, span, resolution, target) {
  let best=null
  for(let a=0;a<keys.length;a++)for(let b=a+1;b<keys.length;b++){
    const [h,v]=[keys[a],keys[b]],bounds=[p[h]-span,p[h]+span,p[v]-span,p[v]+span]
    let score,share
    if(target==='parabólico'){
      // Count only pieces of delta=0 that are genuine parabolas, not their
      // degenerations (parallel or double lines), which share delta=0.
      const curve=parabolaCurve(p,h,v,...bounds,resolution)
      const genuine=curve.segments.filter(([q0,q1])=>{
        const snap=snapToParabola(p,h,v,bounds,[[q0,q1]],[(q0[0]+q1[0])/2,(q0[1]+q1[1])/2])
        return snap&&classifyFluxConic({...p,[h]:snap.x,[v]:snap.y}).type==='parábola'
      }).length
      share=genuine/resolution
      score=curve.identical?0:share
    }else{
      const cells=sampleParameterDiagram(p,h,v,...bounds,resolution)
      share=cells.filter(cell=>matchesConicTarget(cell.type,target)).length/cells.length
      score=Math.min(share,1-share)+(share>0?1:0)
    }
    if(!best||score>best.score+1e-9)best={axes:[h,v],score,share}
  }
  return best&&best.score>0?best:null
}
