import {useMemo,useRef,useState,useSyncExternalStore} from 'react'
import NumberField from './NumberField.jsx'
import {IsaacsonCompositeSummary} from './IsaacsonCompositeFigure.jsx'
import {PhysicalChainOverview,PhysicalEvidence,PhysicalComparison} from './PhysicalAnalysis.jsx'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'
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
import {PLOT_LEFT as P,PLOT_RIGHT,diagramHeight,usePlotWidth} from './PhysicalPlotFrame.js'
import {useWorkspacePreference} from '../hooks/useWorkspacePreference.js'
import '../styles/physical-workspace.css'

const candidateNames={
  'two-shock':'SS',
  'two-rarefaction':'RR',
  'rarefaction-shock':'RS',
  'shock-rarefaction':'SR',
}
const candidateName=candidate=>candidate.pattern??candidateNames[candidate.kind]??candidate.kind
const sameProblem=(a,b)=>a&&b&&a.p===b.p&&a.left.every((x,i)=>x===b.left[i])&&a.right.every((x,i)=>x===b.right[i])

/**
 * Physical solution of the selected chain, shown inside the State space workspace.
 * view="plots" renders the x–t diagram and the profiles; view="details" renders the
 * expressions and analyses for the drawer. The chain itself is chosen in Ondas.
 */
// The profile instant and t_max belong to the physical solution, not to one
// panel: the x-t column and the details view read the same pair, so the KR/RR
// overlay is drawn at the instant chosen on the slider.
const physicalTime={value:{tMax:1,time:.5},listeners:new Set()}
const subscribePhysicalTime=listener=>{physicalTime.listeners.add(listener);return ()=>physicalTime.listeners.delete(listener)}
const readPhysicalTime=()=>physicalTime.value
function updatePhysicalTime(key,next){
  const current=physicalTime.value[key],value=typeof next==='function'?next(current):next
  if(value===current)return
  physicalTime.value={...physicalTime.value,[key]:value}
  for(const listener of physicalTime.listeners)listener()
}
const setTMax=next=>updatePhysicalTime('tMax',next)
const setTime=next=>updatePhysicalTime('time',next)

