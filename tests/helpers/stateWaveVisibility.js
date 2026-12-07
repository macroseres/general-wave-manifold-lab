// State shocks and rarefactions start hidden in the 2D workspace; the user
// turns them on per side. Render tests that inspect those arcs enable them
// through the same session preference the visibility controls write.
export async function showStateWaves(server, visible = true) {
  const {setWorkspacePreference} = await server.ssrLoadModule('/src/hooks/useWorkspacePreference.js')
  for (const key of ['showLeftStateShock', 'showRightStateShock', 'showLeftStateRarefaction', 'showRightStateRarefaction']) {
    setWorkspacePreference(`states.${key}`, visible)
  }
}
