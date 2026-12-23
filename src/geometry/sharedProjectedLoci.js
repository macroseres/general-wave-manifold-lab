import {btDiskProjection,coincidenceStatePaths,inflectionStatePaths} from './sonic/btDiskProjection.js'
import {hysteresisDiskProjection} from './sonic/hysteresisDiskProjection.js'
import {doubleSonicBasePoints} from '../math/sonic/intersections.js'
/** Shared wave-manifold loci and their state-space projections.
 * A locus is sampled once in W and both pi_- and pi_+ consume its vertices.
 * Nonregular chart points split paths; never join across the projective boundary.
 */
import { characteristicMesh } from './characteristic/mesh.js'
import { doubleSonicGeometry, inflectionGeometry, sonicSurfaceTriangles } from './sonic/surface.js'
import { partitionSonicMesh } from './sonic/spectralPartition.js'
import { flipSonicEdgesExperimental } from './sonic/edgeFlipExperimental.js'
import { btMinusPaths, reflectBtPaths } from './sonic/btLocusPaths.js'
import { stitchBtSegments } from './sonic/smoothBtCurve.js'
import { waveState } from '../math/manifold/waveState.js'
import { zFromZc } from '../math/charts/zChart.js'
import { hysteresisPaths } from './sonic/hysteresis.js'
import { waveColors } from '../config/waveColors.js'
import {secondaryBifurcationColors,secondaryBifurcationStateLines} from './state/secondaryBifurcation.js'

const finitePoint = q => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)
export const locusGroups=[
  {title:'Coincidência, dupla sônica e inflexão',ids:['E','DS','J']},
  {title:'Curvas BT',ids:['BT-','BT+']},
  {title:'Bifurcações secundárias',ids:['B-','B+']},
  {title:'Histerese',ids:['Hys-','Hys+']},
]
// `definition` completes the symbol in the panels only; the curve keeps the short label.
/** Order of the hierarchy; the colour is the one of the curve in both graphs, their panels and legends. */
export const locusOrder=['E','J','B-','B+','BT-','BT+','Hys-','Hys+','DS']
export const locusPresentation = {
  E:{tex:'\\mathcal E',name:'Coincidência',label:'ℰ',color:'#bc9cba'},
  DS:{tex:'\\mathcal{DS}',name:'Dupla sônica',label:'DS',color:waveColors.doubleSonic},
  J:{tex:'\\mathcal J',name:'Inflexão',label:'𝒥',color:waveColors.inflection},
  'B-':{tex:'\\mathcal B^{-}',name:'Bifurcação secundária à esquerda',label:'B⁻',color:secondaryBifurcationColors.left},
  'B+':{tex:'\\mathcal B^{+}',name:'Bifurcação secundária à direita',label:'B⁺',color:secondaryBifurcationColors.right},
  'BT-':{tex:'\\mathcal{BT}^-',definition:String.raw`=\mathcal S^-\cap\mathrm{sat}_{\mathrm{forw}}(\mathcal E)`,name:'Bogdanov–Takens à esquerda',label:'BT⁻',color:'#f59e0b'},
  'BT+':{tex:'\\mathcal{BT}^+',definition:String.raw`=\mathcal S^+\cap\mathrm{sat}_{\mathrm{back}}(\mathcal E)`,name:'Bogdanov–Takens à direita',label:'BT⁺',color:'#e879f9'},
  'Hys-':{tex:String.raw`\mathcal{H}\mathrm{ys}^-`,name:'Histerese esquerda',label:'Hys⁻',color:waveColors.hysteresisLeft},
  'Hys+':{tex:String.raw`\mathcal{H}\mathrm{ys}^+`,name:'Histerese direita',label:'Hys⁺',color:waveColors.hysteresisRight},
}
function splitProjection(points, side, p) {
  const result = []
  let segment = []
  const flush = () => { if (segment.length > 1) result.push(segment); segment = [] }
  for (const q of points) {
    const tau = Array.isArray(q) ? q[0] : q?.tau
    const Y = Array.isArray(q) ? q[1] : (q?.Y ?? 0)
    const zc = Array.isArray(q) ? q[2] : q?.zc
    if (![tau,Y,zc].every(Number.isFinite)) { flush(); continue }
    const z = zFromZc(zc)
    const state = Number.isFinite(z) ? waveState(tau,Y,z,p) : null
    const uv = state?.kind === 'regular' ? (side === 'minus' ? state.Um : state.Up) : null
    if (!uv || !uv.every(Number.isFinite)) { flush(); continue }
    segment.push({u:uv[0],v:uv[1]})
  }
  flush()
  return result
}
function coincidencePaths(boundary){
  const segments=[]
  const edges=new Set()
  for(let i=0;i+1<boundary.length;i+=2){
    const a=boundary[i],b=boundary[i+1]
    if(!finitePoint(a)||!finitePoint(b))continue
    const key=[a.join(','),b.join(',')].sort().join('|')
    if(edges.has(key))continue
    edges.add(key)
    segments.push([a,b])
  }
  return stitchBtSegments(segments,1e-8)
}
export function sharedProjectedLoci(p,{tauMin,tauMax,YMin,YMax}) {
  const boundary = characteristicMesh(p,tauMin,tauMax).boundary
  const coincidence=coincidencePaths(boundary)
  const ds = doubleSonicGeometry(p,{tauMin,tauMax,YMin,YMax}).map(x=>x.points).filter(Boolean)
  const j = inflectionGeometry(p,{tauMin,tauMax})
    .filter(path=>Array.isArray(path)&&path.length>=2)
    .map(path=>path.map(q=>({tau:q.tau,Y:0,zc:q.zc})))
  return [projectLocus('E',coincidence,p),projectLocus('DS',ds,p),projectLocus('J',j,p)]
}

