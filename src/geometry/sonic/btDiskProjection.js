import {defaultCoefficients,jacobian} from '../../math/flux/quadraticFlux.js'
import {directionalJacobian} from '../../math/sonic/sonic.js'
import {add,sub,mul,scale,value,boundedPolynomialRoots} from '../state/forwardSonicIntersections.js'
import {rationalDiskBranches} from '../state/rationalDiskBranches.js'
import {inflectionCoincidencePoints} from '../../math/sonic/intersections.js'
import {waveState} from '../../math/manifold/waveState.js'
import {zcFromZ,zFromZc} from '../../math/charts/zChart.js'

const det2=(a,b,c,d)=>sub(mul(a,d),mul(b,c))
const det3=([[a,b,c],[d,e,f],[g,h,i]])=>add(
  sub(mul(a,det2(e,f,h,i)),mul(b,det2(d,f,g,i))),
  mul(c,det2(d,e,g,h)),
)
const z=[0,1]
export const btRealPolesCoefficients={...defaultCoefficients,b20:4}
export const isBtRealPolesFlow=p=>Object.entries(btRealPolesCoefficients).every(([key,value])=>p[key]===value)

function cleanLeadingTerms(poly){
  const tolerance=64*Number.EPSILON*Math.max(...poly.map(Math.abs))
  let degree=poly.length-1
  while(degree>0&&Math.abs(poly[degree])<=tolerance)degree--
  return poly.slice(0,degree+1)
}

function joinReciprocalChart(paths){
  if(paths.length<2)return paths
  const first=paths[0],last=paths.at(-1)
  const a=first[0],b=last.at(-1)
  if(a.atInfinity||b.atInfinity||Math.hypot(a.u-b.u,a.v-b.v)>1e-9*Math.max(1,Math.hypot(a.u,a.v)))return paths
  return [[...last,...first.slice(1)],...paths.slice(1,-1)]
}

function sonicDirectionPolynomials(p){
  // On the wave manifold DF(Ubar) r = s r, r=(z,1). Use its second
  // component for s, and impose the first as the fibre constraint.
  const J0=jacobian([0,0],p)
  const M0=directionalJacobian(0,p),M1=directionalJacobian(1,p)
  const [[m00,m01],[m10,m11]]=M0.map((row,i)=>
    row.map((entry,j)=>[entry,M1[i][j]-entry]))
  const detM=det2(m00,m01,m10,m11)
  const traceM=add(m00,m11)
  const columns=[[1,0],[0,1],[0,0]].map((U,index)=>{
    const [[j00,j01],[j10,j11]]=jacobian(U,p).map((row,i)=>
      row.map((entry,j)=>entry-(index<2?J0[i][j]:0)))
    const a=[j00-j11,-j10],d=[0,-j10]
    const fibre=[j01,j00-j11,-j10]
    const K=sub(add(mul(a,m11),mul(m00,d)),add(scale(m10,j01),scale(m01,j10)))
    return {fibre,K,trace:add(a,d)}
  })
  return {columns,detM,traceM}
}

export function inflectionStatePaths(p){
  return characteristicStatePaths(p,'K')
}

export function coincidenceStatePaths(p){
  return characteristicStatePaths(p,'trace')
}

export function inflectionCoincidenceStatePoints(p){
  return inflectionCoincidencePoints(p,{zcMin:-.999999,zcMax:.999999}).map(({tau,zc},index)=>{
    const [u,v]=waveState(tau,0,zFromZc(zc),p).Ubar
    return {tau,Y:0,zc,point:{u,v},index:index+1,tex:String.raw`J_{${index+1},\mathcal E}`}
  })
}

/** Rational parametrization [U(z), V(z), D(z)] of the coincidence ('trace') or
 * inflection ('K') curve, with r=(z,1): the state is (U/D, V/D). */
export function characteristicRationalCurve(p,condition){
  const {columns:[u,v,c]}=sonicDirectionPolynomials(p)
  const den=det2(u.fibre,v.fibre,u[condition],v[condition])
  if(!den.some(Boolean))return null
  return [det2(v.fibre,c.fibre,v[condition],c[condition]),det2(c.fibre,u.fibre,c[condition],u[condition]),den]
}

function characteristicStatePaths(p,condition){
  const {columns:[u,v,c]}=sonicDirectionPolynomials(p)
  const den=det2(u.fibre,v.fibre,u[condition],v[condition])
  if(!den.some(Boolean))return null
  const numeratorU=det2(v.fibre,c.fibre,v[condition],c[condition])
  const numeratorV=det2(c.fibre,u.fibre,c[condition],u[condition])
  const contacts=inflectionCoincidenceStatePoints(p)
  const [paths]=rationalDiskBranches([[numeratorU,numeratorV,den].map(cleanLeadingTerms)],contacts)
  return joinReciprocalChart(paths)
}

