import { betheWendroffData } from './betheWendroff.js'
import { sonicData, sonicImplicit } from './sonic.js'
import { cubicRealRoots, quadraticRoots } from '../numerics/polynomialRoots.js'
import { characteristicSpectrum } from '../characteristic/spectrum.js'
import { zcFromZ } from '../charts/zChart.js'

/** Canonical implicit data for the intersection of the two nontrivial sonic sheets.
 * Phi_- = Y detM - 2K, Phi_+ = Y detM + 2K.
 * Away from C (Y != 0), Phi_-=Phi_+=0 iff K=detM=0: the double-sonic locus DS.
 * On C (Y=0), their common intersection is K=0: the inflection locus J.
 */
export function sonicIntersectionData(tau, Y, z, p) {
  const d = sonicData(tau, z, p)
  if (d.kind !== 'regular') return { ...d, phiMinus: NaN, phiPlus: NaN }
  return {
    ...d,
    Y,
    phiMinus: sonicImplicit(tau, Y, z, p, 'minus'),
    phiPlus: sonicImplicit(tau, Y, z, p, 'plus'),
  }
}

export function doubleSonicBaseResidual(tau, z, p) {
  const d = sonicData(tau, z, p)
  return d.kind === 'regular' ? Math.hypot(d.K, d.detM) : Infinity
}

export function doubleSonicResidual(tau, Y, z, p) {
  if (Y === 0) return Infinity
  const d = sonicIntersectionData(tau, Y, z, p)
  return Number.isFinite(d.phiMinus) && Number.isFinite(d.phiPlus)
    ? Math.hypot(d.phiMinus, d.phiPlus)
    : Infinity
}

export function inflectionResidual(tau, z, p) {
  const d = sonicData(tau, z, p)
  return d.kind === 'regular' ? Math.abs(d.K) : Infinity
}

/** Isolated regular finite intersections of K=0 and the characteristic gap=0. */
export function inflectionCoincidencePoints(p,{tauMin,tauMax,zcMin=-.999,zcMax=.999}={}){
  // At coincidence, K factors as DF[1][0] times the directional cubic.
  // A scalar Jacobian can give an entire fibre of directions, not an isolated point.
  const directions=cubicRealRoots(p.b20,p.b11-p.a20,p.b02-p.a11,-p.a02)
  const points=[]
  for(const z of directions){
    const zc=zcFromZ(z)
    if(!Number.isFinite(z)||zc<zcMin||zc>zcMax)continue
    const origin=characteristicSpectrum(0,z,p),unit=characteristicSpectrum(1,z,p)
    if(origin.kind!=='regular'||unit.kind!=='regular')continue
    const slope=unit.gap-origin.gap
    if(Math.abs(slope)<=1e-12*Math.max(1,Math.abs(origin.gap),Math.abs(unit.gap)))continue
    const tau=-origin.gap/slope
    if(!Number.isFinite(tau)||tau<tauMin||tau>tauMax)continue
    const spectrum=characteristicSpectrum(tau,z,p)
    if(spectrum.branch==='coincidence'&&inflectionResidual(tau,z,p)<1e-8&&
      !points.some(q=>Math.hypot(q.tau-tau,q.zc-zc)<1e-8))points.push({tau,Y:0,zc})
  }
  return points.sort((a,b)=>a.zc-b.zc||a.tau-b.tau)
}


/** Real finite projective directions where det(M)=0 for a general quadratic flux. */
export function doubleSonicDirections(p) {
  const A = 2 * (p.a20 * p.b11 - p.a11 * p.b20)
  const B = 4 * (p.a20 * p.b02 - p.a02 * p.b20)
  const C = 2 * (p.a11 * p.b02 - p.a02 * p.b11)
  return quadraticRoots(A, B, C).filter(Number.isFinite)
}

/**
 * Isolated base points (tau,z) of DS, computed from the canonical equations
 * det(M)=0 and K=0. No contour intersection and no division by det(M).
 */
export function doubleSonicBasePoints(p, { tauMin, tauMax, zcMin = -.999, zcMax = .999 } = {}) {
  const bounded=Number.isFinite(tauMin)&&Number.isFinite(tauMax)
  if ((!bounded&&(tauMin!==undefined||tauMax!==undefined)) || tauMax < tauMin) return []
  const start=bounded?tauMin:-1,end=bounded?tauMax:1
  const lerp = (a, b, t) => a + t * (b - a)
  const out = []
  for (const z of doubleSonicDirections(p)) {
    const zc = (2 / Math.PI) * Math.atan(z)
    if (zc < zcMin - 1e-12 || zc > zcMax + 1e-12) continue
    const probes = [start,end,lerp(start,end,.25),lerp(start,end,.5),lerp(start,end,.75)]
      .map(tau => ({ tau, d: sonicData(tau, z, p) }))
      .filter(q => q.d.kind === 'regular' && Number.isFinite(q.d.K))
    let best = null
    for (let i = 0; i < probes.length; i++) for (let j = i + 1; j < probes.length; j++) {
      const a = probes[i], b = probes[j], den = b.d.K - a.d.K
      if (Math.abs(den) < 1e-14) continue
      const tau = a.tau - a.d.K * (b.tau - a.tau) / den
      if (bounded&&(tau < tauMin - 1e-10 || tau > tauMax + 1e-10)) continue
      const d = sonicData(tau, z, p)
      if (d.kind !== 'regular') continue
      const residual = Math.hypot(d.K, d.detM)
      if (!best || residual < best.residual) best = { tau, z, zc, K: d.K, detM: d.detM, residual }
    }
    if (best && best.residual < 1e-10) out.push(best)
  }
  return out.sort((a, b) => a.zc - b.zc || a.tau - b.tau)
}


/** Isolated BT intersection along a double-sonic fibre in the finite chart. */
export function doubleSonicBtIntersection({tau,zc},p,side){
  // The quadratic flux makes the shifted Jacobian trace affine in Y.
  const atZero=betheWendroffData(tau,0,zc,p,side)
  const atUnit=betheWendroffData(tau,1,zc,p,side)
  if(atZero.kind!=='regular'||atUnit.kind!=='regular')return null
  const slope=atUnit.trace-atZero.trace
  if(Math.abs(slope)<=1e-12*Math.max(1,Math.abs(atZero.trace),Math.abs(atUnit.trace)))return null
  const Y=-atZero.trace/slope
  const data=betheWendroffData(tau,Y,zc,p,side)
  return data.kind==='regular'&&Math.abs(data.trace)<1e-8&&Math.abs(data.det)<1e-8
    ?{tau,Y,zc}:null
}
