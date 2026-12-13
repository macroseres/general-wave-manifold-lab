import SceneVisibilityRow from './SceneVisibilityRow.jsx'
import {reflectedFastArcColors,slowWaveArcColors} from '../config/waveColors.js'
import {MathLabel} from './math/MathLabel.jsx'
import {characteristicIntersectionNotation,intersectionTex,notation,sonicConstructionNotation} from '../config/scientificNotation.js'
import {sonicIntersectionTex} from '../geometry/state/forwardSonicIntersections.js'

function PointDisclosure({title,open=false,children}){
  return <details className="sidebarSection workspacePanelSection workspaceDisclosure" data-panel-category="points" open={open}>
    <summary>{title}</summary>
    <div className="sidebarSectionBody">{children}</div>
  </details>
}

function IntersectionStatus({state,count,pending,children}){
  return <p className="workspaceSectionStatus">{state
    ?<>Defina <MathLabel>{state}</MathLabel> no espaço de estados.</>
    :pending?'Calculando interseções…'
    :children??(count===0?'Nenhuma interseção finita':count===1?'1 interseção finita':`${count} interseções finitas`)}</p>
}

export function IntegralIntersectionVisibility({points,states,pending,isVisible,onChange}){
  const groups=[
    ['doubleSonic',null,'Dupla sônica com a inflexão'],
    ['doubleSonicBtMinus',null,'Interseção da dupla sônica com Bogdanov–Takens à esquerda'],
    ['doubleSonicBtPlus',null,'Interseção da dupla sônica com Bogdanov–Takens à direita'],
    ['hysteresisBtMinus',null,'Interseção da histerese com Bogdanov–Takens à esquerda'],
    ['hysteresisBtPlus',null,'Interseção da histerese com Bogdanov–Takens à direita'],
    ['hysteresisSecondaryMinus',null,'Interseção da histerese com a bifurcação secundária à esquerda'],
    ['hysteresisSecondaryPlus',null,'Interseção da histerese com a bifurcação secundária à direita'],
    ['inflectionCoincidence',null,'Inflexão com a coincidência'],
    ...['s','f'].flatMap(family=>[['inflection',family,'Inflexão'],['coincidence',family,'Coincidência']]),
  ].map(([kind,family,description])=>[kind,family,intersectionTex(kind,family),description])
  const resolved=groups.map(([kind,family,title,description])=>({kind,family,title,description,
    intersections:points.filter(point=>point.kind===kind&&(!family||point.family===family)),
    missingState:family==='s'&&!states.left?'U_L':family==='f'&&!states.right?'U_R':null,
    pending:Boolean(family)&&pending}))
  // Groups known to be empty collapse into one line instead of a section each.
  const isEmpty=group=>!group.missingState&&!group.pending&&group.intersections.length===0
  const empty=resolved.filter(isEmpty)
  return [...resolved.filter(group=>!isEmpty(group)).map(({title,description,intersections,missingState,pending:groupPending})=>{
    return <PointDisclosure key={title} open title={<MathLabel>{title}</MathLabel>}>
      <IntersectionStatus state={missingState} pending={groupPending} count={intersections.length}/>
      {intersections.map(point=><SceneVisibilityRow key={point.id} tex={point.label} color={point.color}
        label={`${description} · ${point.label}`} checked={isVisible(point)} onChange={event=>onChange(point.id,event.target.checked)}>
        {description}
      </SceneVisibilityRow>)}
    </PointDisclosure>
  }),
  empty.length>0&&<PointDisclosure key="empty-intersections" title="Sem interseções finitas">
    <p className="workspaceSectionStatus emptyIntersectionList">{empty.map(({title},i)=><span key={title}>
      {i>0&&' · '}<MathLabel>{title}</MathLabel></span>)}</p>
  </PointDisclosure>]
}

