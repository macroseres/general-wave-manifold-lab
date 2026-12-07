import {admissibilityModel,defaultAdmissibilityModel,waveCriteria} from './admissibilityModel.js'

const certificationLabels={
  'two-rarefactions':'duas rarefações',
  'rarefaction-contact':'rarefação e contato',
  'two-contacts':'dois contatos',
}
const criterionNames={lax:'Lax',liu:'Liu',entropy:'de entropia',viscousProfile:'de perfil viscoso'}

const validatedReason=(validation,model)=>validation.criterion==='two-rarefactions'?
  'Duas rarefações, estado intermediário e ordem das velocidades validados com limites intervalares.':
  validation.criterion==='two-contacts'?
    'Dois contatos e ordem das velocidades validados com limites intervalares.':
    validation.criterion==='rarefaction-contact'?
      'Rarefação, contato e ordem das velocidades validados com limites intervalares.':
      model.id==='liu'?`Existência de uma solução ${validation.pattern??'KR'} admissível por Liu validada com limites intervalares.`:
        `Existência de uma solução ${validation.pattern??'KR'} validada com limites intervalares; Lax e Liu também ficam certificados.`

const profileKinds={'lax-1':'choque de Lax lento','lax-2':'choque de Lax rápido',undercompressive:'choque transicional',
  overcompressive:'choque sobrecompressivo',sonic:'choque sônico','no-profile-possible':'salto sem perfil possível'}
const violationReason=(key,wave,criterion)=>key==='viscousProfile'?
  criterion.reason==='no-profile'?`Onda ${wave.index+1}: os tipos dos equilíbrios (${criterion.leftType} → ${criterion.rightType}) não admitem perfil viscoso`:
    `Onda ${wave.index+1}: nenhuma órbita do perfil viscoso liga os extremos (${profileKinds[criterion.kind]??criterion.kind}, distância mínima relativa ${Number(criterion.relativeMiss).toExponential(1)})`:
  key==='entropy'?
  `Onda ${wave.index+1}: produção de entropia positiva (${criterion.production.toExponential(2)})${criterion.certified?', provada por intervalos':''}`:
  key==='liu'?
  criterion.reason==='continuous-liu-violation'?`Onda ${wave.index+1}: violação de Liu no arco contínuo`:
    `Onda ${wave.index+1}: violação amostrada de Liu`:
  criterion.reason==='family-mismatch'?`Onda ${wave.index+1}: o choque não satisfaz Lax da família indicada`:
    `Onda ${wave.index+1}: choque fora das desigualdades de Lax (${criterion.reason})`

/**
 * Triage of the necessary checks of a classified chain under an admissibility model.
 * Never removes a candidate. Only interval proofs produce 'validated'.
 */
