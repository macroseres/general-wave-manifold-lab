import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {rarefactionPairCandidates,searchRarefactionPairs} from '../src/math/solution/rarefactionPairCandidates.js'
import {contactChainCandidates} from '../src/math/solution/contactChainCandidates.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'
import {traceStateRarefaction} from '../src/math/rarefaction/stateIntegralCurves.js'
import {riemannMonotoneRarefactions} from '../src/math/rarefaction/monotoneBranches.js'
import {compositeBlockChainCandidates} from '../src/math/solution/compositeBlockChainCandidates.js'
import {supplementalRRCase} from '../scripts/audit-rr-convergence.js'
import {certifiedChainExamples} from '../src/experiment/chainExamples.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {annotatedConstructionRarefactions} from '../src/math/solution/stateConstructionSampling.js'
import {riemannHugoniotCurves} from '../src/geometry/state/riemannHugoniot.js'

test('RR and contact components render fans and distinct contact interfaces',async()=>{
  const p={a20:.5,a11:0,a02:0,a10:0,a01:0,b20:0,b11:0,b02:.5,b10:.75,b01:0}
  const [candidate]=rarefactionPairCandidates({left:[0,-1],right:[1,.25]},[
    {side:'left',family:'slow',sign:1,points:[[0,-1],[0,-.5]]},
    {side:'right',family:'fast',sign:-1,points:[[1,.25],[-.2,-.95]]},
  ],p)
  assert.ok(candidate)
  const server=await createServer({server:{middlewareMode:true,watch:null},appType:'custom'})
  try{
    const {default:Physical}=await server.ssrLoadModule('/src/components/RiemannCandidatePhysical.jsx')
    const {default:Expressions}=await server.ssrLoadModule('/src/components/PhysicalSolutionExpressions.jsx')
    const expressionHtml=renderToStaticMarkup(createElement(Expressions,{candidate}))
    assert.match(expressionHtml,/R_1/)
    assert.match(expressionHtml,/R_2/)
    assert.doesNotMatch(expressionHtml,/Não há expressão por trechos/)
    const closeShocks={kind:'two-shock',status:'sampled-candidate',states:[[0,0],[1,1],[2,2]],speeds:[1,1.000001]}
    const closeShockExpression=renderToStaticMarkup(createElement(Expressions,{candidate:closeShocks}))
    assert.match(closeShockExpression,/1\.000000\\le\\xi&lt;1\.000001/)
    assert.match(closeShockExpression,/\\xi\\ge1\.000001/)
    const badOrder=structuredClone(candidate)
    badOrder.fans[1].speeds[0]=badOrder.fans[0].speeds.at(-1)-1
    assert.match(renderToStaticMarkup(createElement(Expressions,{candidate:badOrder})),/Não há expressão por trechos/)
    const {states:kkStates,coefficients:kkFlux}=certifiedChainExamples.find(example=>example.pattern==='KK')
    const kk=stateConstructionSearch(kkStates,annotatedConstructionRarefactions(kkStates,kkFlux),
      riemannHugoniotCurves(kkStates,kkFlux),kkFlux,true).allProfiles.find(profile=>profile.pattern==='KK')
    assert.ok(kk)
    const kkExpression=renderToStaticMarkup(createElement(Expressions,{candidate:kk,p:kkFlux}))
    assert.match(kkExpression,/KK · Validada por Liu/)
    assert.match(kkExpression,/R_1/)
    assert.match(kkExpression,/R_2/)
    assert.doesNotMatch(kkExpression,/Não há expressão por trechos|katex-error/)
    const badKK=structuredClone(kk)
    badKK.segments[1].speed+=.01
    assert.match(renderToStaticMarkup(createElement(Expressions,{candidate:badKK,p:kkFlux})),/Não há expressão por trechos/)
    for(const pattern of ['KR','RK','KS','SK','KC','CK']){
      const {states,coefficients}=certifiedChainExamples.find(example=>example.pattern===pattern)
      const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,coefficients),
        riemannHugoniotCurves(states,coefficients),coefficients,true).allProfiles.find(profile=>profile.pattern===pattern)
      assert.ok(candidate,pattern)
      const expression=renderToStaticMarkup(createElement(Expressions,{candidate,p:coefficients}))
      assert.match(expression,new RegExp(`${pattern} · Validada por Liu`))
      assert.match(expression,/R_1/)
      assert.doesNotMatch(expression,/Não há expressão por trechos|katex-error/)
    }
    for(const [pattern,label,hasFan] of [
      ['SS','Dois choques validados por Liu',false],
      ['RS','Rarefação validada e choque validado por Liu',true],
      ['SR','Choque validado por Liu e rarefação validada',true],
      ['RR','Duas rarefações validadas',true],
      ['RC','Rarefação e contato validados',true],
      ['SC','Choque validado por Liu e contato validado',false],
      ['CR','Rarefação e contato validados',true],
      ['CS','Choque validado por Liu e contato validado',false],
      ['CC','Dois contatos validados',false],
    ]){
      const {states,coefficients}=certifiedChainExamples.find(example=>example.pattern===pattern)
      const candidate=stateConstructionSearch(states,annotatedConstructionRarefactions(states,coefficients),
        riemannHugoniotCurves(states,coefficients),coefficients,true).allProfiles.find(profile=>profile.pattern===pattern)
      assert.ok(candidate,pattern)
      const expression=renderToStaticMarkup(createElement(Expressions,{candidate,p:coefficients}))
      assert.match(expression,new RegExp(`${pattern} · ${label}`))
      assert.match(expression,/physicalExpressionFormula/)
      assert.equal(/R(?:_1)?\(\\xi\),&amp;/.test(expression),hasFan,pattern)
      assert.doesNotMatch(expression,/Não há expressão por trechos|katex-error/)
    }
    const {default:PhysicalWorkspace}=await server.ssrLoadModule('/src/components/PhysicalSpaceDialog.jsx')
    const stale=renderToStaticMarkup(createElement(PhysicalWorkspace,{p,onOpenChains:()=>{},
      tauMin:-1,tauMax:1,point:{tau:0,Y:0,zc:0},profileCandidates:[candidate],candidateIndex:0,candidatesStale:true}))
    assert.match(stale,/candidatos anteriores foram invalidados/)
    assert.match(stale,/Abrir Cadeias/)
    assert.doesNotMatch(stale,/Perfil candidato|Estado intermediário U_M/)
    const waiting=renderToStaticMarkup(createElement(PhysicalWorkspace,{p,hasRiemannStates:true,
      tauMin:-1,tauMax:1,point:{tau:0,Y:0,zc:0},profileCandidates:[]}))
    assert.match(waiting,/Cadeia ainda não construída/)
    assert.doesNotMatch(waiting,/Órbita de rarefação selecionada|Leque de rarefação no espaço físico/)
    // Inside Estados: the plots column has no chain selector; the drawer holds expression and analyses.
    const plots=renderToStaticMarkup(createElement(PhysicalWorkspace,{p,tauMin:-1,tauMax:1,point:{tau:0,Y:0,zc:0},
      hasRiemannStates:true,profileCandidates:[candidate],candidateIndex:0}))
    assert.match(plots,/Diagrama/)
    assert.match(plots,/physical-time-range/)
    assert.doesNotMatch(plots,/Órbita ou cadeia|Abrir no 2D|physicalExpressionFormula/)
    assert.doesNotMatch(plots,/data-physical-cursor-ray/)
    // A shared ξ (from the plane or the sweep) draws the ray x=ξt and the profile cursor (Plohr, §6).
    const synced=renderToStaticMarkup(createElement(PhysicalWorkspace,{p,tauMin:-1,tauMax:1,point:{tau:0,Y:0,zc:0},
      hasRiemannStates:true,profileCandidates:[candidate],candidateIndex:0,xi:{xi:0,source:'sweep'},onXiChange:()=>{}}))
    assert.match(synced,/data-physical-cursor-ray/)
    assert.match(synced,/data-physical-cursor="profile"/)
    const details=renderToStaticMarkup(createElement(PhysicalWorkspace,{view:'details',p,tauMin:-1,tauMax:1,point:{tau:0,Y:0,zc:0},
      hasRiemannStates:true,profileCandidates:[candidate],candidateIndex:0}))
    assert.match(details,/physicalExpressionFormula/)
    assert.match(details,/Análises/)
    assert.doesNotMatch(details,/physical-time-range/)
    const html=renderToStaticMarkup(createElement(Physical,{candidate,tMax:1,time:.5}))
    assert.equal((html.match(/<polygon /g)??[]).length,2)
    assert.doesNotMatch(html,/NaN|Infinity|Não foi possível/)
    const profiles=renderToStaticMarkup(createElement(Physical,{candidate,tMax:1,time:.5,profilesOnly:true}))
    assert.match(profiles,/Perfil candidato u/)
    assert.match(profiles,/Perfil candidato v/)
    assert.doesNotMatch(profiles,/NaN|Infinity|Não foi possível/)
    const linear={...p,a20:0,a10:1,b02:0,b10:0,b01:2}
    const [contacts]=contactChainCandidates({left:[0,0],right:[1,1]},[],{},linear)
    const cc=renderToStaticMarkup(createElement(Physical,{candidate:contacts,tMax:1,time:.5}))
    assert.match(cc,/aria-label="Ondas do diagrama"/)
    assert.match(cc,/>Contatos<\/li>/)
    assert.equal((cc.match(/data-physical-jump="contact-/g)??[]).length,2)
    assert.equal((cc.match(/class="physicalContact"/g)??[]).length,2)
    const cp=renderToStaticMarkup(createElement(Physical,{candidate:contacts,tMax:1,time:.5,profilesOnly:true}))
    assert.equal((cp.match(/<path /g)??[]).length,6)
    assert.doesNotMatch(cp,/NaN|Infinity|Não foi possível/)
    const {default:StateSpace}=await server.ssrLoadModule('/src/components/StateSpaceDialog.jsx')
    const with3DPoint=renderToStaticMarkup(createElement(StateSpace,{open:true,inline:true,
      state:{kind:'regular',Um:[0,0],Up:[2,2],Ubar:[1,1],s:1},p,tauMin:-1,tauMax:1,constructionRequested:false,
      projectionRequest:{side:'plus',minus:[0,0],plus:[2,2]}}))
    assert.match(with3DPoint,/Ponto vindo da Variedade 3D/)
    assert.doesNotMatch(with3DPoint,/Dados do ponto 3D|Mostrar os estados no gráfico/)
    assert.doesNotMatch(with3DPoint,/class="state(?:Jump|Minus|Plus|Mean)"/)
    for(const riemannStates of [{left:[0,-1]},{right:[1,.25]}]){
      const partial=renderToStaticMarkup(createElement(StateSpace,{open:true,inline:true,state:{kind:'degenerate'},
        p,tauMin:-1,tauMax:1,riemannStates,constructionRequested:false,figure7Active:true,statePanelRequest:{figure7:'a'}}))
      assert.match(partial,/Buscar cadeias/)
    }
    const rrPlane=renderToStaticMarkup(createElement(StateSpace,{open:true,inline:true,state:{kind:'degenerate'},
      p,tauMin:-1,tauMax:1,showRarefaction:false,riemannStates:{left:[0,-1],right:[1,.25]},selectedCandidateIndex:0}))
    assert.match(rrPlane,/U_L\\xrightarrow\{R_1\}U_M\\xrightarrow\{R_2\}U_R/)
    const plane=renderToStaticMarkup(createElement(StateSpace,{open:true,inline:true,state:{kind:'degenerate'},
      // A projeção agora vem do App, que começa em π₊.
      p:linear,tauMin:-1,tauMax:1,showRarefaction:false,riemannStates:{left:[0,0],right:[1,1]},selectedCandidateIndex:0,stateProjection:'plus'}))
    assert.doesNotMatch(plane,/Cadeia candidata para inspeção/)
    assert.match(plane,/Ondas da cadeia selecionada/)
    assert.match(plane,/Busca por duas rarefações \(RR\)/)
    assert.match(plane,/aria-label="Projeções"/)
    assert.doesNotMatch(plane,/Selecionar U estrela|Fibras do estado fixado|Estado fixado/)
    assert.match(plane,/aria-label="Coordenadas de estado esquerdo"/)
    assert.match(plane,/aria-label="Coordenadas do estado intermediário da cadeia"/)
    assert.match(plane,/data-activity-section="curves"/)
    assert.match(plane,/<input(?=[^>]*type="checkbox")(?=[^>]*aria-label="Hugoniot forward de U L")(?=[^>]*checked="")[^>]*>/)
    assert.doesNotMatch(plane,/<input[^>]*aria-label="Hugoniot backward de U R"/)
    assert.equal((plane.match(/aria-label="Curva de contato selecionada"/g)??[]).length,2)
    assert.doesNotMatch(plane,/O ponto atual não possui fibra regular|NaN|Infinity/)
    const quadratic=oldWavePreset({B2:0})
    const left=traceStateRarefaction([1,-1],quadratic,'slow',-1,{step:.01,maxLength:.15}).points.at(-1)
    const right=traceStateRarefaction([1,1],quadratic,'fast',1,{step:.01,maxLength:.15}).points.at(-1)
    const inputs={left,right},branches=riemannMonotoneRarefactions(inputs,quadratic,{step:.01,maxLength:.6,maxSteps:100})
    const kr=compositeBlockChainCandidates(inputs,branches,{},quadratic,{maxSourceSamples:48}).find(q=>q.pattern==='KR')
    const kp=renderToStaticMarkup(createElement(Physical,{candidate:kr,tMax:1,time:.5}))
    assert.equal((kp.match(/<polygon /g)??[]).length,2)
    assert.doesNotMatch(kp,/NaN|Infinity|Não foi possível/)
    const props={open:true,inline:true,state:{kind:'degenerate'},p:quadratic,tauMin:-1,tauMax:1,showRarefaction:false,riemannStates:inputs}
    const list=renderToStaticMarkup(createElement(StateSpace,props))
    const option=list.match(/<option value="(\d+)">Cadeia \d+ · KR(?: · [^<]*)?<\/option>/)
    if(!option)assert.match(list,/1 cadeia candidata encontrada/)
    const selected=option?renderToStaticMarkup(createElement(StateSpace,{...props,selectedCandidateIndex:Number(option[1])})):list
    assert.equal((selected.match(/aria-label="Trecho de rarefação do bloco composto"/g)??[]).length,2)
    assert.equal((selected.match(/aria-label="Arco de choque da cadeia"/g)??[]).length,1)
    assert.equal((selected.match(/<circle\b[^>]*aria-label="Junção sônica da cadeia"/g)??[]).length,1)
    assert.doesNotMatch(selected,/Extremos do salto composto/)
    assert.match(selected,/Ondas da cadeia selecionada/)
    assert.match(selected,/Origem de cada onda/)
    assert.match(selected,/Hugoniot na junção sônica/)
    const pending=renderToStaticMarkup(createElement(StateSpace,{...props,constructionRequested:false,selectedCandidateIndex:0}))
    assert.match(pending,/Buscar cadeias/)
    assert.match(pending,/Aguardando construção/)
    assert.doesNotMatch(pending,/aria-label="Cadeia candidata selecionada"/)
    assert.doesNotMatch(pending,/Cadeia candidata para inspeção|Inspeção conjunta da cadeia candidata|Mostrar construção selecionada/)
    if(!option)assert.doesNotMatch(list,/Cadeia candidata para inspeção/)
    for(const markup of [list,pending,selected]){
      assert.match(markup,/aria-label="Ramos de choque independentes nos estados"/)
      assert.match(markup,/<input[^>]*aria-label="Rarefações lentas"/)
      assert.match(markup,/<input[^>]*aria-label="Rarefações rápidas retrospectivas"/)
      assert.doesNotMatch(markup,/<path[^>]*aria-label="Arco de rarefação (lenta|rápida)/)
      assert.doesNotMatch(markup,/Explorar ramos individuais de ondas/)
    }
    assert.doesNotMatch(selected,/NaN|Infinity/)
    const {default:SearchReport}=await server.ssrLoadModule('/src/components/RarefactionSearchReport.jsx')
    const branchPair=[
      {side:'left',family:'slow',sign:1,points:[[0,-1],[0,-.5]]},
      {side:'right',family:'fast',sign:-1,points:[[1,.25],[-.2,-.95]]},
    ]
    const capped=searchRarefactionPairs({left:[0,-1],right:[1,.25]},[...branchPair,{...branchPair[1]}],p,{maxCandidates:1})
    const cappedHtml=renderToStaticMarkup(createElement(SearchReport,{report:capped.report}))
    assert.match(cappedHtml,/Limite de candidatos atingido/)
    assert.match(cappedHtml,/Há sementes ou pares de ramos não examinados/)
    const failed=searchRarefactionPairs({left:[0,-1],right:[1,.25]},branchPair,p,{corrector:{conditioningTolerance:1}})
    const failedHtml=renderToStaticMarkup(createElement(SearchReport,{report:failed.report}))
    assert.match(failedHtml,/Busca inconclusiva/)
    assert.match(failedHtml,/Interseção mal condicionada/)
    assert.doesNotMatch(failedHtml,/NaN|Infinity/)
    const recovered=supplementalRRCase()
    const warningHtml=renderToStaticMarkup(createElement(SearchReport,{report:recovered.search.report}))
    assert.match(warningHtml,/Sementes com ressalvas poligonais/)
    assert.match(warningHtml,/Candidatos numéricos encontrados/)
    assert.doesNotMatch(warningHtml,/Motivos por tentativa/)
  }finally{await server.close()}
})
