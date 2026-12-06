import DiagnosticResult from './DiagnosticResult.jsx'
import {MathLabel} from './math/MathLabel.jsx'

const labels={
  'sampled-reconstruction':'Derivadas estimadas para todos os coeficientes',
  'partial-reconstruction':'Derivadas estimadas para parte dos coeficientes',
  'unchanged-observed':'Sem mudança observada',
  'decreasing-observed':'Redução observada',
  'increasing-observed':'Aumento observado',
  'locally-tracked':'Ramo acompanhado localmente',
  'aligned-numerical':'Alinhado nas amostras',
  'angular-discrepancy':'Discrepância angular',
  matched:'Raiz localizada',
  'ambiguous-roots':'Raízes ambíguas',
  'root-not-localized':'Raiz não localizada',
  'branch-not-localized':'Ramo não localizado',
  inconclusive:'Inconclusivo',
}
const status=value=>labels[value]??'Inconclusivo'
const exponential=value=>Number.isFinite(value)?value.toExponential(2):'—'
const fixed=value=>Number.isFinite(value)?value.toFixed(6):'—'

function SensitivityTable({label,columns,rows}){
  return <>
    <small>Role a tabela na horizontal para ver todas as colunas.</small>
    <div className="stateSensitivityTable" role="region" tabIndex={0} aria-label={label}>
      <table>
        <thead><tr>{columns.map((column,i)=><th key={i} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}><th scope="row">{row[0]}</th>
          {row.slice(1).map((value,j)=><td key={j}>{value}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </>
}

function DerivativeTable({rows,mixed}){
  const columns=['Coeficiente',<MathLabel>{String.raw`\partial u_M/\partial p`}</MathLabel>,
    <MathLabel>{String.raw`\partial v_M/\partial p`}</MathLabel>]
  if(mixed)columns.push('Acompanhamento')
  return <SensitivityTable label="Derivadas do estado intermediário" columns={columns}
    rows={rows.map(({coefficient,derivative})=>[
      coefficient,derivative?.[0].toExponential(3)??'—',derivative?.[1].toExponential(3)??'—',
      ...(mixed?[derivative?'Bilateral':'Inconclusivo']:[]),
    ])}/>
}

export default function StateMiddleSensitivity({candidate,mixed,implicit}){
  if(mixed){
    const angular=mixed.angularConvergence
    const position=mixed.middleConvergence
    const order=mixed.middleConvergenceOrder
    const tracked=mixed.rows.filter(row=>row.derivative).length
    return <DiagnosticResult summary={status(mixed.status)} metrics={[
      ['Coeficientes acompanhados',`${tracked}/10`],
      ['Erro angular',Number.isFinite(mixed.chordError?.angleDegrees)?`${mixed.chordError.angleDegrees.toFixed(3)}°`:'—'],
      ['Interseção local',Number.isFinite(mixed.transversality?.angleIndicator)?
        (mixed.transversality.status==='near-tangential-numerical'?'Quase tangencial':'Transversal nas amostras'):'Inconclusiva'],
      ['Indicador de transversalidade',exponential(mixed.transversality?.angleIndicator)],
    ]} method="A análise perturba os coeficientes, reintegra a rarefação e procura novamente a interseção com a Hugoniot, com os estados iniciais fixos. As estimativas são locais.">
      {position?.rows.length>0&&<details className="riemannDiagnosticItem">
        <summary>Convergência da posição de <MathLabel>U_M</MathLabel></summary>
        <div className="stateSensitivityDetail">
          <strong>{status(position.status)}</strong>
          <SensitivityTable label="Convergência da posição do estado intermediário"
            columns={['Passo',<MathLabel>u_M</MathLabel>,<MathLabel>v_M</MathLabel>,'Distância','Resíduo RH','Estado']}
            rows={position.rows.map(row=>[exponential(row.step),fixed(row.middle?.[0]),fixed(row.middle?.[1]),
              exponential(row.distanceToReference),exponential(row.residual),status(row.status)])}/>
          <details className="riemannDiagnosticMethod">
            <summary>Ordem observada e acompanhamento</summary>
            <p>Diferenças entre níveis {position.successiveDistances?.map(exponential).join(' · ')||'—'}</p>
            <p>Ordem observada {order?.orders.map(row=>row.status==='estimated'?row.value.toFixed(2):'indeterminada').join(' · ')||'—'}</p>
            <p>{status(order?.branchStatus)}</p>
          </details>
        </div>
      </details>}
      {angular?.rows.length>0&&<details className="riemannDiagnosticItem">
        <summary>Convergência angular</summary>
        <div className="stateSensitivityDetail">
          <strong>{status(angular.status)}</strong>
          <SensitivityTable label="Convergência angular" columns={['Passo','Ângulo','Distância','Estado']}
            rows={angular.rows.map(row=>[exponential(row.step),Number.isFinite(row.angleDegrees)?`${row.angleDegrees.toFixed(4)}°`:'—',
              exponential(row.distanceToMiddle),status(row.status)])}/>
        </div>
      </details>}
      {mixed.rows.length>0&&<details className="riemannDiagnosticItem">
        <summary>Derivadas por coeficiente · {tracked}/10</summary>
        <div className="stateSensitivityDetail"><DerivativeTable rows={mixed.rows} mixed/></div>
      </details>}
    </DiagnosticResult>
  }
  if(implicit){
    const available=implicit.status==='local-implicit-derivative'
    return <DiagnosticResult summary={available?'Derivadas locais disponíveis':'Derivadas locais inconclusivas'}
      metrics={available?[['Coeficientes',implicit.rows.length],['Determinante normalizado',exponential(implicit.normalizedDeterminant)]]:[]}
      method="A análise usa a interseção local das duas curvas de Hugoniot, com os estados iniciais fixos.">
      {available&&<details className="riemannDiagnosticItem">
        <summary>Derivadas por coeficiente</summary>
        <div className="stateSensitivityDetail"><DerivativeTable rows={implicit.rows}/></div>
      </details>}
    </DiagnosticResult>
  }
  return <DiagnosticResult summary={candidate?<>Derivadas de <MathLabel>U_M</MathLabel> indisponíveis para {candidate.pattern??'esta cadeia'}</>:'Selecione uma cadeia'}>
    {candidate?<small>O cálculo cobre SS, RS e SR. {candidate.pattern?.includes('K')&&
      'Para ondas compostas, seria preciso acompanhar também as junções sônicas a cada perturbação.'}</small>:
      <small>Abra Cadeias e selecione um resultado para consultar sua sensibilidade.</small>}
  </DiagnosticResult>
}
