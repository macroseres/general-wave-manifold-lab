import {curveSignature,describeBifurcation,describeBogdanovTakens,describeHysteresis,describeInflection,describeOrder,signatureKey} from './curveHierarchy.js'
import {describeEquation,formEquations} from './hierarchyEquations.js'
import {coincidenceFormFlux} from '../../math/flux/coincidenceNormalForms.js'

// Subregions of a folded coincidence form drawn at the resolution of the
// screen, fast enough to follow a drag. The boundaries of the regions are
// zeros of the exact equations of the form, so the picture needs no search:
// the sign pattern of the equations at each pixel, and its connected piece,
// fix its cell of the arrangement, and the signature is read once per piece.
// One sign pattern can have several pieces with different signatures (in the
// hyperbolic form, both sides of the V |a20 - 3/2| = b02 outside it), so a
// pattern alone is not enough. The outlines are the zero sets of the
// equations themselves, kept where the region changes across them.

// Signatures by the point where they were read, shared between frames.
const readings=new Map()
const READING_LIMIT=4000
// The points read in each sign pattern, shared between frames: a piece that
// contains one of them is in its cell, and takes its reading.
const readPoints=new Map()
const POINTS_PER_PATTERN=8
// Signatures of sign patterns seen only between two zeros along a lattice
// edge (thinner than a sample), shared between frames. They decide outlines
// only; the pieces themselves are always read where they are.
const thinPatterns=new Map()

function signatureAt(kind,b10,a20,b02){
  const signature=curveSignature(coincidenceFormFlux(kind,{a20,b02:Math.abs(b02),b10}))
  // The map key leaves B± out, as the maps do (fixed by level 1 in the normal forms).
  return {signature,key:signatureKey({...signature,bifurcation:null},4)}
}

/** f(a20, b02) of an equation as a plain function (terms [i, j, c] of c a^i b^j). */
function compile({terms}){
  const powers=terms.map(([i,j,c])=>[i,j,c])
  return (a,b)=>{
    let sum=0
    for(const [i,j,c] of powers)sum+=c*(i?i===1?a:i===2?a*a:a**i:1)*(j?j===1?b:j===2?b*b:b**j:1)
    return sum
  }
}

/** Two-pass chamfer distance (in samples) to the nearest sample of another value. */
function chamfer(values,cols,rows){
  const depth=new Float32Array(values.length).fill(1e9)
  const at=(i,j)=>j*cols+i
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=at(i,j),v=values[k]
    if((i>0&&values[k-1]!==v)||(j>0&&values[k-cols]!==v)||(i<cols-1&&values[k+1]!==v)||(j<rows-1&&values[k+cols]!==v)||i===0||j===0||i===cols-1||j===rows-1){depth[k]=1;continue}
    depth[k]=Math.min(depth[k],depth[k-1]+1,depth[k-cols]+1,depth[k-cols-1]+1.4,depth[k-cols+1]+1.4)
  }
  for(let j=rows-1;j>=0;j--)for(let i=cols-1;i>=0;i--){
    const k=at(i,j)
    if(i<cols-1)depth[k]=Math.min(depth[k],depth[k+1]+1)
    if(j<rows-1){
      depth[k]=Math.min(depth[k],depth[k+cols]+1)
      if(i<cols-1)depth[k]=Math.min(depth[k],depth[k+cols+1]+1.4)
      if(i>0)depth[k]=Math.min(depth[k],depth[k+cols-1]+1.4)
    }
  }
  return depth
}

/**
 * Subregions over a picture of width × height pixels. toPlane(x, y) gives
 * (a20, b02) at a pixel, or null outside the picture (a disk, say). Samples
 * are `step` pixels apart, off the pixel grid by a fraction of a step so
 * that no sample sits on a line such as b02 = 0.
 */
// Inverse of the sample positions (A, B) when they are an affine image of the
// lattice: the index of the sample nearest a point of the plane, or -1.
function affineInverse(A,B,cols,rows){
  if(cols<2||rows<2)return null
  const ai=A[1]-A[0],bi=B[1]-B[0],aj=A[cols]-A[0],bj=B[cols]-B[0]
  const det=ai*bj-aj*bi
  if(!(Math.abs(det)>0))return null
  const at=(i,j)=>[A[0]+i*ai+j*aj,B[0]+i*bi+j*bj]
  const last=cols*rows-1,[a1,b1]=at(cols-1,rows-1)
  const size=Math.hypot(ai,bi)+Math.hypot(aj,bj)
  if(Math.hypot(a1-A[last],b1-B[last])>1e-6*size)return null
  return (a,b)=>{
    const da=a-A[0],db=b-B[0]
    const i=Math.round((da*bj-aj*db)/det),j=Math.round((ai*db-da*bi)/det)
    return i>=0&&j>=0&&i<cols&&j<rows?j*cols+i:-1
  }
}

