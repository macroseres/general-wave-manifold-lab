import {doubleSonicBasePoints,doubleSonicBtIntersection} from '../math/sonic/intersections.js'
import {waveState} from '../math/manifold/waveState.js'
import {zFromZc} from '../math/charts/zChart.js'
import {hysteresisPaths} from './sonic/hysteresis.js'
import {secondaryBifurcationLines} from './state/secondaryBifurcation.js'

/**
 * Where two of the curves DS, J, BT±, B± and Hys± meet on the wave manifold.
 * Found on the whole manifold, so a point keeps its index, its id and its label
 * in the 3D scene (which shows only those in its window) and in the state plane.
 * `loci` names the two curves the point lies on.
 */
export function lociIntersections(p){
  const doubleSonic=doubleSonicBasePoints(p,{zcMin:-.999999,zcMax:.999999}).map(({tau,zc})=>({tau,Y:0,zc}))
  const hysteresis=hysteresisPaths(p,{zcLimit:.999999,includeBt:true})
  const secondary=secondaryBifurcationLines(p)
  return [
    ...doubleSonic.map((point,index)=>({...point,id:`ds-j-${index}`,kind:'doubleSonic',loci:['DS','J'],
      label:String.raw`J_{${index+1},\mathrm{DS}}`,
      inspectionLabel:'Interseção da dupla sônica com a inflexão'})),
    ...doubleSonic.flatMap((base,index)=>['minus','plus'].flatMap(side=>{
      const point=doubleSonicBtIntersection(base,p,side)
      if(!point)return []
      const minus=side==='minus'
      return [{...point,id:`ds-bt-${side}-${index}`,kind:minus?'doubleSonicBtMinus':'doubleSonicBtPlus',
        loci:['DS',minus?'BT-':'BT+'],
        label:String.raw`\mathrm{BT}_{${index+1},\mathrm{DS}}^{${minus?'-':'+'}}`,
        inspectionLabel:minus?'Interseção da dupla sônica com Bogdanov–Takens à esquerda':
          'Interseção da dupla sônica com Bogdanov–Takens à direita'}]
    })),
    ...Object.entries(hysteresis.bt).flatMap(([side,points])=>points.map((point,index)=>{
      const minus=side==='minus'
      return {...point,id:`hys-bt-${side}-${index}`,kind:minus?'hysteresisBtMinus':'hysteresisBtPlus',
        loci:minus?['Hys-','BT-']:['Hys+','BT+'],
        label:String.raw`\mathrm{BT}_{${index+1},\mathrm{Hys}}^{${minus?'-':'+'}}`,
        inspectionLabel:minus?'Interseção da histerese com Bogdanov–Takens à esquerda':
          'Interseção da histerese com Bogdanov–Takens à direita'}
    })),
    ...['left','right'].flatMap(side=>{
      const left=side==='left'
      return hysteresis.secondaryCandidates.flatMap(({tau,Y:rightY,zc})=>{
        const Y=left?-rightY:rightY
        const onBranch=secondary[side].some(line=>Math.abs(line.zc-zc)<1e-9&&
          Math.abs(line.offset+line.slope*tau-Y)<1e-6*Math.max(1,Math.abs(Y)))
        return onBranch?[{tau,Y,zc}]:[]
      }).map((point,index)=>({...point,id:`hys-b-${side}-${index}`,
        kind:left?'hysteresisSecondaryMinus':'hysteresisSecondaryPlus',
        loci:left?['Hys-','B-']:['Hys+','B+'],
        label:String.raw`\mathcal B_{${index+1},\mathrm{Hys}}^{${left?'-':'+'}}`,
        inspectionLabel:left?'Interseção da histerese com a bifurcação secundária à esquerda':
          'Interseção da histerese com a bifurcação secundária à direita'}))
    }),
  ]
}

/** The state {u,v} of a point of the manifold under π₋ ('minus') or π₊ ('plus'), or null. */
export function projectManifoldPoint({tau,Y,zc},p,side){
  const state=waveState(tau,Y,zFromZc(zc),p)
  const uv=state.kind==='regular'?(side==='minus'?state.Um:state.Up):null
  return uv?.every(Number.isFinite)?{u:uv[0],v:uv[1]}:null
}

/**
 * One marker per state: distinct points of the manifold can have the same
 * projection (a BT∩Hys point falls on J∩E), and then share marker and label.
 */
export function groupProjectedPoints(points){
  const groups=[]
  for(const item of points){
    const {u,v}=item.point
    const group=groups.find(({point})=>Math.hypot(point.u-u,point.v-v)<1e-6*(1+Math.hypot(u,v)))
    if(group)group.members.push(item)
    else groups.push({key:item.id,point:item.point,color:item.color,members:[item]})
  }
  return groups.map(group=>({...group,tex:group.members.map(({label})=>label).join(String.raw`,\;`)}))
}
