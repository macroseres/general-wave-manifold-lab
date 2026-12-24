import {statePointToUnit} from './stateSpace.js'

// Viewport retangular: escalas visuais independentes nos eixos u e v.
// As coordenadas de estado e as equações não são alteradas.
export const shockStopLabel=reason=>({
  'radius-limit':'Limite numérico de raio',
  'max-steps':'Limite numérico de passos',
  'sample-limit':'Fim da amostragem disponível',
  'lax-endpoint-boundary':'Lax estrito deixou de ser verificado; fronteira não refinada',
  'hyperbolicity-unverified':'Hiperbolicidade estrita deixou de ser verificada',
  'rh-unverified':'Rankine–Hugoniot deixou de ser verificado',
  'singular-gradient':'Gradiente singular na continuação numérica',
  'corrector-failed':'Falha do corretor numérico',
  'loop-detected':'Retorno numérico a um trecho já visitado',
  sonic:'Ponto sônico: σ atinge o extremo (σ = λ)',
  pole:'Polo do locus de Hugoniot',
  window:'Saída da janela de traçado',
  'hugoniot-gap':'Locus de Hugoniot sem ponto finito',
  'max-points':'Limite numérico de pontos',
}[reason]??`Continuação interrompida: ${reason}`)
export const W=1040,H=680,P=64
export const DISK_RADIUS=(H-2*P)/2
/**
 * View of the compactified disk. (u, v) goes to (u/su, v/sv)/sqrt(1 + (u/su)² +
 * (v/sv)²): su and sv are the scales of the compactification on each axis
 * (the rim stays infinity). The picture is then magnified k times about the
 * disk point (cx, cy).
 */
// The window of the state plane before any zoom or pan.
export const DEFAULT_STATE_WINDOW=Object.freeze({uMin:-1,uMax:1,vMin:-2,vMax:2})
export const DEFAULT_DISK_VIEW=Object.freeze({k:1,cx:0,cy:0,su:1,sv:1})
const MAX_DISK_ZOOM=256
/** A disk view kept valid: k in [1, 256], the magnified window inside the disk. */
export function clampDiskView(view){
  const k=Math.min(MAX_DISK_ZOOM,Math.max(1,Number(view?.k)||1))
  const reach=Math.max(0,1-1/k)
  const scale=value=>Math.min(1e12,Math.max(1e-12,Number(value)||1))
  const centre=value=>Math.max(-reach,Math.min(reach,Number(value)||0))
  return {k,cx:centre(view?.cx),cy:centre(view?.cy),su:scale(view?.su),sv:scale(view?.sv)}
}
function radialState({u,v,atInfinity=false},disk=DEFAULT_DISK_VIEW){
  const a=u/disk.su,b=v/disk.sv
  const norm=atInfinity?Math.hypot(a,b):Math.hypot(1,a,b)
  return [a/norm,b/norm]
}
/** Disk point (unit disk) to plot pixels, and back. */
export const diskToPixel=([a,b],disk=DEFAULT_DISK_VIEW)=>[W/2+DISK_RADIUS*disk.k*(a-disk.cx),H/2-DISK_RADIUS*disk.k*(b-disk.cy)]
export const pixelToDisk=(x,y,disk=DEFAULT_DISK_VIEW)=>[(x-W/2)/(DISK_RADIUS*disk.k)+disk.cx,(H/2-y)/(DISK_RADIUS*disk.k)+disk.cy]
export function stateFromDisk(x,y,disk=DEFAULT_DISK_VIEW){
  const [a,b]=pixelToDisk(x,y,disk)
  const r2=a*a+b*b
  if(r2>=1)return null
  const scale=1/Math.sqrt(1-r2)
  return [a*scale*disk.su,b*scale*disk.sv]
}
export const sx=(q,g)=>g.radial?diskToPixel(radialState(q,g.disk??DEFAULT_DISK_VIEW),g.disk??DEFAULT_DISK_VIEW)[0]:P+statePointToUnit(q,g).x*(W-2*P)
export const sy=(q,g)=>g.radial?diskToPixel(radialState(q,g.disk??DEFAULT_DISK_VIEW),g.disk??DEFAULT_DISK_VIEW)[1]:H-P-statePointToUnit(q,g).y*(H-2*P)
/** Disk view that magnifies k times about the plot pixel (x, y), which stays put. */
export function zoomDiskView(disk,factor,[x,y]=[W/2,H/2]){
  const [a,b]=pixelToDisk(x,y,disk),k=Math.min(MAX_DISK_ZOOM,Math.max(1,disk.k*factor))
  return clampDiskView({...disk,k,cx:a-(x-W/2)/(DISK_RADIUS*k),cy:b-(H/2-y)/(DISK_RADIUS*k)})
}
/**
 * Compactification scale for which the points (u, v) lie within radius .75 of
 * the disk (most of them: a robust extent), the same on both axes.
 */
