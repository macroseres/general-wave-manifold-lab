import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'
import {candidateSegments} from '../geometry/state/candidateStateGeometry.js'
import {waveFamilyColors} from '../config/waveColors.js'
import {classifyWaveChain} from '../math/solution/waveChainClassification.js'
import {assessWaveChain} from '../math/solution/waveChainAssessment.js'
import {admissibilityModel} from '../math/solution/admissibilityModel.js'
import {riemannCertificationReport} from '../math/solution/riemannCertificationReport.js'

const number=x=>Number.isFinite(x)?Number(x.toPrecision(6)).toString():'—'
const state=U=>U?`(${U.map(number).join(', ')})`:'—'
const names={shock:'Choque',contact:'Contato',rarefaction:'Rarefação'}
const stateEnclosure=U=>U.map(([lo,hi])=>`[${((Math.floor(lo*1e8)-1)/1e8).toFixed(8)}, ${((Math.ceil(hi*1e8)+1)/1e8).toFixed(8)}]`).join(' × ')
export const chainSegmentColor = segment => waveFamilyColors[segment.type==='contact'?'contact':segment.family] ?? '#94a3b8'

export function chainSegmentColorKeys(candidate,segments){
  const blockTypes=candidate?.blocks?.flatMap(block=>block.segments.map(()=>block.type))
  return segments.map((segment,index)=>{
    const belongsToComposite=blockTypes?.length===segments.length&&blockTypes[index]==='K'
    if(!belongsToComposite)return segment.type
    return segment.type==='rarefaction'?'compositeRarefaction':'composite'
  })
}
export const sonicJunctionLabel=(index,count)=>count===1?'U_K':`U_{K_${index+1}}`
const chainSegmentSymbols = {shock:'S',contact:'C',rarefaction:'R'}

const waveOrigins={
  'forward-hugoniot':<>Hugoniot direta de <MathLabel>U_L</MathLabel></>,
  'backward-hugoniot':<>Hugoniot retrospectiva de <MathLabel>U_R</MathLabel></>,
  'sampled-characteristic-branch':'Ramo característico da rarefação',
  'constant-direction-contact':'Reta de contato com velocidade constante',
  'state-sonic-or-hugoniot':'Relação de Hugoniot nos estados',
  'exact-hugoniot':'Locus de Hugoniot exato (parametrização racional)',
  'saddle-connection-continuation':'Conexão sela–sela seguida por continuação (B = I)',
}

export function StateChainWaveOrigins({candidate,geometry}){
  const waves=candidate?.provenance?.waves??[]
  if(!candidate)return <p className="statePanelHint">Selecione uma cadeia em Ondas para ver a origem das suas ondas.</p>
  if(!waves.length)return <p className="statePanelHint">{candidate.kind==='single-wave'?'Solução constante: não há onda.':'A cadeia selecionada não tem origem de ramo registrada.'}</p>

  const blocks=candidate.blocks
  const junctionCount=blocks?.filter(block=>block.type==='K').length??0
  const roles=candidate.kind==='single-wave'?['U_L','U_R']:candidate.kind==='transitional-chain'?['U_L',...waves.slice(1).map((_,i)=>`U_${i+1}`),'U_R']:['U_L',...(blocks?.[0]?.type==='K'?[sonicJunctionLabel(0,junctionCount)]:[]),
    'U_M',...(blocks?.[1]?.type==='K'?[sonicJunctionLabel(junctionCount-1,junctionCount)]:[]),'U_R']
  return <ol className="stateWaveOriginList" aria-label="Origem de cada onda">
    {waves.map((wave,index)=>{
      const segment=geometry.segments[index]
      const sonic=wave.type==='shock'&&segment?.sonicSide
      const origin=sonic?'Hugoniot na junção sônica':wave.type==='contact'
        ?waveOrigins['constant-direction-contact']:waveOrigins[wave.origin]??'Origem numérica não registrada'
      const speeds=segment?.speeds
      const speedStart=wave.speedStart??speeds?.[0]
      const speedEnd=wave.speedEnd??speeds?.at(-1)
      return <li key={index} style={{'--wave-origin-color':chainSegmentColor(geometry.segments[index]??{})}}>
        <strong>{wave.family==='transitional'?<MathText>{'Choque transicional · sela → sela'}</MathText>:<>{sonic?'Choque sônico':names[wave.type]} · família {wave.family==='slow'?'lenta':'rápida'}</>}</strong>
        <MathLabel>{String.raw`${roles[index]??wave.from} \to ${roles[index+1]??wave.to}`}</MathLabel>
        <span><MathText>{origin}</MathText></span>
        {Number.isFinite(wave.speed)&&<small><MathLabel>s</MathLabel> = {number(wave.speed)}</small>}
        {Number.isFinite(speedStart)&&Number.isFinite(speedEnd)&&
          <small><MathLabel>{String.raw`\lambda`}</MathLabel> = {number(speedStart)} → {number(speedEnd)}</small>}
      </li>
    })}
  </ol>
}