export default function PhysicalSpaceDialog({
  view='plots',figure7Id,articleComposite,open=true,p,tauMin,tauMax,point,onSelectWavePoint,
  profileCandidates=[],solution=null,riemannStates=null,candidatesStale=false,candidateIndex=-1,hasRiemannStates=false,constructionRequested=false,onSelectCandidate,onOpenChains,
  xi=null,onXiChange,profileViscosity=null,
}){
  const {tMax,time}=useSyncExternalStore(subscribePhysicalTime,readPhysicalTime,readPhysicalTime)
  const [showComparison,setShowComparison]=useState(null)
  const [showProfileComparison,setShowProfileComparison]=useState(false)
  const [characteristics,setCharacteristics]=useWorkspacePreference('physical.characteristics','none')
  const profileTime=Math.min(time,tMax)
  // The cursor is stored as ξ=x/t. Inside Estados it is shared with the plane
  // and the wave-group sweep (Plohr, §6); standalone it stays local.
  const [localXi,setLocalXi]=useState(null)
  const sharedXi=onXiChange?xi:localXi
  const cursorPosition=useMemo(()=>Number.isFinite(sharedXi?.xi)?{x:sharedXi.xi*profileTime,
    tolerance:(sharedXi.toleranceXi??0)*profileTime,keyboard:sharedXi.keyboard}:null,[sharedXi,profileTime])
  const setCursorPosition=next=>{
    const value=next?{xi:next.x/profileTime,toleranceXi:next.tolerance/profileTime,keyboard:Boolean(next.keyboard),source:'physical'}:null
    if(onXiChange)onXiChange(value)
    else setLocalXi(value)
  }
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
      return {x:nearest.speed*profileTime,xi:nearest.speed,jump:true,left:coincident[0].left,right:coincident.at(-1).right}
    }
    const xi=x/profileTime
    const sample=selectedCandidate?null:rarefactionStateAtXi(orbit,xi)
    const state=selectedCandidate?evaluateSelfSimilarCandidate(selectedCandidate,xi):sample&&[sample.u,sample.v]
    return state?.every(Number.isFinite)?{x,xi,state}:null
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
  const comparing=view==='details'&&comparisonOpen&&!stale
  const comparisons=useMemo(()=>comparing?compareRiemannCandidates(profileCandidates,p):[],[comparing,profileCandidates,p])
  const candidateGroups=useMemo(()=>comparing?groupRiemannCandidates(profileCandidates):[],[comparing,profileCandidates])
  const krCandidates=profileCandidates.filter(candidate=>candidate.pattern==='KR')
  const rrCandidates=profileCandidates.filter(candidate=>candidate.kind==='two-rarefaction')
  const compareKR=selectedCandidate?.kind==='two-rarefaction'&&krCandidates.length===1
  const comparisonPair=compareKR?[krCandidates[0],selectedCandidate]:
    selectedCandidate?.pattern==='KR'&&rrCandidates.length===1?[selectedCandidate,rrCandidates[0]]:null
  const hasProfiles=Boolean(selectedCandidate||fan)

  if(!open)return null

  const emptyState=stale?<section className="physicalEmpty" role="status" aria-label="Cadeias físicas desatualizadas">
    <h2>Atualize as cadeias para o problema atual</h2>
    <p>O fluxo ou os estados mudaram e os candidatos anteriores foram invalidados. Refaça a busca para atualizar os perfis.</p>
    {onOpenChains&&<button type="button" onClick={onOpenChains}>Abrir Ondas</button>}
  </section>:awaitingChain?<section className="physicalEmpty" role="status">
    <h2>{constructionRequested?'Nenhuma cadeia para este par':'Cadeia ainda não construída'}</h2>
    <p><MathText>{constructionRequested?
      'A busca não construiu nenhuma cadeia para este par. As referências numéricas abaixo calculam a solução física diretamente dos dados.':
      'Busque a cadeia em Ondas para ver o diagrama x–t e os perfis.'}</MathText></p>
    {!constructionRequested&&onOpenChains&&<button type="button" onClick={onOpenChains}>Abrir Ondas</button>}
    {constructionRequested&&problem&&view==='plots'&&<PhysicalReferencePanel problem={problem} {...physicalReferences}
      profileViscosity={profileViscosity} candidates={[]} selected={-1} solutionIndex={null} candidateName={candidateName}/>}
  </section>:null

  if(view==='details'){
    if(emptyState)return <p className="statePanelHint">Sem cadeia selecionada: as expressões e as análises aparecem depois da busca em Ondas.</p>
    return <div className="physicalDetailsPanel">
      <details className="statePanelSection workspaceDisclosure" open>
        <summary>Expressão da solução</summary>
        <div className="statePanelSectionBody">
          <PhysicalSolutionExpressions candidate={selectedCandidate} solution={orbit}
            validation={validation} sonicExample={Boolean(articleComposite)}/>
        </div>
      </details>
      <details className="statePanelSection workspaceDisclosure">
        <summary>Análises</summary>
        <div className="statePanelSectionBody physicalDetails">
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
        </div>
      </details>
    </div>
  }

  return <section className="physicalWorkspace physicalEmbedded" role="region" aria-label="Solução física (x, t)">
    {emptyState??<>
      <div className="physicalControls physicalEmbeddedControls" role="group" aria-label="Controles do espaço físico">
        <div className="physicalControl physicalTimeControl">
          <div><label htmlFor="physical-time-range">Instante dos perfis</label>
            <output htmlFor="physical-time-range"><MathLabel>{'t='+profileTime.toFixed(2)}</MathLabel></output></div>
          <input id="physical-time-range" type="range" min="0.05" max={tMax} step="0.01" value={profileTime}
            onChange={event=>setTime(Number(event.target.value))}/>
        </div>
        <label className="physicalControl physicalTimeLimit">
          <span><MathLabel>{'t_{\\max}'}</MathLabel></span>
          <NumberField aria-label="Tempo máximo" min="0.1" step="0.1" value={tMax}
            onValue={next=>{
              // Values under the minimum wait for more digits ("0" of "0.5").
              if(next<.1)return
              setTMax(next)
              setTime(current=>Math.min(current,next))
            }}/>
        </label>
      </div>
      <div className="physicalContent">
        {articleComposite&&<p className="physicalFigureNote">
          {articleComposite.family==='slow'?'Composta lenta':'Composta rápida'}
        </p>}
        {figure7Id&&selectedCandidate&&<p className="physicalFigureNote" data-figure7-physical={selectedCandidate.pattern}>
          <strong>{'Figura 7('+figure7Id+') · '+(selectedCandidate.provenance?.label??selectedCandidate.pattern)}</strong>
          {' · '}<MathLabel>{'U_R=('+selectedCandidate.right.map(value=>value.toFixed(4)).join(',')+')'}</MathLabel>
        </p>}
        <div className="physicalPlots" onPointerMove={pointAt} onPointerDown={pointAt} onKeyDown={moveCursorByKey}>
          <section className="physicalCard physicalDiagramPanel" aria-label="Diagrama espaço-tempo">
            <div className="physicalDiagramHeading">
              <h3>Diagrama <MathLabel>{'x\\text{–}t'}</MathLabel></h3>
              {hasProfiles&&!selectedCandidate&&<small><i aria-hidden="true"/> Corte dos perfis · <MathLabel>{'t='+profileTime.toFixed(2)}</MathLabel></small>}
              {selectedCandidate&&<label className="physicalCharacteristicsControl">Características
                <select value={characteristics} onChange={event=>setCharacteristics(event.target.value)}>
                  <option value="none">Nenhuma</option>
                  <option value="slow">Lenta</option>
                  <option value="fast">Rápida</option>
                  <option value="both">Ambas</option>
                </select>
              </label>}
            </div>
            {selectedCandidate?<RiemannCandidatePhysical sonicFigure={articleComposite?.family} candidate={selectedCandidate}
              validated={validation?.status==='validated'} tMax={tMax} time={profileTime} cursor={cursor}
              characteristics={characteristics} p={p}/>:
              fan?<FanPlot geometry={fan} window={fanWindow} solution={orbit} time={profileTime} cursor={cursor} onSelectWavePoint={onSelectWavePoint}/>:
              <div className="physicalEmpty">
                <strong>Sem leque físico para a órbita selecionada</strong>
                <p>Escolha uma órbita de velocidade monotônica na Variedade ou selecione uma cadeia em Ondas.</p>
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
          profileViscosity={profileViscosity} candidates={referenceCandidates} selected={articleComposite?0:candidateIndex} solutionIndex={solutionIndex}
          onSelect={articleComposite?undefined:onSelectCandidate} candidateName={candidateName}/>}
      </div>
      {hasProfiles&&<PhysicalCursorReadout cursor={cursor} keyboard={cursorPosition?.keyboard}/>}
    </>}
  </section>
}

