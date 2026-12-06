import {figure3a} from './isaacsonFigure3a.js'
import {sectorState} from './isaacsonFigure3Sectors.js'
import {stateCharacteristicDirection} from '../math/rarefaction/stateIntegralCurves.js'
import {directShockDiagnostic} from '../math/solution/directShockDiagnostic.js'
import {sonicShockAdmissibility} from '../math/solution/sonicShockAdmissibility.js'
import {quadraticSonicPartners} from '../math/solution/sonicPartners.js'
import {W,H,P} from '../geometry/state/stateSpaceView.js'

const p=figure3a.coefficients
export const parabola=v=>[1-v*v/4,v]
export const sample=(a,b,fn,count=81)=>Array.from({length:count},(_,i)=>fn(a+(b-a)*i/(count-1)))
const lambda=(state,family)=>stateCharacteristicDirection(state,p,family).lambda

// Solve the transverse RH equation for V=U+Y(z,1) in this specific flux.
export function hugoniotPoint([u,v],z){
  const Y=2*((z*z-1)*v-2*u*z)/(1+z*z)
  return [u+Y*z,v+Y]
}

export function fastSonicPoint(left){
  const error=z=>{
    const right=hugoniotPoint(left,z)
    return directShockDiagnostic(left,right,p).speed-lambda(right,'fast')
  }
  // Select the positive-v branch using the sonic equation and weak Lax.
  let previous=-.8,previousError=error(previous)
  for(let i=1;i<=70;i++){
    const z=-.8+i/100,value=error(z)
    if(previousError>0&&value<=0){
      let lo=previous,hi=z
      for(let j=0;j<52;j++){
        const mid=(lo+hi)/2
        if(error(mid)>0)lo=mid
        else hi=mid
      }
      const right=hugoniotPoint(left,(lo+hi)/2)
      if(right[1]>0&&sonicShockAdmissibility(left,right,p,'fast','plus').passes)return right
    }
    previous=z
    previousError=value
  }
  return null
}

function composite(family){
  const slow=family==='slow'
  const left=sectorState(slow?34:89)
  const junction=slow?sectorState(8):fastSonicPoint(left)
  if(!junction)return null
  const slowPartner=slow?quadraticSonicPartners(junction,p,'slow','left')[0]:null
  const center=slow?null:(Math.hypot(...junction)-junction[0])/2
  const fanStates=slow?sample(left[1],junction[1],parabola):
    sample(junction[1],junction[1]+.36,v=>[-center+v*v/(4*center),v])
  const right=slow?slowPartner?.point:fanStates.at(-1)
  if(!right)return null
  const from=slow?junction:left,to=slow?right:junction
  const shock=directShockDiagnostic(from,to,p)
  const [du,dv]=to.map((value,i)=>value-from[i])
  const direction=stateCharacteristicDirection(from,p,family).direction
  const shockArc=sample(direction[0]/direction[1],du/dv,z=>hugoniotPoint(from,z))
  shockArc[0]=from
  shockArc[shockArc.length-1]=to
  const fanSpeeds=fanStates.map(state=>lambda(state,family))
  const edgeSpeed=slow?fanSpeeds.at(-1):fanSpeeds[0]
  if(!shock.rankineHugoniot||Math.abs(shock.speed-edgeSpeed)>1e-9||
    fanSpeeds.some((speed,i)=>i>0&&speed<=fanSpeeds[i-1]))return null
  // Use the common speed after independently checking both values.
  const jump={type:'shock',family,from,to,speed:edgeSpeed}
  const fan={type:'rarefaction',family,from:fanStates[0],to:fanStates.at(-1),states:fanStates,speeds:fanSpeeds}
  return {
    family,left,right,junction,shock,shockArc,fanStates,edgeSpeed,
    candidate:{kind:'composite-chain',status:'sampled-candidate',left,right,middle:junction,entropyCertified:false,
      segments:slow?[fan,jump]:[jump,fan]},
  }
}

export const figure5ExtentV=-3.5

export function figure5Loci(){
  const boundary=sectorState(50)
  const slowPairs=sample(0,boundary[1],v=>{
    const left=parabola(v)
    if(v===0)return {left,right:left,triple:[-1/3,0]}
    const right=quadraticSonicPartners(left,p,'slow','left',{minimumJump:1e-9})[0]?.point
    if(!right)return null
    const s=lambda(left,'slow')
    // The stationary RH equation at speed s has a double root at the sonic state.
    // Use the sum of the four roots for the third state B of the triple shock.
    const u=8*s/3-2*left[0]-right[0]
    return {left,right,triple:[u,(left[0]-s)*left[1]/(u-s)]}
  }).filter(Boolean)
  return {
    integral:sample(0,figure5ExtentV,parabola),
    slow:slowPairs.map(q=>q.right),
    triple:slowPairs.map(q=>q.triple),
    fast:sample(boundary[1],figure5ExtentV,v=>fastSonicPoint(parabola(v))).filter(Boolean),
  }
}

export const isaacsonCompositeFigures={
  slow:composite('slow'),
  fast:composite('fast'),
}

const halfHeight=1.95,halfWidth=halfHeight*(W-2*P)/(H-2*P)
export const figure5Window={uMin:-halfWidth+.2,uMax:halfWidth+.2,vMin:-halfHeight,vMax:halfHeight}
export const isaacsonCompositeSource='https://www.math.ucdavis.edu/~temple/%21%21%21PubsForWeb/cv17.pdf#page=11'