const diagnosticStatus={
  'numerically-compatible':'Compatível numericamente',
  'violation-detected':'Violação detectada',discontinuous:'Descontinuidade detectada',
  reversed:'Ordem invertida',unverified:'Não verificado',
  'not-applicable':'Não aplicável','necessary-rh-checks-passed':'Verificações necessárias de RH satisfeitas',
  'sampled-speed-ordered':'Velocidades amostradas ordenadas',
  'strict-endpoint-configuration':'Configuração estrita de extremos',
  'not-established':'Não estabelecido','not-evaluated':'Não avaliado',
  'sampled-violation-detected':'Violação amostrada detectada',
  'no-sampled-violation':'Sem violação nas amostras',inconclusive:'Inconclusivo',
  'continuous-liu-compatible':'Admissível pelo critério de Liu no arco contínuo, à tolerância numérica',
  'continuous-liu-violation':'Violação de Liu no arco contínuo',
  'validated-liu':'Validado em todo o arco pelo critério de Liu',
  'validated-sonic-endpoints':'Condições sônicas não estritas validadas',
  'validated-strict-lax':'Desigualdades estritas de Lax validadas',
}
const diagnosticLabel=status=>diagnosticStatus[status]??status??'Não verificado'
const entropyLabel=c=>Number.isFinite(c?.production)?
  `produção ${c.production.toExponential(2)}${c.bound?` ∈ [${c.bound[0].toExponential(2)}, ${c.bound[1].toExponential(2)}]`:''}${c.certified?' (prova intervalar)':''}`:'indisponível'
export const equilibriumNames={repeller:'repulsor',saddle:'sela',attractor:'atrator',degenerate:'degenerado',
  'repelling-focus':'foco repulsor','attracting-focus':'foco atrator',center:'centro'}
const profileKindNames={'lax-1':'Lax lento','lax-2':'Lax rápido',undercompressive:'transicional (sela–sela)',
  overcompressive:'sobrecompressivo',sonic:'sônico','no-profile-possible':'sem perfil possível'}
const profileLabel=c=>!c||c.reason==='not-evaluated'||c.status==='not-applicable'?null:
  `${equilibriumNames[c.leftType]??c.leftType??'?'} → ${equilibriumNames[c.rightType]??c.rightType??'?'} · ${profileKindNames[c.kind]??c.kind??''}${c.status==='satisfied'?' · órbita encontrada':Number.isFinite(c.relativeMiss)?` · distância mínima relativa ${c.relativeMiss.toExponential(1)}`:''}`
const criterionStatus={satisfied:'satisfeito',violated:'violado',unknown:'indeterminado'}
const criterionTag=(criterion,required)=>criterion&&criterion.status!=='not-applicable'
  ?<small> · {criterionStatus[criterion.status]}{criterion.weak?' (não estrito)':''}{required?' · exigido':' · não exigido'}</small>:null
const statuses={'not-requested':'Aguardando construção','invalid-input':'Defina os dois estados',
  'candidates-found':'Candidatos encontrados','no-candidates-found':'Nenhum candidato encontrado na busca limitada',
  'numerical-failure':'Falha numérica',inconclusive:'Busca inconclusiva','incompatible-branches':'Sem ramos elegíveis neste domínio'}