export function HugoniotCharacteristicPointVisibility({showForwardFastCharacteristicPoint=false,setShowForwardFastCharacteristicPoint,showBackwardSlowCharacteristicPoint=false,setShowBackwardSlowCharacteristicPoint,showForwardCharacteristicPoint,setShowForwardCharacteristicPoint,showBackwardCharacteristicPoint,setShowBackwardCharacteristicPoint}){
  const rows=[['forwardSlow','Interseção forward lenta','#ff9f0a',showForwardCharacteristicPoint,setShowForwardCharacteristicPoint],
    ['backwardFast','Interseção backward rápida','#30d158',showBackwardCharacteristicPoint,setShowBackwardCharacteristicPoint],
    ['forwardFast','Interseção forward rápida','#ff9f0a',showForwardFastCharacteristicPoint,setShowForwardFastCharacteristicPoint],
    ['backwardSlow','Interseção backward lenta','#30d158',showBackwardSlowCharacteristicPoint,setShowBackwardSlowCharacteristicPoint]]
  return <PointDisclosure title="Interseções com a característica" open>
    {rows.map(([id,label,color,checked,setChecked])=>{
      const {point,alias,fibre,family}=characteristicIntersectionNotation[id]
      const equality=String.raw`${point}=${alias?`${alias}=`:''}${fibre}\cap${family}`
      return <SceneVisibilityRow key={id} {...{label,color,checked}} tex={equality}
        onChange={event=>setChecked?.(event.target.checked)}/>})}
  </PointDisclosure>
}

export function StateHugoniotVisibility({projection=null,showLeftRiemannHugoniot,setShowLeftRiemannHugoniot,showRightRiemannHugoniot,setShowRightRiemannHugoniot,reflected}) {
  const rows=[
    ['plus',String.raw`\mathcal H^{\mathrm{forw}}(U_L)`,'Hugoniot forward de U L','#ff9f0a',showLeftRiemannHugoniot,setShowLeftRiemannHugoniot],
    ['minus',String.raw`\mathcal H^{\mathrm{back}}(U_R)`,'Hugoniot backward de U R','#30d158',showRightRiemannHugoniot,setShowRightRiemannHugoniot],
    ...(reflected?[
      ['minus',notation.reflectedLeftFibre,'Hugoniot forward refletida de U L','#ff9f0a',reflected.showReflectedLeftFibre,reflected.setShowReflectedLeftFibre],
      ['plus',notation.reflectedRightFibre,'Hugoniot backward refletida de U R','#30d158',reflected.showReflectedRightFibre,reflected.setShowReflectedRightFibre],
    ]:[]),
  ]
  return <div className="sharedStateVisibility" role="group" aria-label="Hugoniot sincronizadas entre painéis">
    <fieldset className="workspaceControlGroup">
      <legend>Estados de Riemann</legend>
      {rows.filter(([side])=>!projection||side===projection).map(([side,tex,label,color,checked,setChecked])=>
        <SceneVisibilityRow key={tex} {...{tex,label,color,checked}} onChange={e=>setChecked?.(e.target.checked)}>
          Curva em <MathLabel>{side==='plus'?String.raw`\pi_+`:String.raw`\pi_-`}</MathLabel>
        </SceneVisibilityRow>)}
    </fieldset>
  </div>
}

