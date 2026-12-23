import {MathLabel} from './math/MathLabel.jsx'
import InfoHint from './InfoHint.jsx'

const format=U=>U?`(${U.map(x=>x.toPrecision(6)).join(', ')})`:'—'
const slowKinds={'local-shock':'choque local','nonlocal-shock':'choque não local',rarefaction:'leque',composite:'composta',
  'middle-shock':'choque ligado ao estado intermediário','middle-composite':'composta ligada ao estado intermediário'}

/** Intrinsic construction on the wave manifold, independent of the state-space chains. */
export function NativeConstructionSection({ready,construction,onBuild,showHits,onShowHits,selectedHit=0,onSelectHit}){
  const {status,data,error}=construction
  return <details id="wave3d-native" className="inspectorSection" data-panel-category="waves" open>
    <summary>Construção na Variedade<InfoHint label="Sobre a construção na Variedade">Arcos lentos a partir de <MathLabel>{String.raw`P_s`}</MathLabel>, rápidos a partir de <MathLabel>{String.raw`P_f`}</MathLabel> refletidos, e todos os encontros de <MathLabel>{String.raw`\mathcal M_{\mathrm{int}}`}</MathLabel> com a onda rápida refletida, sem usar as cadeias de Estados. O encontro marcado na lista define a onda desenhada na cena.</InfoHint></summary>
    <div className="inspectorSectionBody">
      <button type="button" className="gwmlPrimaryAction" disabled={!ready||status!=='idle'} onClick={onBuild}>Construir na Variedade</button>
      {!ready&&<p className="workspaceSectionStatus">Defina os dois estados de Riemann.</p>}
      {status==='pending'&&<p className="workspaceSectionStatus" role="status">Construindo…</p>}
      {status==='error'&&<p className="workspaceSectionStatus" role="alert">Falha na construção: {error}</p>}
      {status==='done'&&<>
        <p className="workspaceSectionStatus">{data.hits.length?`${data.hits.length} encontro(s) na Variedade.`:'Nenhum encontro entre as ondas construídas.'}</p>
        {data.hits.length>0&&<>
          <ol className="nativeHitList">{data.hits.map((hit,index)=><li key={index}>
            {/* The selected hit is the wave drawn in the scene; the state-space chains do not enter. */}
            <label className="nativeHit"><input type="radio" name="native-hit" checked={index===(selectedHit<data.hits.length?selectedHit:0)}
              disabled={!hit.pattern} onChange={()=>onSelectHit?.(index)}/>
              <span><b>{index+1}. {hit.pattern??'?'}</b> · <MathLabel>{'U_M'}</MathLabel> = {format(hit.middle)}
                <span className="workspaceSectionStatus nativeHitDetail">{slowKinds[hit.slowKind]??hit.slowKind} lenta · {slowKinds[hit.fastKind]??hit.fastKind} rápida · {hit.refined?'refinado nos arcos exatos':'amostrado'} · {hit.connected?'ligação na fibra backward':'sem ligação na fibra backward'}{hit.ordered===false?' · velocidades fora de ordem: não é solução':''}</span>
              </span>
            </label>
          </li>)}</ol>
          {onShowHits&&<label><input type="checkbox" checked={showHits} onChange={e=>onShowHits(e.target.checked)}/> Mostrar encontros na cena</label>}
        </>}
      </>}
    </div>
  </details>
}

/** Comparison step, available only once both constructions exist for the same data. */
export function NativeComparisonSection({nativeDone,solutionReady,comparison,requested,onCompare}){
  const missing=!nativeDone?'Construa primeiro na Variedade.':!solutionReady?'Busque as cadeias em Estados para estes mesmos dados.':null
  return <details id="wave3d-comparison" className="inspectorSection" data-panel-category="waves" open>
    <summary>Comparação com Estados</summary>
    <div className="inspectorSectionBody">
      <button type="button" className="gwmlPrimaryAction" disabled={Boolean(missing)||requested} onClick={onCompare}>Comparar com Estados</button>
      {missing&&<p className="workspaceSectionStatus">{missing}</p>}
      {!missing&&requested&&comparison&&<>
        <ul className="nativeComparisonList">{comparison.chains.map(chain=><li key={chain.index}>
          Cadeia {chain.index+1} · <b>{chain.pattern}</b>: {chain.status==='matched'?`coincide com o encontro ${chain.hit+1}`:
            chain.status==='unmatched'?'sem encontro na Variedade':'não é uma cadeia de duas ondas'}
        </li>)}
        {comparison.hits.flatMap((hit,index)=>hit.candidates.length?[]:[<li key={`hit-${index}`}>
          Encontro {index+1} · <b>{hit.pattern??'?'}</b>: {hit.ordered===false?'velocidades fora de ordem, não é solução':'sem cadeia correspondente em Estados'}</li>])}</ul>
        {!comparison.chains.length&&<p className="workspaceSectionStatus">Estados não encontrou cadeias para estes dados.</p>}
      </>}
    </div>
  </details>
}
