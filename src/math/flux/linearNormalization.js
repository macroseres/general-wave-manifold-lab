import {jacobian} from './quadraticFlux.js'

export const normalizedQuadraticKeys = ['a20','a11','a02','b20','b11','b02']

/** Chart f_v = f_u - g_v = 0, with a common change of reference speed. */
export function normalizeQuadraticLinearPart(p){
  const [a,b]=[p.a11,2*p.a02]
  const [d,e]=[2*p.a20-p.b11,p.a11-2*p.b02]
  const det=a*e-b*d
  const scale=Math.max(Math.abs(a)+Math.abs(b),Math.abs(d)+Math.abs(e))
  if(!Number.isFinite(det)||Math.abs(det)<=1e-12*scale**2)return null

  const rhs1=-p.a01,rhs2=p.b01-p.a10
  // With no u term in f_v, solve its equation directly to avoid cancellation.
  const center=[(rhs1*e-b*rhs2)/det,a===0?rhs1/b:(a*rhs2-rhs1*d)/det]
  const J=jacobian(center,p)
  const speed=(J[0][0]+J[1][1])/2,c=J[1][0]
  if(![...center,speed,c].every(Number.isFinite))return null
  return {center,speed,c,coefficients:{...p,a10:0,a01:0,b10:c,b01:0}}
}

/** Select new parameters in the normalized chart and reconstruct the original frame. */
export function applyNormalizedFluxParameters(p,b20,c){
  const chart=normalizeQuadraticLinearPart(p)
  if(!chart||![b20,c].every(Number.isFinite))return p
  const [u0,v0]=chart.center
  const b10=c-2*b20*u0-p.b11*v0
  return Number.isFinite(b10)?{...p,b20,b10}:p
}

/** Rebuild the original-frame flux, keeping the centre fixed under edits. */
export function reconstructNormalizedFlux(center, coefficients, c, speed){
  if (![...center, ...normalizedQuadraticKeys.map(key => coefficients[key]), c, speed].every(Number.isFinite)) return null
  const quadratic = Object.fromEntries(normalizedQuadraticKeys.map(key => [key, coefficients[key]]))
  const [[fu,fv],[gu,gv]] = jacobian(center, {...quadratic,a10:0,a01:0,b10:0,b01:0})
  const flux = {...quadratic,a10:speed-fu,a01:-fv,b10:c-gu,b01:speed-gv}
  return normalizeQuadraticLinearPart(flux) ? flux : null
}
