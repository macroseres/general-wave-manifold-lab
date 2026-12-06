import {value,derivative,boundedPolynomialRoots} from './forwardSonicIntersections.js'
import {zcFromZ,zFromZc} from '../../math/charts/zChart.js'

function leadingAt(poly,x){
  for(let order=0;poly.length;order++,poly=derivative(poly)){
    const coefficient=value(poly,x)
    const bound=value(poly.map(Math.abs),Math.abs(x))
    if(Math.abs(coefficient)>1e-9*bound)return {order,coefficient}
  }
  return {order:Infinity,coefficient:0}
}

// At a pole use the dominant Laurent terms. The side of approach determines
// their signs, so opposite ends of a pole cannot be connected inadvertently.
function rationalLimit(polys,zc,side){
  const reciprocal=Math.abs(zc)>.5
  const z=Math.abs(zc)===1?side===1?-Infinity:Infinity:zFromZc(zc)
  const x=reciprocal?1/z:z
  const degree=Math.max(...polys.map(poly=>poly.length))
  const charts=reciprocal?polys.map(poly=>Array.from({length:degree},(_,i)=>poly[degree-1-i]??0)):polys
  const [u,v,d]=charts.map(poly=>leadingAt(poly,x))
  const order=Math.min(u.order,v.order)
  if(!Number.isFinite(d.order))return null
  if(order>d.order)return {u:0,v:0}
  const direction=Math.sign(d.coefficient)*((d.order-order)%2?(reciprocal?-side:side):1)
  const coordinate=q=>q.order===order?q.coefficient:0
  if(order<d.order){
    const length=Math.hypot(coordinate(u),coordinate(v))
    return {u:direction*coordinate(u)/length,v:direction*coordinate(v)/length,atInfinity:true}
  }
  return {u:coordinate(u)/d.coefficient,v:coordinate(v)/d.coefficient}
}

function finitePoint(polys,zc){
  const z=zFromZc(zc)
  const [u,v,d]=polys.map(poly=>value(poly,z))
  return d!==0&&[u/d,v/d].every(Number.isFinite)?{u:u/d,v:v/d}:null
}

export function rationalDiskBranches(projections,landmarks=[]){
  const roots=projections.flatMap(([, ,d])=>[
    ...boundedPolynomialRoots(d),
    ...boundedPolynomialRoots([...d].reverse()).filter(x=>Math.abs(x)>1e-13&&Math.abs(x)<1-1e-10).map(x=>1/x),
  ]).map(zcFromZ).sort((a,b)=>a-b)
  const poles=roots.filter((zc,i)=>(!i||zc-roots[i-1]>1e-8)&&projections.some(poly=>rationalLimit(poly,zc,1)?.atInfinity))
  const cuts=[-1,...poles,1]
  return projections.map(poly=>cuts.slice(1).map((hi,i)=>{
    const lo=cuts[i]
    const length=hi-lo,n=Math.max(16,Math.ceil(900*length))
    const samples=Array.from({length:n-1},(_,j)=>{
      const t=(j+1)/n
      // Cluster samples near each analytic endpoint.
      return {zc:lo+length*(1-Math.cos(Math.PI*t))/2}
    })
    const marked=landmarks.filter(({zc})=>zc>lo&&zc<hi).flatMap(mark=>{
      // Resolve the local curvature on both sides of a tangential contact.
      const step=Math.min(length/n,mark.zc-lo,hi-mark.zc)/16
      return [mark,...Array.from({length:30},(_,k)=>({zc:mark.zc+(k<15?k-15:k-14)*step}))]
    })
    const interior=marked.length?[...samples,...marked].sort((a,b)=>a.zc-b.zc):samples
    return [rationalLimit(poly,lo,1),...interior.map(({zc,point})=>point??finitePoint(poly,zc)),rationalLimit(poly,hi,-1)].filter(Boolean)
  }).filter(path=>path.length>1))
}
