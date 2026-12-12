import {Component} from 'react'

/** Last line of defence: an error while rendering (or a code chunk that no
 * longer loads after a new version was published) shows a message with a way
 * back instead of a blank page.
 */
export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = {error: null}
  }

  static getDerivedStateFromError(error) {
    return {error}
  }

  componentDidCatch(error, info) {
    console.error(error, info?.componentStack)
  }

  render() {
    const {error} = this.state
    if (!error) return this.props.children
    const chunk = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(String(error?.message))
    return <main role="alert" style={{maxWidth: '40rem', margin: '4rem auto', padding: '0 1.5rem', fontFamily: 'system-ui, sans-serif', lineHeight: 1.5}}>
      <h1 style={{fontSize: '1.25rem'}}>O laboratório encontrou um erro</h1>
      <p>{chunk
        ? 'Uma parte do aplicativo não pôde ser carregada. Isso acontece quando uma nova versão foi publicada com a página aberta.'
        : 'Algo falhou ao desenhar esta tela.'} Recarregar a página costuma resolver.</p>
      <p><button type="button" onClick={() => window.location.reload()}>Recarregar a página</button></p>
      <details><summary>Detalhes técnicos</summary><pre style={{whiteSpace: 'pre-wrap', fontSize: '.8rem'}}>{String(error?.stack || error)}</pre></details>
    </main>
  }
}
