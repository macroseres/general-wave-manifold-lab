import {transformQuadraticFlux} from '../flux/affineClassification.js'
import {fiber,zcFromZ,zFromZc} from './zChart.js'
import {NUMERICAL_POLICY} from '../numerics/policy.js'

/** Rotations to try until no arc leaves the chart. */
export const frameAngles=[Math.PI/4,Math.PI/2]

/** The same for the arcs of one seed. An arc that turns by almost half a turn
 * meets the end of the chart in any fixed frame: the last two put that end next
 * to the seed, on either side, so that the arc starts by leaving it. */
export const frameAnglesFrom=zc=>[...frameAngles,...[.02,-.02].map(d=>Math.PI/2*(zc+d-1))]

/**
 * The same conservation law seen in a rotated state plane.
 *
 * z=∞ is only the direction (1,0) of the plane, where the chart z of the
 * direction r=(z,1) ends. A rotation of the states gives another quadratic flux
 * with the same waves and speeds, and moves that direction elsewhere: an arc
 * that leaves the chart in one frame is interior in another.
 */
export function rotatedFrame(p,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  const rotate=([u,v])=>[c*u-s*v,s*u+c*v],back=([u,v])=>[c*u+s*v,c*v-s*u]
  const flux=transformQuadraticFlux(p,[[c,s],[-s,c]]).coefficients
  const limit=1-NUMERICAL_POLICY.charts.zcClampMargin
  // Ubar and the jump Y·r are vectors of the plane; tau is read on the new section.
  const move=(from,to,turn)=>q=>{
    const z=zFromZc(q.zc),{kind,Ubar}=fiber(z,q.tau,from)
    if(kind!=='regular')return null
    const [a,b]=turn([z,1]),z2=a/b,zc=zcFromZ(z2)
    if(!(Math.abs(zc)<limit))return null
    const base=fiber(z2,0,to)
    if(base.kind!=='regular')return null
    const U=turn(Ubar)
    const tau=((U[0]-base.base[0])*base.tangent[0]+(U[1]-base.base[1])*base.tangent[1])/base.D
    return {tau,Y:(q.Y??0)*b,zc}
  }
  return {angle,p:flux,stateTo:rotate,stateFrom:back,to:move(p,flux,rotate),from:move(flux,p,back)}
}
