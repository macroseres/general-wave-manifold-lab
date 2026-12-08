import {useEffect,useMemo,useRef,useState} from 'react'
import {IsaacsonCompositeSummary} from './IsaacsonCompositeFigure.jsx'
import {PhysicalChainOverview,PhysicalEvidence,PhysicalComparison} from './PhysicalAnalysis.jsx'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import WorkspaceLayout from './WorkspaceLayout.jsx'
import WorkspaceRail from './WorkspaceRail.jsx'
import WorkspaceDrawer from './WorkspaceDrawer.jsx'
import WorkspacePanelBody from './WorkspacePanelBody.jsx'
import PhysicalProfiles from './PhysicalProfiles.jsx'
import {PhysicalXAxis,PhysicalYAxis} from './PhysicalPlotAxes.jsx'
import {PhysicalCursorReadout,PhysicalDiagramCursor,physicalCursorRange,physicalPointerPosition} from './PhysicalCursor.jsx'
import PhysicalSolutionExpressions,{physicalCandidateValidation} from './PhysicalSolutionExpressions.jsx'
import RiemannCandidatePhysical from './RiemannCandidatePhysical.jsx'
import {rarefactionOrbits} from '../math/rarefaction/orbits.js'
import {rarefactionSolutionCandidate,rarefactionStateAtXi,selectRarefactionOrbit} from '../math/solution/rarefactionSolution.js'
import {rarefactionFanGeometry} from '../geometry/physical/rarefactionFan.js'
import {candidateContactTraces,candidateShockTraces,candidatePhysicalGeometry} from '../geometry/physical/riemannCandidatePhysical.js'
import {evaluateSelfSimilarCandidate} from '../math/solution/riemannSelfSimilarCandidate.js'
import {compareRiemannCandidates} from '../math/solution/riemannCandidateComparison.js'
import {groupRiemannCandidates} from '../math/solution/riemannCandidateGroups.js'
import {admissibilityModel} from '../math/solution/admissibilityModel.js'
import {PhysicalReferencePanel,usePhysicalReferences} from './PhysicalReference.jsx'
import '../styles/physical-workspace.css'

const W=720,H=520,P=58
const candidateNames={
  'two-shock':'SS',
  'two-rarefaction':'RR',
  'rarefaction-shock':'RS',
  'shock-rarefaction':'SR',
}
const candidateName=candidate=>candidate.pattern??candidateNames[candidate.kind]??candidate.kind
const assessmentNames={
  validated:'admissível, validada',
  'numerically-compatible':'admissível',
  inconclusive:'inconclusiva',
  incompatible:'rejeitada',
}
const sameProblem=(a,b)=>a&&b&&a.p===b.p&&a.left.every((x,i)=>x===b.left[i])&&a.right.every((x,i)=>x===b.right[i])

function SolutionStatus({solution,candidates,shown,onSelect}){
  const model=admissibilityModel(solution.model)
  const {selection}=solution
  const name=index=>(index+1)+' · '+candidateName(candidates[index])
  const text=selection.status==='unique-validated'||selection.status==='unique-numerical'?
    <>Solução selecionada: cadeia {name(selection.selected)}{selection.status==='unique-validated'?' (validada)':' (evidência numérica)'}.</>:
    selection.status==='multiple'?<>Não unicidade: {selection.admissible.length} cadeias admissíveis ({selection.admissible.map(index=>index+1).join(', ')}).</>:
    selection.status==='undecided'?<>Nenhuma cadeia admissível confirmada; {selection.inconclusive.length} inconclusiva(s).</>:
    selection.status==='no-candidates'?<>Nenhuma cadeia encontrada.</>:<>Todas as cadeias encontradas violam o critério.</>
  return <p className="physicalSolutionStatus" role="status" data-status={selection.status}>
    <b>Critério {model.short}.</b> {text}
    {selection.selected!==null&&selection.selected!==shown&&<button type="button" onClick={()=>onSelect?.(selection.selected)}>
      {selection.admissible.length>1?'Mostrar a primeira admissível':'Mostrar a solução selecionada'}</button>}
  </p>
}
const sections=[
  {id:'profiles',label:'Gráficos'},
  {id:'index',label:'Expressão'},
  {id:'inspection',label:'Análises'},
]

