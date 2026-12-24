import {H,P,W,stateFromDisk,sx,sy} from './stateSpaceView.js'

const stateAt=(x,y,view)=>view.radial?stateFromDisk(x,y,view.disk):
  [view.uMin+(x-P)/(W-2*P)*(view.uMax-view.uMin),view.vMin+(H-P-y)/(H-2*P)*(view.vMax-view.vMin)]

/**
 * Directions of a planar field on a regular grid of the plot, as one SVG path of arrows
 * of equal length: the plot shows where the flow goes, not how fast.
 */
export function fieldArrows(field,view,{step=38,length=15,head=4}={}){
  const [left,right,top,bottom]=view.radial?[0,W,0,H]:[P,W-P,P,H-P]
  const commands=[]
  for(let y=top+step/2;y<bottom;y+=step)for(let x=left+step/2;x<right;x+=step){
    const U=stateAt(x,y,view)
    if(!U)continue
    const G=field(U),size=Math.hypot(G[0],G[1])
    if(!(size>0)||!Number.isFinite(size))continue
    // The image of a short step along the field gives its direction on the plot.
    const h=view.radial?1e-4*Math.hypot(1,U[0],U[1]):1e-4*Math.max(view.uMax-view.uMin,view.vMax-view.vMin)
    const q={u:U[0]+h*G[0]/size,v:U[1]+h*G[1]/size},base={u:U[0],v:U[1]}
    let dx=sx(q,view)-sx(base,view),dy=sy(q,view)-sy(base,view)
    const pixels=Math.hypot(dx,dy)
    if(!(pixels>0))continue
    dx/=pixels;dy/=pixels
    const tip=[x+dx*length/2,y+dy*length/2]
    const wing=sign=>`${(tip[0]-head*(dx+sign*.6*dy)).toFixed(1)} ${(tip[1]-head*(dy-sign*.6*dx)).toFixed(1)}`
    commands.push(`M${(x-dx*length/2).toFixed(1)} ${(y-dy*length/2).toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}M${wing(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}L${wing(-1)}`)
  }
  return commands.join('')
}
