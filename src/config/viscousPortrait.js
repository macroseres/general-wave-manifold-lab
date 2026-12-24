export const VISCOUS_ORBIT_COLOR='light-dark(#4d7c0f, #bef264)'

/** Drawing of an equilibrium by type: saddle ×, repeller ○, attractor ●, the others ◇. */
export const equilibriumShape=type=>type==='saddle'?'cross':
  type==='repeller'||type==='repelling-focus'?'ring':type==='attractor'||type==='attracting-focus'?'disc':'diamond'
