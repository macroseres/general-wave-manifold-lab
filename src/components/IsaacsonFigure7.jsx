import {figure7Cases,figure7Source} from '../experiment/isaacsonFigure7.js'
import {MathLabel} from './math/MathLabel.jsx'

export default function IsaacsonFigure7({id,states,request,profiles,index,onSelectCandidate,onMoveRight,onPlace,onOpenPhysical}){
  const example=figure7Cases[id]
  const candidate=profiles[index]
  return <section className="isaacsonCompositeSummary" aria-label="Experimento interativo da Figura 7">
    <h3>Figura 7({id}) · {example.label}</h3>
    <div className="figure3SectorButtons" role="group" aria-label="Casos da Figura 7">
      {Object.keys(figure7Cases).map(key=><button type="button" key={key} aria-pressed={key===id}
        onClick={()=>request.selectFigure7(key)}>{key}</button>)}
    </div>
    <dl className="stateConstructionMetrics">
      <div><dt><MathLabel>U_L</MathLabel> fixo</dt><dd>({states.left.map(v=>v.toFixed(4)).join(', ')})</dd></div>
      <div><dt><MathLabel>U_R</MathLabel> móvel</dt><dd>({states.right.map(v=>v.toFixed(4)).join(', ')})</dd></div>
    </dl>
    <div className="figure3SectorButtons" role="group" aria-label="Estados direitos de exemplo">
      {example.targets.map((target,i)=><button type="button" key={i} onClick={()=>onMoveRight(target)}>
        <MathLabel>{`U_R=(${target.join(',')})`}</MathLabel>
      </button>)}
    </div>
    <p><button type="button" onClick={onPlace}>Posicionar <MathLabel>U_R</MathLabel> no gráfico</button></p>
    <small>Arraste o ponto verde para mudar o estado direito. A cadeia é recalculada ao soltar.</small>
    {profiles.length>1&&<label>Cadeia <select value={index} onChange={e=>onSelectCandidate(Number(e.target.value))}>
      {profiles.map((q,i)=><option key={i} value={i}>{i+1} · {q.pattern??q.kind}</option>)}
    </select></label>}
    <p role="status" data-figure7-pattern={candidate?.pattern??''}>
      <strong>{candidate?.provenance?.label??candidate?.pattern??'Busca inconclusiva neste estado'}</strong>
    </p>
    {candidate?.provenance?.label&&<small>Representação por um salto com a velocidade comum, equivalente no plano físico.</small>}
    {!candidate&&<small>A busca numérica não reconstruiu uma cadeia neste ponto.</small>}
    <p><button type="button" disabled={!candidate} onClick={onOpenPhysical}>Ver perfil no Físico</button></p>
    <a href={figure7Source} target="_blank" rel="noreferrer">Figura 7 no artigo</a>
  </section>
}
