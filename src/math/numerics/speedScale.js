/**
 * Magnitude that a speed tolerance is measured against. Scaling the flux by c
 * scales every characteristic and shock speed by c, so a tolerance written as
 * tol·(1+|s|) becomes absolute for small fluxes and accepts reversals of order
 * tol. This is the largest finite |speed| given instead, so that tol·scale
 * scales with the flux. Pass speeds only: a spectral gap can be much larger
 * than the speeds compared (large coefficients) and would loosen the test.
 * Returns 1 only when every value given vanishes.
 */
export function speedScale(...speeds){
  let scale=0
  for(const s of speeds){const a=Math.abs(s);if(Number.isFinite(a)&&a>scale)scale=a}
  return scale>0?scale:1
}
