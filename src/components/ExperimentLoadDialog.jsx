import {useEffect, useRef} from 'react'

// Asked before an experiment is opened: keep the layers and the view now
// active, or bring everything back to its defaults first.
export default function ExperimentLoadDialog({experiment, onKeep, onReset, onCancel}) {
  const keepRef = useRef(null)
  useEffect(() => {
    if (!experiment) return
    keepRef.current?.focus()
    const onKey = event => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [experiment, onCancel])
  if (!experiment) return null
  return <div className="helpBackdrop" onMouseDown={onCancel}>
    <section className="helpDialog experimentLoadDialog" role="dialog" aria-modal="true"
      aria-labelledby="experiment-load-title" aria-describedby="experiment-load-description"
      onMouseDown={event => event.stopPropagation()}>
      <header className="helpHeader"><div>
        <h2 id="experiment-load-title">Abrir experimento</h2>
        <p>{experiment.title}</p>
      </div></header>
      <div className="helpBody">
        <p id="experiment-load-description">O experimento traz o fluxo e os estados de Riemann. Manter o que está ativo não muda nenhuma camada; restaurar o padrão volta tudo ao início e liga só as camadas do experimento.</p>
        <div className="experimentLoadActions">
          <button ref={keepRef} type="button" onClick={onKeep}>Manter o que está ativo</button>
          <button type="button" onClick={onReset}>Restaurar o padrão</button>
          <button type="button" onClick={onCancel}>Cancelar</button>
        </div>
      </div>
    </section>
  </div>
}
