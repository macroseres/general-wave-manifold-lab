// Map of the solutions for a fixed U_L: which chain solves the problem for
// each U_R of a window of the plane. Every sample is a whole search, so the
// map starts coarse and then refines only along the borders between regions.

const MAP_SIZE=128
const FIRST_STEP=8
const FINEST_STEP=2
// Samples sit off the centre of their cells, so none falls on a symmetry line.
const OFFSET=[.437,.413]

export function createSolutionMap(window,{size=MAP_SIZE,firstStep=FIRST_STEP,finest=FINEST_STEP}={}){
  const count=size+1
  return {window:{...window},count,firstStep,finest,step:firstStep,labels:new Array(count*count).fill(null),
    solved:new Uint8Array(count*count),queue:null,queued:new Uint8Array(count*count),pending:0,solves:0,done:false}
}

/** U_R of sample k. */
export function samplePoint({window:{uMin,uMax,vMin,vMax},count},k){
  const i=k%count,j=(k-i)/count
  return [uMin+(i+OFFSET[0])*(uMax-uMin)/count,vMin+(j+OFFSET[1])*(vMax-vMin)/count]
}

const neighbours=(map,k)=>{
  const {count,step}=map,i=k%count,j=(k-i)/count
  return [i>=step?k-step:-1,i+step<count?k+step:-1,j>=step?k-step*count:-1,j+step<count?k+step*count:-1].filter(q=>q>=0)
}
const onBorder=(map,k)=>neighbours(map,k).some(q=>map.labels[q]!==map.labels[k])
const enqueue=(map,k)=>{
  if(map.solved[k]||map.queued[k])return
  map.queued[k]=1
  map.queue.push(k)
}

function openLevel(map){
  const {count,step}=map
  map.queue=[]
  const each=visit=>{for(let j=0;j<count;j+=step)for(let i=0;i<count;i+=step)visit(j*count+i,i,j)}
  if(step===map.firstStep){each(k=>enqueue(map,k));return}
  // The samples of this level start as the coarser sample they refine.
  const parent=2*step
  each((k,i,j)=>{if(!map.solved[k])map.labels[k]=map.labels[Math.floor(j/parent)*parent*count+Math.floor(i/parent)*parent]})
  each(k=>{if(onBorder(map,k))enqueue(map,k)})
}

/** The next sample to solve; null when there is none now (answers are awaited, or the map is done). */
export function nextSample(map){
  if(map.done)return null
  if(!map.queue)openLevel(map)
  while(!map.queue.length){
    if(map.pending)return null
    if(map.step<=map.finest){map.done=true;return null}
    map.step/=2
    openLevel(map)
  }
  const k=map.queue.shift()
  map.queued[k]=0
  map.pending++
  return k
}

/** Gives back a sample that was not solved. */
export function returnSample(map,k){
  map.pending--
  enqueue(map,k)
}

/** Lets a finished map go down to its last level. */
export function refineMap(map){
  map.finest=1
  map.done=false
}

/** Records the chain found at a sample, and follows the border when it moves. */
export function recordSample(map,k,label){
  map.pending--
  map.solves++
  map.solved[k]=1
  map.labels[k]=label
  if(map.step===map.firstStep)return
  if(onBorder(map,k))for(const q of neighbours(map,k))if(map.labels[q]!==label)enqueue(map,q)
}

/** The labels as they are now, on the finest lattice (the samples of coarser levels fill their cells). */
export function mapCells({labels,count,step}){
  const cells=new Array(count*count)
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    cells[j*count+i]=labels[Math.floor(j/step)*step*count+Math.floor(i/step)*step]
  }
  return cells
}

/**
 * The regions of the map: per label, its cells as horizontal runs, each
 * [uMin, uMax, vMin, vMax]; and a place for the name of every piece that is
 * large enough, at its deepest cell.
 */
export function mapRegions(map,{labelDepth=4}={}){
  const {count,window:{uMin,uMax,vMin,vMax}}=map,cells=mapCells(map)
  const du=(uMax-uMin)/count,dv=(vMax-vMin)/count,regions=new Map()
  for(let j=0;j<count;j++)for(let i=0;i<count;){
    const label=cells[j*count+i],start=i
    while(i<count&&cells[j*count+i]===label)i++
    if(label==null)continue
    if(!regions.has(label))regions.set(label,{label,runs:[],names:[],cells:0})
    const region=regions.get(label)
    region.cells+=i-start
    region.runs.push([uMin+start*du,uMin+i*du,vMin+j*dv,vMin+(j+1)*dv])
  }
  const depth=borderDepth(cells,count),seen=new Uint8Array(cells.length)
  for(let first=0;first<cells.length;first++){
    if(seen[first]||cells[first]==null)continue
    let best=first
    const stack=[first]
    seen[first]=1
    while(stack.length){
      const k=stack.pop(),i=k%count
      if(depth[k]>depth[best])best=k
      for(const q of [i?k-1:-1,i<count-1?k+1:-1,k-count,k+count])
        if(q>=0&&q<cells.length&&!seen[q]&&cells[q]===cells[k]){seen[q]=1;stack.push(q)}
    }
    if(depth[best]>=labelDepth){
      const i=best%count,j=(best-i)/count
      regions.get(cells[first]).names.push([uMin+(i+.5)*du,vMin+(j+.5)*dv])
    }
  }
  return [...regions.values()].sort((a,b)=>b.cells-a.cells)
}

/** The borders between regions, as segments [u, v, u, v]. */
export function mapOutline(map){
  const {count,window:{uMin,uMax,vMin,vMax}}=map,cells=mapCells(map)
  const u=i=>uMin+i*(uMax-uMin)/count,v=j=>vMin+j*(vMax-vMin)/count,segments=[]
  const differ=(k,q)=>cells[k]!=null&&cells[q]!=null&&cells[k]!==cells[q]
  // Consecutive cell sides on one line make one segment.
  for(let j=1;j<count;j++)for(let i=0;i<count;i++){
    const start=i
    while(i<count&&differ(j*count+i,(j-1)*count+i))i++
    if(i>start)segments.push([u(start),v(j),u(i),v(j)])
  }
  for(let i=1;i<count;i++)for(let j=0;j<count;j++){
    const start=j
    while(j<count&&differ(j*count+i,j*count+i-1))j++
    if(j>start)segments.push([u(i),v(start),u(i),v(j)])
  }
  return segments
}

/** Distance in cells from each cell to the nearest border of its region or of the map. */
function borderDepth(cells,count){
  const depth=new Float32Array(cells.length).fill(1e9)
  const pass=(j,i,sense)=>{
    const k=j*count+i
    if(!i||!j||i===count-1||j===count-1||[k-1,k+1,k-count,k+count].some(q=>cells[q]!==cells[k])){depth[k]=1;return}
    depth[k]=Math.min(depth[k],depth[k-sense]+1,depth[k-sense*count]+1,
      depth[k-sense*(count+1)]+1.4,depth[k-sense*(count-1)]+1.4)
  }
  for(let j=0;j<count;j++)for(let i=0;i<count;i++)pass(j,i,1)
  for(let j=count-1;j>=0;j--)for(let i=count-1;i>=0;i--)pass(j,i,-1)
  return depth
}
