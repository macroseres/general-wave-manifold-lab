import {useId,useMemo,useState} from 'react'
import {candidatePhysicalGeometry,candidatePhysicalProfiles} from '../geometry/physical/riemannCandidatePhysical.js'
import {evaluateSelfSimilarCandidate} from '../math/solution/riemannSelfSimilarCandidate.js'
import {PhysicalXAxis,PhysicalYAxis} from './PhysicalPlotAxes.jsx'
import {PhysicalDiagramCursor,PhysicalProfileCursor,physicalCursorRange} from './PhysicalCursor.jsx'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'
import {characteristicPaths} from '../geometry/physical/characteristicPaths.js'
import {waveFamilyColors} from '../config/waveColors.js'
import {candidateSegments} from '../math/solution/candidateSegments.js'
import {PLOT_LEFT,PLOT_RIGHT,diagramHeight,profileHeight as plotHeight,usePlotWidth} from './PhysicalPlotFrame.js'

const CHARACTERISTIC_FAMILIES={none:[],slow:[0],fast:[1],both:[0,1]}

const TOP=20,BOTTOM=26
const kindColors={shock:'var(--physical-shock)',contact:'var(--physical-contact)',rarefaction:'var(--physical-fan)'}
const waveNames={shock:{slow:'Choque lento',fast:'Choque rápido'},rarefaction:{slow:'Rarefação lenta',fast:'Rarefação rápida'}}

/** Colour of each wave, as in the (u,v) plane: by family. Waves come in the order of the geometry. */
function waveStyles(candidate){
  const styles={shock:[],contact:[],rarefaction:[]}
  for(const segment of candidateSegments(candidate)){
    const {type,family,transitional}=segment
    styles[type]?.push(type==='contact'?{key:'contact',label:'Contatos',color:waveFamilyColors.contact}:
      transitional?{key:'transitional',label:'Choque transicional',color:waveFamilyColors.transitional}:
      {key:type+'-'+family,label:waveNames[type][family]??(type==='shock'?'Choques':'Rarefações'),color:waveFamilyColors[family]??kindColors[type]})
  }
  return styles
}
const waveColor=(styles,type,index)=>styles[type][index]?.color??kindColors[type]
const fmt=x=>Number(x).toPrecision(5)
const profileColor='var(--physical-profile)'
const comparisonColor='var(--physical-comparison)'
const rrDash='6 4'

function ProfileComparisonLegend(){
  return <p><span style={{color:profileColor}}>━</span> KR · <span style={{color:comparisonColor}}>┄</span> RR</p>
}

