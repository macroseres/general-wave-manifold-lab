import {add,sub,mul,scale,derivative,forwardSonicPolynomial} from '../state/forwardSonicIntersections.js'
import {rationalDiskBranches} from '../state/rationalDiskBranches.js'

// For Hys+, solve the sonic numerator and its z derivative at fixed U-.
// Cramer's rule gives both projected states as rational functions of z.
function projectedPolynomials(p){
  const c=forwardSonicPolynomial([0,0],p,'plus')
  const a=sub(forwardSonicPolynomial([1,0],p,'plus'),c)
  const b=sub(forwardSonicPolynomial([0,1],p,'plus'),c)
  const d=sub(mul(a,derivative(b)),mul(b,derivative(a)))
  const u=sub(mul(b,derivative(c)),mul(c,derivative(b)))
  const v=sub(mul(c,derivative(a)),mul(a,derivative(c)))
  const P=[-p.a11,p.b11-2*p.a20,2*p.b20]
  const Q=[-2*p.a02,2*p.b02-p.a11,p.b11]
  const R=[-p.a01,p.b01-p.a10,p.b10]
  const den=add(mul(P,[0,1]),Q)
  const jump=scale(add(add(mul(P,u),mul(Q,v)),mul(R,d)),-2)
  return [[u,v,d],[add(mul(u,den),mul(jump,[0,1])),add(mul(v,den),jump),mul(d,den)]]
}

/** Hys+ in the state plane as rational curves [U(z), V(z), D(z)]: the fixed
 * state U- (ext J, the extension of the inflection) and U+, which lies on J. */
export function hysteresisRationalCurves(p){
  const [fixed,moving]=projectedPolynomials(p)
  return fixed[2].some(Boolean)?{extension:fixed,inflection:moving}:null
}

export function hysteresisDiskProjection(p){
  const polys=projectedPolynomials(p)
  if(!polys[0][2].some(Boolean))return {minus:[],plus:[]}
  const paths=rationalDiskBranches(polys)
  return {minus:paths[0],plus:paths[1]}
}
