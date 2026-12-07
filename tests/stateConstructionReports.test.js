import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {showStateWaves} from './helpers/stateWaveVisibility.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {riemannMonotoneRarefactions} from '../src/math/rarefaction/monotoneBranches.js'

const p={a20:3.3977518519014067,a11:0,a02:.5,a10:0,a01:0,b20:-.09349436579634296,b11:1,b02:-.1,b10:1,b01:0}
const states={left:[.4895020103438119,-.31089946517864675],right:[.7062767944010204,.7984334701516398]}
const search=(s,coefficients)=>stateConstructionSearch(s,riemannMonotoneRarefactions(s,coefficients),{left:[],right:[]},coefficients,true)

test('geometric candidates excluded from the selector retain their actual reasons',()=>{
  const result=search(states,p)
  const report=result.reports.find(r=>r.patterns==='SS')
  assert.ok(report.count>0)
  assert.equal(report.selectable,0)
  assert.equal(report.profileAssessments.length,report.count)
  assert.ok(report.profileAssessments.some(a=>a.profileStatus==='family-lax-unverified'&&a.secondShock==='strict-lax-failed'))
  assert.ok(report.profileAssessments.some(a=>a.profileStatus==='speed-ordering-unverified'&&a.speedGap<0))
  assert.equal(result.allProfiles.length,0)
})

test('selectable SS profiles are still offered after adding report assessments',()=>{
  const b={...p,a20:.5,a02:0,b20:0,b11:0,b02:.5,b10:0,b01:5}
  const result=search({left:[2,2],right:[0,0]},b)
  const report=result.reports.find(r=>r.patterns==='SS')
  assert.ok(report.selectable>0)
  assert.equal(report.profileAssessments.filter(a=>a.profileStatus==='sampled-candidate').length,report.selectable)
  assert.ok(result.allProfiles.some(q=>q.pattern==='SS'))
})

test('UI retains rejection diagnostics and offers the recovered SR profile with refined sampling',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom'})
  try{
    const {StateConstructionReports}=await server.ssrLoadModule('/src/components/StateChainInspection.jsx')
    const pendingHtml=renderToStaticMarkup(createElement(StateConstructionReports,{
      reports:['SS','RR'].map(patterns=>({patterns,status:'not-requested',count:0})),
    }))
    assert.match(pendingHtml,/Aguardando construção/)
    assert.doesNotMatch(pendingHtml,/<details>|selecionável/)
    const result=search(states,p)
    const html=renderToStaticMarkup(createElement(StateConstructionReports,{reports:result.reports}))
    assert.match(html,/Candidatos geométricos sem perfil selecionável/)
    assert.match(html,/<dt>Candidatos geométricos<\/dt><dd>\d+<\/dd>/)
    assert.match(html,/<dt>Perfis selecionáveis<\/dt><dd>0<\/dd>/)
    assert.match(html,/Lax estrito de extremos não satisfeito/)
    assert.match(html,/Ordenação das velocidades não verificada/)
    assert.doesNotMatch(html,/SS: Candidatos encontrados · 0/)
    await showStateWaves(server)
    const {default:Workspace}=await server.ssrLoadModule('/src/components/StateSpaceDialog.jsx')
    // A projeção agora vem do App, que começa em π₊.
    const props={open:true,inline:true,state:{kind:'degenerate'},p,tauMin:-1,tauMax:1,stateProjection:'plus',
      showRarefaction:false,riemannStates:states,constructionRequested:true,selectedCandidateIndex:-1,
      showLeftRiemannHugoniot:false,showRightRiemannHugoniot:false}
    const defaultView=renderToStaticMarkup(createElement(Workspace,props))
    assert.doesNotMatch(defaultView,/Explorar ramos individuais de ondas|Nenhuma cadeia selecionada: arcos de choque e rarefação ocultos/)
    assert.match(defaultView,/aria-label="Ramo de choque lento de U L"/)
    assert.match(defaultView,/aria-label="Arco de rarefação rápida retrospectiva de U R"/)
    // Os ramos de U L têm caixa de visibilidade própria, ligada e habilitada.
    for(const label of ['Choques lentos','Rarefações lentas']){
      const button=defaultView.match(new RegExp(`<input(?=[^>]*type="checkbox")(?=[^>]*aria-label="${label}")[^>]*>`))
      assert.ok(button,`${label} has a direct visibility control`)
      assert.match(button[0],/checked=""/)
      assert.doesNotMatch(button[0],/disabled/)
    }
    assert.match(defaultView,/aria-label="Cadeia candidata selecionada"/)
    assert.match(defaultView,/Resultados das buscas de cadeias/)
    assert.doesNotMatch(defaultView,/Cadeia candidata para inspeção/)
    assert.match(defaultView,/Estados e ondas/)
    const selectedView=renderToStaticMarkup(createElement(Workspace,{...props,selectedCandidateIndex:0}))
    assert.match(selectedView,/aria-label="Cadeia candidata selecionada"/)
    assert.match(selectedView,/Arco de choque da cadeia/)
    const emptyView=renderToStaticMarkup(createElement(Workspace,{...props,
      p:{a20:0,a11:0,a02:0,a10:0,a01:-1,b20:0,b11:0,b02:0,b10:1,b01:0}}))
    assert.doesNotMatch(emptyView,/Cadeia candidata para inspeção|Inspeção conjunta da cadeia candidata|Mostrar construção selecionada/)
    assert.match(emptyView,/A busca não encontrou cadeias selecionáveis para estes dados\.<\/small>/)
    assert.match(emptyView,/Resultados das buscas de cadeias/)
    const projected=renderToStaticMarkup(createElement(Workspace,{...props,showLeftRiemannHugoniot:true}))
    assert.match(projected,/data-riemann-side="left"/)
    assert.match(projected,/aria-label="Ramo de choque lento de U L"/)

  }finally{await server.close()}
})