export function rasterSubregions({kind,b10,width,height,toPlane,step=1}){
  const equations=formEquations(kind,b10)??[]
  const E=equations.length,evaluate=equations.map(compile)
  const ox=.437*step,oy=.413*step
  const cols=Math.max(2,Math.floor(width/step)+1),rows=Math.max(2,Math.floor(height/step)+1),n=cols*rows
  const values=new Float64Array(E*n),masks=new Int32Array(n),A=new Float64Array(n),B=new Float64Array(n)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*cols+i,point=toPlane(i*step+ox,j*step+oy)
    if(!point){masks[k]=-1;continue}
    const [a,b]=point
    A[k]=a;B[k]=b
    let mask=0
    for(let e=0;e<E;e++){
      const value=evaluate[e](a,Math.abs(b))
      values[e*n+k]=value
      if(value>0)mask|=1<<e
    }
    masks[k]=mask
  }
  // Pieces of each sign pattern, and the signature of each piece, read at
  // its deepest sample. Two cells of one pattern can touch at a point (the
  // vertex of the V above), where the samples join them through a neck one
  // sample wide: pieces grow from their cores (depth >= 2, joined as
  // 4-neighbours), and the thin rest is shared out from the cores outwards.
  const depth=chamfer(masks,cols,rows)
  const piece=new Int32Array(n).fill(-1),deepest=[],piecesOf=new Map()
  const grow=(seeds,admit)=>{
    const queue=seeds
    const visit=(k,q)=>{if(piece[q]<0&&masks[q]===masks[k]&&admit(q)){piece[q]=piece[k];queue.push(q)}}
    for(let h=0;h<queue.length;h++){
      const k=queue[h],i=k%cols
      if(i>0)visit(k,k-1)
      if(i<cols-1)visit(k,k+1)
      if(k>=cols)visit(k,k-cols)
      if(k+cols<n)visit(k,k+cols)
    }
  }
  const core=k=>depth[k]>=2
  const open=(start,admit)=>{
    piece[start]=deepest.length
    deepest.push(start)
    if(admit===core)piecesOf.set(masks[start],(piecesOf.get(masks[start])??0)+1)
    grow([start],admit)
  }
  for(let k=0;k<n;k++)if(masks[k]>=0&&piece[k]<0&&core(k))open(k,core)
  const cores=[];for(let k=0;k<n;k++)if(piece[k]>=0)cores.push(k)
  grow(cores,()=>true)
  for(let k=0;k<n;k++)if(masks[k]>=0&&piece[k]<0)open(k,()=>true)
  for(let k=0;k<n;k++){const id=piece[k];if(id>=0&&depth[k]>depth[deepest[id]])deepest[id]=k}
  const prefix=`${kind}|${b10}|`
  const readAt=(a,b)=>{
    const id=prefix+a.toPrecision(12)+','+Math.abs(b).toPrecision(12)
    let entry=readings.get(id)
    if(!entry){
      entry=signatureAt(kind,b10,a,b)
      if(readings.size>READING_LIMIT)readings.clear()
      readings.set(id,entry)
    }
    return entry
  }
  // The sample under a point of the plane, when the picture is an affine
  // image of the plane (a window; not the disk).
  const sampleOf=affineInverse(A,B,cols,rows)
  // A piece containing a point read before in its pattern takes that
  // reading: the piece is connected, so it lies in the same cell. (Slivers of
  // one pattern can lie in different cells: they are never read by mask.)
  const known=(k,id)=>{
    if(!sampleOf)return null
    for(const point of readPoints.get(prefix+masks[k])??[]){
      const q=sampleOf(point.a,point.b)
      if(q>=0&&piece[q]===id)return point.entry
    }
    return null
  }
  const remember=(k,entry)=>{
    const id=prefix+masks[k],list=readPoints.get(id)??[]
    if(!list.length){if(readPoints.size>READING_LIMIT)readPoints.clear();readPoints.set(id,list)}
    list.unshift({a:A[k],b:B[k],entry})
    if(list.length>POINTS_PER_PATTERN)list.pop()
  }
  const readPiece=(k,id)=>{
    const entry=known(k,id)
    if(entry)return entry
    const fresh=readAt(A[k],B[k])
    if(!fresh.key.includes('('))remember(k,fresh)
    return fresh
  }
  // A piece without a core is a sliver along a boundary, where readings are
  // off: it takes the reading of a cored piece of its pattern when there is one.
  const cored=new Map()
  deepest.forEach((k,id)=>{if(core(k)&&!cored.has(masks[k]))cored.set(masks[k],id)})
  const read=[]
  const readThin=(mask,a,b)=>{
    let entry=thinPatterns.get(prefix+mask)
    if(!entry){
      entry=readAt(a,b)
      if(thinPatterns.size>READING_LIMIT)thinPatterns.clear()
      thinPatterns.set(prefix+mask,entry)
    }
    return entry
  }
  deepest.forEach((k,id)=>{read[id]=core(k)||!cored.has(masks[k])?readPiece(k,id):null})
  deepest.forEach((k,id)=>{if(!read[id])read[id]=read[cored.get(masks[k])]})
  // Inside a cell no two directions coincide: a tie, written (…), is two
  // directions closer than the reading resolves, which happens in thin cells
  // near points where several boundaries meet. Such a piece is read again at
  // other samples, deepest first, and the first reading without a tie is kept.
  const tied=new Set(read.flatMap((entry,id)=>entry.key.includes('(')?[id]:[]))
  if(tied.size){
    const samples=new Map([...tied].map(id=>[id,[]]))
    for(let k=0;k<n;k++){const list=samples.get(piece[k]);if(list)list.push(k)}
    for(const [id,list] of samples){
      list.sort((p,q)=>depth[q]-depth[p])
      const tries=Math.min(8,list.length)
      for(let t=1;t<tries;t++){
        const k=list[Math.floor(t*(list.length-1)/(2*(tries-1)))]
        const entry=readAt(A[k],B[k])
        if(!entry.key.includes('(')){read[id]=entry;if(core(k))remember(k,entry);break}
      }
    }
  }
  // A pattern whose cored pieces in the picture all read alike (one piece,
  // or a piece and its mirror image in b02 < 0), or with only slivers, can be
  // read by its mask alone (its slivers take the same reading).
  const byMask=new Map(),mixed=new Set()
  deepest.forEach((k,id)=>{
    const mask=masks[k],cores=piecesOf.get(mask)??0
    if(cores?!core(k):byMask.has(mask))return
    const seen=byMask.get(mask)
    if(!seen)byMask.set(mask,read[id])
    else if(seen.key!==read[id].key)mixed.add(mask)
  })
  for(const mask of mixed)byMask.delete(mask)
  // Regions: one per signature, numbered by area.
  const tally=new Map()
  for(let k=0;k<n;k++){
    if(masks[k]<0)continue
    const {key,signature}=read[piece[k]]
    const entry=tally.get(key)
    if(entry)entry.count++
    else tally.set(key,{count:1,signature})
  }
  const total=[...tally.values()].reduce((sum,{count})=>sum+count,0)
  const regions=[...tally].sort((p,q)=>q[1].count-p[1].count).map(([key,{count,signature}],index)=>({
    key,index:index+1,share:count/total,signature,description:describeInflection(signature),bifurcation:describeBifurcation(signature),
    bogdanovTakens:describeBogdanovTakens(signature),hysteresis:describeHysteresis(signature),order:describeOrder(signature),
  }))
  const indexOf=new Map(regions.map(region=>[region.key,region.index]))
  const grid=new Uint16Array(n)
  for(let k=0;k<n;k++)if(masks[k]>=0)grid[k]=indexOf.get(read[piece[k]].key)
  // Labels at the deepest sample of each region (deepest within its sign
  // patterns), in the b02 >= 0 half when it shows; none where the region is
  // too thin for one (under 8 px from its edge): it is read under the cursor.
  const labelAt=new Map()
  for(let k=0;k<n;k++){
    const region=grid[k]
    if(!region)continue
    const score=depth[k]+(B[k]>=0?1e6:0)
    const best=labelAt.get(region)
    if(!best||score>best.score)labelAt.set(region,{score,k})
  }
  const labels=[...labelAt].filter(([,{k}])=>depth[k]*step>=8).map(([region,{k}])=>({region,x:(k%cols)*step+ox,y:Math.floor(k/cols)*step+oy}))
  // The region on the far side of each zero along a lattice edge: walking the
  // zeros in order, the pattern changes one bit at a time; a pattern not in
  // the picture, or with several pieces, is read at the middle of its stretch.
  const regionKey=(mask,k0,k1,t)=>{
    const entry=byMask.get(mask)
    if(entry)return entry.key
    const reading=()=>readAt(A[k0]+(A[k1]-A[k0])*t,B[k0]+(B[k1]-B[k0])*t)
    if(piecesOf.has(mask)){
      // Several pieces: the stretch belongs to the piece of a sample of its
      // pattern next to the edge, when there is one.
      const i0=k0%cols,j0=Math.floor(k0/cols)
      for(let dj=-1;dj<=2;dj++)for(let di=-1;di<=2;di++){
        const i=i0+di,j=j0+dj,q=j*cols+i
        if(i>=0&&j>=0&&i<cols&&j<rows&&masks[q]===mask&&core(q))return read[piece[q]].key
      }
      return reading().key
    }
    return readThin(mask,A[k0]+(A[k1]-A[k0])*t,B[k0]+(B[k1]-B[k0])*t).key
  }
  const edgeCache=new Map()
  const activeOn=(k0,k1)=>{
    const id=k0<k1?k0*n+k1:k1*n+k0
    let active=edgeCache.get(id)
    if(active!==undefined)return active
    active=0
    const m0=masks[k0],m1=masks[k1]
    if(m0>=0&&m1>=0&&m0!==m1){
      const zeros=[]
      for(let e=0;e<E;e++)if((m0^m1)>>e&1){
        const v0=values[e*n+k0],v1=values[e*n+k1]
        zeros.push({e,t:v0/(v0-v1)})
      }
      zeros.sort((p,q)=>p.t-q.t)
      let mask=m0,key=read[piece[k0]].key
      zeros.forEach((zero,z)=>{
        mask^=1<<zero.e
        const next=z+1<zeros.length?regionKey(mask,k0,k1,(zero.t+zeros[z+1].t)/2):read[piece[k1]].key
        if(next!==key)active|=1<<zero.e
        key=next
      })
    }
    edgeCache.set(id,active)
    return active
  }
  // Marching squares on each equation, keeping the pieces across which the region changes.
  const curves=[],steps=new Map()
  const fmt=value=>(Math.round(value*100)/100).toString()
  for(let e=0;e<E;e++){
    const bit=1<<e,offset=e*n
    let path='',count=0
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const k00=j*cols+i,k10=k00+1,k01=k00+cols,k11=k01+1
      if(masks[k00]<0||masks[k10]<0||masks[k01]<0||masks[k11]<0)continue
      const v00=values[offset+k00],v10=values[offset+k10],v01=values[offset+k01],v11=values[offset+k11]
      const s=(v00>0?1:0)|(v10>0?2:0)|(v11>0?4:0)|(v01>0?8:0)
      if(s===0||s===15)continue
      const x=i*step+ox,y=j*step+oy
      // Edges: 0 top (k00-k10), 1 right (k10-k11), 2 bottom (k01-k11), 3 left (k00-k01).
      const point=edge=>{
        if(edge===0){const t=v00/(v00-v10);return [x+t*step,y]}
        if(edge===1){const t=v10/(v10-v11);return [x+step,y+t*step]}
        if(edge===2){const t=v01/(v01-v11);return [x+t*step,y+step]}
        const t=v00/(v00-v01);return [x,y+t*step]
      }
      const active=edge=>(activeOn(...[[k00,k10],[k10,k11],[k01,k11],[k00,k01]][edge])&bit)!==0
      const pairs={1:[[0,3]],2:[[0,1]],3:[[1,3]],4:[[1,2]],6:[[0,2]],7:[[2,3]],8:[[2,3]],9:[[0,2]],11:[[1,2]],12:[[1,3]],13:[[0,1]],14:[[0,3]]}[s]
        ??((v00+v10+v01+v11>0)===(s===5)?[[0,1],[2,3]]:[[0,3],[1,2]])
      for(const [p,q] of pairs){
        if(!active(p)&&!active(q))continue
        const [x0,y0]=point(p),[x1,y1]=point(q)
        path+=`M${fmt(x0)} ${fmt(y0)}L${fmt(x1)} ${fmt(y1)}`
        count++
      }
    }
    if(count){curves.push({index:e,path});steps.set(e,count)}
  }
  const legend=[...steps].map(([index,count])=>({...describeEquation(equations[index]),steps:count}))
    .sort((p,q)=>p.level-q.level||p.degree-q.degree)
  return {cols,rows,step,offset:[ox,oy],grid,regions,labels,curves,equations:legend}
}
