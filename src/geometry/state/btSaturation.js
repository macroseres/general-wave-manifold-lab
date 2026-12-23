import {btDiskProjection,btRationalCurves} from '../sonic/btDiskProjection.js'
import {stateSaturationSurface} from './intermediateSurface.js'
import {liftRationalStates} from './characteristicLift.js'

/** The states of BT on the side opposite to its contact: U₊ along BT⁻, which
 * the reflection Y → −Y turns into U₋ along BT⁺. On the contact side BT lies
 * over the coincidence, so that saturation is already sat(ℰ). */
export function btOppositeStates(p){
  return (btDiskProjection(p)?.plus??[])
    .map(path=>path.filter(q=>!q.atInfinity).map(({u,v})=>[u,v]))
    .filter(path=>path.length>1)
}

/** 'plus' gives sat_back(BT⁻), the π₊ fibres through U₊(BT⁻); 'minus' gives
 * sat_forw(BT⁺), the π₋ fibres through U₋(BT⁺). One mesh per branch. */
export function btSaturationSurfaces(p,side,window,options={}){
  return btOppositeStates(p).map(states=>stateSaturationSurface(states,p,side,{window,...options}))
}

/** Trace of the saturations of BT on 𝒞. Both cut it along the same curves. */
export function btCharacteristicCurves(p,window){
  return liftRationalStates(btRationalCurves(p)?.plus,p,window)
}
