import {classifyFifteenChains} from '../math/flux/fifteenChainClassification.js'
import {MathBlock, MathLabel} from './math/MathLabel.jsx'

const reasons = {
  'invalid-coefficients': 'O fluxo precisa de dez coeficientes finitos.',
  linear: 'O fluxo é linear e não admite blocos compostos K.',
  'no-contact-direction': 'A parte quadrática não tem uma direção nula comum às duas componentes, necessária para um contato retilíneo.',
  'two-contact-directions': 'Com duas direções nulas, a forma reduzida exclui pelo menos um dos padrões com K.',
  triangular: 'A forma triangular exclui os blocos compostos K.',
  'missing-transverse-quadratic': 'Sem o termo quadrático transversal na primeira componente da forma reduzida, pelo menos um dos padrões com K é excluído.',
  'sonic-contact-order': 'A ordem das velocidades dos choques sônicos e do contato exclui CK e KC.',
  'homogeneous-kk': 'Na forma homogênea, os choques sônicos exigidos por KK não podem ter as famílias e velocidades necessárias no mesmo estado intermediário.',
  'ill-conditioned': 'Os coeficientes estão próximos de uma degeneração ou a mudança de base não pôde ser resolvida numericamente.',
}
const format = value => value.toLocaleString('pt-BR', {maximumSignificantDigits: 9})

export default function FifteenChainDiagnostic({p}) {
  const result = classifyFifteenChains(p)
  const admitted = result.status === 'admitted'
  return <section className="parametersPanel" aria-labelledby="fifteen-chain-heading">
    <div className="parametersSectionHeading">
      <span className="parametersEyebrow">Fluxo atual</span>
      <h2 id="fifteen-chain-heading">Diagnóstico das 15 cadeias</h2>
    </div>
    <p className="parametersConicResult" role="status"><strong>{
      admitted ? 'Admite as 15 cadeias sem CC' :
        result.status === 'excluded' ? 'Não admite todas as 15 cadeias' : 'Diagnóstico inconclusivo'
    }</strong></p>
    {admitted ? <>
      <div className="parametersInspectionValues">
        <div><small>Parâmetro <MathLabel>k</MathLabel></small><strong>{format(result.k)}</strong></div>
        <div><small>Invariante de escala <MathLabel>{String.raw`\rho`}</MathLabel></small><strong>{format(result.rho)}</strong></div>
      </div>
      <h3>Forma normal equivalente</h3>
      <div className="parametersEquation"><MathBlock>{String.raw`F_{\mathrm n}(X,Y)=\sqrt{\rho}\left(\frac{Y^2}{2}-Y,\;XY-\frac{kY^2}{2}\right)`}</MathBlock></div>
      <p>Velocidade do contato no fluxo atual <MathLabel>{String.raw`\sigma_c`}</MathLabel> = {format(result.contactSpeed)}.</p>
    </> : <p>{reasons[result.reason]}</p>}
    <small>Verificação dos coeficientes com tolerância numérica relativa. <a href={import.meta.env.BASE_URL+'biblioteca/traditional/CONTATOS_DIRECAO_CONSTANTE.html#equivalencia-quinze-cadeias'}>Critério e demonstração</a>.</small>
  </section>
}