export function KSWaveSections({connection,reflectedArcs,visibility,onToggle,compositeEndTex,middleColor,nonlocalShock,nonlocalSonicStart,
  showNonlocalShock,setShowNonlocalShock,showIntermediateSurface,setShowIntermediateSurface,junctionVisibility}){
  const row=([id,tex,label,color],defaultVisible=true)=><SceneVisibilityRow key={id} {...{tex,label,color}}
    checked={visibility[id]??defaultVisible} onChange={event=>onToggle(id,event.target.checked)}/>
  const generators=[
    ['rarefaction','R_s[P_K,J_{1,s}]','Rarefação lenta após o ponto sônico',slowWaveArcColors.rarefaction],
    ['composite','K_s[J_{1,s},P_{M,s}]','Composta lenta até o ponto intermediário',slowWaveArcColors.composite],
  ].filter(([kind])=>connection.sourceArcs.some(arc=>arc.kind===kind))
  const hasNonlocal=Boolean(nonlocalShock?.points.length>1)
  const nonlocalStart=nonlocalSonicStart?sonicIntersectionTex(nonlocalSonicStart,'minus'):'Q^-'
  return <>
    <details className="inspectorSection" data-panel-category="waves" open>
      <summary>Trechos da solução</summary>
      <div className="inspectorSectionBody">
        <fieldset id="wave3d-slow" className="workspaceControlGroup" tabIndex={-1}>
          <legend>Onda lenta</legend>
          {row([0,'R_s[P_s,P_K]','Rarefação lenta até o ponto sônico',slowWaveArcColors.rarefaction])}
          {row([1,String.raw`\mathcal H^{\mathrm{forw}}(U_K)[P_K,P_{M,s}]`,'Choque sônico lento da KS',slowWaveArcColors.localShock])}
        </fieldset>
        <fieldset id="wave3d-middle" className="workspaceControlGroup" tabIndex={-1}>
          <legend>Conexão intermediária</legend>
          {row([2,String.raw`\mathcal H^{\mathrm{back}}(U_M)[P_{M,s},P_M]`,'Trecho da Hugoniot backward',middleColor])}
          {row(['PM','P_M','Ponto intermediário na onda rápida refletida','#ffffff'])}
          {row(['PMs','P_{M,s}','Ponto intermediário na onda lenta','#ffffff'])}
        </fieldset>
        <fieldset id="wave3d-reflected" className="workspaceControlGroup" tabIndex={-1}>
          <legend>Onda rápida refletida</legend>
          {row([3,String.raw`(S_f)^\dagger[P_M,P_f]`,'Choque rápido refletido',reflectedFastArcColors['local-shock']])}
        </fieldset>
      </div>
    </details>
    <details className="inspectorSection" data-panel-category="waves" open>
      <summary>Arcos geradores</summary>
      <div className="inspectorSectionBody">
        <fieldset className="workspaceControlGroup">
          <legend>Geradores do choque sônico lento</legend>
          {generators.map(arc=>row(arc))}
          <SceneVisibilityRow tex="J_{1,s}" label="Ponto de inflexão lento" color={slowWaveArcColors.rarefaction}
            checked={junctionVisibility.showInflectionJunction}
            onChange={event=>junctionVisibility.setShowInflectionJunction(event.target.checked)}/>
        </fieldset>
      </div>
    </details>
    <details className="inspectorSection" data-panel-category="waves" open>
      <summary>Continuações da onda lenta</summary>
      <div className="inspectorSectionBody">
        {connection.compositeRemainder.length>1&&row(['compositeRemainder',`K_s[P_{M,s},${compositeEndTex}]`,
          'Continuação da composta lenta',slowWaveArcColors.composite],false)}
        <SceneVisibilityRow tex={String.raw`S_s^{\mathrm{nl}}[${nonlocalStart}]`} label="Choque não local lento"
          color={slowWaveArcColors.nonlocalShock} checked={hasNonlocal&&showNonlocalShock} disabled={!hasNonlocal}
          onChange={event=>setShowNonlocalShock(event.target.checked)}/>
      </div>
    </details>
    {reflectedArcs.length>0&&<details className="inspectorSection" data-panel-category="waves">
      <summary>Continuações e arcos refletidos</summary>
      <div className="inspectorSectionBody">
        {reflectedArcs.map(({id,kind,continuation,sonicEnd})=>{
          const [tex,label]={
            'local-shock':continuation
              ?[String.raw`(S_f)^\dagger[P_M${sonicEnd?`,${sonicEnd}`:''}]`,'Continuação do choque rápido refletido']
              :[String.raw`(S_f)^\dagger[P_f]`,'Ramo de choque rápido refletido fora da solução'],
            rarefaction:[String.raw`(R_f[P_f,J_f])^\dagger`,'Rarefação rápida refletida'],
            composite:[String.raw`(K_f[J_f])^\dagger`,'Composta rápida refletida'],
            'nonlocal-shock':[String.raw`(S_f^{\mathrm{nl}})^\dagger`,'Choque não local refletido'],
          }[kind]
          return row([id,tex,label,reflectedFastArcColors[kind]],false)
        })}
      </div>
    </details>}
    <details className="inspectorSection" data-panel-category="waves">
      <summary>Geometria intermediária</summary>
      <div className="inspectorSectionBody">
        <SceneVisibilityRow tex={String.raw`\mathcal M_{\mathrm{int}}`} label="Superfície intermediária"
          checked={showIntermediateSurface} onChange={event=>setShowIntermediateSurface(event.target.checked)}/>
      </div>
    </details>
  </>
}

