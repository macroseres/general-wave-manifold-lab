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
  const neighbours=k=>{const i=k%cols;return [i>0?k-1:-1,i<cols-1?k+1:-1,k-cols,k+cols].filter(q=>q>=0&&q<n)}
  const grow=(seeds,admit)=>{
    const queue=[...seeds]
    for(let h=0;h<queue.length;h++){
      const k=queue[h]
      for(const q of neighbours(k))if(piece[q]<0&&masks[q]===masks[k]&&admit(q)){piece[q]=piece[k];queue.push(q)}
    }
  }
  const core=k=>depth[k]>=2
  const open=(start,admit)=>{
    piece[start]=deepest.length
    deepest.push(start)
    piecesOf.set(masks[start],(piecesOf.get(masks[start])??0)+1)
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
  // A piece without a core is a sliver along a boundary, where readings are
  // off: it takes the reading of a cored piece of its pattern when there is one.
  const cored=new Map()
  deepest.forEach((k,id)=>{if(core(k)&&!cored.has(masks[k]))cored.set(masks[k],id)})
  const read=[]
  deepest.forEach((k,id)=>{read[id]=core(k)||!cored.has(masks[k])?readAt(A[k],B[k]):null})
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
        if(!entry.key.includes('(')){read[id]=entry;break}
      }
    }
  }
  // A pattern with one piece in the picture can be read by its mask alone.
  const byMask=new Map()
  deepest.forEach((k,id)=>{if(piecesOf.get(masks[k])===1)byMask.set(masks[k],read[id])})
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
    return readAt(A[k0]+(A[k1]-A[k0])*t,B[k0]+(B[k1]-B[k0])*t).key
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
