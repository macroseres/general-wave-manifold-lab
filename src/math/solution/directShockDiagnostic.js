import {flux,jacobian} from '../flux/quadraticFlux.js'
import {classifyShockConfiguration} from '../state/shockConfiguration.js'

/** Scale of a Rankine–Hugoniot residual |F(U₊)−F(U₋)−s(U₊−U₋)|.
 * The old floor "1+" made the test depend on the units of the flux: a flux
 * scaled by 1e-9 passed any jump. The floor is now the size of the flux and
 * of the transport s·U at the two states, the scale at which the refined
 * middle states of the constructors converge, so scaling the flux leaves
 * every verdict unchanged.
 */
export function rhResidualScale(left,right,fluxLeft,fluxRight,speed){
  const jump=Math.hypot(right[0]-left[0],right[1]-left[1])
  const fluxJump=Math.hypot(fluxRight[0]-fluxLeft[0],fluxRight[1]-fluxLeft[1])
  const size=Math.hypot(...fluxLeft)+Math.hypot(...fluxRight)+Math.abs(speed)*(Math.hypot(...left)+Math.hypot(...right))
  const scale=fluxJump+Math.abs(speed)*jump+size
  return scale>0?scale:Number.MIN_VALUE
}

/** Diagnostic for a single direct discontinuity U_L -> U_R.
 * This is NOT a general Riemann solver and does not certify entropy admissibility.
 */
export function directShockDiagnostic(left,right,p,{relativeTolerance=1e-8,jumpTolerance=1e-2}={}){
  if(![left,right].every(U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)))return {kind:'missing-states'}
  const jump=right.map((v,i)=>v-left[i])
  const magnitude=Math.hypot(...jump)
  if(magnitude<=1e-12)return {kind:'coincident',jump,magnitude}
  const fL=flux(left,p),fR=flux(right,p)
  const fluxJump=fR.map((v,i)=>v-fL[i])
  const speed=(jump[0]*fluxJump[0]+jump[1]*fluxJump[1])/(magnitude*magnitude)
  const residual=fluxJump.map((v,i)=>v-speed*jump[i])
  const residualNorm=Math.hypot(...residual)
  const relativeResidual=residualNorm/rhResidualScale(left,right,fL,fR,speed)
  // The scale above does not shrink with the jump, so on its own it accepts a
  // tiny jump in any direction. The residual must also be small next to the
  // variation of the flux across the jump, |DF|·|U₊−U₋| (not |F(U₊)−F(U₋)|,
  // which vanishes for a stationary shock).
  const frobenius=U=>Math.hypot(...jacobian(U,p).flat())
  const variation=(frobenius(left)+frobenius(right))*magnitude
  const jumpRelativeResidual=variation>0?residualNorm/variation:0
  const eigenvalues=U=>{
    const J=jacobian(U,p),tr=J[0][0]+J[1][1]
    const discriminant=(J[0][0]-J[1][1])**2+4*J[0][1]*J[1][0]
    return discriminant>=0?[(tr-Math.sqrt(discriminant))/2,(tr+Math.sqrt(discriminant))/2]:null
  }
  const spectrumLeft=eigenvalues(left),spectrumRight=eigenvalues(right)
  return {kind:'jump',jump,magnitude,speed,residual,residualNorm,relativeResidual,
    jumpRelativeResidual,
    rankineHugoniot:relativeResidual<=relativeTolerance&&jumpRelativeResidual<=jumpTolerance,
    spectrumLeft,spectrumRight,
    configuration:classifyShockConfiguration(spectrumLeft,spectrumRight,speed),
    spectralStatus:!spectrumLeft||!spectrumRight?'nonhyperbolic-endpoint':'real-endpoint-spectra'}
}
