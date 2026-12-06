export default function DiagnosticResult({summary,metrics=[],method,children}){
  return <div className="riemannDiagnosticResult">
    {summary&&<strong>{summary}</strong>}
    {metrics.length>0&&<dl className="stateConstructionMetrics">
      {metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>}
    {children}
    {method&&<details className="riemannDiagnosticMethod">
      <summary>Como interpretar</summary>
      <p>{method}</p>
    </details>}
  </div>
}
