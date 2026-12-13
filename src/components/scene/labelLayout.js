/** Screen layout of the 3D point labels: size estimate, merging of coincident points and placement. */

const WRAPPERS=new Set(['mathrm','mathcal','mathbf','boldsymbol','operatorname','text','mathit'])
const SPACES=new Set([',',';',':','!',' ','quad','qquad'])
const MAIN_GLYPH=8.2,SCRIPT_GLYPH=5.8,PADDING=6,MERGE_RADIUS=12,SEPARATOR=10

/** Width and height of a TeX label at 13 px, estimated without measuring the DOM. */
export function estimateLabelSize(tex=''){
  let main=0,script=0,i=0,pendingScript=false,hasSub=false,hasSup=false
  const depth=[]
  const count=()=>{
    if(pendingScript||depth.some(Boolean))script++
    else main++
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
  return {
    width:Math.ceil(main*MAIN_GLYPH+script*SCRIPT_GLYPH+PADDING),
    height:hasSub&&hasSup?28:24,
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
      callout:true,
    }
  })
}

const clamp=(value,max)=>Math.max(0,Math.min(value,max))

/**
 * Greedy placement around each anchor. Higher priority labels are placed first, so geometric
 * landmarks give way to the points of the wave construction when space runs out.
 */
export function separateLabels(labels,size){
  const ordered=labels.map((label,index)=>({label,index}))
    .sort((a,b)=>(b.label.priority??1)-(a.label.priority??1)||a.index-b.index)
    .map(({label})=>label)
  const placed=[]
  for(const projected of ordered){
    const {width,height}=projected
    const nearby=labels.some(other=>other!==projected&&
      Math.hypot(other.anchorX-projected.anchorX,other.anchorY-projected.anchorY)<Math.max(width,58))
    const label=nearby||projected.keepOffset?projected:{...projected,x:projected.anchorX+10,y:projected.anchorY-20}
    const fits=(x,y)=>placed.every(other=>
      other.x>=x+width||other.x+other.width<=x||other.y>=y+height||other.y+other.height<=y)&&
      labels.every(other=>other===projected||other.anchorX<x-7||other.anchorX>x+width+7||
        other.anchorY<y-7||other.anchorY>y+height+7)
    // Low priority labels may only move a little; beyond that the marker stands alone.
    const rings=(projected.priority??1)>0?6:2
    let position
    for(let ring=0;ring<=rings&&!position;ring++){
      const steps=ring===0?1:8
      for(let step=0;step<steps;step++){
        const angle=step*Math.PI/4
        const x=clamp(label.x+Math.round(Math.cos(angle)*ring*30),size.width-width)
        const y=58+clamp(label.y+Math.round(Math.sin(angle)*ring*30)-58,Math.max(0,size.height-height-100))
        if(fits(x,y)){position={x,y};break}
      }
    }
    if(position)placed.push({...label,...position,
      callout:(label.keepOffset&&label.callout)||
        (nearby&&label.callout)||label.parts?.length>1||Math.hypot(position.x-label.x,position.y-label.y)>8})
  }
  return placed
}
