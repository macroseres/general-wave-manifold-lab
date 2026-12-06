// Spatial reflection with the same signed permutation applied to the states.
// Coefficients of -P F(PU) are obtained by signed copies, without interpolation.
export const signedSwapState = ([u,v]) => [-v,-u]

export function signedSwapFlux(p){
  return {
    a20:p.b02,a11:p.b11,a02:p.b20,a10:-p.b01,a01:-p.b10,
    b20:p.a02,b11:p.a11,b02:p.a20,b10:-p.a01,b01:-p.a10,
  }
}