export function assessWaveChain(classification,modelId=defaultAdmissibilityModel,{entropy=null,p=null,viscosity=null}={}){
  const model=admissibilityModel(modelId)
  if(!classification)return {status:'inconclusive',model:model.id,criteria:[],notes:[],reasons:['Diagnóstico indisponível']}
  const waves=classification.waves??[]
  const dataStates=[waves[0]?.from,waves.at(-1)?.to].filter(Boolean)
  const required=new Set(model.requires)
  // Profiles cost an ODE integration per shock: only evaluate them when the model asks.
  const profileContext=required.has('viscousProfile')&&p?{p,...(viscosity??{})}:null
  const criteria=waves.map(wave=>waveCriteria(wave,{entropy,validation:classification.validation,dataStates,viscosity:profileContext}))
  const base={model:model.id,criteria}
  const notes=[]
  waves.forEach((wave,index)=>{
    for(const [key,criterion] of Object.entries(criteria[index]))
      if(!required.has(key)&&criterion.status==='violated')
        notes.push(`${violationReason(key,wave,criterion)} · não exigido pelo modelo ${model.short}`)
  })
  const entropyRequired=required.has('entropy')
  if(entropyRequired&&!entropy?.eta)return {...base,status:'inconclusive',notes,
    reasons:['Nenhum par de entropia convexa disponível para a região dos estados deste problema']}
  if(classification.validation?.status==='validated'&&entropyRequired){
    const states=criteria.map(c=>c.entropy)
    const violated=states.flatMap((c,index)=>c.status==='violated'?[violationReason('entropy',waves[index],c)]:[])
    if(violated.length)return {...base,status:'incompatible',notes,reasons:violated}
    if(states.every(c=>c.status==='not-applicable'||c.status==='satisfied'&&c.certified))
      return {...base,status:'validated',certificationLabel:certificationLabels[classification.validation.criterion]??'entropia',notes,
        reasons:[validatedReason(classification.validation,model),'Desigualdade de entropia provada por intervalos em cada salto.']}
    return {...base,status:'numerically-compatible',notes,
      reasons:['Existência validada por intervalos; desigualdade de entropia verificada numericamente, sem prova intervalar em todos os saltos']}
  }
  if(classification.validation?.status==='validated'&&required.has('viscousProfile')){
    const violated=criteria.flatMap((c,index)=>c.viscousProfile.status==='violated'?[violationReason('viscousProfile',waves[index],c.viscousProfile)]:[])
    if(violated.length)return {...base,status:'incompatible',notes,reasons:violated}
    if(criteria.some(c=>c.viscousProfile.status==='unknown'))return {...base,status:'inconclusive',notes,
      reasons:['Existência validada por intervalos; perfil viscoso não determinado em pelo menos um choque']}
    return {...base,status:'numerically-compatible',notes,
      reasons:['Existência validada por intervalos; perfis viscosos encontrados numericamente em todos os choques (sem prova intervalar das órbitas)']}
  }
  if(classification.validation?.status==='validated'){
    const certificationLabel=certificationLabels[classification.validation.criterion]??
      (model.id==='liu'?'Liu':model.id==='lax'?'Lax':'solução fraca')
    return {...base,status:'validated',certificationLabel,notes,reasons:[validatedReason(classification.validation,model)]}
  }
  const reasons=[]
  if(classification.validation?.reason==='rarefaction-speed-decrease')
    reasons.push('A velocidade característica diminui junto ao estado intermediário.')
  const junctions=classification.chainGeometry?.junctions??[]
  for(const j of junctions){
    if(j.continuity?.status==='discontinuous')reasons.push(`Junção ${j.index+1}: estados descontínuos`)
    if(j.speedOrdering?.status==='reversed')reasons.push(`Junção ${j.index+1}: velocidades fora de ordem`)
  }
  waves.forEach((wave,index)=>{
    for(const key of ['liu','lax','entropy','viscousProfile'])
      if(required.has(key)&&criteria[index][key].status==='violated')reasons.push(violationReason(key,wave,criteria[index][key]))
  })
  if(reasons.length)return {...base,status:'incompatible',notes,reasons}
  const unknown=classification.construction?.status!=='numerical-candidate'||
    classification.weakSolution?.status==='unverified'||
    junctions.some(j=>j.continuity?.status==='unverified'||j.speedOrdering?.status==='unverified')||
    waves.some(w=>
      (w.type==='shock'||w.type==='contact')&&w.conservation?.status!=='numerically-compatible'||
      w.type==='rarefaction'&&w.fan?.status!=='sampled-speed-ordered')
  if(unknown)return {...base,status:'inconclusive',notes,reasons:['Uma ou mais verificações necessárias não foram concluídas']}
  const pending=[...required].filter(key=>criteria.some(c=>c[key]?.status==='unknown'))
  if(pending.length)return {...base,status:'inconclusive',notes,
    reasons:[`Critério ${pending.map(key=>criterionNames[key]).join(' e ')} não avaliado ou inconclusivo em pelo menos um choque; entropia não certificada`]}
  return {...base,status:'numerically-compatible',notes,
    reasons:[model.id==='weak'?'Rankine–Hugoniot, leques e ordem das velocidades compatíveis; nenhum critério de seleção aplicado':
      'Verificações necessárias disponíveis compatíveis; entropia não certificada']}
}
