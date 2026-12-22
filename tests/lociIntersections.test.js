import test from 'node:test'
import assert from 'node:assert/strict'
import {groupProjectedPoints,lociIntersections,projectManifoldPoint} from '../src/geometry/lociIntersections.js'
import {inflectionCoincidenceStatePoints} from '../src/geometry/sonic/btDiskProjection.js'
import {projectedBtDiskLoci,projectedDoubleSonicLocus,projectedHysteresisLoci,projectedSecondaryBifurcationLoci,stateInflectionProjection} from '../src/geometry/sharedProjectedLoci.js'

const zero={a00:0,b00:0,a10:0,a01:0,b10:0,b01:0,a20:0,a11:0,a02:0,b20:0,b11:0,b02:0}
const fluxes=[
  {...zero,a20:4.5,a02:.5,b11:1,b02:-.1,b10:1},
  {...zero,a20:-1,a02:.5,b11:1,b02:.3,b10:1},
  {...zero,a20:1,a11:.3,a02:-.8,b20:.4,b11:-.7,b02:.5,a10:.1,a01:.4,b10:-.3,b01:.2},
]
const window={uMin:-4,uMax:4,vMin:-4,vMax:4}
const distance=(paths,{u,v})=>{
  let best=Infinity
  for(const path of paths)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    if(a.atInfinity||b.atInfinity)continue
    const du=b.u-a.u,dv=b.v-a.v,size=du*du+dv*dv
    const t=size?Math.max(0,Math.min(1,((u-a.u)*du+(v-a.v)*dv)/size)):0
    best=Math.min(best,Math.hypot(a.u+t*du-u,a.v+t*dv-v))
  }
  return best
}

test('each projected intersection lies on both projected curves',()=>{
  const kinds=new Set()
  for(const p of fluxes){
    const inflection=stateInflectionProjection(p,window)
    const curves=Object.fromEntries([projectedDoubleSonicLocus(p,window),
      ...(projectedBtDiskLoci(p,{radial:true})??[]),...projectedHysteresisLoci(p),
      ...projectedSecondaryBifurcationLoci(p,window)].map(({id,projected})=>[id,projected]))
    curves.J={minus:inflection,plus:inflection}
    const points=lociIntersections(p)
    assert.equal(new Set(points.map(({id})=>id)).size,points.length)
    for(const point of points)for(const side of ['minus','plus']){
      const state=projectManifoldPoint(point,p,side)
      assert.ok(state,point.id)
      if(Math.abs(state.u)>3.9||Math.abs(state.v)>3.9)continue
      kinds.add(point.kind)
      for(const locus of point.loci)assert.ok(distance(curves[locus][side],state)<3e-3,
        `${point.id} ${side} ${locus}: ${distance(curves[locus][side],state)}`)
    }
  }
  assert.deepEqual([...kinds].sort(),['doubleSonic','doubleSonicBtMinus','doubleSonicBtPlus','hysteresisBtMinus',
    'hysteresisBtPlus','hysteresisSecondaryMinus','hysteresisSecondaryPlus'])
})

test('exchanging the projections exchanges the left and right points',()=>{
  for(const p of fluxes){
    const points=lociIntersections(p)
    for(const left of points.filter(({id})=>/minus|left/.test(id))){
      const right=points.find(({id})=>id===left.id.replace('minus','plus').replace('left','right'))
      const a=projectManifoldPoint(left,p,'minus'),b=projectManifoldPoint(right,p,'plus')
      assert.ok(Math.hypot(a.u-b.u,a.v-b.v)<1e-8,left.id)
    }
  }
})

test('points with one projection share a marker that keeps every label',()=>{
  const p=fluxes[1]
  const items=[...inflectionCoincidenceStatePoints(p).map(({index,tex,point})=>({id:`j-e-${index}`,label:tex,point,color:'#fff'})),
    ...lociIntersections(p).filter(({kind})=>kind==='hysteresisBtMinus')
      .map(point=>({...point,point:projectManifoldPoint(point,p,'minus')}))]
  const groups=groupProjectedPoints(items)
  assert.equal(items.length,5)
  assert.equal(groups.length,3)
  assert.equal(groups.flatMap(({members})=>members).length,5)
  assert.match(groups[0].tex,/^J_\{1,\\mathcal E\},\\;\\mathrm\{BT\}/)
})
