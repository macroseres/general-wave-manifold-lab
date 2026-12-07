import {admissibilityModel,defaultAdmissibilityModel,waveCriteria} from './admissibilityModel.js'

const certificationLabels={
  'two-rarefactions':'duas rarefações',
  'rarefaction-contact':'rarefação e contato',
  'two-contacts':'dois contatos',
}
const criterionNames={lax:'Lax',liu:'Liu'}

const validatedReason=(validation,model)=>validation.criterion==='two-rarefactions'?
  'Duas rarefações, estado intermediário e ordem das velocidades validados com limites intervalares.':
  validation.criterion==='two-contacts'?
    'Dois contatos e ordem das velocidades validados com limites intervalares.':
    validation.criterion==='rarefaction-contact'?
      'Rarefação, contato e ordem das velocidades validados com limites intervalares.':
      model.id==='liu'?`Existência de uma solução ${validation.pattern??'KR'} admissível por Liu validada com limites intervalares.`:
        `Existência de uma solução ${validation.pattern??'KR'} validada com limites intervalares; Lax e Liu também ficam certificados.`

const violationReason=(key,wave,criterion)=>key==='liu'?
  criterion.reason==='continuous-liu-violation'?`Onda ${wave.index+1}: violação de Liu no arco contínuo`:
    `Onda ${wave.index+1}: violação amostrada de Liu`:
  criterion.reason==='family-mismatch'?`Onda ${wave.index+1}: o choque não satisfaz Lax da família indicada`:
    `Onda ${wave.index+1}: choque fora das desigualdades de Lax (${criterion.reason})`

/**
 * Triage of the necessary checks of a classified chain under an admissibility model.
 * Never removes a candidate. Only interval proofs produce 'validated'.
 */
export function assessWaveChain(classification,modelId=defaultAdmissibilityModel){
  const model=admissibilityModel(modelId)
  if(!classification)return {status:'inconclusive',model:model.id,criteria:[],notes:[],reasons:['Diagnóstico indisponível']}
  const waves=classification.waves??[]
  const criteria=waves.map(waveCriteria)
  const base={model:model.id,criteria}
  const required=new Set(model.requires)
  const notes=[]
  waves.forEach((wave,index)=>{
    for(const [key,criterion] of Object.entries(criteria[index]))
      if(!required.has(key)&&criterion.status==='violated')
        notes.push(`${violationReason(key,wave,criterion)} · não exigido pelo modelo ${model.short}`)
  })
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
    for(const key of ['liu','lax'])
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