export default function PhysicalSpaceDialog({
  figure7Id,articleComposite,open,onClose,inline=false,p,tauMin,tauMax,point,onSelectWavePoint,
  profileCandidates=[],solution=null,riemannStates=null,candidatesStale=false,candidateIndex=-1,hasRiemannStates=false,constructionRequested=false,onSelectCandidate,onInspectStateCandidate,
}){
  const [tMax,setTMax]=useState(1)
  const [time,setTime]=useState(.5)
  const [showComparison,setShowComparison]=useState(null)
  const [activity,setActivity]=useState('profiles')
  const [showProfileComparison,setShowProfileComparison]=useState(false)
  const [cursorPosition,setCursorPosition]=useState(null)
  const contentRef=useRef(null)
  const selectSection=id=>{
    setActivity(id)
    if(contentRef.current)contentRef.current.scrollTop=0
  }
  const profileTime=Math.min(time,tMax)
  const stale=candidatesStale&&!articleComposite
  const selectedCandidate=articleComposite?.candidate??profileCandidates[candidateIndex]??null
  const awaitingChain=hasRiemannStates&&!articleComposite&&!profileCandidates.length
  const problemSource=selectedCandidate??profileCandidates[0]??null
  // Without a chain the references still read the physical solution of the data.
  const problemLeft=problemSource?.left??problemSource?.states?.[0]??(constructionRequested?riemannStates?.left:null)
  const problemRight=problemSource?.right??problemSource?.states?.at(-1)??(constructionRequested?riemannStates?.right:null)
  const problemRef=useRef(null)
  const problem=useMemo(()=>{
    if(stale||!problemLeft?.every(Number.isFinite)||!problemRight?.every(Number.isFinite))return null
    const next={left:[...problemLeft],right:[...problemRight],p}
    return sameProblem(problemRef.current,next)?problemRef.current:(problemRef.current=next)
  },[stale,problemLeft,problemRight,p])
  const physicalReferences=usePhysicalReferences(problem)
  const referenceCandidates=articleComposite?(selectedCandidate?[selectedCandidate]:[]):profileCandidates
  const solutionIndex=!articleComposite&&solution?.selection?.selected!=null?solution.selection.selected:null

  useEffect(()=>{
    if(!open||inline)return
    const closeOnEscape=event=>{if(event.key==='Escape')onClose?.()}
    window.addEventListener('keydown',closeOnEscape)
    return()=>window.removeEventListener('keydown',closeOnEscape)
  },[open,onClose,inline])

  const orbit=useMemo(()=>{
    if(!open||stale||selectedCandidate||awaitingChain)return null
    const orbits=rarefactionOrbits(p,tauMin,tauMax)
    const selected=selectRarefactionOrbit(orbits,point)
    return selected?rarefactionSolutionCandidate(selected.orbit,p):null
  },[open,stale,selectedCandidate,awaitingChain,p,tauMin,tauMax,point])
  const fan=useMemo(()=>orbit?.kind==='rarefaction'?rarefactionFanGeometry(orbit,{tMax}):null,[orbit,tMax])
  const fanWindow=useMemo(()=>{
    if(!fan)return null
    const min=Math.min(0,fan.left.x,fan.right.x),max=Math.max(0,fan.left.x,fan.right.x)
    const pad=.12*Math.max(.1,max-min)
    return {xMin:min-pad,xMax:max+pad}
  },[fan])
  const candidateWindow=useMemo(()=>selectedCandidate?candidatePhysicalGeometry(selectedCandidate,{tMax}):null,[selectedCandidate,tMax])
  const jumpTraces=useMemo(()=>selectedCandidate?[...candidateShockTraces(selectedCandidate),...candidateContactTraces(selectedCandidate)]
    .sort((a,b)=>a.speed-b.speed):[],[selectedCandidate])
  const cursor=useMemo(()=>{
    const bounds=candidateWindow??fanWindow
    if(!cursorPosition||!bounds||cursorPosition.x<bounds.xMin||cursorPosition.x>bounds.xMax)return null
    const {x,tolerance}=cursorPosition
    let nearest=null
    let distance=tolerance
    for(const trace of jumpTraces){
      const gap=Math.abs(trace.speed*profileTime-x)
      if(gap<=distance){nearest=trace;distance=gap}
    }
    if(nearest){
      const coincident=jumpTraces.filter(trace=>trace.speed===nearest.speed)
      return {x:nearest.speed*profileTime,jump:true,left:coincident[0].left,right:coincident.at(-1).right}
    }
    const xi=x/profileTime
    const sample=selectedCandidate?null:rarefactionStateAtXi(orbit,xi)
    const state=selectedCandidate?evaluateSelfSimilarCandidate(selectedCandidate,xi):sample&&[sample.u,sample.v]
    return state?.every(Number.isFinite)?{x,state}:null
  },[cursorPosition,candidateWindow,fanWindow,jumpTraces,profileTime,selectedCandidate,orbit])
  const pointAt=event=>{
    const next=physicalPointerPosition(event)
    if(next)setCursorPosition(next)
  }
  const moveCursorByKey=event=>{
    const plot=event.target.closest?.('svg[data-physical-x-min]')
    if(event.target!==plot||!['ArrowLeft','ArrowRight','Home','End','Escape'].includes(event.key))return
    event.preventDefault()
    event.stopPropagation()
    if(event.key==='Escape'){setCursorPosition(null);return}
    const min=Number(plot.dataset.physicalXMin),max=Number(plot.dataset.physicalXMax)
    const step=(max-min)/100
    const x=event.key==='Home'?min:event.key==='End'?max:
      (cursorPosition?.x??(min+max)/2)+(event.key==='ArrowLeft'?-step:step)
    setCursorPosition({x:Math.max(min,Math.min(max,x)),tolerance:step/2,keyboard:true})
  }
  const validation=useMemo(()=>stale?null:physicalCandidateValidation(selectedCandidate,p),[stale,selectedCandidate,p])
  const comparisonOpen=showComparison??profileCandidates.length===1
  const comparing=activity==='inspection'&&comparisonOpen&&!stale
  const comparisons=useMemo(()=>comparing?compareRiemannCandidates(profileCandidates,p):[],[comparing,profileCandidates,p])
  const candidateGroups=useMemo(()=>comparing?groupRiemannCandidates(profileCandidates):[],[comparing,profileCandidates])
  const krCandidates=profileCandidates.filter(candidate=>candidate.pattern==='KR')
  const rrCandidates=profileCandidates.filter(candidate=>candidate.kind==='two-rarefaction')
  const compareKR=selectedCandidate?.kind==='two-rarefaction'&&krCandidates.length===1
  const comparisonPair=compareKR?[krCandidates[0],selectedCandidate]:
    selectedCandidate?.pattern==='KR'&&rrCandidates.length===1?[selectedCandidate,rrCandidates[0]]:null
  const hasProfiles=Boolean(selectedCandidate||fan)

  if(!open)return null

  return <div className={inline?'physicalInline':'localChartBackdrop'} onPointerDown={inline?undefined:onClose}>
    <section className={'physicalWorkspace'+(inline?'':' physicalWorkspaceModal')} role={inline?'region':'dialog'}
      aria-modal={inline?undefined:true} aria-label="Espaço físico (x, t)" onPointerDown={event=>event.stopPropagation()}>
      {stale?<section className="physicalEmpty" role="status" aria-label="Cadeias físicas desatualizadas">
        <h2>Atualize as cadeias para o problema atual</h2>
        <p>O fluxo ou os estados mudaram e os candidatos anteriores foram invalidados. Refaça a busca para atualizar os perfis.</p>
        <button type="button" onClick={onInspectStateCandidate}>Atualizar cadeias em Estados</button>
        {!inline&&<button type="button" onClick={onClose}>Fechar</button>}
      </section>:awaitingChain?<section className="physicalEmpty" role="status">
        <h2>{constructionRequested?'Sem cadeia disponível no Físico':'Cadeia ainda não construída'}</h2>
        <p>{constructionRequested?
          'A busca não construiu nenhuma cadeia para este par. As referências numéricas abaixo calculam a solução física diretamente dos dados.':
          <>Os estados <MathLabel>U_L</MathLabel> e <MathLabel>U_R</MathLabel> estão definidos. Busque a cadeia em Estados para ver o perfil físico.</>}</p>
        <button type="button" onClick={onInspectStateCandidate}>Abrir no 2D</button>
        {!inline&&<button type="button" onClick={onClose}>Fechar</button>}
        {constructionRequested&&problem&&<PhysicalReferencePanel problem={problem} {...physicalReferences}
          candidates={[]} selected={-1} solutionIndex={null} candidateName={candidateName}/>}
      </section>:<WorkspaceLayout kind="physical" className="physicalLayoutBody">
        <WorkspaceRail className="gwmlActivityRail" ariaLabel="Categorias do espaço físico"
          items={sections} active={activity} onSelect={selectSection}/>
        <div className="physicalMain">
          <WorkspaceDrawer as="section" className="physicalTop" resizable={false} aria-label="Controles do espaço físico">
            <WorkspacePanelBody className="physicalControls">
              {!articleComposite&&<label className="physicalControl">
                <span>Órbita ou cadeia</span>
                <select id="physical-orbit-select" aria-label="Selecionar órbita ou cadeia" value={selectedCandidate?candidateIndex:-1}
                  onChange={event=>onSelectCandidate?.(Number(event.target.value))}>
                  <option value={-1}>Órbita de rarefação selecionada</option>
                  {profileCandidates.map((candidate,index)=><option key={index} value={index}>Cadeia {index+1} · {candidateName(candidate)}{
                    solution?.statuses?.[index]?' · '+(index===solutionIndex?'selecionada':assessmentNames[solution.statuses[index]]??'não avaliada'):''}</option>)}
                </select>
              </label>}
              {activity==='profiles'&&<div className="physicalControl physicalTimeControl">
                <div><label htmlFor="physical-time-range">Instante dos perfis</label>
                  <output htmlFor="physical-time-range"><MathLabel>{'t='+profileTime.toFixed(2)}</MathLabel></output></div>
                <input id="physical-time-range" type="range" min="0.05" max={tMax} step="0.01" value={profileTime}
                  onChange={event=>setTime(Number(event.target.value))}/>
              </div>}
              {activity==='profiles'&&<label className="physicalControl physicalTimeLimit">
                <span>Tempo máximo <MathLabel>{'t_{\\max}'}</MathLabel></span>
                <input type="number" aria-label="Tempo máximo" min="0.1" step="0.1" value={tMax}
                  onChange={event=>{
                    const next=event.target.valueAsNumber
                    if(!Number.isFinite(next))return
                    const limit=Math.max(.1,next)
                    setTMax(limit)
                    setTime(current=>Math.min(current,limit))
                  }}/>
              </label>}
              <div className="physicalHeaderActions">
                {onInspectStateCandidate&&<button type="button" onClick={onInspectStateCandidate}>{articleComposite?'Ver a composta no 2D':'Abrir no 2D'}</button>}
                {!inline&&<button type="button" onClick={onClose}>Fechar</button>}
              </div>
            </WorkspacePanelBody>
          </WorkspaceDrawer>
          <div className="physicalContent" ref={contentRef}>
            {articleComposite&&<p className="physicalFigureNote">
              {articleComposite.family==='slow'?'Composta lenta':'Composta rápida'}
            </p>}
            {figure7Id&&selectedCandidate&&<p className="physicalFigureNote" data-figure7-physical={selectedCandidate.pattern}>
              <strong>{'Figura 7('+figure7Id+') · '+(selectedCandidate.provenance?.label??selectedCandidate.pattern)}</strong>
              {' · '}<MathLabel>{'U_R=('+selectedCandidate.right.map(value=>value.toFixed(4)).join(',')+')'}</MathLabel>
            </p>}
            {solution&&!articleComposite&&profileCandidates.length>0&&<SolutionStatus solution={solution} candidates={profileCandidates}
              shown={selectedCandidate?candidateIndex:-1} onSelect={onSelectCandidate}/>}
            {activity==='profiles'&&<>
              <div className="physicalPlots" onPointerMove={pointAt} onPointerDown={pointAt} onKeyDown={moveCursorByKey}>
              <section className="physicalCard physicalDiagramPanel" aria-label="Diagrama espaço-tempo">
                <div className="physicalDiagramHeading">
                  <h3>Diagrama <MathLabel>{'x\\text{–}t'}</MathLabel></h3>
                  {hasProfiles&&<small><i aria-hidden="true"/> Corte dos perfis · <MathLabel>{'t='+profileTime.toFixed(2)}</MathLabel></small>}
                </div>
                {selectedCandidate?<RiemannCandidatePhysical sonicFigure={articleComposite?.family} candidate={selectedCandidate}
                  validated={validation?.status==='validated'} tMax={tMax} time={profileTime} cursor={cursor}/>:
                  fan?<FanPlot geometry={fan} window={fanWindow} solution={orbit} time={profileTime} cursor={cursor} onSelectWavePoint={onSelectWavePoint}/>:
                  <div className="physicalEmpty">
                    <strong>Sem leque físico para a órbita selecionada</strong>
                    <p>Escolha uma órbita de velocidade monotônica na Variedade ou selecione uma cadeia construída em Estados.</p>
                    {orbit?.reason&&<small>{orbit.reason}</small>}
                  </div>}
              </section>
              {hasProfiles&&<div className="physicalCard physicalProfilesArea">{selectedCandidate?
                <RiemannCandidatePhysical key={candidateIndex} candidate={selectedCandidate} validated={validation?.status==='validated'}
                  tMax={tMax} time={profileTime} profilesOnly cursor={cursor} references={physicalReferences.references}
                  selectedBy={solutionIndex!==null&&solutionIndex===candidateIndex?admissibilityModel(solution.model).short:null}/>:
                <PhysicalProfiles solution={orbit} time={profileTime} tMax={tMax} cursor={cursor} {...fanWindow}/>}</div>}
              </div>
              {selectedCandidate&&problem&&<PhysicalReferencePanel problem={problem} {...physicalReferences}
                candidates={referenceCandidates} selected={articleComposite?0:candidateIndex} solutionIndex={solutionIndex}
                onSelect={articleComposite?undefined:onSelectCandidate} candidateName={candidateName}/>}
            </>}
            {activity==='index'&&<PhysicalSolutionExpressions candidate={selectedCandidate} solution={orbit}
              validation={validation} sonicExample={Boolean(articleComposite)}/>}
            {activity==='inspection'&&<section className="physicalDetails" aria-label="Análises e informações complementares">
              {articleComposite&&<IsaacsonCompositeSummary study={articleComposite}/>}
              {selectedCandidate&&!articleComposite&&<div className="physicalAnalysisOverview">
                <PhysicalChainOverview candidate={selectedCandidate}/>
                <PhysicalEvidence evidence={selectedCandidate.evidence} validation={validation}
                  assessment={solution?.statuses?.[candidateIndex]} model={solution?admissibilityModel(solution.model):null}/>
              </div>}
              {comparisonPair&&<details className="physicalCard" open={showProfileComparison} onToggle={event=>setShowProfileComparison(event.currentTarget.open)}>
                <summary>Sobrepor os perfis KR e RR</summary>
                {showProfileComparison&&<RiemannCandidatePhysical candidate={comparisonPair[0]} comparison={comparisonPair[1]}
                  tMax={tMax} time={profileTime} profilesOnly/>}
              </details>}
              {profileCandidates.length>0&&<details className="physicalCard" open={comparisonOpen} onToggle={event=>setShowComparison(event.currentTarget.open)}>
                <summary>{profileCandidates.length===1?'Medidas numéricas':'Comparação numérica dos candidatos'}</summary>
                {comparisonOpen&&<PhysicalComparison rows={comparisons} groups={candidateGroups}
                  selected={candidateIndex} onSelect={onSelectCandidate}/>}
              </details>}
              <details className="physicalCard" open>
                <summary>Correspondência entre os espaços</summary>
                <dl className="physicalMetricGrid">
                  <div><dt>Variedade</dt><dd><MathLabel>{'\\mathcal W: (\\tau,0,z)'}</MathLabel></dd></div>
                  <div><dt>Espaço de estados</dt><dd><MathLabel>{'\\mathcal U: U=(u,v)'}</MathLabel></dd></div>
                  <div><dt>Espaço físico</dt><dd><MathLabel>{'\\mathcal X: \\xi=x/t'}</MathLabel></dd></div>
                </dl>
              </details>
            </section>}
          </div>
          {activity==='profiles'&&hasProfiles&&<PhysicalCursorReadout cursor={cursor} keyboard={cursorPosition?.keyboard}/>}
        </div>
      </WorkspaceLayout>}
    </section>
  </div>
}

