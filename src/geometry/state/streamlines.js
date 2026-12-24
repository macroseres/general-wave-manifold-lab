const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0)
// Written out: these run millions of times, and Math.hypot is many times slower.
const distance2=(a,b)=>{
  const x=a[0]-b[0],y=a[1]-b[1],z=a.length<3?0:a[2]-b[2]
  return x*x+y*y+z*z
}
const distance=(a,b)=>Math.sqrt(distance2(a,b))

/** Points of a curve, by their place, to ask quickly whether any of them is near. */
function pointIndex(size){
  const cells=new Map(),at=value=>Math.floor(value/size),key=(i,j,k)=>(i*4096+j)*4096+k
  return {
    add(q){
      const cell=key(at(q[0]),at(q[1]),at(q[2]??0))
      if(cells.has(cell))cells.get(cell).push(q);else cells.set(cell,[q])
    },
    /** Whether no point is closer than `radius`, at most the size of a cell. */
    free(q,radius){return this.nearest(q,radius,true)>=radius},
    /** Distance to the nearest point closer than `radius`, or `radius`; with `any`, to the first one found. */
    nearest(q,radius,any=false){
      const [x,y,z]=[at(q[0]),at(q[1]),at(q[2]??0)],flat=q.length<3
      const enough=radius*radius
      let least=enough
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=flat?0:-1;k<=(flat?0:1);k++){
        const cell=cells.get(key(x+i,y+j,z+k))
        if(cell)for(const other of cell){
          const d2=distance2(other,q)
          if(d2>=least)continue
          least=d2
          if(any)return Math.sqrt(least)
        }
      }
      return least<enough?Math.sqrt(least):radius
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

const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}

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
 * Each line is {points, weights}. The weight, from 1 to 0, tells how strongly to draw it: a line fades
 * as it closes in on one already there, so that lines merge instead of piling up or stopping short.
 * `first` are places for lines to go through before any other: they keep the lines of an earlier drawing.
 * `surface` has the unit `direction`, `advance` along it, the direction to the `side`, and `inside`.
 */
export function evenStreamlines(surface,{gap,step,maxLength,places,first=[],drawn=[],touch=.09,full=.6,turn=.35,shortest=1.5}){
  const {direction,advance,side,inside=()=>true}=surface
  // A faded stretch keeps new lines from starting there, but neither stops nor fades the others.
  const index=pointIndex(gap),visible=pointIndex(gap)
  const half=(seed,sense)=>{
    const points=[],apart=Math.ceil(3*turn*gap/step),behind=pointIndex(turn*gap)
    let q=seed
    while(points.length*step<maxLength/2){
      const next=flowStep(surface,q,sense*step)
      if(!next||!inside(next)||!visible.free(next,touch*gap))break
      if(points.length>apart)behind.add(points[points.length-1-apart])
      if(!behind.free(next,turn*gap)){points.returned=true;break}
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
    const back=half(seed,-1),ahead=half(seed,1),line=[...back.toReversed(),seed,...ahead]
    if(line.length*step<shortest*gap)return
    // Where a line would come back to itself, its end fades along half a gap.
    const fade=Math.ceil(gap/2/step),last=line.length-1
    const weights=line.map((q,i)=>smooth(Math.min((visible.nearest(q,full*gap)/gap-touch)/(full-touch),
      back.returned?i/fade:1,ahead.returned?(last-i)/fade:1)))
    line.forEach((q,i)=>{if(i%3===0)index.add(q);if(weights[i]>.5)visible.add(q)})
    lines.push({points:line,weights})
    seedBeside(line)
  }
  const drain=()=>{for(let k=0;k<seeds.length;k++)grow(seeds[k]);seeds.length=0}
  const obstacles=drawn.map(path=>dense(path,step/2))
  obstacles.forEach(path=>path.forEach((q,i)=>{if(i%5===0)index.add(q);visible.add(q)}))
  first.forEach(grow)
  obstacles.forEach(seedBeside);drain()
  for(const place of places){grow(place);if(seeds.length)drain()}
  return lines
}

/** Samples of a line enough to draw it: more where it turns or fades, fewer where it is straight. */
export function drawnSamples({points,weights},longest,turn=.05){
  const kept=[0]
  for(let i=1;i<points.length-1;i++){
    const k=kept.at(-1),a=points[i].map((value,j)=>value-points[k][j]),b=points[i+1].map((value,j)=>value-points[i][j])
    const [la,lb]=[Math.hypot(...a),Math.hypot(...b)]
    if(la+lb>longest||dot(a,b)<Math.cos(turn)*la*lb||Math.abs(weights[i+1]-weights[k])>.08)kept.push(i)
  }
  return [...kept,points.length-1]
}

/** Places and directions of the arrowheads: about one every `spacing`, none on a faded line or closer than `apart` to another. */
export function streamlineArrows(lines,{spacing,apart,step}){
  const index=pointIndex(apart),arrows=[]
  for(const {points:line,weights} of lines){
    const count=Math.max(1,Math.round(line.length*step/spacing))
    for(let k=0;k<count;k++){
      const i=Math.min(line.length-2,Math.max(1,Math.round((k+.5)/count*line.length))),at=line[i]
      const along=line[i+1].map((value,j)=>value-line[i-1][j]),length=Math.hypot(...along)
      if(!(length>0)||weights[i]<.8||!index.free(at,apart))continue
      index.add(at)
      arrows.push({at,along:along.map(value=>value/length)})
    }
  }
  return arrows
}