export function SeededRarefactionVisibility({section='waves',selectedSS=false,hasSSSlowSegment,trimmedNotation={},showForwardNonlocalLead,setShowForwardNonlocalLead,slowConstruction,slowNonlocalShock,slowNonlocalSonicStart,slowNonlocalEndTex,showSlowNonlocalEnd,setShowSlowNonlocalEnd,showSlowRarefactionCoincidence,setShowSlowRarefactionCoincidence,showForwardShockArc,setShowForwardShockArc,slowArc,showNonlocalShock,setShowNonlocalShock,showSeededKs,setShowSeededKs,showFullPsRarefaction,setShowFullPsRarefaction,showLeftSeededRarefaction,setShowLeftSeededRarefaction,showRightSeededRarefaction,setShowRightSeededRarefaction}){
  const slowRarefactionLabel=slowConstruction==='inflection'?'Rarefação lenta até a inflexão':'Rarefação lenta crescente'
  const slowRarefactionTex=slowConstruction==='inflection'
    ?String.raw`R_s[P_s,J_{1,s}]`:String.raw`R_s[P_s],\ \lambda_s\uparrow`
  const nonlocalStartTex=slowNonlocalSonicStart?'Q_{'+slowNonlocalSonicStart.index+'}^{\\mathrm{forw},-}':'Q^-'
  const showRisingArc=slowArc?.points.length>1
  const waveLabels=slowConstruction==='inflection'
    // The nonlocal shock exists only when the composite reaches Q^{forw,-};
    // a composite that ends on the double sonic has none to show.
    ?['Choque local',slowRarefactionLabel,'Composta lenta',...(slowNonlocalShock?['Choque não local']:[])]
    :slowConstruction==='sonic-shock'?['Choque local',slowRarefactionLabel]:showRisingArc?[slowRarefactionLabel]:[]
  return <fieldset className="workspaceControlGroup"><legend>{section==='curves'?<>Curvas integrais por <MathLabel>P_s</MathLabel> e <MathLabel>P_f</MathLabel></>:'Arcos da onda lenta' }</legend>
    {section==='waves'&&selectedSS&&<SceneVisibilityRow tex={hasSSSlowSegment?'S_s[P_s,P_{M,s}]':'S_s[P_s]'} label="Choque local com velocidade decrescente" color={slowWaveArcColors.localShock}
      checked={showForwardShockArc} onChange={event=>setShowForwardShockArc(event.target.checked)}/>}
    {[...(!selectedSS?[[trimmedNotation.local??'S_s[P_s]',"Choque local",slowWaveArcColors.localShock,showForwardShockArc,setShowForwardShockArc]]:[]),
      [trimmedNotation.rarefaction??slowRarefactionTex,trimmedNotation.rarefaction?'Rarefação lenta':slowRarefactionLabel,slowWaveArcColors.rarefaction,showLeftSeededRarefaction,setShowLeftSeededRarefaction],
      [trimmedNotation.composite??String.raw`K_s[J_{1,s}]`,'Composta lenta',slowWaveArcColors.composite,showSeededKs,setShowSeededKs],
      [String.raw`\mathcal R_s(P_s)=(\mathcal R_s(P_s))^\dagger`,'Curva integral','#ffcf76',showFullPsRarefaction,setShowFullPsRarefaction],
      [trimmedNotation.nonlocal??'S_s^{\\mathrm{nl}}['+nonlocalStartTex+']','Choque não local',slowWaveArcColors.nonlocalShock,showNonlocalShock,setShowNonlocalShock],
      [String.raw`\mathcal R_f(P_f)=(\mathcal R_f(P_f))^\dagger`,'Rarefação rápida','#30d158',showRightSeededRarefaction,setShowRightSeededRarefaction]].filter(([,label])=>section==='curves'?['Curva integral','Rarefação rápida'].includes(label):waveLabels.includes(label)||label==='Rarefação lenta').map(([tex,label,color,checked,setChecked])=>
      <SceneVisibilityRow key={label} tex={tex} label={label} color={color} checked={checked} onChange={event=>setChecked(event.target.checked)}/>)}
    {section==='waves'&&trimmedNotation.forward&&<SceneVisibilityRow tex={trimmedNotation.forward}
      label="Hugoniot forward até a junção sônica" color={slowWaveArcColors.localShock}
      checked={showForwardNonlocalLead} onChange={event=>setShowForwardNonlocalLead(event.target.checked)}/>}
    {section==='waves'&&slowConstruction==='inflection'&&slowNonlocalShock&&<SceneVisibilityRow tex={slowNonlocalEndTex} label="Ponto final do choque não local lento" color={slowWaveArcColors.nonlocalShock} checked={Boolean(slowNonlocalShock.endpoint)&&showSlowNonlocalEnd} disabled={!slowNonlocalShock.endpoint} onChange={event=>setShowSlowNonlocalEnd(event.target.checked)}/>}
    {section==='waves'&&showRisingArc&&<SceneVisibilityRow tex={String.raw`E_s`} label="Ponto final na coincidência" color={slowWaveArcColors.rarefaction} checked={Boolean(slowArc.coincidence)&&showSlowRarefactionCoincidence} disabled={!slowArc.coincidence} onChange={event=>setShowSlowRarefactionCoincidence(event.target.checked)}/>}
    {section!=='curves'&&slowArc&&(!slowArc.complete||slowArc.status==='seed-on-inflection')&&<small role="status">{slowArc.status==='seed-on-inflection'?'Pₛ está na inflexão.':slowArc.coincidence?'Coincidência atingida.':`Arco interrompido antes da inflexão (${({'window-limit':'limite da janela','step-limit':'limite de passos','characteristic-boundary':'fronteira característica','speed-stopped':'crescimento não verificado','integration-stopped':'parada do integrador'})[slowArc.status]??'refinamento inconclusivo'}).`} <MathLabel>{String.raw`\lambda_s`}</MathLabel> {slowArc.speeds[0].toPrecision(6)} → {slowArc.speeds.at(-1).toPrecision(6)}.</small>}
  </fieldset>
}


