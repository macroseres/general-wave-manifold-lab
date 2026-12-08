import { reciprocalHopfAt } from '../../math/sonic/hopfReciprocal.js'

/** A continuous atlas-independent diagnostic embedding in (ubar_u,ubar_v,X,Z).
 * It is NOT a 3D embedding into the finite-chart (tau,Y,zc) scene.
 */
export function embedReciprocalHopfPoint(free,X,Z,p,side){
  const h=reciprocalHopfAt(free,X,Z,p,side)
  if(h.kind!=='regular')return {kind:h.kind}
  return {kind:'regular',coordinates:[h.Ubar[0],h.Ubar[1],X,Z],trace:h.trace,det:h.det,side}
}
