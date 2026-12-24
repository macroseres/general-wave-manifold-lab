export const VISCOUS_ORBIT_COLOR='light-dark(#4d7c0f, #bef264)'

/** The curves of a portrait that its flow lines start from and do not run over. */
export const portraitCurves=({separatrices,orbit})=>[...separatrices.map(q=>q.points),orbit].filter(points=>points.length>1)

/** Drawing of an equilibrium by type: saddle ×, repeller ○, attractor ●, the others ◇. */
export const equilibriumShape=type=>type==='saddle'?'cross':
  type==='repeller'||type==='repelling-focus'?'ring':type==='attractor'||type==='attracting-focus'?'disc':'diamond'
