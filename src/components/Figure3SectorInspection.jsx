import {sectorPosition,sectorPositions,sectorSource,sectorSpectralData} from '../experiment/isaacsonFigure3Sectors.js'
import {ShockTypesTable} from './Figure3aInspection.jsx'
import {MathLabel} from './math/MathLabel.jsx'

const steps=['b','c','d']
const sectorText={
  b:'Setor 1 · antes da fronteira',
  c:'Fronteira entre os setores',
  d:'Setor 2 · depois da fronteira',
}

export default function Figure3SectorInspection({left,arcs,diagnostic,onPosition}){
  const position=Math.round(sectorPosition(left))
  const {eigenvalue,figure}=sectorSpectralData(left)
  const present=new Set(arcs.map(({key})=>key))
  return <section className="figure3aInspection figure3SectorInspection" aria-label="Experimento das Figuras 3(b–d)">
    <h3>Figuras 3(b–d) · Região IV simétrica</h3>
    <div className="figure3SectorButtons" role="group" aria-label="Posições de referência">
      {sectorPositions.map((value,i)=><button type="button" key={value} aria-pressed={position===value}
        onClick={()=>onPosition(value)}>{`Figura 3(${steps[i]})`}</button>)}
    </div>
    <label className="figure3SectorRange">
      <span>Posição de <MathLabel>U_L</MathLabel></span>
      <input type="range" min="0" max="100" step="1" value={position}
        aria-label="Posição de U_L entre os setores" aria-valuetext={sectorText[figure]}
        onChange={event=>onPosition(Number(event.target.value))}/>
    </label>
    <p role="status"><strong>{sectorText[figure]}</strong></p>
    <dl className="stateConstructionMetrics">
      <div><dt><MathLabel>U_L</MathLabel></dt><dd>({left.map(value=>value.toFixed(4)).join(', ')})</dd></div>
      <div><dt><MathLabel>{'\\lambda_1(U_L)'}</MathLabel></dt><dd data-sector-eigenvalue>{figure==='c'?'0':eigenvalue.toFixed(6)}</dd></div>
    </dl>
    <p>{figure==='b'
      ?'Há trechos compressivos e dois trechos separados de choque da família 1.'
      :figure==='c'
        ?'O trecho compressivo e o trecho isolado de choque da família 1 colapsam na fronteira.'
        :'O trecho compressivo desaparece. Resta um trecho de choque da família 1.'}</p>
    <small>As marcas coloridas indicam os tipos amostrados na janela. Selecione um trecho para ver sua classificação.</small>
    <ShockTypesTable diagnostic={diagnostic} present={present}/>
    <p><a href={sectorSource} target="_blank" rel="noreferrer">Figuras 3(b–d) no artigo</a></p>
  </section>
}
