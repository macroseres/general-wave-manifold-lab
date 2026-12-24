import {H,P,W,stateFromDisk,sx,sy} from './stateSpaceView.js'
import {drawnSamples,evenStreamlines,streamlineArrows} from './streamlines.js'

const stateAt=(x,y,view)=>view.radial?stateFromDisk(x,y,view.disk):
  [view.uMin+(x-P)/(W-2*P)*(view.uMax-view.uMin),view.vMin+(H-P-y)/(H-2*P)*(view.vMax-view.vMin)]

/** Unit direction, on the plot, of a planar field at a pixel; null outside the disk and at equilibria. */
function plotDirection(field,view){
  const span=view.radial?0:Math.max(view.uMax-view.uMin,view.vMax-view.vMin)
  return ([x,y])=>{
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

/** Parts of curves of states that are on the plot, in pixels. */
function plottedPaths(curves,view,inside){
  const paths=[]
  for(const curve of curves){
    let path=[]
    for(const [u,v] of [...curve,[NaN,NaN]]){
      const q=[sx({u,v},view),sy({u,v},view)]
      if(q.every(Number.isFinite)&&inside(q)){path.push(q);continue}
      if(path.length>1)paths.push(path)
      path=[]
    }
  }
  return paths
}

/**
 * Flow lines of a planar field, about `gap` pixels apart at any zoom, in the sense of the flow.
 * `drawn` are curves of states already on the plot, which the lines respect.
 */
export function flowLines(field,view,{gap=34,step=3,maxLength=2400,drawn=[]}={}){
  const [left,right,top,bottom]=view.radial?[0,W,0,H]:[P,W-P,P,H-P]
  const inside=([x,y])=>x>=left&&x<=right&&y>=top&&y<=bottom&&Boolean(stateAt(x,y,view))
  const places=[[W/2+.3*gap,H/2+.3*gap]]
  for(let y=top+gap/2;y<bottom;y+=gap)for(let x=left+gap/2;x<right;x+=gap)places.push([x,y])
  return evenStreamlines({direction:plotDirection(field,view),inside,
    advance:(q,d,s)=>[q[0]+s*d[0],q[1]+s*d[1]],side:(_,[x,y])=>[-y,x]},
  {gap,step,maxLength,places,drawn:plottedPaths(drawn,view,inside)})
}

/** SVG outlines, to fill, of the lines (thinner where they fade) and of their arrowheads. */
export function flowLinePaths(lines,{spacing=150,apart=30,size=4,step=3,width=1.1}={}){
  const f=value=>value.toFixed(2)
  const heads=streamlineArrows(lines,{spacing,apart,step}).map(({at:[x,y],along})=>{
    const [a,b]=along.map(value=>size*value)
    return `M${f(x+a)} ${f(y+b)}L${f(x-a-.8*b)} ${f(y-b+.8*a)}L${f(x-a+.8*b)} ${f(y-b-.8*a)}Z`
  })
  const curves=lines.map(line=>{
    const {points,weights}=line,last=points.length-1
    const sides=drawnSamples(line,14).map(i=>{
      const [x,y]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(last,i+1)],length=Math.hypot(b[0]-a[0],b[1]-a[1])||1
      const half=width/2*weights[i],across=[-(b[1]-a[1])/length*half,(b[0]-a[0])/length*half]
      return [[x+across[0],y+across[1]],[x-across[0],y-across[1]]]
    })
    return `M${[...sides.map(q=>q[0]),...sides.map(q=>q[1]).reverse()].map(([x,y])=>`${f(x)} ${f(y)}`).join('L')}Z`
  })
  return {curves:curves.join(''),heads:heads.join('')}
}
