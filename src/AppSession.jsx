import {useState} from 'react'
import App from './App'
import {clearWorkspacePreferences} from './hooks/useWorkspacePreference.js'

// Restoring the defaults before opening an experiment starts the app afresh:
// every layer, panel and view returns to its initial value, and the
// experiment is then opened on top of it. Theme, density and language are
// kept, since they live in the browser and not in the session.
export default function AppSession() {
  const [session, setSession] = useState({id: 0, load: null})
  const restart = load => {
    clearWorkspacePreferences()
    setSession(previous => ({id: previous.id + 1, load}))
  }
  return <App key={session.id} initialLoad={session.load} onRestart={restart}/>
}
