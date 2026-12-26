import {candidateSegments} from '../geometry/state/candidateStateGeometry.js'
import {waveFamilyColors} from '../config/waveColors.js'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'

const diagnostics={
  'ordered-state-connections':'Conexões ordenadas',
  'state-sonic-equations-and-sampled-curves':'Equações sônicas e curvas amostradas',
  'corrected-characteristic-intersection':'Interseção característica refinada',
  'sampled-intersection':'Interseção amostrada',
  'strict-lax-endpoints':'Lax estrito nos extremos',
  'strict-endpoint-configuration':'Configuração estrita nos extremos',
  'weak-lax-at-sonic-shocks':'Lax fraco nos choques sônicos',
  'sampled-speed-and-tangent-compatible':'Velocidades e tangentes compatíveis',
  'mixed-ordered-lax-candidate':'Ondas ordenadas, choque de Lax',
  'ordered-rh-candidate':'Choques ordenados, com Rankine–Hugoniot',
  'ordered-lax-endpoint-candidate':'Lax nos extremos dos dois choques',
  'sampled-fan-ordered':'Leque amostrado, velocidades em ordem',
  'no-sampled-violation':'Sem violação nas amostras',
  'not-applicable':'Não se aplica',
  'not-evaluated':'Não avaliado',
  'not-established':'Não estabelecido',
  'liu-violation-detected':'Violação de Liu detectada',
  'numerical-candidate':'Candidato numérico',
  'rh-unverified':'Rankine–Hugoniot não verificado',
  'unordered-speeds':'Velocidades fora de ordem',
  'invalid-profile':'Perfil inválido',
  'transitional-chain-numerically-compatible':'Cadeia transicional numericamente compatível',
  'exact-hugoniot-states-and-sampled-fans':'Estados no locus de Hugoniot exato e leques amostrados',
  'strict-lax-at-classical-shocks':'Lax estrito nos choques clássicos',
  'saddle-connection-numerically-confirmed':'Conexão sela–sela confirmada numericamente',
  'data-states-on-hugoniot-locus':'U_R no locus de Hugoniot de U_L',
  'data-states-on-integral-curve':'U_R na curva de rarefação de U_L',
  'equal-data-states':'Estados iguais',
  'weak-lax-sonic-endpoint':'Lax fraco no extremo sônico',
}
const assessmentLabels={
  validated:'Admissível, validada',
  'numerically-compatible':'Admissível (evidência numérica)',
  inconclusive:'Inconclusiva',
  incompatible:'Rejeitada pelo critério',
}
const readable=value=>diagnostics[value]?<MathText>{diagnostics[value]}</MathText>:value?'Resultado inconclusivo':'Não avaliado'
const waveNames={shock:'Choque',contact:'Contato',rarefaction:'Rarefação'}
const waveName=segment=>segment.transitional?'Choque transicional':segment.sonicSide?'Choque sônico':waveNames[segment.type]
const number=(value,digits=6)=>Number.isFinite(value)?Number(value.toPrecision(digits)).toString():'—'
const coordinates=state=>state?.every(Number.isFinite)?'('+state.map(value=>number(value)).join(',\u00a0')+')':'—'
const speeds=values=>values?.map(value=>number(value)).join(' / ')||'—'

export function PhysicalChainOverview({candidate}){
  const segments=candidateSegments(candidate)
  const middle=candidate.kind==='single-wave'?[]:candidate.kind==='transitional-chain'?candidate.states.slice(1,-1).map((U,i)=>['U_'+(i+1),'Estado intermediário',U]):
    [['U_M','Estado intermediário',candidate.middle??candidate.states?.[1]]]
  const states=[
    ['U_L','Estado esquerdo',segments[0]?.from??candidate.left],
    ...middle,
    ['U_R','Estado direito',candidate.kind==='single-wave'?candidate.right:segments.at(-1)?.to??candidate.right],
  ]
  return <section className="physicalCard physicalChainOverview" aria-label="Estados e ondas da cadeia">
    <h3>Estados e ondas da cadeia</h3>
    <dl className="physicalMetricGrid">{states.map(([tex,label,value])=><div key={tex}>
      <dt><span>{label}</span> <MathLabel>{tex}</MathLabel></dt>
      <dd>{coordinates(value)}</dd>
    </div>)}</dl>
    {segments.length>0&&<ol className="physicalWaveSequence" aria-label="Ondas em ordem de propagação">
      {segments.map((segment,index)=>{
        const position=index+1
        const isFan=segment.type==='rarefaction'
        const tex=isFan?'[\\lambda_{'+position+'}^-,\\lambda_{'+position+'}^+]':'\\sigma_{'+position+'}'
        const speed=isFan?'['+number(segment.speeds?.[0])+', '+number(segment.speeds?.at(-1))+']':number(segment.speed)
        return <li key={index} style={{borderColor:segment.type==='contact'?waveFamilyColors.contact:waveFamilyColors[segment.transitional?'transitional':segment.family]}}>
          <span>{waveName(segment)} {position}</span>
          <div><MathLabel>{tex}</MathLabel><strong>{speed}</strong></div>
        </li>
      })}
    </ol>}
  </section>
}