const reasons={
  'sampled-candidate':'Perfil candidato reconstruído',
  'no-constant-contact-model':'Nenhum modelo de contato retilíneo nos estados de origem',
  'contact-family-mismatch':'Modelo de contato incompatível com a família no estado de referência',
  'parallel-contact-lines':'Direções de contato paralelas; interseção isolada não obtida',
  'contact-connection-unverified':'Conexão de contato não verificada (amplitude, direção, família ou RH)',
  'no-isolated-affine-root':'Equação RH na reta de contato sem raiz isolada',
  'unanchored-curve':'Curva não ancorada no estado de referência',
  'no-sampled-intersection':'Nenhuma interseção nos segmentos amostrados',
  'fan-prefix-unverified':'Prefixo do leque não passou nas verificações de velocidade e tangente',
  'no-sampled-composite-curve':'Nenhuma curva composta com pelo menos duas amostras obtida',
  'intersection-refinement-failed':'Refinamento local da interseção não concluído',
  'sonic-endpoint-unverified':'Extremo do salto sônico não coincide com a conexão',
  'sonic-shock-unverified':'RH, condição sônica ou Lax não estrito não verificados no salto interno',
  'duplicate-middle':'Conexão duplicada já registrada',
  'family-lax-unverified':'Famílias lenta → rápida ou Lax de extremos não verificados',
  'family-order-unverified':'Ordenação das famílias não verificada',
  'speed-ordering-unverified':'Ordenação das velocidades não verificada',
  'strict-lax-failed':'Lax estrito de extremos não satisfeito',
  'strict-lax-endpoint-candidate':'Lax estrito de extremos compatível numericamente',
  'rankine-hugoniot-unverified':'Rankine–Hugoniot não verificado',
  'ordered-rh-candidate':'RH e ordenação de velocidades compatíveis numericamente',
  'line-search-failed':'O corretor não conseguiu reduzir o resíduo',
  'off-sampled-arc':'A raiz corrigida ficou fora do arco amostrado',
  unbracketed:'A busca não delimitou a raiz no intervalo',
  'unrefined-middle':'Estado intermediário sem refinamento concluído',
  'unverified-chain':'A cadeia não passou nos requisitos para reconstruir o perfil',
  'refined-candidate':'Refinamento concluído numericamente',
  'sampled-fan-ordered':'Velocidades do leque ordenadas nas amostras',
}
const reason=value=>reasons[value]??statuses[value]??value
const reportSummary=report=>report.status==='candidates-found'&&report.selectable===0&&report.count>0?
  'Candidatos geométricos sem perfil selecionável':statuses[report.status]??report.status

export function StateConstructionReports({reports,stateBranches}){
  if(reports.length&&reports.every(report=>report.status==='not-requested')){
    return <p className="stateConstructionReportsEmpty">Aguardando construção. Os diagnósticos por grupo aparecem após a busca.</p>
  }
  return <div className="stateConstructionReports" aria-label="Resultados das buscas de cadeias">
    <p className="stateConstructionReportsNote">A busca é limitada. Um resultado vazio não demonstra inexistência.</p>
    {reports.map(report=>{
      const selectable=report.selectable??report.count
      return <details key={report.patterns} className="stateConstructionReport">
        <summary><span className="stateConstructionReportHeading">
          <strong>{report.patterns}</strong>
          {selectable>0&&<span className="stateConstructionReportCount">{selectable} {selectable===1?'selecionável':'selecionáveis'}</span>}
          <span className="stateConstructionReportStatus"><MathText>{reportSummary(report)}</MathText></span>
        </span></summary>
      {(report.selectable!==undefined||report.sampledIntersections!==undefined)&&
        <dl className="stateConstructionMetrics">
          {report.selectable!==undefined&&<>
            <div><dt>Candidatos geométricos</dt><dd>{report.count}</dd></div>
            <div><dt>Perfis selecionáveis</dt><dd>{report.selectable}</dd></div>
          </>}
          {report.sampledIntersections!==undefined&&<>
            <div><dt>Interseções amostradas</dt><dd>{report.sampledIntersections}</dd></div>
            <div><dt>Interseções refinadas</dt><dd>{report.refined??0}</dd></div>
          </>}
        </dl>}
      {report.reason&&<p>{report.reason}</p>}{report.qualification&&<p>{report.qualification}</p>}
      {report.limitReached&&<p>Limite de candidatos atingido; há partes não examinadas.</p>}
      {report.branchLimitReached&&<p>Limite de ramos sônicos atingido; outros ramos podem não ter sido acompanhados.</p>}
      {report.attemptCount!==undefined&&<>
        {report.patterns.includes('KK')&&<small>K lenta: R–S. K rápida: S–R. O contato pode ter direção e velocidade constantes em uma reta horizontal ou vertical.</small>}
        <p>{report.attemptCount} tentativa(s) registrada(s). Detalhes: {report.attempts.length} de {report.attemptCount}.</p>
        <ul>{Object.entries(report.reasonCounts).map(([status,count])=><li key={status}>{reason(status)}: {count}</li>)}</ul>
        {report.detailsTruncated&&<p>Lista de detalhes limitada a {report.detailsLimit}; as contagens incluem todas as tentativas registradas.</p>}
        <details><summary>Tentativas de contatos e compostas</summary>{report.attempts.map((attempt,i)=><p key={i}>{i+1}. {attempt.pattern}: {reason(attempt.status)}{attempt.middle&&<> · <MathLabel>U_M=</MathLabel> {state(attempt.middle)}</>}{Number.isFinite(attempt.speedGap)?` · diferença de velocidades = ${number(attempt.speedGap)}`:''}</p>)}</details>
      </>}
      {(report.rejected??[]).map((r,i)=><small key={i}>Tentativa {i+1}: {reason(r.status??r.reason??'inconclusive')}</small>)}
      {(report.profileAssessments??[]).filter(a=>a.profileStatus!=='sampled-candidate').map(a=><details className="stateConstructionAssessment" key={`assessment-${a.index}`}>
        <summary><span className="stateConstructionReportHeading">
          <strong>Candidato geométrico {a.index+1}</strong>
          <span className="stateConstructionReportStatus"><MathText>{reason(a.profileStatus)}</MathText></span>
        </span></summary>
        <dl className="stateConstructionAssessmentFields">
          {a.middle&&<div><dt>Estado intermediário <MathLabel>U_M</MathLabel></dt><dd>{state(a.middle)}</dd></div>}
          {a.refinement&&<div><dt>Refinamento</dt><dd>{reason(a.refinement)}</dd></div>}
          {a.chain&&<div><dt>Conservação e velocidades</dt><dd>{reason(a.chain)}</dd></div>}
          {a.family&&reason(a.family)!==reason(a.profileStatus)&&<div><dt>Famílias</dt><dd>{reason(a.family)}</dd></div>}
          {a.firstShock&&<div><dt>Primeiro salto</dt><dd>{reason(a.firstShock)}</dd></div>}
          {a.secondShock&&<div><dt>Segundo salto</dt><dd>{reason(a.secondShock)}</dd></div>}
          {Number.isFinite(a.speedGap)&&<div><dt>Diferença <MathLabel>s_2-s_1</MathLabel></dt><dd>{number(a.speedGap)}</dd></div>}
          {a.fan&&<div><dt>Leque</dt><dd>{reason(a.fan)}</dd></div>}
        </dl>
      </details>)}
      {(report.profileRejections??[]).map((value,i)=><small key={`profile-${i}`}>Perfil não selecionável: {reason(value)}</small>)}
      </details>
    })}
    {stateBranches&&<details><summary>Domínio e paradas dos ramos de choque</summary>
      <small>Continuação característica nos estados: até {stateBranches.limits.maxSteps} passos por ramo, passo {stateBranches.limits.step} vezes a escala dos estados, raio máximo {stateBranches.limits.maxRadius} vezes a mesma escala. Curvas projetadas disponíveis também fornecem sementes. Busca sem completude global.</small>
      {stateBranches.stops.map((s,i)=><p key={i}><MathLabel>{s.side==='left'?'U_L':'U_R'}</MathLabel> · família {s.family==='slow'?1:2} · sentido {s.sign??'—'}: {s.reason}</p>)}
    </details>}
  </div>
}

