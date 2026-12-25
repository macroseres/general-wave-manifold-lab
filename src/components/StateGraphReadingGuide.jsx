import {rarefactionFieldSvgColor,waveFamilyColors} from '../config/waveColors.js'
import {scientificCurveStyle} from '../config/scientificCurveRules.js'
import ScientificPointMarker from './ScientificPointMarker.jsx'
import ScientificStateMarker from './ScientificStateMarker.jsx'
import {MathLabel} from './math/MathLabel.jsx'

function LegendRow({sample,children}){
  return <li><svg viewBox="0 0 46 22" aria-hidden="true" focusable="false">{sample}</svg><span>{children}</span></li>
}

export default function StateGraphReadingGuide(){
  return <div className="stateGraphReading">
    <section aria-label="Marcadores">
      <h4>Marcadores</h4>
      <ul>
        <LegendRow sample={<ScientificStateMarker side="left" x={23} y={11} radius={5.3} fill="#ff9f0a" stroke="#ffebb3"/>}>
          Estado esquerdo <MathLabel>U_L</MathLabel>
        </LegendRow>
        <LegendRow sample={<ScientificStateMarker side="right" x={23} y={11} radius={5.3} fill="#30d158" stroke="#cbffda"/>}>
          Estado direito <MathLabel>U_R</MathLabel>
        </LegendRow>
        <LegendRow sample={<circle cx="23" cy="11" r="5" fill="var(--gwml-bg-app)" stroke="#bf5af2" strokeWidth="1.8"/>}>
          Estado intermediário <MathLabel>U_M</MathLabel>
        </LegendRow>
        <LegendRow sample={<circle cx="23" cy="11" r="5" fill="#ffd60a" stroke="#111"/>}>
          Junção sônica da cadeia <MathLabel>U_K</MathLabel>
        </LegendRow>
        <LegendRow sample={<ScientificPointMarker x={23} y={11} referenceState="right" pointType="rarefactionEvent"/>}>
          Possível perda de não linearidade genuína
        </LegendRow>
        <LegendRow sample={<ScientificPointMarker x={23} y={11} pointType="sonicContact"/>}>
          Candidato a contato sônico
        </LegendRow>
        <LegendRow sample={<rect x="19" y="7" width="8" height="8" fill="#0b1016" stroke="#ff453a" strokeWidth="1.8"/>}>
          Última amostra verificada do ramo de choque
        </LegendRow>
        <LegendRow sample={<circle cx="23" cy="11" r="4.5" fill="#fff" stroke="#111820" strokeWidth="1.5"/>}>
          Ponto selecionado pela Inspeção
        </LegendRow>
        <LegendRow sample={<g stroke="#64d2ff" strokeWidth="1.5">
          <circle cx="23" cy="11" r="8" fill="none"/><circle cx="23" cy="11" r="2.5" fill="#fff"/>
        </g>}>
          Projeção de um ponto da Variedade 3D
        </LegendRow>
      </ul>
    </section>
    <section aria-label="Traços">
      <h4>Traços</h4>
      <ul>
        {[
          ['rarefaction',rarefactionFieldSvgColor('slow'),'Curva integral lenta · linha contínua'],
          ['rarefaction',rarefactionFieldSvgColor('fast'),'Curva integral rápida · linha contínua'],
          ['hugoniotLocus','#ff9f0a','Hugoniot direta · pontilhado'],
          ['hugoniotLocus','#30d158','Hugoniot retrospectiva · pontilhado'],
          
        ].map(([kind,color,label])=><LegendRow key={label}
          sample={<line x1="3" x2="43" y1="11" y2="11" stroke={color} {...scientificCurveStyle(kind,'2d')}/>}>
          {label}
        </LegendRow>)}
        <LegendRow sample={<g strokeWidth="2.4">
          <line x1="3" x2="21" y1="11" y2="11" stroke={waveFamilyColors.slow} {...scientificCurveStyle('shock')}/>
          <line x1="25" x2="43" y1="11" y2="11" stroke={waveFamilyColors.fast} {...scientificCurveStyle('shock')}/>
        </g>}>
          Ramos de choque · lento em azul, rápido em vermelho
        </LegendRow>
        <LegendRow sample={<g fill="#54afff" stroke="#54afff"><line x1="3" x2="43" y1="11" y2="11" strokeWidth="1.8"/>
          <path d="M 28 11 L 21 8 L 21 14 Z" stroke="none"/></g>}>
          Seta · sentido da onda na cadeia
        </LegendRow>
      </ul>
    </section>
    <small>A Inspeção destaca a curva e preserva seu traço. Cores e traços identificam objetos. A admissibilidade depende dos diagnósticos da cadeia.</small>
  </div>
}
