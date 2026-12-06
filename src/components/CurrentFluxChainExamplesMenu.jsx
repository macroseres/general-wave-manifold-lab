export default function CurrentFluxChainExamplesMenu({result, onLoadExample}) {
  if (!result) return null
  const {examples, status} = result
  return <fieldset className="chainExampleMenu">
    <legend>15 cadeias · fluxo atual</legend>
    <p className="chainExampleNote" role="status">
      {examples.length} de 15 reproduzidas pelo construtor.
      {status === 'searching' && ' Verificando exemplos…'}
      {status === 'failed' && ' A verificação foi interrompida por um erro.'}
      {status === 'done' && examples.length < 15 && ' A busca numérica terminou com padrões pendentes de confirmação.'}
    </p>
    {examples.map(example => <button key={example.pattern} type="button"
      aria-label={`Fluxo atual · ${example.pattern}`}
      onClick={() => onLoadExample(example)}>{example.pattern}</button>)}
  </fieldset>
}