export function PhysicalEvidence({evidence,validation,assessment,model}){
  const certified=validation?.status==='validated'
  const liu=certified&&(validation.criterion==='Liu'||validation.pattern==='SS')
  const status=certified?(liu?'Solução validada pelo critério de Liu.':'Solução validada.'):
    evidence?.status==='liu-violation-detected'?'Violação numérica de Liu detectada.':
    evidence?.status==='necessary-tests-passed'?'Condições necessárias verificadas nas amostras.':
    evidence?.status==='single-lax-shock'?'Uma só onda: choque de Lax entre os dados.':
    evidence?.status==='single-sonic-shock'?'Uma só onda: choque sônico entre os dados.':
    evidence?.status==='single-rarefaction'?'Uma só onda: rarefação entre os dados.':
    evidence?.status==='constant-state'?'Estados iguais: a solução é constante.':
    evidence?.status==='transitional-chain-numerically-compatible'?'Cadeia transicional: o choque central é sela–sela, fora de Lax e de Liu; admissível com perfis viscosos.':
    'Verificações numéricas incompletas.'
  // A check that does not apply to this chain is not listed.
  const applies=([,value])=>value!==diagnostics['not-applicable']
  const facts=[
    ['Geometria',readable(evidence?.geometry)],
    ['Lax',readable(evidence?.lax)],
    ['Leque',readable(evidence?.fan)],
    ['Liu',liu?'Validado':readable(evidence?.liu)],
    ...(evidence?.viscousProfile?[['Perfil viscoso',readable(evidence.viscousProfile)]]:[]),
    ...(model&&assessment?[['Critério '+model.short,assessmentLabels[assessment]??readable(assessment)]]:[]),
  ]
  return <section className="physicalCard physicalEvidence" aria-label="Admissibilidade e evidências">
    <h3>Admissibilidade e evidências</h3>
    <p className="physicalEvidenceStatus" data-validated={certified}>{status}</p>
    <dl className="physicalMetricGrid">{facts.filter(applies).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>
}

export function PhysicalComparison({rows,groups,selected,onSelect}){
  const measures=row=>[
    ['Choques',speeds(row.shockSpeeds)],['Contatos',speeds(row.contactSpeeds)],
    [<>Margem <MathLabel>{'\\xi'}</MathLabel></>,number(row.speedGap)],
    ['Resíduo RH relativo máx.',row.maxRelativeShockResidual?.toExponential(2)??'—'],
  ]
  if(rows.length===1)return <dl className="physicalMetricGrid">
    {measures(rows[0]).filter(([,value])=>value!=='—').map(([label,value],index)=><div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
  return <>
    <div className="physicalComparisonTable" tabIndex={0} role="region" aria-label="Valores da comparação">
      <table>
        <thead><tr>
          <th scope="col">Cadeia</th><th scope="col">Grupo</th><th scope="col"><MathLabel>U_M</MathLabel></th>
          {measures({}).map(([label],index)=><th key={index} scope="col">{label}</th>)}
          <th scope="col">Diagnóstico numérico</th>
        </tr></thead>
        <tbody>{rows.map(row=><tr key={row.index} data-selected={row.index===selected}>
          <th scope="row"><button className="physicalComparisonSelect" type="button" onClick={()=>onSelect?.(row.index)}
            aria-pressed={row.index===selected} aria-label={'Visualizar cadeia '+(row.index+1)}>
            {row.index+1}{row.pattern?' · '+row.pattern:''}</button></th>
          <td title={groups[row.index]?.possibleDuplicate?'Possível duplicação numérica':'Candidato distinto nos critérios examinados'}>
            {groups[row.index]?'G'+groups[row.index].groupId:'—'}
            {groups[row.index]?.possibleDuplicate?' · '+groups[row.index].groupSize+' similares':''}</td>
          <td>{coordinates(row.middle)}</td>
          {measures(row).map(([,value],index)=><td key={index}>{value}</td>)}
          <td>{readable(row.status)}<small>Lax: {readable(row.lax)} · Liu: {readable(row.liu)}</small></td>
        </tr>)}</tbody>
      </table>
    </div>
    <small>A margem <MathLabel>{'\\xi'}</MathLabel> compara velocidades adjacentes. Os grupos indicam possíveis duplicações numéricas.</small>
  </>
}

