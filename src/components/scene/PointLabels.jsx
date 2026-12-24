import {memo,useState} from 'react'
import {MathLabel} from '../math/MathLabel.jsx'
import {PointSymbol} from './PointSymbol.jsx'

const LabelMath=memo(MathLabel)

const labelTextShadow=['-1px 0','1px 0','0 -1px','0 1px','0 1px 3px'].map(offset=>`${offset} var(--label-halo, #0b1018)`).join(', ')

/** A point label: the symbol in the scene; symbol = intersection and a description on hover. */
function ScenePointLabel({label,hovered,onHover}){
  const parts=label.parts??[{tex:label.tex,color:label.color,fullTex:label.fullTex,description:label.description}]
  const details=parts.filter(part=>part.fullTex||part.description)
  return <div aria-label={`Etiqueta ${parts.map(part=>part.tex).join(', ')}`}
    onPointerEnter={details.length?()=>onHover(true):undefined} onPointerLeave={details.length?()=>onHover(false):undefined}
    style={{position:'absolute',left:label.x,top:label.y,pointerEvents:details.length?'auto':'none',cursor:details.length?'help':undefined,
      zIndex:hovered?34:32,fontSize:13,whiteSpace:'nowrap',textShadow:labelTextShadow}}>
    {parts.map((part,i)=><span key={i} style={{color:part.color}}>{i>0&&<span style={{color:'var(--gwml-text-secondary)'}}> · </span>}
      <PointSymbol tex={part.tex}/></span>)}
    {hovered&&<div className="scenePointLabelCard" role="tooltip">
      {details.map((part,i)=><div key={i}>
        {part.fullTex&&<div style={{color:part.color}}><LabelMath>{part.fullTex}</LabelMath></div>}
        {part.description&&<small>{part.description}</small>}
      </div>)}
    </div>}
  </div>
}

/** Every placed point label of a 3D view, with its leader when it stands away from the point. */
export function PointLabels({labels}){
  const [hoveredLabel,setHoveredLabel]=useState(null)
  return <>
    <svg aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:31}}>
      {labels.filter(label=>label.leader).map(label=><line key={label.id} x1={label.leader[0]} y1={label.leader[1]} x2={label.leader[2]} y2={label.leader[3]} stroke={label.color} strokeOpacity=".75"/>)}
    </svg>
    {labels.map(label=><ScenePointLabel key={label.id} label={label} hovered={hoveredLabel===label.id}
      onHover={hovered=>setHoveredLabel(hovered?label.id:null)}/>)}
  </>
}