function FanPlot({geometry,window:{xMin,xMax},solution,time,cursor,onSelectWavePoint}){
  const {left,right,tMax,rays}=geometry
  const sx=x=>P+(x-xMin)/(xMax-xMin)*(W-2*P)
  const sy=t=>H-P-t/tMax*(H-2*P)
  const polygon=[ [0,0],[left.x,tMax],[right.x,tMax] ].map(([x,t])=>sx(x)+','+sy(t)).join(' ')
  return <>
    <svg viewBox={'0 0 '+W+' '+H} role="img" aria-label="Leque de rarefação no espaço físico x t"
      {...physicalCursorRange(xMin,xMax,P,W-P)}>
      <rect width={W} height={H} className="physicalChartBackground"/>
      <line x1={P} x2={W-P} y1={sy(0)} y2={sy(0)} className="physicalAxis"/>
      <line x1={sx(0)} x2={sx(0)} y1={P} y2={H-P} className="physicalAxis"/>
      <polygon points={polygon} className="physicalFan"/>
      {rays.filter((_,index)=>index===rays.length-1||index%Math.max(1,Math.floor(rays.length/18))===0).map((ray,index)=>
        <line key={index} x1={sx(0)} y1={sy(0)} x2={sx(ray.x)} y2={sy(ray.t)}
          className={ray===rays[0]||ray===rays.at(-1)?'physicalRay physicalRayEdge':'physicalRay'}
          onClick={()=>onSelectWavePoint?.({tau:ray.tau,Y:0,zc:ray.zc})}/>)}
      <line x1={P} x2={W-P} y1={sy(time)} y2={sy(time)} className="physicalTimeSlice"/>
      <PhysicalDiagramCursor cursor={cursor} x={sx} y={sy} time={time}/>
      <PhysicalYAxis min={0} max={tMax} x={P} y={sy} width={W-2*P}/>
      <PhysicalXAxis min={xMin} max={xMax} x={sx} y={sy(0)}/>
      <StateMathAnnotation x={W-P-8} y={H-15} tex="x"/>
      <StateMathAnnotation x={sx(0)+8} y={P+17} tex="t"/>
    </svg>
    <p className="localChartNote"><b>Leque</b> <MathLabel>{'\\xi\\in['+solution.xiMin.toFixed(5)+','+solution.xiMax.toFixed(5)+']'}</MathLabel>
      {' · '}Clique em um raio para selecionar o estado na Variedade.</p>
  </>
}
