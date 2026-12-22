import {NUMERICAL_POLICY} from '../numerics/policy.js'
import {normalized2} from '../numerics/integration.js'
import {fiberZ} from '../charts/reciprocalChart.js'
import {zcFromZ,zFromZc} from '../charts/zChart.js'
import {jacobian} from '../flux/quadraticFlux.js'
import {characteristicSpectrum} from '../characteristic/spectrum.js'
import {sonicData} from '../sonic/sonic.js'
import {rarefactionField,rarefactionFieldZ} from './field.js'

const N=NUMERICAL_POLICY.rarefaction,S=NUMERICAL_POLICY.spectrum

/** Beyond this |z_c| the integration uses the chart Z=1/z, eta=tau/Z^2: there
 * tau and 1-|z_c| vanish while the state U still moves by order one. */
const chartSwitchZc=.95

// Both charts share this interface. K is the inflection function; in the chart Z
// it is Z times the finite one, so its sign is only compared within one chart.
const finiteChart=p=>({
  id:'z',
  to:q=>({tau:q.tau,zc:q.zc}),
  from:q=>q,
  spectrum:q=>characteristicSpectrum(q.tau,zFromZc(q.zc),p),
  K:q=>sonicData(q.tau,zFromZc(q.zc),p).K,
  orientation:()=>1,
  field:q=>{
    const f=rarefactionField(q.tau,zFromZc(q.zc),p)
    return f.kind==='regular'?normalized2([f.tauDot,f.zcDot],N.normalizedFieldFloor):null
  },
  add:(q,v,h)=>({tau:q.tau+h*v[0],zc:q.zc+h*v[1]}),
  norm:q=>Math.hypot(q.tau,q.zc),
  distance:(a,b)=>Math.hypot(a.tau-b.tau,a.zc-b.zc),
})

const reciprocalChart=p=>({
  id:'Z',
  // The seed may carry its exact z, which z_c no longer resolves near ±1.
  to:q=>{const Z=1/(q.z??zFromZc(q.zc));return {eta:q.tau/(Z*Z),Z}},
  from:q=>({tau:q.eta*q.Z*q.Z,zc:zcFromZ(1/q.Z)}),
  spectrum:({eta,Z})=>{
    const f=fiberZ(Z,eta,p)
    if(f.kind!=='regular')return {...f,branch:'undefined'}
    const J=jacobian(f.Ubar,p),s=J[0][0]+J[0][1]*Z,other=J[1][1]-J[0][1]*Z,gap=s-other
    const branch=Math.abs(gap)<=S.coincidenceRelativeTolerance*(1+Math.abs(s)+Math.abs(other))?'coincidence':gap<0?'slow':'fast'
    return {...f,s,other,gap,branch}
  },
  K:({eta,Z})=>{
    const f=fiberZ(Z,eta,p)
    if(f.kind!=='regular')return NaN
    const J=jacobian(f.Ubar,p),s=J[0][0]+J[0][1]*Z
    return (J[0][0]-s)*(p.b11+2*p.b02*Z)+(2*p.a20+p.a11*Z)*(J[1][1]-s)
      -J[0][1]*(2*p.b20+p.b11*Z)-(p.a11+2*p.a02*Z)*J[1][0]
  },
  // The two fields differ by the time change dt_Z=-z dt_z.
  orientation:q=>-Math.sign(q.Z),
  field:({eta,Z})=>{
    const f=rarefactionFieldZ(eta,Z,p)
    return f.kind==='regular'?normalized2([f.etaDot,f.ZDot],N.normalizedFieldFloor):null
  },
  add:(q,v,h)=>({eta:q.eta+h*v[0],Z:q.Z+h*v[1]}),
  norm:q=>Math.hypot(q.eta,q.Z),
  distance:(a,b)=>Math.hypot(a.eta-b.eta,a.Z-b.Z),
})

/** The chart to integrate from the point q=(tau,z_c[,z]) of the characteristic surface. */
export function rarefactionCharts(p){
  const finite=finiteChart(p),reciprocal=reciprocalChart(p)
  return q=>Math.abs(q.zc)>chartSwitchZc?reciprocal:finite
}
