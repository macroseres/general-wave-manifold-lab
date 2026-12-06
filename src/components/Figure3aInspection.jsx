import {figure3a} from '../experiment/isaacsonFigure3a.js'
import {classifyShockConfiguration} from '../math/state/shockConfiguration.js'
import {MathLabel} from './math/MathLabel.jsx'

const spectra=[[1,2],[-1,1],[-2,-1]]
const positions=['\\sigma<\\lambda_1','\\lambda_1<\\sigma<\\lambda_2','\\lambda_2<\\sigma']
const formatError=value=>value===null?'—':value===0?'0':value.toExponential(2)

export function ShockTypesTable({diagnostic,present}){
  const configuration=diagnostic?.configuration
  return <>
    <h4>Tabela 1 · tipos de choque</h4>
    {configuration&&<p className="figure3aActiveType" role="status">
      <strong>{configuration.label}</strong>
      {configuration.boundaries?.map(({side,family})=><MathLabel key={`${side}-${family}`}>
        {`\\sigma\\approx\\lambda_${family}(U_${side==='minus'?'L':'R'})`}
      </MathLabel>)}
    </p>}
    <table className="figure3aShockTable" aria-label="Tipos espectrais por posição da velocidade de choque">
      <thead><tr><th scope="col"><MathLabel>{'U_L\\; /\\; U_R'}</MathLabel></th>
        {positions.map(tex=><th key={tex} scope="col"><MathLabel>{tex}</MathLabel></th>)}
      </tr></thead>
      <tbody>{spectra.map((left,i)=><tr key={i}>
        <th scope="row"><MathLabel>{positions[i]}</MathLabel></th>
        {spectra.map((right,j)=>{
          const type=classifyShockConfiguration(left,right,0)
          const selected=configuration?.name===type.name
          const sampled=present?.has(type.name)
          return <td key={j} data-shock-type={type.name} data-present={sampled}
            title={sampled===undefined?undefined:sampled?'Presente na janela':'Sem trecho amostrado na janela'}
            aria-current={selected?'true':undefined}>{sampled&&<span className="sectorShockSample" aria-hidden="true"/>}{type.label}</td>
        })}
      </tr>)}</tbody>
    </table>
    <small>A tabela classifica as velocidades nos extremos. A admissibilidade depende de critérios adicionais.</small>
  </>
}

const figures={
  a:{title:'Figura 3(a) · Região IV simétrica',state:'(1,0)',circle:'(u+1)^2+v^2=4',source:figure3a.source},
  e:{title:'Figura 3(e) · Eixo negativo',state:'(-1,0)',circle:'(u-1)^2+v^2=4'},
  f:{title:'Figura 3(f) · Origem',state:'(0,0)',circle:null},
}
const article='https://www.math.ucdavis.edu/~temple/%21%21%21PubsForWeb/cv17.pdf#page=10'

export default function Figure3aInspection({figure='a',comparison,diagnostic,showReference,onToggleReference,present}){
  const {title,state,circle,source}=figures[figure]
  return <section className={`figure3aInspection${present?' figure3SectorInspection':''}`} aria-label={title}>
    <h3>{title}</h3>
    <p><MathLabel>{`a=3,\\quad U_L=${state}`}</MathLabel></p>
    <label className="figure3aReferenceToggle">
      <input type="checkbox" checked={showReference} onChange={onToggleReference}/>
      Referência analítica no gráfico
    </label>
    <p>{circle&&<><MathLabel>{circle}</MathLabel> · </>}<MathLabel>{'v=0'}</MathLabel></p>
    {figure==='e'&&<p>O círculo está centrado em <MathLabel>{'(1,0)'}</MathLabel>. A tabela marca os tipos encontrados nos trechos visíveis do eixo e do círculo.</p>}
    {figure==='f'&&<>
      <p>Na origem, o círculo reduz-se ao próprio estado de partida. A Hugoniot fica sobre o eixo <MathLabel>{'v=0'}</MathLabel>.</p>
      <p><MathLabel>{'\\lambda_1(U_L)=\\lambda_2(U_L)=0'}</MathLabel>. Os nove tipos estritos da tabela ficam indisponíveis. Em um salto para <MathLabel>{'(u,0),\\ u\\ne0'}</MathLabel>, <MathLabel>{'\\sigma=3u/2'}</MathLabel>.</p>
    </>}
    <dl className="stateConstructionMetrics" aria-label="Distância máxima das amostras à referência">
      {circle&&<div><dt>Círculo · distância máxima</dt><dd data-comparison="circle">{formatError(comparison.circle.max)}</dd></div>}
      <div><dt>Eixo · distância máxima</dt><dd data-comparison="axis">{formatError(comparison.axis.max)}</dd></div>
    </dl>
    <ShockTypesTable diagnostic={diagnostic} present={present}/>
    <p><a href={source??article} target="_blank" rel="noreferrer">Figura no artigo</a></p>
  </section>
}
