import {zFromZc} from '../../math/charts/zChart.js'
import {value} from './forwardSonicIntersections.js'
import {fibreCharacteristicMarkers} from './fibreCharacteristicMarkers.js'
import {clipPhaseCurve} from './rarefactionPortrait.js'

/** Lift a rational curve of states [U(z), V(z), D(z)] to the characteristic
 * surface Y=0, once on 𝒞_s and once on 𝒞_f: the trace on 𝒞 of its saturation,
 * forward or backward, because U₋=U₊ there. The two families meet on the
 * coincidence, and a curve stops at z=∞ and at the sides of the window. The
 * parameter is refined until consecutive lifted points are `step` apart, so the
 * poles of the state curve never join across the window. */
export function liftRationalStates(states,p,{tauMin,tauMax},{samples=300,step=.02,maxDepth=36}={}){
  const curves={slow:[],fast:[]}
  if(!states)return curves
  const outside=q=>q.tau<tauMin?-1:q.tau>tauMax?1:0
  const gap=(a,b)=>Math.hypot(a.tau-b.tau,a.zc-b.zc)
  for(const branch of ['slow','fast']){
    const at=t=>{
      const [U,V,D]=states.map(poly=>value(poly,zFromZc(t))),u=U/D,v=V/D
      if(![u,v].every(Number.isFinite))return null
      const q=fibreCharacteristicMarkers([u,v],p).find(marker=>marker.branch===branch)
      return q?{tau:q.tau,zc:q.zc,u,v}:null
    }
    let current=[]
    const flush=()=>{
      for(const piece of current.length>1?clipPhaseCurve(current,tauMin,tauMax):[])
        if(piece.some(q=>gap(q,piece[0])>1e-3))curves[branch].push(piece)
      current=[]
    }
    const advance=(t0,a,t1,b,depth)=>{
      if(!a&&!b)return
      const near=a&&b&&(gap(a,b)<=step||(outside(a)&&outside(a)===outside(b)&&Math.abs(a.zc-b.zc)<1))
      if(near){current.push(b);return}
      if(depth===maxDepth){
        flush()
        if(b)current.push(b)
        return
      }
      const middle=(t0+t1)/2,q=at(middle)
      advance(t0,a,middle,q,depth+1)
      advance(middle,q,t1,b,depth+1)
    }
    const end=1-1e-9
    let t=-end,q=at(t)
    if(q)current.push(q)
    for(let i=1;i<=samples;i++){
      const next=-end+2*end*i/samples,following=at(next)
      advance(t,q,next,following,0)
      t=next;q=following
    }
    flush()
  }
  return curves
}