function CandidateChainSummary({candidate}){
  const segments=candidateSegments(candidate)
  const middle=candidate.middle??candidate.states?.[1]
  // A transitional chain has one intermediate state per junction.
  const transitional=candidate.kind==='transitional-chain'
  // A single wave joins the data directly: no intermediate state.
  const single=candidate.kind==='single-wave'
  const states=single?[candidate.left,candidate.right]:transitional?[segments[0]?.from,...segments.slice(0,-1).map(q=>q.to),segments.at(-1)?.to]:[segments[0]?.from,middle,segments.at(-1)?.to]
  const labels=single?['U_L','U_R']:transitional?['U_L',...segments.slice(1).map((_,i)=>`U_${i+1}`),'U_R']:['U_L','U_M','U_R']
  return <dl className="candidateChainSummary" aria-label="Estados e velocidades da cadeia">
    {labels.map((tex,i)=><div key={tex}>
      <dt><MathLabel>{tex}</MathLabel></dt><dd>{state(states[i])}</dd>
    </div>)}
    {segments.map((segment,i)=><div key={i}>
      <dt><MathLabel>{segment.type==='rarefaction'?
        String.raw`[\lambda_{${i+1}}^-,\lambda_{${i+1}}^+]`: String.raw`\sigma_{${i+1}}`}</MathLabel></dt>
      <dd>{segment.type==='rarefaction'?
        `[${number(segment.speeds?.[0])}, ${number(segment.speeds?.at(-1))}]`:number(segment.speed)}</dd>
    </div>)}
  </dl>
}

