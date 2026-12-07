// Signed permutations of the state axes, U -> S P U with P the identity or
// the swap of u and v and S = diag(su, sv), su, sv in {1,-1}.
// The flux S P F(P S U) has Jacobian (SP) DF (SP)^-1, so speeds, families,
// x and t are unchanged; only the state chart changes. The new
// coefficients are signed copies of the old ones, exact in binary64.
export const axisReflections = [false,true].flatMap(swap =>
  [[1,1],[1,-1],[-1,1],[-1,-1]].map(signs => ({swap,signs})))

export const isIdentityReflection = ({swap,signs}) => !swap && signs[0] === 1 && signs[1] === 1

export function reflectAxesState([u,v],{swap,signs:[su,sv]}){
  const [x,y] = swap ? [v,u] : [u,v]
  return [su*x,sv*y]
}

/** Maps a state of the reflected frame back to the original frame. */
export function unreflectAxesState([x,y],{swap,signs:[su,sv]}){
  const [u,v] = [su*x,sv*y]
  return swap ? [v,u] : [u,v]
}

export function reflectAxesFlux(p,{swap,signs:[su,sv]}){
  const q = swap ? {
    a20:p.b02,a11:p.b11,a02:p.b20,a10:p.b01,a01:p.b10,
    b20:p.a02,b11:p.a11,b02:p.a20,b10:p.a01,b01:p.a10,
  } : p
  return {
    a20:su*q.a20,a11:sv*q.a11,a02:su*q.a02,a10:q.a10,a01:su*sv*q.a01,
    b20:sv*q.b20,b11:su*q.b11,b02:sv*q.b02,b10:su*sv*q.b10,b01:q.b01,
  }
}