function ShockProfileDetail({color,candidate,comparison,trace,halfWidth,index,component,id,open,onToggle}){
  const clipId=useId(),[box,width]=usePlotWidth()
  const coordinate=component==='u'?0:1
  const left=trace.left[coordinate],right=trace.right[coordinate]
  const pad=Math.abs(right-left)*.25
  const reference=evaluateSelfSimilarCandidate(comparison,trace.speed)?.[coordinate]??right
  const min=Math.min(left,right,reference)-pad,max=Math.max(left,right,reference)+pad
  const height=140,center=width/2,top=12,bottom=112
  const y=value=>bottom-(value-min)/(max-min)*(bottom-top)
  const comparisonSpeeds=comparison?[
    ...Array.from({length:161},(_,i)=>trace.speed+(i/80-1)*halfWidth),
    ...comparison.fans.flatMap(fan=>fan.speeds).filter(speed=>Math.abs(speed-trace.speed)<halfWidth),
  ].sort((a,b)=>a-b):[]
  const comparisonPoints=comparisonSpeeds.map(speed=>{
    const state=evaluateSelfSimilarCandidate(comparison,speed)
    return [center+(speed-trace.speed)/halfWidth*(center-24),y(state[coordinate])].join(',')
  }).join(' ')
  const branches=[-1,1].map((side)=>{
    const points=[[center,y(side<0?left:right)]]
    for(let i=1;i<=80;i++){
      const fraction=side*i/80
      const state=evaluateSelfSimilarCandidate(candidate,trace.speed+fraction*halfWidth)
      if(!Number.isFinite(state?.[coordinate]))break
      points.push([center+fraction*(center-24),y(state[coordinate])])
    }
    return points.map(point=>point.join(',')).join(' ')
  })
  return <details ref={box} id={id} className="workspaceDisclosure" open={open} onToggle={event=>onToggle(event.currentTarget.open)}>
    <summary>Ampliação local de <MathLabel>{component}</MathLabel> · choque {index+1}</summary>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Ampliação do salto em ${component} no choque ${index+1}`}>
      <defs><clipPath id={clipId}><rect x="24" y={top} width={width-48} height={bottom-top}/></clipPath></defs>
      <rect width={width} height={height} className="physicalChartBackground"/>
      <line x1="24" x2={width-24} y1={bottom} y2={bottom} className="physicalAxis"/>
      <line x1={center} x2={center} y1={top} y2={bottom} className="physicalShock" style={{stroke:color}} strokeDasharray="4 4"/>
      <g clipPath={`url(#${clipId})`}>
        {branches.map((points,i)=><polyline key={i} points={points} fill="none" stroke={profileColor} strokeWidth="2"/>)}
        {comparisonPoints&&<polyline aria-label="Perfil RR" points={comparisonPoints} fill="none" stroke={comparisonColor} strokeWidth="2.5" strokeDasharray={rrDash}/>}
      </g>
      <circle cx={center} cy={y(left)} r="4" fill={color} aria-label="Traço esquerdo"/>
      <circle cx={center} cy={y(right)} r="4" fill={color} aria-label="Traço direito"/>
      <foreignObject x={center-80} y={height-26} width="160" height="26" pointerEvents="none">
        <div style={{textAlign:'center',fontSize:12,color:'var(--gwml-text-primary)'}}><MathLabel>{`x=${fmt(trace.x)}`}</MathLabel></div>
      </foreignObject>
    </svg>
    {comparisonPoints&&<ProfileComparisonLegend/>}
    <p><MathLabel>{`${component}^-`}</MathLabel> = {left.toPrecision(9)} · <MathLabel>{`${component}^+`}</MathLabel> = {right.toPrecision(9)} · <MathLabel>{String.raw`\Delta ${component}`}</MathLabel> = {fmt(right-left)} · <MathLabel>{String.raw`\xi`}</MathLabel> = {fmt(trace.speed)}</p>
  </details>
}
function CandidateProfile({data,styles,component,candidate,comparison,comparisonPoints,referencePoints=[],cursor}){
  const [box,W]=usePlotWidth(),P=PLOT_LEFT,R=W-PLOT_RIGHT,profileHeight=plotHeight(W)
  const zoomId=useId()
  const [openZooms,setOpenZooms]=useState({})
  const isZoomOpen=index=>openZooms[index]??false
  const setZoomOpen=(index,open)=>setOpenZooms(previous=>
    (previous[index]??false)===open?previous:{...previous,[index]:open})
  const coordinate=component==="u"?0:1
  const values=[...data.points.map(q=>q[component]),...comparisonPoints.map(q=>q[component]),...referencePoints.flatMap(reference=>reference.points.map(q=>q[component])),...data.jumpTraces.flatMap(q=>[q.left[component==='u'?0:1],q.right[component==='u'?0:1]])],low=Math.min(...values),high=Math.max(...values),pad=Math.max(0.1,(high-low)*0.12)
  const sx=x=>P+(x-data.xMin)/(data.xMax-data.xMin)*(R-P)
  const bottom=profileHeight-BOTTOM
  const sy=y=>bottom-(y-(low-pad))/(high-low+2*pad)*(bottom-TOP)
  // Prefer the v detail when it shows a jump. A shock with continuous v
  // still needs a detail in u. KR also compares the u profile with RR.
  const zooms=candidate?data.shockTraces.filter(trace=>trace.left[coordinate]!==trace.right[coordinate]&&
    (component==='v'||candidate.pattern==='KR'||trace.left[1]===trace.right[1])).map(trace=>{
      const halfWidth=Math.min(
        (component==='u'?.00005:.005)*Math.max(1,Math.abs(trace.speed)),
        ...data.jumpTraces.filter(jump=>jump.speed!==trace.speed)
          .map(jump=>Math.abs(jump.speed-trace.speed)/2),
      )
      return {trace,halfWidth,xMin:trace.x-halfWidth*data.time,xMax:trace.x+halfWidth*data.time}
    }):[]
  const path=points=>points.map((q,i)=>`${i?'L':'M'}${sx(q.x)},${sy(q[component])}`).join(' ')
  // Insert exact one-sided traces. Do not connect across a discontinuity.
  const segments=[]
  let current=[]
  const shocks=[...data.jumpTraces].sort((a,b)=>a.x-b.x)
  const push=()=>{if(current.length)segments.push(current);current=[]}
  let next=0
  for(const q of data.points){
    while(next<shocks.length&&shocks[next].x<=q.x){
      const jump=shocks[next++]
      if(jump.x>=data.xMin&&jump.x<=data.xMax){
        current.push({x:jump.x,[component]:jump.left[component==='u'?0:1]})
        push()
        current.push({x:jump.x,[component]:jump.right[component==='u'?0:1]})
      }
    }
    current.push(q)
  }
  push()
  return <div className="physicalProfilePlot" ref={box}>
    <h3><MathLabel>{`${component}(x,t)`}</MathLabel></h3>
    <svg viewBox={`0 0 ${W} ${profileHeight}`} role={zooms.length?'group':'img'} aria-label={`Perfil candidato ${component} no tempo ${data.time}`}
      {...(cursor!==undefined&&physicalCursorRange(data.xMin,data.xMax,P,R))}>
      <rect width={W} height={profileHeight} className="physicalChartBackground"/>
      {zooms.map(({trace,xMin,xMax},index)=>{
        const center=sx(trace.x),color=waveColor(styles,'shock',data.shocks.indexOf(trace.speed))
        const open=isZoomOpen(index)
        const toggle=()=>setZoomOpen(index,!open)
        return <g key={index} data-figure-skip="" role="button" tabIndex={0} aria-expanded={open} aria-controls={`${zoomId}-${index}`}
          aria-label={`Alternar zoom de ${component} · choque ${index+1}`} style={{cursor:'pointer'}} onClick={toggle}
          onKeyDown={event=>{
            if(event.key==='Enter'||event.key===' '){
              event.preventDefault()
              toggle()
            }
          }}>
          <title>{`Zoom ${component} · x ∈ [${xMin.toPrecision(8)}, ${xMax.toPrecision(8)}]`}</title>
          <rect x={sx(xMin)} y={TOP} width={sx(xMax)-sx(xMin)} height={bottom-TOP} fill={color} fillOpacity=".24"/>
          <rect x={center-12} y={TOP-22} width="24" height="28" fill="transparent"/>
          <path d={`M${center-6},${TOP-11} H${center+6} L${center},${TOP-1} Z`} fill={color}/>
        </g>
      })}
      <line x1={P} x2={R} y1={bottom} y2={bottom} className="physicalAxis"/>
      {data.shocks.map((s,i)=><line key={`s${i}`} x1={sx(s*data.time)} x2={sx(s*data.time)} y1={TOP} y2={bottom} style={{stroke:waveColor(styles,'shock',i)}} className="physicalShock physicalJumpGuide" pointerEvents="none"/>)}
      {data.contacts.map((s,i)=><line key={`c${i}`} x1={sx(s*data.time)} x2={sx(s*data.time)} y1={TOP} y2={bottom} style={{stroke:waveColor(styles,'contact',i)}} className="physicalContact physicalJumpGuide"/>)}
      {segments.map((seg,i)=><path key={i} aria-label={comparison?"Perfil KR":undefined} d={path(seg)} className="physicalProfileTrace" fill="none"/>)}
      {referencePoints.map(reference=><path key={reference.kind} data-reference={reference.kind} aria-label={'Perfil de referência · '+reference.label}
        d={path(reference.points)} fill="none" stroke={reference.color} strokeWidth="2" strokeDasharray={reference.dash} pointerEvents="none"/>)}
      {comparisonPoints.length>0&&<path aria-label="Perfil RR" d={path(comparisonPoints)} fill="none" stroke={comparisonColor} strokeWidth="2.5" strokeDasharray={rrDash}/>}
      <PhysicalYAxis min={low-pad} max={high+pad} x={P} y={sy} width={R-P}/>
      <PhysicalProfileCursor cursor={cursor} coordinate={coordinate} x={sx} y={sy} top={TOP} bottom={bottom}/>
      <PhysicalXAxis min={data.xMin} max={data.xMax} x={sx} y={bottom}/><g fontSize="14" color="var(--gwml-text-primary)"><StateMathAnnotation x={R+7} y={bottom+4} tex="x"/></g>
    </svg>
    {zooms.map(({trace,halfWidth},index)=><ShockProfileDetail key={index} color={waveColor(styles,'shock',data.shocks.indexOf(trace.speed))} component={component} candidate={candidate}
      comparison={comparison} trace={trace} halfWidth={halfWidth} index={index} id={`${zoomId}-${index}`}
      open={isZoomOpen(index)} onToggle={open=>setZoomOpen(index,open)}/>)}
  </div>
}

function ReferenceLegend({references}){
  return <ul className="physicalWaveLegend physicalReferenceLegend" aria-label="Perfis sobrepostos">
    <li data-kind="candidate"><i style={{color:profileColor}} aria-hidden="true"/>Cadeia</li>
    {references.map(reference=><li key={reference.kind} data-kind={reference.kind}>
      <i style={{color:reference.color,borderTopStyle:'dashed'}} aria-hidden="true"/><MathText>{reference.label}</MathText></li>)}
  </ul>
}

export default function RiemannCandidatePhysical({candidate,sonicFigure,tMax,time,profilesOnly=false,comparison,validated=false,cursor,references=[],selectedBy=null,characteristics='none',p=null}){
  const clipId=useId()
  const [box,W]=usePlotWidth(),H=diagramHeight(W),P=PLOT_LEFT,R=W-PLOT_RIGHT
  const styles=useMemo(()=>waveStyles(candidate),[candidate])
  // Characteristic paths dx/dt=λ_k(U(x/t)) of the chain (the space-time diagrams of Plohr, §6).
  const characteristicSets=useMemo(()=>profilesOnly||!p?[]:(CHARACTERISTIC_FAMILIES[characteristics]??[])
    .map(k=>characteristicPaths(candidate,p,k,{tMax})).filter(Boolean),[candidate,p,tMax,profilesOnly,characteristics])
  const geometry=useMemo(()=>profilesOnly?null:candidatePhysicalGeometry(candidate,{tMax}),[candidate,tMax,profilesOnly])
  const profiles=useMemo(()=>profilesOnly?candidatePhysicalProfiles(candidate,{time,tMax}):null,[candidate,time,tMax,profilesOnly])
  const comparisonPoints=useMemo(()=>{
    if(!comparison||!profiles)return []
    const fanPositions=comparison.fans.flatMap(fan=>fan.speeds.map(speed=>speed*time))
      .filter(x=>x>profiles.xMin&&x<profiles.xMax)
    const positions=[...profiles.points.map(point=>point.x),...fanPositions].sort((a,b)=>a-b)
    return positions.map(x=>{
      const [u,v]=evaluateSelfSimilarCandidate(comparison,x/time)
      return {x,u,v}
    })
  },[comparison,profiles,time])
  // References are sampled at t=1 in xi=x/t: by self-similarity the profile
  // at time t is the same curve with x=xi t (and viscosity eps t).
  const referencePoints=useMemo(()=>profiles?references.map(reference=>({...reference,points:reference.profile.xi.flatMap((xi,i)=>{
    const x=xi*time
    return x>=profiles.xMin&&x<=profiles.xMax?[{x,u:reference.profile.u[i],v:reference.profile.v[i]}]:[]
  })})).filter(reference=>reference.points.length>1):[],[references,profiles,time])
  if(profilesOnly?!profiles:!geometry)return <p>Não foi possível construir o perfil candidato.</p>
  if(profilesOnly)return <section className="physicalProfiles">
    <h3>Perfis em <MathLabel>{'t='+time.toFixed(2)}</MathLabel></h3>
    {!validated&&<p>{selectedBy?`Perfis da solução selecionada pelo critério ${selectedBy}, com evidência numérica.`:
      'Visualização numérica amostrada, sem certificação entrópica ou seleção de unicidade.'}</p>}
    {comparisonPoints.length>0&&<ProfileComparisonLegend/>}
    {referencePoints.length>0&&<ReferenceLegend references={referencePoints}/>}
    <div className="physicalProfileGrid">
      <CandidateProfile data={profiles} styles={styles} component="u" candidate={candidate} comparison={comparison} comparisonPoints={comparisonPoints} referencePoints={referencePoints} cursor={cursor}/>
      <CandidateProfile data={profiles} styles={styles} component="v" candidate={candidate} comparison={comparison} comparisonPoints={comparisonPoints} referencePoints={referencePoints} cursor={cursor}/>
    </div>
  </section>
  const sx=x=>P+(x-geometry.xMin)/(geometry.xMax-geometry.xMin)*(R-P)
  const sy=t=>H-BOTTOM-t/tMax*(H-BOTTOM-TOP)
  const middle=candidate.kind==='two-shock'?candidate.states?.[1]:candidate.middle
  const sonicFan=sonicFigure?geometry.fans[0]:null
  const sonicEdge=sonicFigure==='slow'?sonicFan?.right:sonicFan?.left
  const hasSlice=Number.isFinite(time)&&time>0&&time<=tMax
  const jumps=[
    ...geometry.shocks.map((speed,index)=>({id:'shock-'+index,label:'Choque',number:index+1,speed,color:waveColor(styles,'shock',index)})),
    ...geometry.contacts.map((speed,index)=>({id:'contact-'+index,label:'Contato',number:index+1,speed,color:waveColor(styles,'contact',index)})),
  ].sort((a,b)=>a.speed-b.speed)
  const legend=[
    // One entry for each kind and family that the chain has.
    ...['shock','contact','rarefaction'].flatMap(type=>[...new Map(styles[type].map(style=>[style.key,[type,style.label,style.color]])).values()]),
    ...(hasSlice?[['slice','Corte dos perfis','var(--gwml-text-secondary)']]:[]),
    ...characteristicSets.map(set=>set.family?['characteristic-fast','Características rápidas',waveFamilyColors.fast]:['characteristic-slow','Características lentas',waveFamilyColors.slow]),
  ]
  return <div ref={box}>
    {!sonicFigure&&<p className="localChartNote">
      {candidate.kind==='single-wave'?<b>{candidate.segments.length?'Uma só onda, sem estado intermediário.':'Solução constante.'}</b>:
        candidate.kind==='transitional-chain'?<><b>Estados intermediários <MathLabel>U_1, U_2</MathLabel>:</b> {candidate.states.slice(1,-1).map(U=>`(${U.map(fmt).join(', ')})`).join('; ')}</>:
        <><b>Estado intermediário <MathLabel>U_M</MathLabel>:</b> {middle?.map(fmt).join(', ')??'não disponível'}</>}
      {' · '}{validated?'Cadeia validada.':'Candidato numérico sem certificação.'}
    </p>}
    <svg viewBox={'0 0 '+W+' '+H} role="img"
      aria-label={sonicFigure?'Choque sônico e rarefação no plano x t':'Cadeia candidata de ondas no espaço físico x t'}
      {...(cursor!==undefined&&physicalCursorRange(geometry.xMin,geometry.xMax,P,R))}>
      <rect width={W} height={H} className="physicalChartBackground"/>
      <line x1={P} x2={R} y1={sy(0)} y2={sy(0)} className="physicalAxis"/>
      <line x1={sx(0)} x2={sx(0)} y1={TOP-6} y2={H-BOTTOM} className="physicalAxis"/>
      {geometry.fans.map((fan,index)=><g key={index} className="physicalFanGroup" style={{'--physical-fan':waveColor(styles,'rarefaction',index)}}>
        <polygon points={[[sx(0),sy(0)],[sx(fan.left*tMax),sy(tMax)],[sx(fan.right*tMax),sy(tMax)]].join(' ')}
          className="physicalFan"/>
        {fan.rays.map((speed,ray)=><line key={ray} data-fan-edge={speed===sonicEdge?speed:undefined}
          x1={sx(0)} y1={sy(0)} x2={sx(speed*tMax)} y2={sy(tMax)} className={ray===0||ray===fan.rays.length-1?"physicalRay physicalRayEdge":"physicalRay"}/>)}
      </g>)}
      {characteristicSets.length>0&&<g className="physicalCharacteristics" data-both={characteristicSets.length>1||undefined}
        clipPath={'url(#'+clipId+')'} pointerEvents="none">
        <clipPath id={clipId}><rect x={P} y={TOP} width={R-P} height={H-BOTTOM-TOP}/></clipPath>
        {characteristicSets.map(set=><g key={set.family} data-characteristic-family={set.family?'fast':'slow'}
          stroke={set.family?waveFamilyColors.fast:waveFamilyColors.slow}>
          {set.paths.map((path,index)=><polyline key={index} data-end={path.end}
            points={path.points.map(([x,t])=>sx(x)+','+sy(t)).join(' ')}/>)}
        </g>)}
      </g>}
      {geometry.shocks.map((speed,index)=><line key={index} data-sonic-ray={sonicFigure?speed:undefined}
        aria-label={sonicFigure?'Raio comum ao choque e à borda da rarefação':undefined}
        x1={sx(0)} y1={sy(0)} x2={sx(speed*tMax)} y2={sy(tMax)}
        className="physicalShock" style={{stroke:waveColor(styles,'shock',index)}}/>)}
      {geometry.contacts.map((speed,index)=><line key={index} x1={sx(0)} y1={sy(0)} x2={sx(speed*tMax)} y2={sy(tMax)}
        className="physicalContact" style={{stroke:waveColor(styles,'contact',index)}}/>)}
      {hasSlice&&<g pointerEvents="none">
        <line x1={P} x2={R} y1={sy(time)} y2={sy(time)} className="physicalTimeSlice"/>
        {jumps.map(jump=><circle key={jump.id} data-physical-jump={jump.id} cx={sx(jump.speed*time)} cy={sy(time)}
          r="3.5" fill={jump.color} className="physicalSlicePoint"/>)}
      </g>}
      <PhysicalYAxis min={0} max={tMax} x={P} y={sy} width={R-P}/>
      <PhysicalDiagramCursor cursor={cursor} x={sx} y={sy} time={time} tMax={tMax} xMin={geometry.xMin} xMax={geometry.xMax}/>
      <PhysicalXAxis min={geometry.xMin} max={geometry.xMax} x={sx} y={sy(0)}/>
      <g fontSize="14" color="var(--gwml-text-primary)">
        <StateMathAnnotation x={R+7} y={sy(0)+4} tex="x"/>
        <StateMathAnnotation x={sx(0)-12} y={TOP} tex="t"/>
      </g>
    </svg>
    {legend.length>0&&<ul className="physicalWaveLegend" aria-label="Ondas do diagrama">
      {legend.map(([kind,label,color])=><li key={kind} data-kind={kind}><i style={{color}} aria-hidden="true"/>{label}</li>)}
    </ul>}
    {hasSlice&&jumps.length>0&&<details className="workspaceDisclosure physicalSliceDetails">
      <summary>Posições dos saltos no corte</summary>
      <dl>{jumps.map(jump=><div key={jump.id}>
        <dt><i style={{background:jump.color}} aria-hidden="true"/>{jump.label} {jump.number}</dt>
        <dd><MathLabel>{'x='+fmt(jump.speed*time)}</MathLabel></dd>
      </div>)}</dl>
    </details>}
    {sonicFigure&&<p className="localChartNote">
      {sonicFigure==='slow'?'O choque sônico coincide com a borda direita do leque.':'O choque sônico coincide com a borda esquerda do leque.'}
      {' '}<MathLabel>{'x/t=\\sigma='+fmt(geometry.shocks[0])}</MathLabel>
    </p>}
  </div>
}
