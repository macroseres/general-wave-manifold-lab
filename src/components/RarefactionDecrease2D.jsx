import {useState} from 'react'
import {StateMathAnnotation} from './StateMathAnnotation.jsx'
import {MathLabel} from './math/MathLabel.jsx'
import {SvgMathText} from './math/MathText.jsx'

function RarefactionSpeedDifference({difference}){
  const {samples,refinement}=difference
  const [start,initial]=samples[0], [end,final]=samples.at(-1)
  const largest=Math.max(...samples.map(([,delta])=>Math.abs(delta)))
  const limit=Math.max(largest,1e-15)
  const x=v=>87+174*(v-start)/(end-start)
  const y=delta=>61-43*delta/limit
  const format=value=>value===0?'0':value.toExponential(2)
  return <section className="stateRarefactionSpeedChart" aria-label="Diferença de velocidade entre SR e SK">
    <strong>Diferença de velocidade <MathLabel>{String.raw`\lambda_f^{SR}-\lambda_f^{SK}`}</MathLabel></strong>
    <svg viewBox="0 0 282 139" width="100%" role="img" aria-label="Diferença de velocidade da junção sônica de SK até U R">
      <path d="M 87 18 V 104 H 261" fill="none" stroke="currentColor" opacity=".5"/>
      <path d="M 87 61 H 261" stroke="currentColor" strokeDasharray="3 3" opacity=".45"/>
      {[-limit,0,limit].map(tick=><text key={tick} x="79" y={y(tick)+4} textAnchor="end" fill="currentColor" fontSize="10">{format(tick)}</text>)}
      <polyline points={samples.map(([v,delta])=>`${x(v)},${y(delta)}`).join(' ')}
        fill="none" stroke="#4c9de0" strokeWidth="2" aria-label="Diferença amostrada SR menos SK"/>
      <circle cx={x(start)} cy={y(initial)} r="4" fill="#e7ad00" aria-label="Diferença na junção sônica"/>
      <circle cx={x(end)} cy={y(final)} r="3" fill="currentColor" aria-label="Diferença no estado direito"/>
      <g fontSize="11"><StateMathAnnotation x={x(start)-7} y={124} tex="U_K"/></g>
      <g fontSize="11"><StateMathAnnotation x={x(end)-7} y={124} tex="U_R"/></g>
      <g fontSize="11"><StateMathAnnotation x={265} y={138} tex="v"/></g>
    </svg>
    <ul>
      <li>Na junção sônica · {format(initial)}</li>
      <li>Máximo absoluto amostrado · {format(largest)}</li>
      <li>No estado direito · {format(final)}</li>
    </ul>
    {refinement?<>
      <strong>{refinement.agreement?<>Mesmo ramo característico a partir de <MathLabel>U_R</MathLabel></>:'Desvio da reintegração característica'}</strong>
      <small>A curva de referência foi reintegrada a partir de <MathLabel>U_R</MathLabel> com dois passos. O gráfico mostra o resíduo das interpolações originais.</small>
      <ul>
        <li>Variação ao reduzir o passo pela metade · {format(refinement.convergence)}</li>
        <li>Desvio máximo da referência · SR {format(refinement.srResidual)} · SK {format(refinement.skResidual)}</li>
      </ul>
    </>:<small>Diferença numérica entre curvas interpoladas nos mesmos valores de v.</small>}
  </section>
}

