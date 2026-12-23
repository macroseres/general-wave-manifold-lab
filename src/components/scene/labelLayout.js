/** Screen layout of the 3D point labels: size estimate, merging of coincident points and placement. */

const WRAPPERS=new Set(['mathrm','mathcal','mathbf','boldsymbol','operatorname','text','mathit'])
const SPACES=new Set([',',';',':','!',' ','quad','qquad'])
const MAIN_GLYPH=8.2,SCRIPT_GLYPH=5.8,PADDING=3,MERGE_RADIUS=12,SEPARATOR=10

const measuredWidths=new Map()

/** Stores the width read from the screen; true when it changes the layout. */
export function rememberLabelWidth(tex,width){
  const rounded=Math.ceil(width)
  if(!(rounded>0)||measuredWidths.get(tex)===rounded)return false
  measuredWidths.set(tex,rounded)
  return true
}

/** Size of a label: its measured width once it has been drawn, the estimate before that. */
export function labelSize(tex=''){
  const size=estimateLabelSize(tex),width=measuredWidths.get(tex)
  return width?{...size,width}:size
}

/** Width and height of a TeX label at 13 px, estimated without measuring the DOM. */
export function estimateLabelSize(tex=''){
  let main=0,script=0,i=0,pendingScript=false,hasSub=false,hasSup=false,kind='sub',run={sub:0,sup:0}
  const depth=[]
  const count=()=>{
    if(pendingScript||depth.some(Boolean))run[kind]++
    else{
      // A subscript and a superscript of the same base are stacked: the longer one counts.
      script+=Math.max(run.sub,run.sup);run={sub:0,sup:0}
      main++
    }
    pendingScript=false
  }
  while(i<tex.length){
    const c=tex[i]
    if(c==='\\'){
      let j=i+1
      while(j<tex.length&&/[A-Za-z]/.test(tex[j]))j++
      const name=j===i+1?tex[j]:tex.slice(i+1,j)
      i=j===i+1?j+1:j
      if(WRAPPERS.has(name)||SPACES.has(name))continue
      count()
      continue
    }
    if(c==='_'||c==='^'){
      if(!depth.some(Boolean))kind=c==='_'?'sub':'sup'
      if(c==='_')hasSub=true
      else hasSup=true
      i++
      if(tex[i]==='{'){depth.push(true);i++}
      else pendingScript=true
      continue
    }
    if(c==='{'){depth.push(pendingScript);pendingScript=false;i++;continue}
    if(c==='}'){depth.pop();i++;continue}
    if(c===' '){i++;continue}
    count()
    i++
  }
  script+=Math.max(run.sub,run.sup)
  return {
    width:Math.ceil(main*MAIN_GLYPH+script*SCRIPT_GLYPH+PADDING),
    height:hasSub&&hasSup?25:21,
  }
}

/** Points that project within a few pixels of each other share one label. */
export function mergeCoincidentLabels(labels){
  const groups=[]
  for(const label of labels){
    const group=groups.find(items=>
      Math.hypot(items[0].anchorX-label.anchorX,items[0].anchorY-label.anchorY)<MERGE_RADIUS)
    if(group)group.push(label)
    else groups.push([label])
  }
  return groups.map(group=>{
    // The same point drawn by two controls has one label: keep one per name,
    // the one that also names the intersection when there is one.
    const items=group.filter(item=>{
      const same=group.filter(other=>other.tex===item.tex)
      return item===(same.find(other=>other.fullTex&&other.fullTex!==other.tex)??same[0])
    })
    if(items.length===1)return items[0]
    const [first]=items
    const parts=items.flatMap(item=>item.parts??[{tex:item.tex,color:item.color,fullTex:item.fullTex,description:item.description}])
    return {...first,
      id:items.map(item=>item.id).join('+'),
      parts,
      priority:Math.max(...items.map(item=>item.priority??1)),
      width:items.reduce((sum,item)=>sum+item.width,0)+SEPARATOR*(items.length-1),
      height:Math.max(...items.map(item=>item.height)),
    }
  })
}

const clamp=(value,max)=>Math.max(0,Math.min(value,max))

// A leader is drawn only from this ring on: closer labels are read without one.
const LEADER_RING=2
const CELL=6,MARKER=9,GAPS=[12,21,33,48,66,88],GAP_COST=[0,9,20,34,50,70]
// Preferred sides around the point: right first, below and left last.
const SIDES=[[1,-1,0],[1,0,1],[1,1,3],[0,-1,3],[-1,-1,2],[-1,0,4],[0,1,5],[-1,1,5]]
const SAME_PLACE_BONUS=10,ON_CURVE=14,CROSSING=30,AMBIGUOUS=25

/** Screen cells crossed by the drawn curves, given as pixel segments [x1,y1,x2,y2]. */
export function curveOccupancy(segments){
  const cells=new Set()
  for(const [x1,y1,x2,y2] of segments){
    const steps=Math.min(400,Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/CELL)))
    for(let i=0;i<=steps;i++)
      cells.add(Math.floor((x1+(x2-x1)*i/steps)/CELL)*10000+Math.floor((y1+(y2-y1)*i/steps)/CELL))
  }
  return cells
}

