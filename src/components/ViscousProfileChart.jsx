import {useMemo,useState} from 'react'
import {profileAt,profileCurve} from '../math/viscous/profileCurve.js'
import {axisLabel,axisTicks} from '../geometry/state/stateSpaceView.js'
import {VISCOUS_ORBIT_COLOR} from '../config/viscousPortrait.js'
import {MathLabel} from './math/MathLabel.jsx'

const WIDTH=240,LEFT=50,RIGHT=22,TOP=8,PLOT=62,GAP=16,BOTTOM=20
const HEIGHT=TOP+2*PLOT+GAP+BOTTOM
const number=value=>value.toFixed(3)

/**
 * u(ζ) and v(ζ) along the orbit of a shock that has a viscous profile. ζ = (x − σt)/ε is the
 * variable inside one shock; ξ = x/t is that of the whole solution, in Físico.
 */
export default function ViscousProfileChart({portrait}){
  const curve=useMemo(()=>portrait.connected?profileCurve(portrait.orbit,portrait.field):null,[portrait])
  const [cursor,setCursor]=useState(null)
  if(!curve)return null
  const {samples,from,to}=curve
  // A flat stretch on both sides, where the profile tends to U₋ and U₊.
  const pad=.06*(samples.at(-1).zeta-samples[0].zeta),min=samples[0].zeta-pad,max=samples.at(-1).zeta+pad
  const x=zeta=>LEFT+(zeta-min)/(max-min)*(WIDTH-LEFT-RIGHT)
  const panels=['u','v'].map((name,k)=>{
    const values=[from[k],to[k],...samples.map(q=>q.state[k])]
    // A component that hardly changes keeps the scale of the other one.
    const jump=Math.hypot(to[0]-from[0],to[1]-from[1])
    const low=Math.min(...values),high=Math.max(...values),span=Math.max(high-low,.05*jump),middle=(low+high)/2
    const top=TOP+k*(PLOT+GAP),y=value=>top+PLOT*(.5-(value-middle)/(1.16*span))
    return {name,k,top,y,ticks:axisTicks(middle-.58*span,middle+.58*span,3)}
  })
  const state=cursor===null?null:profileAt(curve,cursor)
  const move=event=>{
    const box=event.currentTarget.getBoundingClientRect()
    const zeta=min+((event.clientX-box.left)/box.width*WIDTH-LEFT)/(WIDTH-LEFT-RIGHT)*(max-min)
    setCursor(Math.max(samples[0].zeta,Math.min(samples.at(-1).zeta,zeta)))
  }
  return <figure className="viscousProfileChart">
    <figcaption>Perfil ao longo do choque, <MathLabel>{String.raw`\zeta=(x-\sigma t)/\varepsilon`}</MathLabel></figcaption>
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Gráficos de u e v ao longo do perfil viscoso"
      onPointerMove={move} onPointerDown={move} onPointerLeave={()=>setCursor(null)}>
      {panels.map(({name,k,top,y,ticks})=><g key={name}>
        <path d={`M${LEFT} ${top}V${top+PLOT}H${WIDTH-RIGHT}`} className="viscousProfileAxis"/>
        {ticks.map(value=><g key={value}>
          <path d={`M${LEFT-3} ${y(value)}H${LEFT}`} className="viscousProfileAxis"/>
          <text x={LEFT-6} y={y(value)+3} textAnchor="end">{axisLabel(value)}</text>
        </g>)}
        <text x="3" y={top+PLOT/2+4} className="viscousProfileName">{name}</text>
        <path d={`M${LEFT} ${y(from[k])}H${x(0)}M${x(0)} ${y(to[k])}H${WIDTH-RIGHT}`} className="viscousProfileLimit"/>
        <path d={samples.map((q,i)=>`${i?'L':'M'}${x(q.zeta).toFixed(2)} ${y(q.state[k]).toFixed(2)}`).join('')}
          fill="none" stroke={VISCOUS_ORBIT_COLOR} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
        {state&&<circle cx={x(cursor)} cy={y(state[k])} r="3.5" fill={VISCOUS_ORBIT_COLOR}/>}
      </g>)}
      {axisTicks(min,max,4).map(value=><g key={value}>
        <path d={`M${x(value)} ${HEIGHT-BOTTOM}v3`} className="viscousProfileAxis"/>
        <text x={x(value)} y={HEIGHT-BOTTOM+13} textAnchor="middle">{axisLabel(value)}</text>
      </g>)}
      <text x={WIDTH-RIGHT+8} y={HEIGHT-BOTTOM+4} className="viscousProfileName">ζ</text>
      {state&&<path d={`M${x(cursor)} ${TOP}V${HEIGHT-BOTTOM}`} className="viscousProfileCursor"/>}
    </svg>
    <small>{state
      ?<><MathLabel>{String.raw`\zeta`}</MathLabel> = {number(cursor)} · <MathLabel>u</MathLabel> = {number(state[0])} · <MathLabel>v</MathLabel> = {number(state[1])}</>
      :<>Tracejado: os limites <MathLabel>U_-</MathLabel> e <MathLabel>U_+</MathLabel>.</>}</small>
    {portrait.kind==='sonic'&&<small>Choque sônico: do lado sônico o perfil se aproxima do limite muito devagar, e a cauda foi cortada.</small>}
  </figure>
}