export function WaveJunctionPointVisibility({
  reflectedWaveJunctions={},
  section,
  middleConnectionAvailability,showMiddlePoint,setShowMiddlePoint,showSlowMiddlePoint,setShowSlowMiddlePoint,
  showRarefactionJoin,setShowRarefactionJoin,showInflectionJunction,setShowInflectionJunction,
  showKsDs,setShowKsDs,hasKsDs,showFastInflectionJunction,setShowFastInflectionJunction,
  showReflectedInflectionJunction,setShowReflectedInflectionJunction,hasFastInflectionEnd,
  showBackwardMinusJunction,setShowBackwardMinusJunction,showFastMinus,setShowFastMinus,
  showFastPlus,setShowFastPlus,showReflectedMinus,setShowReflectedMinus,showReflectedPlus,setShowReflectedPlus,
}){
  const groups=[
    ['connection','Pontos intermediários',[
      ['P_M','Ponto intermediário na onda rápida refletida','#ffffff',showMiddlePoint,setShowMiddlePoint],
      ['P_{M,s}','Ponto intermediário na onda lenta','#ffffff',showSlowMiddlePoint,setShowSlowMiddlePoint],
      ['P_{r,K}','Ponto na rarefação lenta','#ffcf70',showRarefactionJoin,setShowRarefactionJoin],
    ]],
    ['slow','Junções da onda lenta',[
      ['J_{1,s}','Rarefação na inflexão','#ffffff',showInflectionJunction,setShowInflectionJunction],
      [String.raw`\mathrm{DS}_s=K_s\cap\mathcal{DS}`,'Composta lenta na dupla sônica',slowWaveArcColors.composite,showKsDs,setShowKsDs,
        hasKsDs?undefined:'Nenhuma interseção encontrada na composta atual.'],
    ]],
    ['fast','Junções da onda rápida',[
      ['J_f','Rarefação na inflexão','#30d158',showFastInflectionJunction,setShowFastInflectionJunction],
      ['Q^-','Choque local na sônica negativa','#45ef81',showFastMinus,setShowFastMinus],
      ['Q^+','Composta com o choque não local','#45ef81',showFastPlus,setShowFastPlus],
      [String.raw`\mathcal H^{\mathrm{back}}(U_R)\cap\mathcal S^-`,'Hugoniot backward na sônica negativa','#64d2ff',showBackwardMinusJunction,setShowBackwardMinusJunction],
    ]],
    ['reflected','Junções da onda rápida refletida',[
      [String.raw`(J_f)^\dagger`,'Inflexão da rarefação rápida refletida','#30d158',showReflectedInflectionJunction,setShowReflectedInflectionJunction,
        hasFastInflectionEnd?undefined:'A rarefação atual não alcança uma inflexão.'],
      [reflectedWaveJunctions.local??String.raw`(J_{f,S})^\dagger`,'Interseção sônica do choque local','#45ef81',showReflectedMinus,setShowReflectedMinus],
      [reflectedWaveJunctions.nonlocal??String.raw`(J_{f,K})^\dagger`,'Composta com o choque não local','#45ef81',showReflectedPlus,setShowReflectedPlus],
    ]],
  ]
  const [,title,groupRows]=groups.find(([id])=>id===section)
  const rows=section==='connection'&&middleConnectionAvailability
    ?groupRows.filter(([tex])=>tex==='P_{r,K}'?middleConnectionAvailability.forward:middleConnectionAvailability.middle)
    :groupRows
  if(!rows.length)return null
  return <fieldset className="workspaceControlGroup"><legend>{title}</legend>
    {rows.map(([tex,label,color,checked,setChecked,unavailableReason])=>
      <SceneVisibilityRow key={tex} tex={tex} label={label} color={color}
        checked={!unavailableReason&&checked} disabled={Boolean(unavailableReason)}
        description={unavailableReason} onChange={event=>setChecked(event.target.checked)}/>)}
  </fieldset>
}


