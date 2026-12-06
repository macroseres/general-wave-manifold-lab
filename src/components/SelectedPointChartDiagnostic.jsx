import {useMemo} from 'react'
import {selectedPointDiagnostic} from '../math/charts/selectedPointDiagnostic.js'
import {MathLabel} from './math/MathLabel.jsx'

const fmt=x=>Number.isFinite(x)?Number(x).toPrecision(6):'—'
export default function SelectedPointChartDiagnostic({point,p}){
  const d=useMemo(()=>selectedPointDiagnostic(point,p),[point,p])
  return <details className="inspectorSection" data-panel-category="charts" open={d.nearInfinity}>
    <summary>Carta do ponto selecionado</summary>
    <div className="inspectorSectionBody">
      {d.kind==='regular'?<>
        <p><b>Carta preferencial:</b> {d.nearInfinity?<>recíproca <MathLabel>Z=1/z</MathLabel></>:<>finita <MathLabel>z</MathLabel></>}</p>
        <p><b><MathLabel>z_c</MathLabel>:</b> {fmt(point.zc)} · <b><MathLabel>z</MathLabel>:</b> {fmt(d.z)}</p>
        <p><b><MathLabel>Z=1/z</MathLabel>:</b> {fmt(d.Z)} · <b><MathLabel>{String.raw`\widehat Y=zY`}</MathLabel>:</b> {fmt(d.X)}</p>
        {d.reciprocal?.kind==='regular'&&<><p><b>Coordenada livre:</b> {fmt(d.reciprocal.free)} ({d.reciprocal.coordinate})</p><p><b>Amplitude recíproca <MathLabel>{String.raw`\widehat Y`}</MathLabel>:</b> {fmt(d.reciprocal.X)}</p></>}
        {d.nearInfinity&&<p role="status">{d.warning}</p>}
        {d.largePhysicalValues&&<p><b>Atenção:</b> grande magnitude física ({fmt(d.physicalMagnitude)}); isso, isoladamente, não prova instabilidade numérica.</p>}
        {d.reciprocal&&d.reciprocal.kind!=='regular'&&<p>Transição indisponível: {d.reciprocal.kind}</p>}
      </>:<p>Diagnóstico indisponível: {d.kind}</p>}
    </div>
  </details>
}
