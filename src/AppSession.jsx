import {useState} from 'react'
import App from './App'
import {clearWorkspacePreferences} from './hooks/useWorkspacePreference.js'
import {forgetLinkedProblem,isSameProblem,linkedProblem} from './experiment/problemLink.js'

// Restoring the defaults before opening an experiment starts the app afresh:
// every layer, panel and view returns to its initial value, and the
// experiment is then opened on top of it. Theme, density and language are
// kept, since they live in the browser and not in the session.
export default function AppSession() {
  const [session, setSession] = useState(() => ({id: 0, load: linkedProblem()}))
  const restart = load => {
    clearWorkspacePreferences()
    // Another experiment takes the place of the one in the address.
    const linked = linkedProblem()?.experiment
    if (!linked || !isSameProblem(linked, load.experiment.flux, load.experiment.states)) forgetLinkedProblem()
    setSession(previous => ({id: previous.id + 1, load}))
  }
  return <App key={session.id} initialLoad={session.load} onRestart={restart}/>
}