// The four fibre ∩ sonic families: fibre notation, panel wording, marker colour
// and the Riemann state the fibre needs.
export const sonicFibreKinds={
  forward:{fibre:String.raw`\mathcal H^{\mathrm{forw}}(U_L)`,family:'Hugoniot direta',color:'#fbbf24',state:'U_L'},
  backward:{fibre:String.raw`\mathcal H^{\mathrm{back}}(U_R)`,family:'Hugoniot backward',color:'#64d2ff',state:'U_R'},
  'reflected-forward':{fibre:String.raw`(\mathcal H^{\mathrm{forw}}(U_L))^\dagger`,family:'Hugoniot direta refletida',color:'#c084fc',state:'U_L'},
  'reflected-backward':{fibre:String.raw`(\mathcal H^{\mathrm{back}}(U_R))^\dagger`,family:'Hugoniot refletida',color:'#45ef81',state:'U_R'},
}

export function sonicFibreFamily(kind,side){
  return `${sonicFibreKinds[kind].family} com a sônica à ${side==='plus'?'direita':'esquerda'}`
}

export function SonicIntersectionVisibility({report,visibility,onChange,junction,pending,defaultVisible=true,reflected=false,kind=reflected?'reflected-backward':'forward'}){
  const plus=report.sonicSide==='plus'
  const {fibre,color,state}=sonicFibreKinds[kind]
  const family=sonicFibreFamily(kind,report.sonicSide)
  return <PointDisclosure open title={<MathLabel>{String.raw`${fibre}\cap\mathcal S^{${plus?'+':'-'}}`}</MathLabel>}>
    <IntersectionStatus state={!pending&&report.status==='missing-state'?state:null}
      pending={pending} count={report.points.length}>
      {report.status==='non-isolated-sonic-set'?'As curvas têm uma interseção não isolada.':null}
    </IntersectionStatus>
    {report.points.map(q=>{const terminal=junction&&Math.hypot(q.tau-junction.tau,q.Y-junction.Y,q.zc-junction.zc)<1e-6;return <SceneVisibilityRow key={q.id} color={color}
        tex={sonicIntersectionTex(q,report.sonicSide,kind)}
        label={`${q.tangency?'Tangência':'Interseção'} · ${family} · ${q.index}`}
        checked={visibility[q.id]??defaultVisible} onChange={event=>onChange(q.id,event.target.checked)}>
        {q.tangency?'Tangência':'Interseção'}{terminal?' · fim da composta':''}
      </SceneVisibilityRow>})}
    {report.infinityCount>0&&<IntersectionStatus>Há também interseção no infinito projetivo.</IntersectionStatus>}
  </PointDisclosure>
}