function FanPlot({geometry,window:{xMin,xMax},solution,time,cursor,onSelectWavePoint}){
  const {left,right,tMax,rays}=geometry
  const [box,W]=usePlotWidth(),H=diagramHeight(W),R=W-PLOT_RIGHT
  const sx=x=>P+(x-xMin)/(xMax-xMin)*(R-P)
  const sy=t=>H-26-t/tMax*(H-46)
  const polygon=[ [0,0],[left.x,tMax],[right.x,tMax] ].map(([x,t])=>sx(x)+','+sy(t)).join(' ')
  return <div ref={box}>
    <svg viewBox={'0 0 '+W+' '+H} role="img" aria-label="Leque de rarefação no espaço físico x t"
      {...physicalCursorRange(xMin,xMax,P,R)}>
      <rect width={W} height={H} className="physicalChartBackground"/>
      <line x1={P} x2={R} y1={sy(0)} y2={sy(0)} className="physicalAxis"/>
      <line x1={sx(0)} x2={sx(0)} y1={14} y2={H-26} className="physicalAxis"/>
      <polygon points={polygon} className="physicalFan"/>
      {rays.filter((_,index)=>index===rays.length-1||index%Math.max(1,Math.floor(rays.length/18))===0).map((ray,index)=>
        <line key={index} x1={sx(0)} y1={sy(0)} x2={sx(ray.x)} y2={sy(ray.t)}
          className={ray===rays[0]||ray===rays.at(-1)?'physicalRay physicalRayEdge':'physicalRay'}
          onClick={()=>onSelectWavePoint?.({tau:ray.tau,Y:0,zc:ray.zc})}/>)}
      <line x1={P} x2={R} y1={sy(time)} y2={sy(time)} className="physicalTimeSlice"/>
      <PhysicalDiagramCursor cursor={cursor} x={sx} y={sy} time={time} tMax={tMax} xMin={xMin} xMax={xMax}/>
      <PhysicalYAxis min={0} max={tMax} x={P} y={sy} width={R-P}/>
      <PhysicalXAxis min={xMin} max={xMax} x={sx} y={sy(0)}/>
      <StateMathAnnotation x={R+7} y={sy(0)+4} tex="x"/>
      <StateMathAnnotation x={sx(0)-12} y={20} tex="t"/>
    </svg>
    <p className="localChartNote"><b>Leque</b> <MathLabel>{'\\xi\\in['+solution.xiMin.toFixed(5)+','+solution.xiMax.toFixed(5)+']'}</MathLabel>
      {' · '}Clique em um raio para selecionar o estado na Variedade.</p>
  </div>
}
