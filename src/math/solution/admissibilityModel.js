/**
 * Admissibility model A of the traditional construction (CADEIAS_E_ADMISSIBILIDADE §1):
 * which conditions each kind of wave must satisfy. The model selects among the
 * candidates found by the search; it never creates or removes a candidate.
 *
 */
import {entropyProduction,entropyProductionInterval,evaluate} from '../entropy/polynomialEntropy.js'
import {interval} from '../numerics/outwardInterval.js'
import {identityViscosity,viscousProfile} from '../viscous/viscousProfile.js'

export const admissibilityModels=Object.freeze([
  {id:'liu',label:'Liu (inclui Lax)',short:'Liu',available:true,requires:Object.freeze(['lax','liu']),
    description:'Choques ordinários satisfazem Lax e o critério de Liu ao longo do arco de Hugoniot; junções sônicas usam Lax não estrito.'},
  {id:'lax',label:'Lax',short:'Lax',available:true,requires:Object.freeze(['lax']),
    description:'Cada choque ordinário satisfaz as desigualdades estritas de Lax da sua família nos extremos. Liu é apenas informado.'},
  {id:'weak',label:'Sem seleção (solução fraca)',short:'solução fraca',available:true,requires:Object.freeze([]),
    description:'Somente Rankine–Hugoniot, leques expansivos e ordem das velocidades. A busca atual constrói principalmente choques de Lax; outras soluções fracas podem não aparecer.'},
  {id:'entropy',label:'Par de entropia (η, q)',short:'entropia',available:true,requires:Object.freeze(['entropy']),
    description:'Cada choque satisfaz $q(U_+)-q(U_-)-\\sigma(\\eta(U_+)-\\eta(U_-))\\le 0$ para um par polinomial $(\\eta,q)$ com η estritamente convexa, provada por intervalos, numa caixa que contém todos os estados do problema.'},
  {id:'viscous-profile',label:'Perfil viscoso (B = I)',short:'perfil viscoso',available:true,requires:Object.freeze(['viscousProfile']),
    description:'Cada choque é limite de ondas viajantes de $U_t+F(U)_x=U_{xx}$: a EDO $U\'=F(U)-F(U_-)-\\sigma(U-U_-)$ tem órbita de U₋ a U₊. Admite choques transicionais (sela–sela). Evidência numérica, sem prova intervalar.'},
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
    // Sonic jump: Lax holds only weakly, and only when the jump is sonic on
    // its stored side, compressive in its family and transverse in the other.
    if(wave.sonicLax)return wave.sonicLax.passes
      ?{status:'satisfied',certified:false,weak:true}
      :{status:'violated',certified:false,reason:wave.sonicLax.status}
    return {status:'unknown',certified:false}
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

const pointBox=U=>U.map(x=>interval(x))
// The displayed state is a rounded copy of the proved one; accept the proof box when it
// lies within the display tolerance used by the validators (1e-5 relative).
const nearBox=(U,box)=>Array.isArray(box)&&box.length===2&&U.every((x,i)=>Array.isArray(box[i])&&
  box[i][0]-1e-5*(1+Math.abs(x))<=x&&x<=box[i][1]+1e-5*(1+Math.abs(x)))
/** Interval data of a jump when an interval proof of the chain supplies them. */
function jumpEnclosure(wave,{validation,dataStates}={}){
  const speed=wave?.admissibility?.liu?.speedEnclosure
  if(validation?.status!=='validated'||!Array.isArray(speed))return null
  const boxes=[validation.middleState,validation.sonicState,...(validation.sonicStates??[])]
  const endpoint=U=>dataStates?.some(D=>D&&D[0]===U[0]&&D[1]===U[1])?pointBox(U):
    boxes.find(box=>nearBox(U,box))??null
  const from=endpoint(wave.from),to=endpoint(wave.to)
  return from&&to?{from,to,speed}:null
}

/** Entropy inequality of one jump for a declared pair (η, q). */
function entropyCriterion(wave,pair,context={}){
  if(!wave||(wave.type!=='shock'&&wave.type!=='contact'))return {status:'not-applicable',certified:false}
  if(!pair?.eta)return {status:'unknown',certified:false,reason:'no-entropy-pair'}
  const {from,to,speed}=wave
  if(!Array.isArray(from)||!Array.isArray(to)||!Number.isFinite(speed))return {status:'unknown',certified:false,reason:'missing-jump-data'}
  const production=entropyProduction(pair,from,to,speed)
  const scale=1+Math.abs(evaluate(pair.q,from))+Math.abs(evaluate(pair.q,to))+
    Math.abs(speed)*(Math.abs(evaluate(pair.eta,from))+Math.abs(evaluate(pair.eta,to)))
  const tolerance=1e-9*scale
  const enclosure=jumpEnclosure(wave,context)
  if(enclosure){
    const bound=entropyProductionInterval(pair,enclosure.from,enclosure.to,enclosure.speed)
    if(bound[1]<=0)return {status:'satisfied',certified:true,production,bound}
    if(bound[0]>0)return {status:'violated',certified:true,production,bound,reason:'entropy-production'}
  }
  if(production<=tolerance)return {status:'satisfied',certified:false,production,tolerance,conservative:production>=-tolerance}
  return {status:'violated',certified:false,production,tolerance,reason:'entropy-production'}
}

const profileCache=new Map()
/** Viscous-profile condition of one jump; evaluated only when a flux is supplied. */
export function viscousProfileCriterion(wave,viscosity){
  if(!wave||wave.type!=='shock')return {status:'not-applicable',certified:false}
  if(!viscosity?.p)return {status:'unknown',certified:false,reason:'not-evaluated'}
  const {from,to,speed}=wave
  if(!Array.isArray(from)||!Array.isArray(to)||!Number.isFinite(speed))return {status:'unknown',certified:false,reason:'missing-jump-data'}
  const B=viscosity.B??identityViscosity
  const key=JSON.stringify([from,to,speed,B,viscosity.p])
  let profile=profileCache.get(key)
  if(!profile){
    profile=viscousProfile(from,to,speed,viscosity.p,{B})
    profileCache.set(key,profile)
    if(profileCache.size>500)profileCache.delete(profileCache.keys().next().value)
  }
  const common={certified:false,kind:profile.kind,leftType:profile.leftType,rightType:profile.rightType,relativeMiss:profile.relativeMiss,profile}
  if(profile.status==='connected')return {...common,status:'satisfied'}
  if(profile.status==='no-profile'||profile.status==='no-connection')return {...common,status:'violated',reason:profile.status}
  return {...common,status:'unknown',reason:profile.status}
}

export function waveCriteria(wave,{entropy=null,validation=null,dataStates=null,viscosity=null}={}){
  return {lax:laxCriterion(wave),liu:liuCriterion(wave),entropy:entropyCriterion(wave,entropy,{validation,dataStates}),
    viscousProfile:viscousProfileCriterion(wave,viscosity)}
}

// Two seeds of one composite chain can end a few millionths apart.
const sameState=(a,b,scale)=>Array.isArray(a)&&Array.isArray(b)&&Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-5*scale
const chainStates=candidate=>candidate?.kind==='single-wave'?[candidate.left,candidate.right]:
  candidate?.kind==='two-shock'||candidate?.kind==='transitional-chain'?candidate.states:
  candidate?[candidate.left,candidate.middle,candidate.right]:[]
/** Waves and states of a chain without its waves of negligible amplitude. */
const reducedChain=(candidate,scale)=>{
  const states=chainStates(candidate),letters=[...(candidate?.pattern??'')]
  if(letters.length!==states.length-1)return null
  const kept={letters:[],states:[states[0]]}
  letters.forEach((letter,i)=>{
    if(Math.hypot(states[i+1][0]-kept.states.at(-1)[0],states[i+1][1]-kept.states.at(-1)[1])<=1e-4*scale)return
    kept.letters.push(letter);kept.states.push(states[i+1])
  })
  kept.states[kept.states.length-1]=states.at(-1)
  return kept
}
const sameChain=(a,b)=>{
  const x=chainStates(a),y=chainStates(b)
  if(!x.length||!y.length)return false
  // One wave of each family between the same data are different solutions.
  if(a?.kind==='single-wave'&&b?.kind==='single-wave'&&a.segments?.[0]?.family!==b.segments?.[0]?.family)return false
  const scale=1+Math.max(...x.flat().filter(Number.isFinite).map(Math.abs))
  if((a?.pattern??a?.kind)===(b?.pattern??b?.kind)&&x.length===y.length&&x.every((U,i)=>sameState(U,y[i],scale)))return true
  // Chains that differ only by waves of negligible amplitude are one solution.
  const p=reducedChain(a,scale),q=reducedChain(b,scale)
  return Boolean(p&&q)&&p.letters.join('')===q.letters.join('')&&
    p.states.every((U,i)=>Math.hypot(U[0]-q.states[i][0],U[1]-q.states[i][1])<=1e-4*scale)
}

/**
 * Selection of the Riemann solution among assessed candidates under one model.
 * Numerical duplicates (same pattern and states, or the same chain once waves of
 * negligible amplitude are removed) count once.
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
