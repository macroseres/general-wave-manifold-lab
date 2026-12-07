/**
 * Admissibility model A of the traditional construction (CADEIAS_E_ADMISSIBILIDADE §1):
 * which conditions each kind of wave must satisfy. The model selects among the
 * candidates found by the search; it never creates or removes a candidate.
 *
 * Entropy pairs and viscous profiles are declared for the next stages but are
 * not available yet: they must not be offered as completed criteria.
 */
export const admissibilityModels=Object.freeze([
  {id:'liu',label:'Liu (inclui Lax)',short:'Liu',available:true,requires:Object.freeze(['lax','liu']),
    description:'Choques ordinários satisfazem Lax e o critério de Liu ao longo do arco de Hugoniot; junções sônicas usam Lax não estrito.'},
  {id:'lax',label:'Lax',short:'Lax',available:true,requires:Object.freeze(['lax']),
    description:'Cada choque ordinário satisfaz as desigualdades estritas de Lax da sua família nos extremos. Liu é apenas informado.'},
  {id:'weak',label:'Sem seleção (solução fraca)',short:'solução fraca',available:true,requires:Object.freeze([]),
    description:'Somente Rankine–Hugoniot, leques expansivos e ordem das velocidades. A busca atual constrói principalmente choques de Lax; outras soluções fracas podem não aparecer.'},
  {id:'entropy',label:'Par de entropia (η, q)',short:'entropia',available:false,requires:Object.freeze(['entropy']),
    description:'Desigualdade q[U]−σ[η]≤0 em cada choque para um par de entropia declarado. Em preparação.'},
  {id:'viscous-profile',label:'Perfil viscoso',short:'perfil viscoso',available:false,requires:Object.freeze(['viscousProfile']),
    description:'Existência de perfil viscoso para uma matriz de viscosidade declarada; admite choques transicionais. Em preparação.'},
])

export const defaultAdmissibilityModel='liu'

export function admissibilityModel(id){
  const model=admissibilityModels.find(q=>q.id===id)
  return model?.available?model:admissibilityModels.find(q=>q.id===defaultAdmissibilityModel)
}

const familyIndex={slow:1,fast:2}

/** Lax condition of one classified wave, read from its endpoint spectra.
 * satisfied/violated/unknown/not-applicable; certified only when an interval proof exists.
 */
export function laxCriterion(wave){
  if(!wave||wave.type!=='shock')return {status:'not-applicable',certified:false}
  const reported=wave.admissibility?.lax?.status
  if(reported==='validated-strict-lax'||reported==='validated-sonic-endpoints')
    return {status:'satisfied',certified:true,weak:reported==='validated-sonic-endpoints'}
  const spectral=wave.spectral
  if(wave.sonicSide){
    // Internal jump of a composite: one endpoint is sonic, Lax holds only weakly.
    return spectral?.kind==='sonic-boundary'||spectral?.kind==='spectral-interior'&&spectral.family
      ?{status:'satisfied',certified:false,weak:true}:{status:'unknown',certified:false}
  }
  if(spectral?.kind!=='spectral-interior')
    return {status:'unknown',certified:false,reason:spectral?.kind??'missing-spectra'}
  if(!spectral.family)return {status:'violated',certified:false,reason:spectral.name}
  const expected=familyIndex[wave.family]
  if(expected&&expected!==spectral.family)return {status:'violated',certified:false,reason:'family-mismatch'}
  return {status:'satisfied',certified:false}
}

const liuViolations=new Set(['continuous-liu-violation','sampled-violation-detected'])
const liuSatisfied=new Set(['continuous-liu-compatible','no-sampled-violation'])

/** Liu condition of one classified wave from the evidence already attached by the classifier. */
export function liuCriterion(wave){
  if(!wave||wave.type!=='shock')return {status:'not-applicable',certified:false}
  const status=wave.admissibility?.liu?.status
  if(status==='validated-liu')return {status:'satisfied',certified:true}
  if(liuViolations.has(status))return {status:'violated',certified:false,reason:status}
  if(liuSatisfied.has(status))return {status:'satisfied',certified:false}
  return {status:'unknown',certified:false,reason:status??'not-evaluated'}
}

export function waveCriteria(wave){
  return {lax:laxCriterion(wave),liu:liuCriterion(wave)}
}

const sameState=(a,b,scale)=>Array.isArray(a)&&Array.isArray(b)&&Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-6*scale
const chainStates=candidate=>candidate?.kind==='two-shock'?candidate.states:
  candidate?[candidate.left,candidate.middle,candidate.right]:[]
const sameChain=(a,b)=>{
  if((a?.pattern??a?.kind)!==(b?.pattern??b?.kind))return false
  const x=chainStates(a),y=chainStates(b)
  if(x.length!==y.length||!x.length)return false
  const scale=1+Math.max(...x.flat().filter(Number.isFinite).map(Math.abs))
  return x.every((U,i)=>sameState(U,y[i],scale))
}

/**
 * Selection of the Riemann solution among assessed candidates under one model.
 * Numerical duplicates (same pattern and states) count once.
 */
export function selectRiemannSolutions(candidates,assessments){
  const distinct=(indices,earlier=[])=>indices.filter((index,k)=>![...earlier,...indices.slice(0,k)].some(j=>sameChain(candidates[j],candidates[index])))
  const indicesWith=status=>assessments.flatMap((a,i)=>a?.status===status?[i]:[])
  const validated=distinct(indicesWith('validated'))
  const compatible=distinct(indicesWith('numerically-compatible'),validated)
  const inconclusive=indicesWith('inconclusive')
  const incompatible=indicesWith('incompatible')
  const admissible=[...validated,...compatible]
  const status=!candidates.length?'no-candidates':
    admissible.length===0?(inconclusive.length?'undecided':'none-admissible'):
      admissible.length>1?'multiple':validated.length?'unique-validated':'unique-numerical'
  return {status,validated,compatible,inconclusive,incompatible,admissible,selected:admissible[0]??null}
}