/** `part` limits it to the states and waves ('waves') or to the checks ('diagnostics'). */
export default function StateChainInspection({candidate,geometry,p,part='all',classification:given,label='Ondas da cadeia selecionada',onSegmentFocus,admissibilityModel:modelId,entropyPair=null}){
  const classification=given??(p?classifyWaveChain(candidate,p,geometry):null)
  const assessment=assessWaveChain(classification,modelId,{entropy:entropyPair,p})
  const model=admissibilityModel(modelId)
  const certification=['KR','RK','KS','SK','KK','KC','CK'].includes(candidate.pattern)&&classification
    ?riemannCertificationReport(candidate,classification,p):null
  const ssValidation=classification?.validation?.pattern==='SS'?classification.validation:null
  const mixedValidation=classification?.validation?.status==='validated'&&
    ['RS','SR'].includes(classification.validation.pattern)?classification.validation:null
  const shockContactValidation=['SC','CS'].includes(classification?.validation?.pattern)?classification.validation:null
  const fanContactValidation=classification?.validation?.criterion==='rarefaction-contact'?classification.validation:null
  const twoContacts=classification?.validation?.contactSpeeds
  const twoFans=classification?.validation?.criterion==='two-rarefactions'?classification.validation:null
  const assessmentLabel=assessment.status==='validated'?
    `Solução de Riemann validada · ${assessment.certificationLabel}`:
    assessment.status==='incompatible'?'Incompatibilidade detectada':
    assessment.status==='numerically-compatible'?'Compatibilidade numérica (não certificada)':'Diagnóstico inconclusivo'
  const segments=geometry?.segments??candidateSegments(candidate)
  const segmentColorKeys=chainSegmentColorKeys(candidate,segments)
  const isCompositeSegment=index=>['composite','compositeRarefaction'].includes(segmentColorKeys[index])
  const blocks=['SK','KS','KK'].includes(candidate.pattern)?candidate.blocks:null
  const groupedBlocks=blocks?.reduce((count,block)=>count+block.segments.length,0)===segments.length?blocks:null
  const renderSegment=(s,i,grouped=false)=><details key={i} className="stateChainSegment"
      onMouseEnter={()=>onSegmentFocus?.(i)} onMouseLeave={()=>onSegmentFocus?.(null)}
      onFocus={()=>onSegmentFocus?.(i)} onBlur={event=>{
        if(!event.currentTarget.contains(event.relatedTarget))onSegmentFocus?.(null)
      }}>
      <summary>
        <span className="stateChainSegmentKey" style={{color:chainSegmentColor(segments[i])}}>
          <MathLabel>{`${s.transitional?'T':chainSegmentSymbols[s.type]}_{${candidate.kind==='single-wave'?(s.family==='fast'?2:1):i+1}}`}</MathLabel>
        </span>
        <span>{grouped&&s.type==='shock'?'Choque sônico':s.transitional?'Choque transicional':names[s.type]}
          {!grouped&&s.family==='slow'?' · lenta':!grouped&&s.family==='fast'?' · rápida':s.transitional?' · sela → sela':''}
          {!grouped&&isCompositeSegment(i)&&' · composta'}</span>
      </summary>
      <p>{state(s.from)} → {state(s.to)}</p>

      {s.rh&&<p>RH: {s.rh.rankineHugoniot?'compatível numericamente':'inconclusivo'} · resíduo relativo {number(s.rh.relativeResidual)}</p>}
      {s.type==='rarefaction'&&<small>Leque interpolado sobre a curva integral amostrada; verificações numéricas de crescimento e hiperbolicidade.</small>}
      {s.type==='contact'&&<small>Contato verificado no modelo de direção e velocidade constantes.</small>}
      {s.arc&&<small>Arco de choque: {s.arc.status==='exact-hugoniot-parametrization'?'locus de Hugoniot exato (parametrização racional)':
        s.arc.status==='detached-branch-chord'?'o estado direito está num ramo do locus que só encontra o esquerdo pelo infinito; o segmento reto é apenas indicativo':
        s.arc.points.length>1?'continuação RH conectada numericamente':'inconclusivo; apenas extremos assinalados'}.</small>}
      {s.sonicSide&&<small>Salto interno de K · junção sônica {s.sonicSide} · Lax não estrito.</small>}
      {s.transitional&&<small>Choque subcompressivo: as variedades instável de <MathLabel>U_-</MathLabel> e estável de <MathLabel>U_+</MathLabel><MathText>{' se conectam no perfil viscoso com B = I. Não satisfaz Lax; é admissível apenas no modelo de perfil viscoso.'}</MathText></small>}
    </details>
  let segmentOffset=0
  return <section className="stateChainInspection" aria-label={label}>
    {part!=='diagnostics'&&<><CandidateChainSummary candidate={candidate}/>
    <p className="chainPanelQualification">{candidate.pattern??candidate.kind} · {assessmentLabel}
      {assessment.status!=='validated'&&' · admissibilidade entrópica inconclusiva'}</p>
    {groupedBlocks?groupedBlocks.map(block=>{
      const start=segmentOffset
      segmentOffset+=block.segments.length
      const members=segments.slice(start,segmentOffset)
      if(block.type!=='K')return members.map((segment,index)=>renderSegment(segment,start+index))
      const slow=block.family==='slow'
      const memberIndices=members.map((_,index)=>start+index)
      return <details key={`block-${start}`} className="stateChainSegment stateChainCompositeBlock" open
        data-focus-family={onSegmentFocus?block.family:undefined}>
        <summary onFocus={event=>{
            if(event.currentTarget.matches(':focus-visible'))onSegmentFocus?.(memberIndices)
          }} onBlur={()=>onSegmentFocus?.(null)}>
          <span className="stateChainSegmentKey" style={{color:waveFamilyColors[block.family]}}>
            <MathLabel>{slow?'K_s':'K_f'}</MathLabel>
          </span>
          <span>{slow?'Bloco da composta lenta':'Bloco da composta rápida'}<MathText>{block.segments[0]?.type==='shock'?' · choque → leque':' · leque → choque'}</MathText></span>
        </summary>
        <div className="stateChainCompositeMembers">
          {members.map((segment,index)=>renderSegment(segment,start+index,true))}
        </div>
      </details>
    }):segments.map((segment,index)=>renderSegment(segment,index))}
    {geometry&&!geometry.complete&&<p role="status">Construção gráfica parcial: há arco de choque inconclusivo. Os extremos estão assinalados; nenhum segmento reto substitui o arco.</p>}
    {geometry?.junctions.map((U,i)=><p key={i}>Junção sônica <MathLabel>{sonicJunctionLabel(i,geometry.junctions.length)}</MathLabel> = {state(U)}</p>)}</>}
    {part!=='waves'&&classification&&<details><summary>Diagnóstico da cadeia</summary>
      <div style={{display:'grid',gap:8,minWidth:0,overflowWrap:'anywhere'}}>
        <div role="status"><strong>Síntese das verificações</strong><div>{assessmentLabel}</div>{assessment.reasons.map((reason,i)=><div key={i}>{reason}</div>)}<div><small>Critério de admissibilidade: {model.label}</small></div>{assessment.notes?.map((note,i)=><div key={'n'+i}><small>{note}</small></div>)}</div>
        <div><strong>Conservação</strong><div>{diagnosticLabel(classification.weakSolution.status)}</div></div>
        <div><strong>Continuidade</strong><div>{diagnosticLabel(classification.chainGeometry.continuity.status)}</div></div>
        <div><strong>Velocidades globais</strong><div>{diagnosticLabel(classification.chainGeometry.speedOrdering.status)}</div></div>
        {classification.chainGeometry.junctions.map(j=><div key={j.index} style={{borderTop:'1px solid var(--gwml-border-subtle)',paddingTop:6}}>
          <strong>Junção {j.index+1}</strong>
          <div>Continuidade: {diagnosticLabel(j.continuity.status)}</div>
          <div>Velocidades: {diagnosticLabel(j.speedOrdering.status)}</div>
        </div>)}
        {classification.waves.map(w=><div key={w.index} style={{borderTop:'1px solid var(--gwml-border-subtle)',paddingTop:6,minWidth:0}}>
          <strong>Onda {w.index+1} · {names[w.type]??w.type}
            {w.type==='shock'&&(w.family==='slow'?' lento':w.family==='fast'?' rápido':'')}</strong>
          <div>RH: {diagnosticLabel(w.conservation.status)}</div>
          <div>Espectro: {w.spectral?.label??'Não classificado'}</div>
          <div>Lax: {diagnosticLabel(w.admissibility.lax.status)}{criterionTag(assessment.criteria?.[w.index]?.lax,model.requires.includes('lax'))}</div>
          <div>Liu: {diagnosticLabel(w.admissibility.liu.status)}{criterionTag(assessment.criteria?.[w.index]?.liu,model.requires.includes('liu'))}</div>
          {entropyPair&&assessment.criteria?.[w.index]?.entropy?.status!=='not-applicable'&&<div>Entropia: {entropyLabel(assessment.criteria[w.index].entropy)}{criterionTag(assessment.criteria[w.index].entropy,model.requires.includes('entropy'))}</div>}
          {ssValidation&&w.admissibility.liu.speedEnclosure&&<div>
            <MathLabel>{'\\sigma\\in'}</MathLabel> {stateEnclosure([w.admissibility.liu.speedEnclosure])}
          </div>}
          {Number.isFinite(w.admissibility.liu.speed)&&<div>
            Velocidade do choque <MathLabel>{'\\sigma'}</MathLabel> = {number(w.admissibility.liu.speed)}
            {Number.isFinite(w.admissibility.liu.tolerance)&&
              <> · tolerância {w.admissibility.liu.tolerance.toExponential(2)}</>}
          </div>}
          <div>Perfil viscoso: {profileLabel(assessment.criteria?.[w.index]?.viscousProfile)??diagnosticLabel(w.admissibility.viscousProfile.status)}{criterionTag(assessment.criteria?.[w.index]?.viscousProfile,model.requires.includes('viscousProfile'))}</div>
        </div>)}
        {ssValidation&&<div className="chainCertificationReport">
          <strong>Certificação da solução de Riemann · SS</strong>
          <p>Os dois saltos satisfazem Rankine–Hugoniot, Lax e Liu. A ordem das velocidades garante a faixa de estado constante intermediário no perfil autossimilar.</p>
          <div><MathLabel>{'U_M\\in'}</MathLabel> {stateEnclosure(ssValidation.middleState)}</div>
          <p>Inclusão de Krawczyk e aritmética com arredondamento externo para os coeficientes e dados iniciais armazenados.</p>
        </div>}
        {mixedValidation&&<div className="chainCertificationReport">
          <strong>Certificação da solução de Riemann · {mixedValidation.pattern}</strong>
          <p>{mixedValidation.curved?'A rarefação curva e a junção com o choque foram validadas por intervalos. ':null}A cadeia satisfaz Rankine–Hugoniot, Lax e a ordem das velocidades. Liu vale em todo o arco do choque na fibra {mixedValidation.liu.direction}.</p>
          <div><MathLabel>{'U_M\\in'}</MathLabel> {stateEnclosure(mixedValidation.middleState)}</div>
        </div>}
        {twoFans&&<div className="chainCertificationReport">
          <strong>Certificação da solução de Riemann · RR</strong>
          <p>Os dois leques têm velocidade característica estritamente crescente e famílias separadas ao longo de cada segmento. Os leques ligam-se ao mesmo estado intermediário em velocidades distintas e ordenadas.</p>
          <p>Velocidade inicial e final do leque lento — {stateEnclosure(twoFans.fanSpeedEnclosures[0])}. Velocidade inicial e final do leque rápido — {stateEnclosure(twoFans.fanSpeedEnclosures[1])}.</p>
          <div><MathLabel>{'U_M\\in'}</MathLabel> {stateEnclosure(twoFans.middleState)}</div>
        </div>}
        {twoContacts&&<div className="chainCertificationReport">
          <strong>Certificação da solução de Riemann · CC</strong>
          <p>Os dois contatos satisfazem Rankine–Hugoniot, com velocidade característica constante e separação estrita entre as famílias em cada segmento.</p>
          <p>Velocidades certificadas na ordem das ondas — {stateEnclosure([twoContacts[0]])} e {stateEnclosure([twoContacts[1]])}.</p>
        </div>}
        {fanContactValidation&&<div className="chainCertificationReport">
          <strong>Certificação da solução de Riemann · {fanContactValidation.pattern}</strong>
          <p>A velocidade característica cresce estritamente em toda a rarefação, com hiperbolicidade estrita. O contato satisfaz Rankine–Hugoniot e tem velocidade característica constante {stateEnclosure([fanContactValidation.contactSpeed])}. A ordem das velocidades foi validada.</p>
          <div><MathLabel>{'U_M\\in'}</MathLabel> {stateEnclosure(fanContactValidation.middleState)}</div>
        </div>}
        {shockContactValidation&&<div className="chainCertificationReport">
          <strong>Certificação da solução de Riemann · {shockContactValidation.pattern}</strong>
          <p>O choque comum satisfaz Lax estrito e Liu em todo o segmento de Hugoniot na fibra {shockContactValidation.liu.direction}. O contato satisfaz Rankine–Hugoniot e tem velocidade característica constante {stateEnclosure([shockContactValidation.contactSpeed])}. A ordem das velocidades foi validada.</p>
          <div><MathLabel>{'U_M\\in'}</MathLabel> {stateEnclosure(shockContactValidation.middleState)}</div>
        </div>}
        {certification&&<div className="chainCertificationReport" style={{borderTop:'1px solid var(--gwml-border-subtle)',paddingTop:6}}>
          <strong>Certificação da solução de Riemann · {candidate.pattern}</strong>
          <p>{certification.status==='validated'
            ? ['RK','SK','CK'].includes(candidate.pattern)?'Cadeia completa validada pelo critério de Liu na fibra backward.':'Cadeia completa validada pelo critério de Liu.'
            : 'Critério de admissibilidade adotado — Liu. Cadeia completa ainda sem certificação.'}</p>
          <div>Dados iniciais <MathLabel>{'U_L,\\ U_R'}</MathLabel> — {certification.boundariesMatch?'extremos conferidos numericamente':'ligação pendente'}</div>
          {certification.fans.map(fan=><p key={fan.index}>
            Rarefação {fan.family==='slow'?'lenta':'rápida'} — {fan.checked} estados verificados.
            {' '}Hiperbolicidade {fan.status==='sampled'?'nas amostras confirmada':'não verificada'};
            {' '}velocidades {fan.ordered?'ordenadas nas amostras':'não verificadas'}.
            {fan.status==='sampled'&&<> <MathLabel>{'\\min\\Delta'}</MathLabel> = {number(fan.minimumDiscriminant)};
              {' '}erro máximo em <MathLabel>{'\\lambda'}</MathLabel> = {number(fan.maximumSpeedError)}.</>}
          </p>)}
          {certification.shocks.map(shock=><p key={shock.index}>
            Choque {shock.family==='fast'?'rápido':'lento'} — resíduo relativo RH {number(shock.rhResidual)}.
            {shock.sonicStatus!=='not-applicable'&&<>
              {' '}Ligação sônica {shock.sonicStatus==='numerically-compatible'?'conferida numericamente':'pendente'}.
              {' '}Diferença <MathLabel>{'|\\sigma-\\lambda_{'+(shock.family==='fast'?'f':'s')+'}(U_K)|'}</MathLabel> = {number(shock.sonicSpeedError)}.
            </>}
          </p>)}
          {certification.status==='validated'?<>
            <p>As rarefações foram validadas entre as amostras, com hiperbolicidade e crescimento estrito da velocidade. O fechamento das junções e a igualdade sônica foram validados por inclusão de uma raiz das equações contínuas.</p>
            <p>Liu foi validado por fatoração algébrica em todo o arco de cada choque. A montagem autossimilar satisfaz a lei de conservação, os dados iniciais e a ordem das velocidades.</p>
            {certification.validation.contactSpeed&&<p>O contato satisfaz Rankine–Hugoniot, com velocidade característica constante {stateEnclosure([certification.validation.contactSpeed])} e separação estrita das famílias ao longo do segmento.</p>}
            {certification.validation.ordinaryForwardSpeed&&<p>No choque comum, Liu também foi validado na fibra forward.</p>}
            {certification.validation.sonicStates?<>
              <p>O choque sônico lento foi validado na fibra forward e o rápido na fibra backward.</p>
              {certification.validation.sonicStates.map((state,index)=><div key={index}>
                <MathLabel>{'U_{K,'+(index+1)+'}'}</MathLabel> — {stateEnclosure(state)}
              </div>)}
            </>:<div><MathLabel>{'U_K'}</MathLabel> — {stateEnclosure(certification.validation.sonicState)}</div>}
            <div><MathLabel>{'U_M'}</MathLabel> — {stateEnclosure(certification.validation.middleState)}</div>
            <p>Erro máximo por coordenada dos estados desenhados — <MathLabel>{'U_K'}</MathLabel> {number(certification.validation.sonicStateError)};
              {' '}<MathLabel>{'U_M'}</MathLabel> {number(certification.validation.middleStateError)}.</p>
            <p>Integração de Taylor com arredondamento externo, inclusão de Krawczyk e fatoração de Liu. Validação referente aos coeficientes e dados iniciais armazenados no laboratório.</p>
          </>:<>
            <strong>O que falta validar</strong>
            <ul>{certification.pending.map(item=><li key={item}>{item}</li>)}</ul>
          </>}
        </div>}
        {!ssValidation&&certification?.status!=='validated'&&<small>Verificações numéricas necessárias, sem prova distribucional ou certificação de entropia. A seleção de candidatos não é alterada.</small>}
      </div>
    </details>}
    {part!=='waves'&&<details><summary>Critérios e limitações do candidato</summary>
      {Object.entries(candidate.evidence??{}).filter(([,v])=>typeof v==='string').map(([key,value])=><p key={key}>{key}: {value}</p>)}
      <small>Os estados dos critérios acima são os retornados pelos construtores. Conservação, Lax de extremos e ausência de violação amostrada de Liu não certificam entropia. Critérios ausentes permanecem não avaliados.</small>
    </details>}
  </section>
}
