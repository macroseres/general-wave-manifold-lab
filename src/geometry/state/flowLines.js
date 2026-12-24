import {H,P,W,stateFromDisk,sx,sy} from './stateSpaceView.js'

const stateAt=(x,y,view)=>view.radial?stateFromDisk(x,y,view.disk):
  [view.uMin+(x-P)/(W-2*P)*(view.uMax-view.uMin),view.vMin+(H-P-y)/(H-2*P)*(view.vMax-view.vMin)]

/** Unit direction, on the plot, of a planar field at a pixel; null outside the disk and at equilibria. */
function plotDirection(field,view){
  const span=view.radial?0:Math.max(view.uMax-view.uMin,view.vMax-view.vMin)
  return (x,y)=>{
    const U=stateAt(x,y,view)
    if(!U)return null
    const G=field(U),size=Math.hypot(G[0],G[1])
    if(!(size>0)||!Number.isFinite(size))return null
    // The image of a short step along the field gives its direction on the plot.
    const h=1e-4*(view.radial?Math.hypot(1,U[0],U[1]):span)
    const q={u:U[0]+h*G[0]/size,v:U[1]+h*G[1]/size},base={u:U[0],v:U[1]}
    const dx=sx(q,view)-sx(base,view),dy=sy(q,view)-sy(base,view),pixels=Math.hypot(dx,dy)
    return pixels>0?[dx/pixels,dy/pixels]:null
  }
}

/**
 * Flow lines of a planar field, about `gap` pixels apart at any zoom, in the sense of the
 * flow (evenly spaced streamlines, Jobard and Lefer). A line ends where it leaves the plot
 * or comes closer than half the gap to another line or to itself.
 */
export function flowLines(field,view,{gap=34,step=4,maxLength=1600}={}){
  const [left,right,top,bottom]=view.radial?[0,W,0,H]:[P,W-P,P,H-P]
  const direction=plotDirection(field,view),near=gap/2,cells=new Map()
  const cell=(x,y)=>Math.floor(x/gap)*4096+Math.floor(y/gap)
  const free=([x,y],distance)=>{
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      for(const q of cells.get(cell(x+i*gap,y+j*gap))??[])if(Math.hypot(q[0]-x,q[1]-y)<distance)return false
    return true
  }
  const inside=([x,y])=>x>=left&&x<=right&&y>=top&&y<=bottom&&Boolean(stateAt(x,y,view))
  const half=(seed,sense)=>{
    const points=[],apart=Math.ceil(3*near/step)
    let q=seed
    while(points.length*step<maxLength/2){
      const a=direction(q[0],q[1])
      if(!a)break
      const b=direction(q[0]+sense*step/2*a[0],q[1]+sense*step/2*a[1])
      // Opposite directions within half a step: an equilibrium has been reached.
      if(!b||a[0]*b[0]+a[1]*b[1]<0)break
      const next=[q[0]+sense*step*b[0],q[1]+sense*step*b[1]]
      if(!inside(next)||!free(next,near))break
      let returns=false
      for(let i=0;i<points.length-apart&&!returns;i+=2)returns=Math.hypot(points[i][0]-next[0],points[i][1]-next[1])<near
      if(returns)break
      points.push(next);q=next
    }
    return points
  }
  const lines=[],seeds=[]
  const grow=seed=>{
    if(!inside(seed)||!direction(...seed)||!free(seed,.95*gap))return
    const line=[...half(seed,-1).reverse(),seed,...half(seed,1)]
    if(line.length*step<gap)return
    for(const q of line){const key=cell(...q);if(cells.has(key))cells.get(key).push(q);else cells.set(key,[q])}
    lines.push(line)
    for(let i=2;i<line.length-1;i+=4){
      const dx=line[i+1][0]-line[i-1][0],dy=line[i+1][1]-line[i-1][1],d=Math.hypot(dx,dy)||1
      for(const side of [1,-1])seeds.push([line[i][0]-side*gap*dy/d,line[i][1]+side*gap*dx/d])
    }
  }
  const drain=()=>{for(let k=0;k<seeds.length;k++)grow(seeds[k]);seeds.length=0}
  grow([W/2+.3*gap,H/2+.3*gap]);drain()
  for(let y=top+gap/2;y<bottom;y+=gap)for(let x=left+gap/2;x<right;x+=gap){grow([x,y]);if(seeds.length)drain()}
  return lines
}

/** SVG paths of the lines and of their arrowheads, one about every `spacing` pixels. */
export function flowLinePaths(lines,{spacing=130,size=4,step=4}={}){
  const f=value=>value.toFixed(1),heads=[]
  for(const line of lines){
    const count=Math.max(1,Math.round(line.length*step/spacing))
    for(let k=0;k<count;k++){
      const i=Math.min(line.length-2,Math.max(1,Math.round((k+.5)/count*line.length)))
      const [x,y]=line[i],dx=line[i+1][0]-line[i-1][0],dy=line[i+1][1]-line[i-1][1],d=Math.hypot(dx,dy)
      if(!(d>0))continue
      const [a,b]=[size*dx/d,size*dy/d]
      heads.push(`M${f(x+a)} ${f(y+b)}L${f(x-a-.8*b)} ${f(y-b+.8*a)}L${f(x-a+.8*b)} ${f(y-b-.8*a)}Z`)
    }
  }
  // Every second sample keeps the drawing light; the last one closes the line.
  const curves=lines.map(line=>line.filter((_,i)=>i%2===0||i===line.length-1).map(([x,y],i)=>`${i?'L':'M'}${f(x)} ${f(y)}`).join(''))
  return {curves:curves.join(''),heads:heads.join('')}
}
