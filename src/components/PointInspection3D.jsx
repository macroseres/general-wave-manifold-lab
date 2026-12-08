import { MathLabel } from './math/MathLabel.jsx'
import { eigenResidual, rhResidual } from '../math/manifold/waveState.js'
import { rarefactionDirectionResidual } from '../math/rarefaction/field.js'
import { sonicImplicit } from '../math/sonic/sonic.js'
import { characteristicIntersectionNotation } from '../config/scientificNotation.js'

const spectrumPosition = {
  between: 'Entre as velocidades características',
  'on-slow-characteristic': 'Na característica lenta',
  'on-fast-characteristic': 'Na característica rápida',
  'below-spectrum': 'Abaixo das duas velocidades',
  'above-spectrum': 'Acima das duas velocidades',
  'non-hyperbolic': 'Sem velocidades características reais',
}

function Metrics({rows}) {
  return <dl className="pointInspectionMetrics">{rows.map(([label,value,meaning])=>
    <div key={label}>
      <dt>{meaning ? <><MathLabel>{label}</MathLabel><span className="pointMetricMeaning">{meaning}</span></> : label}</dt>
      <dd>{value}</dd>
    </div>
  )}</dl>
}

function Section({title,id,children}) {
  return <details id={id} className="inspectorSection pointInspectionSection" open={id ? true : undefined} data-panel-category="point">
    <summary>{title}</summary>
    <div className="inspectorSectionBody pointInspectionBody">{children}</div>
  </details>
}

function SpectrumSide({side,data}) {
  return <div className="pointInspectionSpectrum">
    <strong><MathLabel>{'U_'+side}</MathLabel></strong>
    <p>{spectrumPosition[data.position]}</p>
    {data.eigenvalues&&<Metrics rows={[
      ['\\lambda_1',data.eigenvalues[0].toFixed(6),'Lenta'],
      ['\\lambda_2',data.eigenvalues[1].toFixed(6),'Rápida'],
      ['s-\\lambda_1',data.gaps[0].toExponential(3),'Diferença lenta'],
      ['s-\\lambda_2',data.gaps[1].toExponential(3),'Diferença rápida'],
    ]}/>}
  </div>
}

export default function PointInspection3D({point,curveName,note,picking,hasSelection,z,p,state,delta,spectrum,sonic,rare,inspectProjection}) {
  const {tau,Y,zc}=point
  return <>
    <Section id="point-inspection-details" title="Dados do ponto">
      {picking&&!hasSelection&&<p>Clique em um ponto ou em uma curva visível na cena.</p>}
      {curveName&&<div className="pointInspectionObject">
        <span>Objeto selecionado</span><strong>{curveName}</strong>
      </div>}
      {hasSelection&&note&&<p>{note}</p>}
      <div className="pointInspectionGroup">
        <h4>Coordenadas na Variedade</h4>
        <Metrics rows={[
          ['\\tau',tau.toFixed(5),'Coordenada longitudinal'],
          ['Y',Y.toFixed(5),<>Salto em <MathLabel>v</MathLabel></>],
          ['z_c',zc.toFixed(5),'Direção compactificada'],
          ['Fibra',state.kind==='regular'?'Regular':state.kind],
        ]}/>
      </div>
      {state.kind==='regular'?<>
        <div className="pointInspectionGroup">
          <h4>Estados e velocidade</h4>
          <Metrics rows={[
            ['\\bar U',state.Ubar.map(x=>x.toFixed(5)).join(', '),'Estado médio'],
            ['U_-',state.Um.map(x=>x.toFixed(5)).join(', '),'Estado à esquerda'],
            ['U_+',state.Up.map(x=>x.toFixed(5)).join(', '),'Estado à direita'],
            ['s',state.s.toFixed(7),'Velocidade do salto'],
            ['\\Delta(\\bar U)',delta.toExponential(3),'Discriminante'],
          ]}/>
        </div>
        <div className="projectionInspectActions" role="group" aria-label="Abrir projeção no espaço de estados">
          <button type="button" onClick={()=>inspectProjection('minus')} aria-label="Abrir projeção do estado esquerdo no 2D"><MathLabel>{'\\pi_-(P)'}</MathLabel><span>Esquerda no 2D</span></button>
          <button type="button" onClick={()=>inspectProjection('plus')} aria-label="Abrir projeção do estado direito no 2D"><MathLabel>{'\\pi_+(P)'}</MathLabel><span>Direita no 2D</span></button>
        </div>
      </>:<p>Estados e velocidade indisponíveis nesta fibra.</p>}
    </Section>
    <Section title="Notação das interseções com a característica">
      <dl className="pointInspectionMetrics pointInspectionIntersections">
        {Object.values(characteristicIntersectionNotation).map(({point,fibre,family,alias})=>
          <div key={point}>
            <dt><MathLabel>{alias ? alias+'='+point : point}</MathLabel></dt>
            <dd><MathLabel>{fibre+'\\cap '+family}</MathLabel></dd>
          </div>)}
      </dl>
    </Section>
    <Section title="Espectro e resíduos">
      {spectrum.kind==='regular'?<>
        <Metrics rows={[
          ['Rankine–Hugoniot',rhResidual(state,p).toExponential(2)],
          ['Autovetor',eigenResidual(state,p).toExponential(2)],
        ]}/>
        <SpectrumSide side="-" data={spectrum.minus}/>
        <SpectrumSide side="+" data={spectrum.plus}/>
        <small>O espectro compara a velocidade do salto com as velocidades características. A admissibilidade exige critérios adicionais.</small>
      </>:<p>Espectro e resíduos indisponíveis para este ponto.</p>}
    </Section>
    <Section title="Equações sônicas">
      {sonic.kind==='regular'?<>
        <Metrics rows={[
          ['\\Phi_-(P)',sonicImplicit(tau,Y,z,p,'minus').toExponential(3),<>Resíduo em <MathLabel>U_-</MathLabel></>],
          ['\\Phi_+(P)',sonicImplicit(tau,Y,z,p,'plus').toExponential(3),<>Resíduo em <MathLabel>U_+</MathLabel></>],
          ['\\det M',sonic.detM.toExponential(3),'Determinante'],
          ['K',sonic.K.toExponential(3),'Coeficiente sônico'],
        ]}/>
        {sonic.exceptional&&<small>Próximo da degeneração dupla sônica <MathLabel>{'K=\\det M=0'}</MathLabel>.</small>}
      </>:<p>Resíduos sônicos indisponíveis para este ponto.</p>}
    </Section>
    <Section title="Campo de rarefação">
      {rare.kind==='regular'?<Metrics rows={[
        ['\\dot\\tau',rare.tauDot.toExponential(4),<>Componente em <MathLabel>{String.raw`\tau`}</MathLabel></>],
        ['\\dot z',rare.zDot.toExponential(4),<>Componente em <MathLabel>z</MathLabel></>],
        ['\\dot z_c',rare.zcDot.toExponential(4),<>Componente em <MathLabel>z_c</MathLabel></>],
        ['Resíduo direcional',rarefactionDirectionResidual(tau,z,p).toExponential(2)],
      ]}/>:<p>Campo de rarefação indisponível para este ponto.</p>}
    </Section>
  </>
}