export function fittedDiskScale(points){
  const reach=points.map(([u,v])=>Math.max(Math.abs(u),Math.abs(v))).filter(Number.isFinite).sort((p,q)=>p-q)
  if(!reach.length)return 1
  const extent=reach[Math.min(reach.length-1,Math.floor(.95*(reach.length-1)))]
  return extent>0?extent/(.75/Math.sqrt(1-.75**2)):1
}
/**
 * Grid of the disk: round values u = k·step and v = k·step, as point lists
 * ready for pathData. The step follows the magnified scale (scale / k); lines
 * are kept while their images on the axes stay at least 3 % of the visible
 * radius apart, so they thin out towards the rim. Zero is left to the axes.
 */
export function diskGrid(disk=DEFAULT_DISK_VIEW){
  const scale=Math.max(disk.su,disk.sv),k=disk.k||1,span=scale/k
  const base=10**Math.floor(Math.log10(span))
  const step=[1,2,2.5,5,10].map(n=>n*base).find(n=>n>=span*.75)??10*base
  const reach=Math.min(.999,Math.hypot(disk.cx,disk.cy)+1.5/k)
  const limit=scale*reach/Math.sqrt(1-reach*reach)
  const radius=value=>Math.abs(value)/Math.hypot(scale,value)
  const values=[]
  for(const sign of [1,-1]){
    let last=-1
    for(let j=1;j<=400&&j*step<=limit;j++){
      const value=Number((sign*j*step).toPrecision(12)),r=radius(value)
      if(r-last>=.03/k){values.push(value);last=r}
    }
  }
  const along=t=>Array.from({length:161},(_,i)=>scale*Math.sinh((i-80)/8)).map(t)
  return {step,values,
    lines:[...values.map(u=>({axis:'u',value:u,points:along(v=>({u,v}))})),...values.map(v=>({axis:'v',value:v,points:along(u=>({u,v}))}))]}
}
export function pathData(points,g,precision=2){
  const pixel=q=>[sx(q,g),sy(q,g)]
  const command=(name,[x,y])=>`${name} ${x.toFixed(precision)} ${y.toFixed(precision)}`
  if(!g.radial){
    // Samples closer than half a pixel to the last one drawn add nothing to
    // the picture: zoomed out, a curve can have thousands of them.
    const commands=[]
    let last=null
    points.forEach((q,i)=>{
      const p=pixel(q)
      if(last&&i<points.length-1&&Math.abs(p[0]-last[0])<.5&&Math.abs(p[1]-last[1])<.5)return
      commands.push(command(last?'L':'M',p))
      last=p
    })
    return commands.join(' ')
  }
  if(!points.length)return ''
  const commands=[command('M',pixel(points[0]))]
  // Two samples on either side of a pole are joined through infinity, not by
  // a chord: near the rim with a midpoint much further in, or a point at
  // infinity in another direction, or far out on opposite sides. The path
  // is broken there.
  const unit=q=>radialState(q,g.disk??DEFAULT_DISK_VIEW)
  function crossesInfinity(a,b){
    const da=unit(a),db=unit(b),ra=Math.hypot(...da),rb=Math.hypot(...db)
    if(!(ra>.8&&rb>.8))return false
    const cosine=(da[0]*db[0]+da[1]*db[1])/(ra*rb)
    if(a.atInfinity||b.atInfinity)return cosine<Math.cos(Math.PI/6)
    // Far out in opposite directions: the samples straddle the pole.
    if(cosine<0)return true
    const rm=Math.hypot(...unit({u:(a.u+b.u)/2,v:(a.v+b.v)/2}))
    return rm<Math.min(ra,rb)-.15
  }
  function append(a,b,pa,pb,depth){
    if(depth===8&&crossesInfinity(a,b)){commands.push(command('M',pb));return}
    if(depth&& !a.atInfinity&&!b.atInfinity){
      const mid={u:(a.u+b.u)/2,v:(a.v+b.v)/2},pm=pixel(mid)
      const dx=pb[0]-pa[0],dy=pb[1]-pa[1],length=Math.hypot(dx,dy)
      if(length>1&&Math.abs(dx*(pm[1]-pa[1])-dy*(pm[0]-pa[0]))/length>.65){
        append(a,mid,pa,pm,depth-1)
        append(mid,b,pm,pb,depth-1)
        return
      }
    }
    commands.push(command('L',pb))
  }
  // From a finite point to a point at infinity: the ray in that direction,
  // which the disk bends into the arc of a half-ellipse, not a chord.
  function ray(from,direction,toward){
    const length=Math.hypot(direction.u,direction.v)
    if(!(length>0))return [toward]
    const reach=Math.hypot(from.u,from.v)+Math.hypot(disk.su,disk.sv)
    const out=[]
    for(let k=-6;k<=40;k++){
      const t=reach*2**k,q={u:from.u+t*direction.u/length,v:from.v+t*direction.v/length}
      out.push(q)
      if(Math.hypot(...unit(q))>.9995)break
    }
    return [...out,toward]
  }
  const disk=g.disk??DEFAULT_DISK_VIEW
  const link=(a,b)=>append(a,b,pixel(a),pixel(b),8)
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    if(a.atInfinity!==b.atInfinity&&!crossesInfinity(a,b)){
      const finite=a.atInfinity?b:a,infinite=a.atInfinity?a:b
      const steps=ray(finite,infinite,infinite)
      const chain=a.atInfinity?[a,...steps.slice(0,-1).reverse(),b]:[a,...steps]
      for(let k=1;k<chain.length;k++)link(chain[k-1],chain[k])
      continue
    }
    link(a,b)
  }
  return commands.join(' ')
}
// Graduação independente dos eixos: números legíveis mesmo após zoom/pan.
export const axisTicks=(min,max,target=8)=>{
  const span=max-min
  if(!Number.isFinite(span)||span<=0)return []
  const rough=span/target,base=10**Math.floor(Math.log10(rough))
  const step=[1,2,2.5,5,10].map(n=>n*base).find(n=>n>=rough)??10*base
  const start=Math.ceil((min-1e-10*span)/step)*step
  const count=Math.min(100,Math.ceil((max-start)/step)+1)
  return Array.from({length:count},(_,i)=>Number((start+i*step).toPrecision(12))).filter(v=>v>=min-1e-10*span&&v<=max+1e-10*span)
}
export const axisLabel=value=>Math.abs(value)<1e-10?'0':Number(value.toPrecision(5)).toString()
export const finiteNumber=value=>Number.isFinite(Number(value))?Number(value):null
export const validWindow=w=>w&&[w.uMin,w.uMax,w.vMin,w.vMax].every(Number.isFinite)&&w.uMin<w.uMax&&w.vMin<w.vMax
const robustExtent=values=>{
  const a=values.filter(Number.isFinite).sort((x,y)=>x-y)
  if(!a.length)return null
  const pick=q=>a[Math.min(a.length-1,Math.max(0,Math.floor(q*(a.length-1))))]
  return a.length<20?[a[0],a[a.length-1]]:[pick(.05),pick(.95)]
}
const isState=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
/** Whether the states [u, v] are all inside the plot, at least `margin` pixels from its edge. */
export const pointsInView=(points,g,margin=12)=>points.filter(isState).every(([u,v])=>{
  const x=sx({u,v},g),y=sy({u,v},g)
  return x>=P+margin&&x<=W-P-margin&&y>=P+margin&&y<=H-P-margin
})
/** Window that shows every state of a chain, with room around it for the labels. */
export const chainWindow=points=>fittedWindow({curves:[{points:points.filter(isState).map(([u,v])=>({u,v}))}]},null,points)
export const fittedWindow=(g,fixedState=null,requiredStates=[])=>{
  // The viewport follows the rarefaction geometry, not the currently inspected point P in the wave manifold.
  // This keeps state selection independent from 3D inspection, even when P is near projective infinity.
  const curvePts=g.curves.flatMap(c=>c.points??[])
  const pts=curvePts.length?curvePts:g.projection?[g.projection.minus,g.projection.plus,g.projection.mean]:g.anchorPoints
  let ue=robustExtent(pts.map(q=>q.u)),ve=robustExtent(pts.map(q=>q.v))
  if(!ue||!ve)return {uMin:g.uMin,uMax:g.uMax,vMin:g.vMin,vMax:g.vMax}
  // Keep the scientific geometry central, but always include the selected state U*.
  if(fixedState?.every(Number.isFinite)){ue=[Math.min(ue[0],fixedState[0]),Math.max(ue[1],fixedState[0])];ve=[Math.min(ve[0],fixedState[1]),Math.max(ve[1],fixedState[1])]}
  // Candidate states and arcs must never be trimmed by the geometry quantiles.
  for(const U of requiredStates)if(Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)){
    ue=[Math.min(ue[0],U[0]),Math.max(ue[1],U[0])]
    ve=[Math.min(ve[0],U[1]),Math.max(ve[1],U[1])]
  }
  const uSpan=Math.max(.12,ue[1]-ue[0]),vSpan=Math.max(.12,ve[1]-ve[0]),span=Math.max(uSpan,vSpan)
  const pad=.12, uMid=(ue[0]+ue[1])/2, vMid=(ve[0]+ve[1])/2,half=span*(.5+pad)
  const uHalf=half+0.08*span
  return {uMin:uMid-uHalf,uMax:uMid+uHalf,vMin:vMid-half,vMax:vMid+half}
}
