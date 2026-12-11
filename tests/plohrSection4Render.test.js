import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'

// Plohr §4: the SK solution, viewed in the "wave curves + wave group" mode.
const p={...defaultCoefficients}
const riemannStates={left:[-1,-1.5],right:[-1,2]}

test('wave-curve mode marks U_M at local shock × composite, with no chain or other layer',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom'})
  try{
    const {setWorkspacePreference}=await server.ssrLoadModule('/src/hooks/useWorkspacePreference.js')
    setWorkspacePreference('states.plotMode','wave-curves')
    // The crossing lies outside the default window (u in [-1, 1], v in [-2, 2]).
    setWorkspacePreference('states.window',{uMin:-5,uMax:5,vMin:-5,vMax:5})
    const {default:Workspace}=await server.ssrLoadModule('/src/components/StateSpaceDialog.jsx')
    const html=renderToStaticMarkup(createElement(Workspace,{open:true,inline:true,state:{kind:'degenerate'},p,
      tauMin:-1,tauMax:1,showRarefaction:false,riemannStates,constructionRequested:false,selectedCandidateIndex:-1}))
    assert.match(html,/data-plot-mode="wave-curves"/)
    assert.match(html,/data-wave-crossing="local-shock×composite"/)
    assert.match(html,/data-wave-curve="left"/)
    assert.match(html,/data-wave-curve="right"/)
    assert.doesNotMatch(html,/NaN|Infinity/)
    setWorkspacePreference('states.plotMode','all')
    setWorkspacePreference('states.window',{uMin:-1,uMax:1,vMin:-2,vMax:2})
  }finally{await server.close()}
})
