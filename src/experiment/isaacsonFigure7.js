import {figure3a,figure3aReference} from './isaacsonFigure3a.js'
import {sectorState} from './isaacsonFigure3Sectors.js'
import {figure5Loci,sample} from './isaacsonCompositeFigures.js'
import {figure6Positions,figure6WaveCurves,figure6Window} from './isaacsonFigure6.js'
import {directShockDiagnostic} from '../math/solution/directShockDiagnostic.js'

export const figure7Source='https://www.math.ucdavis.edu/~temple/%21%21%21PubsForWeb/cv17.pdf#page=14'
export const figure7Window=figure6Window
export const figure7Cases={
  a:{left:[1,0],targets:[[.4,.65],[1,1],[-1,0]],label:'Eixo positivo'},
  b:{left:sectorState(figure6Positions.a),targets:[[.4,.65],[1,1]],label:'Setor 1'},
  c:{left:sectorState(50),targets:[[.4,.65],[1,1]],label:'Fronteira dos setores'},
  d:{left:sectorState(figure6Positions.b),targets:[[.4,.65],[1,1]],label:'Setor 2'},
  e:{left:[-1,0],targets:[[-2,1],[-.2,1]],label:'Eixo negativo'},
  f:{left:[0,0],targets:[[-2,1],[1,0]],label:'Origem'},
}

const p=figure3a.coefficients
const axial=u=>[u,0]

function fan(family,states,speed){
  return {type:'rarefaction',family,from:states[0],to:states.at(-1),states,speeds:states.map(speed)}
}

function axialShock(from,to){
  const {speed,relativeResidual}=directShockDiagnostic(from,to,p)
  return {type:'shock',family:'slow',from,to,speed,relativeResidual,
    arc:{status:'numerically-connected',points:sample(from[0],to[0],axial)}}
}

export function figure7AxialCandidate(id,right){
  const left=figure7Cases[id].left
  const [u,v]=right
  if(id==='a'){
    // Figure 7(a), §3.1: equivalent triple shocks collapse to this jump.
    if(v!==0||u<-3||u>-1/3)return null
    const segment=axialShock(left,right)
    return makeCandidate(left,right,null,[segment],'Choque triplo equivalente')
  }
  if(id!=='e'&&id!=='f')return null
  // The fast integral through U_R has its vertex at (-c,0).
  const radius=Math.hypot(u,v)
  const c=u>0?v/(radius+u)*v/2:(radius-u)/2
  const middle=axial(-c)
  const segments=[]
  if(middle[0]<left[0])segments.push(axialShock(left,middle))
  else if(middle[0]>left[0])segments.push(fan('slow',sample(left[0],middle[0],axial),([x])=>3*x))
  if(v!==0&&c>0){
    const states=sample(0,v,w=>[-c+w*w/(4*c),w])
    states[states.length-1]=right
    segments.push(fan('fast',states,([x,y])=>2*x+Math.hypot(x,y)))
  }else if(u>0){
    segments.push(fan('fast',sample(0,u,axial),([x])=>3*x))
  }
  return makeCandidate(left,right,segments.length>1?middle:null,segments)
}

function makeCandidate(left,right,middle,segments,label){
  return {
    kind:'composite-chain',status:'sampled-candidate',pattern:segments.map(s=>s.type==='shock'?'S':'R').join('')||'Constante',
    left,right,middle,segments,entropyCertified:false,
    evidence:{geometry:'analytic-axial-construction',lax:'not-evaluated',fan:'analytic-characteristic-curve',liu:'not-evaluated'},
    provenance:{figure7:true,label},
  }
}

export function figure7Guides(id){
  const window=figure7Window
  if(id==='a'||id==='e'||id==='f'){
    const {axis,circle}=figure3aReference(window.uMin,window.uMax,figure7Cases[id].left[0])
    const guides=[{id:'axis',label:'Eixo da Hugoniot',points:axis}]
    if(circle.length)guides.push({id:'circle',label:'Círculo da Hugoniot',points:circle})
    if(id==='a')guides.push({id:'triple',label:'Choques triplos equivalentes',points:[{u:-3,v:0},{u:-1/3,v:0}]})
    return guides
  }
  const data=figure6WaveCurves(({b:'a',c:'c',d:'b'})[id])
  const guides=data.segments.filter(segment=>segment.family==='slow').map(segment=>({
    id:segment.id,label:'Curva de onda lenta de referência',points:segment.points.map(([u,v])=>({u,v})),
  }))
  const {fast,triple}=figure5Loci()
  return [...guides,
    {id:'sonic',label:'Fronteira sônica da família 2',points:fast.map(([u,v])=>({u,v}))},
    {id:'triple',label:'Curva de choque triplo de referência',points:triple.map(([u,v])=>({u,v}))},
  ]
}
