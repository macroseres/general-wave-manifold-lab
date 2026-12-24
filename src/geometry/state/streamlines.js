const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],(a[2]??0)-(b[2]??0))

/** Points of a curve, by their place, to ask quickly whether any of them is near. */
function pointIndex(size){
  const cells=new Map(),at=value=>Math.floor(value/size),key=(i,j,k)=>(i*4096+j)*4096+k
  return {
    add(q){
      const cell=key(at(q[0]),at(q[1]),at(q[2]??0))
      if(cells.has(cell))cells.get(cell).push(q);else cells.set(cell,[q])
    },
    /** Whether no point is closer than `radius`, at most the size of a cell. */
    free(q,radius){
      const [x,y,z]=[at(q[0]),at(q[1]),at(q[2]??0)],flat=q.length<3
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=flat?0:-1;k<=(flat?0:1);k++)
        for(const other of cells.get(key(x+i,y+j,z+k))??[])if(distance(other,q)<radius)return false
      return true
    },
  }
}

/**
 * One midpoint step along a unit direction field, divided where the direction turns fast. Null where
 * the direction is lost or, in the smallest step, turns back: an equilibrium.
 */
export function flowStep({direction,advance},q,step,divisions=3){
  const a=direction(q),b=a&&direction(advance(q,a,step/2))
  if(!b)return null
  const turn=dot(a,b)
  if(turn>.995||!divisions)return turn>=0?advance(q,b,step):null
  for(let i=0;i<4&&q;i++)q=flowStep({direction,advance},q,step/4,divisions-1)
  return q
}

/** The same path with points at most `step` apart. */
const dense=(path,step)=>path.flatMap((q,i)=>{
  if(!i)return [q]
  const from=path[i-1],count=Math.ceil(distance(from,q)/step)
  return Array.from({length:count},(_,k)=>q.map((value,j)=>from[j]+(value-from[j])*(k+1)/count))
})

/**
 * Evenly spaced streamlines (after Jobard and Lefer), in the sense of the flow. A line starts at least
 * a gap from the others, beside them, and is followed until it almost touches another one, comes back
 * to itself, reaches an equilibrium or leaves the drawing. `drawn` are the curves already there, such
 * as separatrices: the lines start beside them too and never run over them.
 * `surface` has the unit `direction`, `advance` along it, the direction to the `side`, and `inside`.
 */
export function evenStreamlines(surface,{gap,step,maxLength,places,drawn=[],touch=.09,turn=.35,shortest=1.5}){
  const {direction,advance,side,inside=()=>true}=surface,index=pointIndex(gap)
  const half=(seed,sense)=>{
    const points=[],apart=Math.ceil(3*turn*gap/step)
    let q=seed
    while(points.length*step<maxLength/2){
      const next=flowStep(surface,q,sense*step)
      if(!next||!inside(next)||!index.free(next,touch*gap))break
      let returns=false
      for(let i=0;i<points.length-apart&&!returns;i+=2)returns=distance(points[i],next)<turn*gap
      if(returns)break
      points.push(next);q=next
    }
    return points
  }
  const lines=[],seeds=[]
  const seedBeside=line=>{
    for(let i=2;i<line.length-1;i+=6){
      const along=line[i+1].map((value,k)=>value-line[i-1][k]),length=Math.hypot(...along)
      if(!(length>0))continue
      const across=side(line[i],along.map(value=>value/length))
      seeds.push(advance(line[i],across,gap),advance(line[i],across,-gap))
    }
  }
  const grow=seed=>{
    if(!inside(seed)||!direction(seed)||!index.free(seed,.95*gap))return
    const line=[...half(seed,-1).reverse(),seed,...half(seed,1)]
    if(line.length*step<shortest*gap)return
    line.forEach(index.add)
    lines.push(line)
    seedBeside(line)
  }
  const drain=()=>{for(let k=0;k<seeds.length;k++)grow(seeds[k]);seeds.length=0}
  const obstacles=drawn.map(path=>dense(path,step/2))
  obstacles.forEach(path=>path.forEach(index.add))
  obstacles.forEach(seedBeside);drain()
  for(const place of places){grow(place);if(seeds.length)drain()}
  return lines
}

/** Places and directions of the arrowheads: about one every `spacing`, none closer than `apart` to another. */
export function streamlineArrows(lines,{spacing,apart,step}){
  const index=pointIndex(apart),arrows=[]
  for(const line of lines){
    const count=Math.max(1,Math.round(line.length*step/spacing))
    for(let k=0;k<count;k++){
      const i=Math.min(line.length-2,Math.max(1,Math.round((k+.5)/count*line.length))),at=line[i]
      const along=line[i+1].map((value,j)=>value-line[i-1][j]),length=Math.hypot(...along)
      if(!(length>0)||!index.free(at,apart))continue
      index.add(at)
      arrows.push({at,along:along.map(value=>value/length)})
    }
  }
  return arrows
}
