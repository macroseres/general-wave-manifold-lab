import * as I from '../numerics/outwardInterval.js'
import {axisReflections,isIdentityReflection,reflectAxesFlux,reflectAxesState} from '../flux/axisReflection.js'

// Several interval proofs use one fixed chart: a fan read along one state
// axis, or a Hugoniot direction z=du/dv. Signed permutations of the axes keep
// speeds, families and every admissibility inequality, so a proof that fails
// only because of its chart is retried in each reflected frame.

const isState=U=>Array.isArray(U)&&U.length===2&&U.every(Number.isFinite)
const mapState=(U,t)=>isState(U)?reflectAxesState(U,t):U
const mapStates=(list,t)=>Array.isArray(list)?list.map(U=>mapState(U,t)):list

/** Reflect every state the validators read; speeds are left unchanged. */
export function reflectCandidate(candidate,t){
  const mapped={...candidate,left:mapState(candidate.left,t),right:mapState(candidate.right,t),
    middle:mapState(candidate.middle,t)}
  if(Array.isArray(candidate.states))mapped.states=mapStates(candidate.states,t)
  if(Array.isArray(candidate.fanStates))mapped.fanStates=mapStates(candidate.fanStates,t)
  if(Array.isArray(candidate.segments))mapped.segments=candidate.segments.map(segment=>({...segment,
    from:mapState(segment.from,t),to:mapState(segment.to,t),
    ...(Array.isArray(segment.states)?{states:mapStates(segment.states,t)}:{})}))
  if(Array.isArray(candidate.fans))mapped.fans=candidate.fans.map(fan=>({...fan,
    ...(Array.isArray(fan.states)?{states:mapStates(fan.states,t)}:{})}))
  return mapped
}

/** Map an interval enclosure of a state into a reflected frame. */
export function reflectEnclosure(enclosure,{swap,signs:[su,sv]}){
  const [x,y]=swap?[enclosure[1],enclosure[0]]:enclosure
  return [su<0?I.neg(x):x,sv<0?I.neg(y):y]
}

/** Map an interval enclosure of a reflected state back to the original axes. */
export function unreflectEnclosure(enclosure,{swap,signs:[su,sv]}){
  if(!Array.isArray(enclosure)||enclosure.length!==2)return enclosure
  const [x,y]=[su<0?I.neg(enclosure[0]):enclosure[0],sv<0?I.neg(enclosure[1]):enclosure[1]]
  return swap?[y,x]:[x,y]
}

const unreflectProof=(proof,t)=>({...proof,
  middleState:unreflectEnclosure(proof.middleState,t),
  ...(proof.sonicState?{sonicState:unreflectEnclosure(proof.sonicState,t)}:{}),
  axisReflection:t})

// Endpoints of every rarefaction the proofs integrate, with its family.
function fanDisplacements(candidate){
  const fans=[]
  const push=(family,from,to)=>{if(isState(from)&&isState(to))fans.push({family,delta:[to[0]-from[0],to[1]-from[1]]})}
  for(const fan of candidate.fans??[])push(fan.family,fan.states?.[0],fan.states?.at(-1))
  if(!candidate.fans&&Array.isArray(candidate.fanStates)&&(candidate.kind==='rarefaction-shock'||candidate.kind==='shock-rarefaction'))
    push(candidate.kind==='rarefaction-shock'?'slow':'fast',candidate.fanStates[0],candidate.fanStates.at(-1))
  for(const segment of candidate.segments??[])if(segment.type==='rarefaction')push(segment.family,segment.from,segment.to)
  return fans
}

/** Frames worth trying, best first. The proofs read a slow fan along
 * increasing v and a fast fan along increasing u, so each fan fixes the sign
 * of its axis; frames that contradict a fan fail after their expensive
 * Taylor flows and are skipped. Both axis orders are kept: which chart has
 * no pole is not known in advance. Without fans only the axis order matters.
 */
export function candidateAxisFrames(candidate){
  const fans=fanDisplacements(candidate)
  if(!fans.length)return axisReflections.filter(t=>t.signs[0]===1&&t.signs[1]===1)
  const score=t=>fans.reduce((sum,{family,delta})=>{
    const [du,dv]=reflectAxesState(delta,t)
    return sum+(family==='slow'?dv>0:du>0)
  },0)
  const best=Math.max(...axisReflections.map(score))
  return axisReflections.filter(t=>score(t)===best)
}

const caches=new WeakMap()

/** Run a validator in the original frame, then in the reflected frames
 * chosen by `candidateAxisFrames`. `accept` decides whether a result is a
 * proof; the original-frame result is returned when no frame gives one.
 * Results are cached per validator, candidate object and flux.
 */
export function validateInAxisFrames(validator,candidate,p,{accept=proof=>proof?.status==='validated'}={}){
  if(!candidate||typeof candidate!=='object')return validator(candidate,p)
  let byCandidate=caches.get(validator)
  if(!byCandidate)caches.set(validator,byCandidate=new WeakMap())
  const key=JSON.stringify(p),cached=byCandidate.get(candidate)
  if(cached?.key===key){if(cached.error)throw cached.error;return cached.result}
  let original,firstError,result
  const frames=candidateAxisFrames(candidate)
  for(const t of [axisReflections[0],...frames.filter(t=>!isIdentityReflection(t))]){
    const identity=isIdentityReflection(t)
    let proof
    try{proof=validator(identity?candidate:reflectCandidate(candidate,t),identity?p:reflectAxesFlux(p,t))}
    catch(error){firstError??=error;continue}
    if(identity)original=proof
    if(accept(proof)){result=identity?proof:unreflectProof(proof,t);break}
  }
  if(result===undefined&&original===undefined&&firstError){
    byCandidate.set(candidate,{key,error:firstError})
    throw firstError
  }
  result??=original??null
  byCandidate.set(candidate,{key,result})
  return result
}