function RarefactionSpeedChart({diagnostic}){
  const [full,setFull]=useState(false)
  const {speedProfile,points,turn,sonic,startSpeed,minimumSpeed,sonicSpeed}=diagnostic
  if(!speedProfile)return null
  const samples=full?speedProfile.full:speedProfile.local
  const comparison=full?speedProfile.comparison?.full:speedProfile.comparison?.local
  const markers=[
    {id:'start',point:[points[0][1],startSpeed],text:'Início da SR',color:'#a855f7'},
    {id:'minimum',point:[turn[1],minimumSpeed],text:'Mínimo da SR',color:'#ff453a'},
    ...(sonic&&Number.isFinite(sonicSpeed)?[{id:'sonic',point:[sonic[1],sonicSpeed],text:'Junção sônica da SK',color:'#e7ad00'}]:[]),
  ]
  const all=[...samples,...(comparison??[]),...markers.map(marker=>marker.point)]
  const vs=all.map(point=>point[0]),speeds=all.map(point=>point[1])
  const [vMin,vMax]=[Math.min(...vs),Math.max(...vs)]
  const [sMin,sMax]=[Math.min(...speeds),Math.max(...speeds)]
  const direction=Math.sign(samples.at(-1)[0]-samples[0][0])||1
  const sSpan=Math.max(sMax-sMin,1e-11),vSpan=Math.max(vMax-vMin,1e-11)
  const x=v=>83+183*(.04+.92*(direction>0?v-vMin:vMax-v)/vSpan)
  const y=s=>120-104*(.08+.84*(s-sMin)/sSpan)
  const line=points=>points.map(([v,speed])=>`${x(v)},${y(speed)}`).join(' ')
  const ticks=(min,max)=>[min,(min+max)/2,max]
  return <section className="stateRarefactionSpeedChart" aria-label="Velocidade característica ao longo da rarefação">
    <strong>Velocidade característica</strong>
    <div className="stateRarefactionSpeedOptions" role="group" aria-label="Intervalo do gráfico de velocidade">
      <button type="button" aria-pressed={!full} onClick={()=>setFull(false)}>Perto da junção</button>
      <button type="button" aria-pressed={full} onClick={()=>setFull(true)}>Rarefação inteira</button>
    </div>
    <svg viewBox="0 0 282 152" width="100%" role="img" aria-label="Gráfico da velocidade característica da SR com a junção sônica da SK">
      <path d="M 83 16 V 120 H 266" fill="none" stroke="currentColor" opacity=".5"/>
      <g fontSize="11"><StateMathAnnotation x={8} y={17} tex={String.raw`\lambda_f`}/></g>
      {ticks(sMin,sMax).map((tick,i)=><g key={i}>
        <path d={`M 83 ${y(tick)} H 266`} stroke="currentColor" opacity=".16"/>
        <text x="76" y={y(tick)+3} textAnchor="end" fill="currentColor" fontSize="10">{tick.toFixed(full?5:8)}</text>
      </g>)}
      {ticks(vMin,vMax).map((tick,i)=><text key={i} x={x(tick)} y="136" textAnchor="middle" fill="currentColor" fontSize="10">{tick.toFixed(5)}</text>)}
      <g fontSize="11"><StateMathAnnotation x={263} y={151} tex="v"/></g>
      <polyline points={line(samples)}
        fill="none" stroke="#4c9de0" strokeWidth="2" strokeLinejoin="round" aria-label="Velocidade da rarefação SR"/>
      {comparison?.length>1&&<polyline points={line(comparison)} fill="none" stroke="#e7ad00"
        strokeWidth="1.6" strokeDasharray="5 4" strokeLinejoin="round" aria-label="Velocidade da rarefação SK"/>}
      {markers.map(({id,point:[v,speed],text,color})=><circle key={id} cx={x(v)} cy={y(speed)} r={id==='sonic'?5:3.5}
        fill={id==='sonic'?'none':color} stroke={id==='sonic'?color:'currentColor'} strokeWidth={id==='sonic'?2:1}
        aria-label={text}><title>{`${text} · ${speed.toFixed(8)}`}</title></circle>)}
    </svg>
    {comparison?.length>1&&<div className="stateRarefactionSpeedOptions" aria-label="Legenda das curvas de velocidade">
      <span><span aria-hidden="true" style={{color:'#4c9de0'}}>━━</span> SR</span>
      <span><span aria-hidden="true" style={{color:'#e7ad00'}}>╌╌</span> SK</span>
    </div>}
    <ul>{markers.map(({id,point,text,color})=><li key={id}>
      <span aria-hidden="true" style={{color}}>{id==='sonic'?'○':'●'}</span> {text}
      {' '}<MathLabel>{String.raw`\lambda_f`}</MathLabel> = {point[1].toFixed(8)}
    </li>)}</ul>
  </section>
}

export function RarefactionDecreaseMarks({diagnostic,project,labels=false}){
  const {points,turn,sonic}=diagnostic
  const [mx,my]=project(points[0])
  const [tx,ty]=project(turn)
  const [kx,ky]=sonic?project(sonic):[]
  return <g pointerEvents="none" aria-label="Comparação entre a rarefação SR e a junção sônica SK">
    <polyline points={points.map(point=>project(point).join(',')).join(' ')}
      fill="none" stroke="#ff453a" strokeWidth={labels?4:5} strokeLinecap="round"
      aria-label="Trecho da SR com velocidade decrescente"/>
    <circle cx={tx} cy={ty} r="4" fill="#fff" stroke="#b42318" strokeWidth="2"
      aria-label="Mínimo numérico da velocidade na SR"/>
    {sonic&&<circle cx={kx} cy={ky} r="6" fill="none" stroke="#e7ad00" strokeWidth="2"
      aria-label="Junção sônica da SK"/>}
    {labels&&<>
      <circle cx={mx} cy={my} r="3" fill="#bf5af2"/>
      <SvgMathText x={12} y={18}>{'Detalhe no plano (u, v)'}</SvgMathText>
      <g fontSize="12"><StateMathAnnotation x={12} y={121} tex={String.raw`\mathrm{SR}: U_M\to\text{mínimo}\quad\mathrm{SK}: U_K`}/></g>
    </>}
  </g>
}

export function RarefactionDecreaseDetail({diagnostic}){
  const all=[...diagnostic.points,...(diagnostic.sonic?[diagnostic.sonic]:[])]
  const u=all.map(q=>q[0]),v=all.map(q=>q[1])
  const u0=(Math.min(...u)+Math.max(...u))/2,v0=(Math.min(...v)+Math.max(...v))/2
  const scale=64/Math.max(Math.max(...u)-Math.min(...u),Math.max(...v)-Math.min(...v),1e-8)
  const project=([x,y])=>[135+(x-u0)*scale,62-(y-v0)*scale]
  return <>
    <svg viewBox="0 0 270 128" width="100%" role="img" aria-label="Ampliação do trecho decrescente de SR e da junção de SK">
      <RarefactionDecreaseMarks diagnostic={diagnostic} project={project} labels/>
    </svg>
    <RarefactionSpeedChart diagnostic={diagnostic}/>
    {diagnostic.speedProfile?.difference&&<RarefactionSpeedDifference difference={diagnostic.speedProfile.difference}/>}
  </>
}
