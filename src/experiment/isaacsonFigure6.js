import {figure3a} from './isaacsonFigure3a.js'
import {sectorShockArcs,sectorState,sectorSpectralData} from './isaacsonFigure3Sectors.js'
import {fastSonicPoint,hugoniotPoint,parabola,sample} from './isaacsonCompositeFigures.js'
import {quadraticSonicPartners} from '../math/solution/sonicPartners.js'
import {riemannHugoniotCurve} from '../geometry/state/riemannHugoniot.js'
import {stateCharacteristicDirection} from '../math/rarefaction/stateIntegralCurves.js'
import {directShockDiagnostic} from '../math/solution/directShockDiagnostic.js'
import {W,H,P} from '../geometry/state/stateSpaceView.js'

const p=figure3a.coefficients
export const figure6Source='https://www.math.ucdavis.edu/~temple/%21%21%21PubsForWeb/cv17.pdf#page=13'
export const figure6Positions={a:34,b:89,c:50}
const halfHeight=2.8,halfWidth=halfHeight*(W-2*P)/(H-2*P)
export const figure6Window={uMin:.2-halfWidth,uMax:.2+halfWidth,vMin:-halfHeight,vMax:halfHeight}

function fastRarefaction(start,endV){
  const c=(Math.hypot(...start)-start[0])/2
  return sample(start[1],endV,v=>[-c+v*v/(4*c),v])
}

export function figure6WaveCurves(figure){
  const left=sectorState(figure6Positions[figure])
  const secondSector=figure!=='a'
  const diagnostic=sectorSpectralData(left)
  const classified=sectorShockArcs(riemannHugoniotCurve(left,p,'forward'),left,p)
  const segments=[]
  const add=(family,kind,points,role)=>segments.push({family,kind,points,role,id:`${family}-${kind}-${segments.length}`})
  const compositeBase=secondSector?sectorState(50):left
  const slowComposite=sample(0,compositeBase[1],v=>v===0?[1,0]:
    quadraticSonicPartners(parabola(v),p,'slow','left',{minimumJump:1e-9})[0]?.point).filter(Boolean)
  const shocks=(type,family,anchors)=>classified.filter(arc=>arc.key===type).forEach(({points})=>{
    const arc=points.map(({u,v})=>[u,v])
    for(const index of [0,arc.length-1]){
      const p=arc[index]
      const anchor=anchors.find(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.02)
      if(anchor)arc[index]=anchor
    }
    add(family,'shock',arc)
  })

  shocks('one-shock','slow',secondSector?[left]:[left,slowComposite.at(-1)])
  add('slow','rarefaction',sample(left[1],0,parabola))
  add('slow','composite',slowComposite,'slow-endpoints')
  add('fast','rarefaction',fastRarefaction(left,left[1]-1.1))

  const fastJunction=secondSector?fastSonicPoint(left):null
  const fastSonicSpeed=fastJunction?directShockDiagnostic(left,fastJunction,p).speed:null
  if(fastJunction){
    const direction=stateCharacteristicDirection(left,p,'fast').direction
    const sonicZ=(fastJunction[0]-left[0])/(fastJunction[1]-left[1])
    const points=sample(direction[0]/direction[1],sonicZ,z=>hugoniotPoint(left,z))
    points[0]=left
    points[points.length-1]=fastJunction
    add('fast','shock',points)
    add('fast','composite',fastRarefaction(fastJunction,fastJunction[1]+1.15),'fast-endpoints')
  }else{
    shocks('two-shock','fast',[left])
  }
  return {figure,left,segments,fastJunction,fastSonicSpeed,eigenvalue:diagnostic.eigenvalue,
    slowCompositeStart:compositeBase}
}
