import {useMemo} from 'react'
import {flowLinePaths,flowLines} from '../geometry/state/flowLines.js'
import {pathData,sx,sy} from '../geometry/state/stateSpaceView.js'
import {equilibriumNames} from './StateChainInspection.jsx'
import {VISCOUS_ORBIT_COLOR,equilibriumShape,portraitCurves} from '../config/viscousPortrait.js'

const points=path=>path.map(([u,v])=>({u,v}))

/** Flow lines of the profile equation, below every curve. */
export function ViscousField({portrait,view}){
  const {curves,heads}=useMemo(()=>flowLinePaths(flowLines(portrait.field,view,{drawn:portraitCurves(portrait)})),[portrait,view])
  return <g opacity=".6" pointerEvents="none" clipPath="url(#sharedLociClip)" aria-label="Campo do perfil viscoso">
    <path d={curves} fill="none" stroke="var(--gwml-text-secondary)" style={{strokeWidth:1}}/>
    <path d={heads} fill="var(--gwml-text-secondary)" stroke="none"/>
  </g>
}

/** Separatrices, orbit and equilibria of the profile equation of one shock. */
export default function ViscousPortrait({portrait,view}){
  return <g clipPath="url(#sharedLociClip)" pointerEvents="none" aria-label="Retrato do perfil viscoso">
    {portrait.separatrices.map((q,i)=><path key={i} d={pathData(points(q.points),view)} fill="none"
      stroke="var(--gwml-text-primary)" strokeWidth="1.1" opacity=".65" aria-label="Separatriz de uma sela"/>)}
    {portrait.orbit.length>1&&<path d={pathData(points(portrait.orbit),view)} fill="none" stroke={VISCOUS_ORBIT_COLOR} strokeWidth="1.8"
      strokeLinecap="round" strokeDasharray={portrait.connected?undefined:'2 7'}
      aria-label={portrait.connected?'Órbita do perfil viscoso':'Trajetória mais próxima, sem ligação'}/>}
    {portrait.equilibria.map(({state:[u,v],role,type},i)=>{
      // The markers of U_- and U_+ are drawn over these: theirs are larger, to show around them.
      const x=sx({u,v},view),y=sy({u,v},view),r=role==='other'?5.5:11,shape=equilibriumShape(type)
      const common={stroke:VISCOUS_ORBIT_COLOR,strokeWidth:2.2,'aria-label':`Equilíbrio · ${equilibriumNames[type]??type}`}
      return shape==='cross'
        ?<path key={i} d={`M${x-r} ${y-r}L${x+r} ${y+r}M${x-r} ${y+r}L${x+r} ${y-r}`} fill="none" {...common}/>
        :shape==='diamond'?<path key={i} d={`M${x} ${y-r}L${x+r} ${y}L${x} ${y+r}L${x-r} ${y}Z`} fill="none" {...common}/>
          :<circle key={i} cx={x} cy={y} r={r} fill={shape==='disc'?VISCOUS_ORBIT_COLOR:'none'} fillOpacity={role==='other'?1:.45} {...common}/>
    })}
  </g>
}