function btManifoldPolynomials(p){
  const {columns,detM,traceM}=sonicDirectionPolynomials(p)
  // Unknowns are (Ubar_u,Ubar_v,Y). The remaining equations are
  // Phi_-=0 and tr(DF(U_-)-sI)=0.
  const jumpColumn=[[0],detM,scale(traceM,-.5)]
  const rows=columns.map(({fibre,K,trace})=>[fibre,scale(K,-2),trace])
  const matrix=jumpColumn.map((coefficient,i)=>[rows[0][i],rows[1][i],coefficient])
  const rhs=rows[2].map(poly=>scale(poly,-1))
  const den=det3(matrix)
  if(!den.some(Boolean))return null
  const [u,v,Y]=[0,1,2].map(j=>det3(matrix.map((row,i)=>row.map((poly,k)=>k===j?rhs[i]:poly))))
  return {u,v,Y,den,columns}
}

/** BT in the state plane through each projection, as rational curves
 * [U(z), V(z), D(z)] with r=(z,1): minus is U_- = Ubar - Y r/2, plus is U_+. */
export function btRationalCurves(p){
  const system=btManifoldPolynomials(p)
  if(!system)return null
  const {u,v,Y,den}=system
  const halfY=scale(Y,.5),halfZ=mul(halfY,z)
  return {
    minus:[sub(u,halfZ),sub(v,halfY),den].map(cleanLeadingTerms),
    plus:[add(u,halfZ),add(v,halfY),den].map(cleanLeadingTerms),
  }
}

export function btDiskProjection(p){
  const system=btManifoldPolynomials(p)
  if(!system)return null
  const {u,v,Y,den}=system
  const halfY=scale(Y,.5),halfZ=mul(halfY,z)
  const [minus,plus]=rationalDiskBranches([
    [sub(u,halfZ),sub(v,halfY),den],
    [add(u,halfZ),add(v,halfY),den],
  ].map(projection=>projection.map(cleanLeadingTerms))).map(joinReciprocalChart)
  return {minus,plus}
}

/** Trace every regular direction interval inside the visible 3D window. */
export function btRealPolesManifoldPaths(p,{tauMin,tauMax,YMin,YMax},side='minus'){
  const {u,v,Y,den,columns:[cu,cv]}=btManifoldPolynomials(p)
  const P=scale(cu.fibre,-1),Q=scale(cv.fibre,-1)
  const tauDen=mul(den,add(mul(P,P),mul(Q,Q)))
  const tauNum=sub(mul(P,v),mul(Q,u))
  const jumpNum=side==='minus'?Y:scale(Y,-1)
  const limits=[den,...[tauMin,tauMax].map(t=>sub(tauNum,scale(tauDen,t))),
    ...[YMin,YMax].map(y=>sub(jumpNum,scale(den,y)))]
  const zcLimit=.999
  const cuts=[-zcLimit,zcLimit,...limits.flatMap(poly=>[
    ...boundedPolynomialRoots(poly),
    ...boundedPolynomialRoots([...cleanLeadingTerms(poly)].reverse()).filter(x=>Math.abs(x)>1e-13&&Math.abs(x)<1-1e-10).map(x=>1/x),
  ]).map(zcFromZ).filter(x=>Math.abs(x)<zcLimit)].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-9)
  const contact=inflectionCoincidenceStatePoints(p)[0]
  const sample=zc=>{
    if(zc===contact?.zc)return [contact.tau,0,zc]
    const z=zFromZc(zc)
    return [value(tauNum,z)/value(tauDen,z),value(jumpNum,z)/value(den,z),zc]
  }
  const paths=[]
  for(let i=1;i<cuts.length;i++){
    const lo=cuts[i-1],hi=cuts[i]
    const [tau,y]=sample((lo+hi)/2)
    if(!(tau>=tauMin&&tau<=tauMax&&y>=YMin&&y<=YMax))continue
    const n=Math.max(24,Math.ceil(1000*(hi-lo)))
    const samples=Array.from({length:n+1},(_,k)=>lo+(hi-lo)*(1-Math.cos(Math.PI*k/n))/2)
    if(contact&&contact.zc>lo&&contact.zc<hi)samples.push(contact.zc)
    const path=samples.sort((a,b)=>a-b).map(sample)
    if(path.every(q=>q.every(Number.isFinite)))paths.push(path)
  }
  return paths
}
