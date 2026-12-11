import {useEffect, useState} from 'react'

// Retains presentation preferences while workspaces mount and unmount.
// This cache is session-scoped; it does not overwrite explicitly saved viewports.
const preferences = new Map()

// Seeds a preference before a workspace mounts (used by render tests).
export function setWorkspacePreference(key, value) {
  preferences.set(key, value)
}

// Forgets every preference, so that workspaces mounted next start from their defaults.
export function clearWorkspacePreferences() {
  preferences.clear()
}

export function useWorkspacePreference(key, initialValue) {
  const [value, setValue] = useState(() => {
    if (preferences.has(key)) return preferences.get(key)
    return typeof initialValue === 'function' ? initialValue() : initialValue
  })
  useEffect(() => {
    preferences.set(key, value)
  }, [key, value])
  return [value, setValue]
}