const sonicConstructionRows=[
  ['backwardArc', 'Arco da Hugoniot backward', '#f472b6'],
  ['characteristicPoint', 'Interseção com a característica', '#f472b6'],
  ['rarefaction', 'Arco de rarefação não local', slowWaveArcColors.rarefaction],
  ['inflectionPoint', 'Ponto de inflexão', slowWaveArcColors.rarefaction],
  ['composite', 'Arco da curva composta', slowWaveArcColors.composite],
  ['compositeIntersection', 'Ponto final da composta na dupla sônica ou na Hugoniot forward', slowWaveArcColors.composite],
  ['forwardArc', 'Arco da Hugoniot forward até a composta', '#ffcf70'],
  ['backwardFromComposite', 'Arco da Hugoniot backward a partir da composta', '#86efac'],
  ['backwardFromCompositeEnd', 'Interseção final da Hugoniot backward da composta', '#86efac'],
  ['terminalNonlocalShock', 'Choque não local após a interseção das Hugoniot', slowWaveArcColors.nonlocalShock],
  ['terminalNonlocalShockEnd', 'Ponto final finito do choque não local', slowWaveArcColors.nonlocalShock],
]

export function SonicConstructionVisibility({points,seed,onSelect,visibility,onChange,slowConstruction,nonlocalShock,initiallyOpen=true}){
  const labels=seed?sonicConstructionNotation(seed.index):{}
  const end=nonlocalShock?.endpoint
  const terminalPoint=end&&points.find(q=>Math.hypot(q.tau-end.tau,q.Y-end.Y,q.zc-end.zc)<1e-7)
  if(terminalPoint)labels.terminalNonlocalShockEnd=String.raw`Q_{${terminalPoint.index}}^{\mathrm{forw},+}`
  return <details className="inspectorSection" data-panel-category="waves" open={initiallyOpen}>
    <summary>Construção a partir de <MathLabel>{seed?String.raw`Q_{${seed.index}}^{\mathrm{forw},+}`:'Q^+'}</MathLabel></summary>
    <div className="inspectorSectionBody">
      {slowConstruction!=='sonic-shock'?<small role="status">{slowConstruction==='inflection'
        ?'A rarefação crescente de Pₛ atinge a inflexão. A cadeia ativa passa por esse ponto.'
        :'Construção inconclusiva. A rarefação crescente de Pₛ ainda não confirmou a inflexão nem a fronteira característica.'}</small>:<>
      <label>Interseção sônica de origem
        <select value={seed?.id??''} disabled={!points.length} onChange={event=>onSelect(event.target.value)}>
          {!seed&&<option value="" disabled>{points.length?'Selecione uma interseção':'Nenhuma interseção finita'}</option>}
          {points.map(point=><option key={point.id} value={point.id}>{`Q${point.index}⁺`}</option>)}
        </select>
      </label>
      {sonicConstructionRows.map(([id,label,color])=>{
        const enabled=Boolean(seed)&&(id!=='terminalNonlocalShockEnd'||Boolean(nonlocalShock?.endpoint))
        return <SceneVisibilityRow key={id} {...{label,color}} tex={labels[id]}
          disabled={!enabled} checked={enabled&&visibility[id]===true}
          onChange={event=>onChange(id,event.target.checked)}/>
      })}
      {nonlocalShock?.status==='projective-cutoff'&&<small>O choque não local segue em direção ao infinito projetivo.</small>}
      </>}
    </div>
  </details>
}