function cellsUnder(cells,{x,y,width,height}){
  let count=0
  // The box has some air around the glyphs: its border does not count.
  for(let i=Math.floor((x+2)/CELL);i<=Math.floor((x+width-3)/CELL);i++)
    for(let j=Math.floor((y+4)/CELL);j<=Math.floor((y+height-5)/CELL);j++)if(cells.has(i*10000+j))count++
  return count
}

const boxDistance=(box,x,y)=>Math.hypot(Math.max(box.x-x,0,x-box.x-box.width),Math.max(box.y-y,0,y-box.y-box.height))
const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y
const side=(a,b,c)=>Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
const cross=(p,q)=>side(p[0],p[1],q[0])*side(p[0],p[1],q[1])<0&&side(q[0],q[1],p[0])*side(q[0],q[1],p[1])<0

/** From the edge of the marker to the nearest edge of the label. */
function leaderOf(label){
  const {anchorX:ax,anchorY:ay,x,y,width,height}=label
  const ex=clamp(ax-x,width)+x,ey=clamp(ay-y-4,height-8)+y+4
  const length=Math.hypot(ex-ax,ey-ay)
  return length<MARKER?null:[[ax+(ex-ax)*MARKER/length,ay+(ey-ay)*MARKER/length],[ex,ey]]
}

function candidates(label){
  const {anchorX,anchorY,width,height}=label,list=[]
  if(label.keepOffset)list.push({place:'own',x:label.x,y:label.y,cost:-SAME_PLACE_BONUS*3})
  GAPS.forEach((gap,ring)=>SIDES.forEach(([sx,sy,cost],i)=>{
    const reach=sx&&sy?gap*.72:gap
    list.push({place:`${ring}:${i}`,cost:cost+GAP_COST[ring],
      x:Math.round(sx>0?anchorX+reach:sx<0?anchorX-reach-width:anchorX-width/2),
      y:Math.round(sy>0?anchorY+reach:sy<0?anchorY-reach-height:anchorY-height/2)})
  }))
  return list
}

/**
 * Each label takes the cheapest free place around its point: close to it, off the curves, not nearer
 * to another point, and with no leader crossing another. Higher priority labels choose first, so
 * geometric landmarks give way to the points of the wave construction. `previous` maps label ids to
 * their last place, which is kept unless another one is clearly better: labels do not jump while the
 * camera turns.
 */
export function separateLabels(labels,size,{curves=new Set(),previous=new Map()}={}){
  const ordered=labels.map((label,index)=>({label,index}))
    .sort((a,b)=>(b.label.priority??1)-(a.label.priority??1)||a.index-b.index)
    .map(({label})=>label)
  const top=58,bottom=size.height-42
  const place=(label,others)=>{
    // Low priority labels stay near their point; beyond that the marker stands alone.
    const reach=(label.priority??1)>0?GAPS.length:3
    let best=null
    for(const candidate of candidates(label)){
      if(candidate.place!=='own'&&Number(candidate.place[0])>=reach)continue
      const box={...label,x:candidate.x,y:candidate.y,place:candidate.place}
      if(candidate.place!=='own'&&(box.x<4||box.x+box.width>size.width-4||box.y<top||box.y+box.height>bottom))continue
      let cost=candidate.cost-(previous.get(label.id)===candidate.place?SAME_PLACE_BONUS:0)
      if(best&&cost>=best.cost)continue
      if(others.some(other=>overlap(box,other)))continue
      const own=boxDistance(box,label.anchorX,label.anchorY)
      if(labels.some(other=>other!==label&&boxDistance(box,other.anchorX,other.anchorY)<MARKER))continue
      const leader=leaderOf(box)
      for(const other of labels){
        if(other===label)continue
        if(boxDistance(box,other.anchorX,other.anchorY)<own)cost+=AMBIGUOUS
        if(leader){
          const [[x1,y1],[x2,y2]]=leader,dx=x2-x1,dy=y2-y1
          const t=clamp(((other.anchorX-x1)*dx+(other.anchorY-y1)*dy)/(dx*dx+dy*dy||1),1)
          if(Math.hypot(x1+t*dx-other.anchorX,y1+t*dy-other.anchorY)<MARKER)cost+=CROSSING
        }
      }
      for(const other of others){
        if(leader&&other.leader&&cross(leader,other.leader))cost+=CROSSING
        const corners=[[other.x,other.y],[other.x+other.width,other.y+other.height],
          [other.x+other.width,other.y],[other.x,other.y+other.height]]
        if(leader&&(cross(leader,corners.slice(0,2))||cross(leader,corners.slice(2))))cost+=CROSSING
      }
      const covered=cellsUnder(curves,box)
      // Any curve under a label costs more than keeping its last place, however short the label.
      if(covered)cost+=ON_CURVE+2*Math.min(16,covered)
      if(!best||cost<best.cost)best={...box,cost,leader}
    }
    return best
  }
  let placed=[]
  // The first labels choose without knowing the rest: a second round lets them move out of the way.
  for(let round=0;round<2;round++)for(const label of ordered){
    const others=placed.filter(other=>other.source!==label)
    const next=place(label,others)
    placed=next?[...others,{...next,source:label}]:others
  }
  return ordered.flatMap(label=>{
    const found=placed.find(item=>item.source===label)
    if(!found)return []
    const {x,y,place,leader}=found
    const far=leader&&Number(place[0])>=LEADER_RING
    return [{...label,x,y,place,leader:far?leader.flat().map(Math.round):null}]
  })
}