const projectLocus=(id,paths,p)=>({id,...locusPresentation[id],paths,projected:{
  minus:paths.flatMap(path=>splitProjection(path,'minus',p)),
  plus:paths.flatMap(path=>splitProjection(path,'plus',p)),
}})

export function projectedHysteresisLoci(p,{radial=false}={}){
  if(radial){
    const {minus,plus}=hysteresisDiskProjection(p)
    return [
      {id:'Hys-',...locusPresentation['Hys-'],projected:{minus:plus,plus:minus}},
      {id:'Hys+',...locusPresentation['Hys+'],projected:{minus,plus}},
    ]
  }
  const {minus,plus}=hysteresisPaths(p,{zcLimit:.999999})
  return [projectLocus('Hys-',minus,p),projectLocus('Hys+',plus,p)]
}

function projectedAffineLocus(id,lines,p,window){
  const projected=Object.fromEntries(['minus','plus'].map(side=>[side,lines.flatMap(line=>{
    const [segment]=splitProjection(line,side,p)
    return segment?clipStateLine(segment[0],segment[1],window):[]
  })]))
  return {id,...locusPresentation[id],projected}
}

/** The state-plane line through a and b, clipped to the window (or sampled to infinity in the radial view). */
function clipStateLine(a,b,{uMin,uMax,vMin,vMax,radial}){
  const du=b.u-a.u,dv=b.v-a.v
  if(Math.hypot(du,dv)<1e-12)return []
  if(radial){
    const length=Math.hypot(du,dv),u=du/length,v=dv/length
    const along=a.u*u+a.v*v
    const baseU=a.u-along*u,baseV=a.v-along*v
    const scale=Math.hypot(1,baseU,baseV)
    const samples=Array.from({length:95},(_,i)=>{
      const t=scale*Math.tan(Math.PI*((i+1)/96-.5))
      return {u:baseU+t*u,v:baseV+t*v}
    })
    return [[{u:-u,v:-v,atInfinity:true},...samples,{u,v,atInfinity:true}]]
  }
  let start=-Infinity,end=Infinity
  for(const [value,delta,min,max] of [[a.u,du,uMin,uMax],[a.v,dv,vMin,vMax]]){
    if(Math.abs(delta)<1e-12){
      if(value<min||value>max)return []
      continue
    }
    const t1=(min-value)/delta,t2=(max-value)/delta
    start=Math.max(start,Math.min(t1,t2))
    end=Math.min(end,Math.max(t1,t2))
  }
  return start<end?[[start,end].map(t=>({u:a.u+t*du,v:a.v+t*dv}))]:[]
}

