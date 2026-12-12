const coefficientKeys=['a20','a11','a02','a10','a01','b20','b11','b02','b10','b01']

/** Largest |coefficient| of a quadratic flux: it scales with the flux. */
export function fluxSpeedUnit(p){
  if(!p||typeof p!=='object')return 0
  let unit=0
  for(const key of coefficientKeys){const a=Math.abs(p[key]);if(Number.isFinite(a)&&a>unit)unit=a}
  return unit
}

// Fraction of the flux unit kept as a floor under the speeds. Rounding in a
// speed is about 1e-16 of the flux unit, so the floor leaves every speed
// tolerance (1e-9 … 1e-6) many orders above it, yet stays below the speeds
// of ordinary waves, where |speed| sets the scale.
const FLOOR=1e-3

/**
 * Magnitude that a speed tolerance is measured against: the largest finite
 * |speed| given plus 1e-3 of the flux unit of p. The floor keeps a tolerance
 * for stationary waves (speeds near 0), and both terms scale with the flux,
 * so p → c·p gives the same decisions. Pass p = null only when the speeds
 * include the spectra at the states, which cannot all vanish. Returns 1 only
 * when nothing gives a scale.
 */
export function speedScale(p,...speeds){
  let scale=0
  for(const s of speeds){const a=Math.abs(s);if(Number.isFinite(a)&&a>scale)scale=a}
  scale+=FLOOR*fluxSpeedUnit(p)
  return scale>0?scale:1
}