export function projectedDoubleSonicLocus(p,window){
  const lines=doubleSonicBasePoints(p).map(({tau,zc})=>[[tau,0,zc],[tau,1,zc]])
  return projectedAffineLocus('DS',lines,p,window)
}

export function projectedCoincidenceLocus(p,radial){
  const analytic=coincidenceStatePaths(p)
  if(!analytic?.length)return null
  const paths=radial?analytic:analytic.map(path=>path.filter(point=>!point.atInfinity))
  return {id:'E',...locusPresentation.E,projected:{minus:paths,plus:paths}}
}

export function projectedSecondaryBifurcationLoci(p,window){
  // Found in the state plane directly, so the invariant direction at z = ∞ is not lost.
  const loci=secondaryBifurcationStateLines(p)
  return [['B-',loci.left],['B+',loci.right]].map(([id,bySide])=>({id,...locusPresentation[id],
    projected:Object.fromEntries(['minus','plus'].map(side=>[side,bySide[side].flatMap(({point:[u,v],direction:[du,dv]})=>
      clipStateLine({u,v},{u:u+du,v:v+dv},window))]))}))
}

export function projectedBtDiskLoci(p,{radial=true}={}){
  const result=btDiskProjection(p)
  if(!result)return null
  if(!radial&&!Object.values(result).some(paths=>paths.some(path=>path.some(point=>point.atInfinity))))return null
  const finitePaths=paths=>radial?paths:paths.map(path=>path.filter(point=>!point.atInfinity))
  const minus=finitePaths(result.minus),plus=finitePaths(result.plus)
  return [
    {id:'BT-',...locusPresentation['BT-'],projected:{minus,plus}},
    {id:'BT+',...locusPresentation['BT+'],projected:{minus:plus,plus:minus}},
  ]
}

export function projectedBtLoci(p,window,{btCurveMode='continuation',sonicMeshMode}={}){
  const raw=sonicSurfaceTriangles(p,{...window,side:'minus',diagnostics:false})
  const mesh=sonicMeshMode==='edge-flip'?flipSonicEdgesExperimental(raw,p,'minus'):raw
  const sampled={positions:Float32Array.from(mesh.positions),indices:Uint32Array.from(mesh.indices)}
  // The mesh supplies seeds; its vertical bounds belong to the surfaces and
  // must not stop the continuation of the BT curve (as in the 3D view).
  const minus=btMinusPaths(partitionSonicMesh(sampled,p,'minus').bt,p,{...window,YMin:-Infinity,YMax:Infinity},btCurveMode)
  return projectBtPaths(minus,p)
}

export function projectBtPaths(minus,p){
  return [projectLocus('BT-',minus,p),projectLocus('BT+',reflectBtPaths(minus),p)]
}

/** Bound canonical fibre coordinates using the state viewport, not the 3D window. */
export function stateInflectionProjection(p,window,{radial=false}={}){
  const analytic=inflectionStatePaths(p)
  if(analytic)return radial?analytic:analytic.map(path=>path.filter(point=>!point.atInfinity))
  const corners=[[window.uMin,window.vMin],[window.uMin,window.vMax],[window.uMax,window.vMin],[window.uMax,window.vMax]]
  let tauMin=Infinity,tauMax=-Infinity
  for(let i=0;i<=1440;i++){
    const f=waveState(0,0,zFromZc(-.999999+1.999998*i/1440),p)
    if(f.kind!=='regular')continue
    const [a,b]=f.tangent,den=a*a+b*b
    for(const [u,v] of corners){
      const tau=((u-f.base[0])*a+(v-f.base[1])*b)/den
      tauMin=Math.min(tauMin,tau);tauMax=Math.max(tauMax,tau)
    }
  }
  if(!Number.isFinite(tauMin+tauMax))return []
  const margin=Math.max(.1,(tauMax-tauMin)*.15)
  const paths=inflectionGeometry(p,{tauMin:tauMin-margin,tauMax:tauMax+margin,nTau:240,nZ:720,zcMin:-.999999,zcMax:.999999})
  const branches=stitchBtSegments(paths.map(segment=>segment.map(({tau,zc})=>[tau,0,zc])),1e-8)
  return branches.flatMap(path=>splitProjection(path,'plus',p))
}
