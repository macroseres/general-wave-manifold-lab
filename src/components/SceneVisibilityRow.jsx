import {MathLabel} from './math/MathLabel.jsx'
import {useId} from 'react'

export default function SceneVisibilityRow({tex,label,color,checked,onChange,disabled,description,children}){
  const id=useId()
  return <div className="stateVisibilityRow" style={{'--visibility-color':color}}>
    <label className="stateSwitchCopy" htmlFor={id}>
      {tex&&<strong><MathLabel>{tex}</MathLabel></strong>}
      <span className="sceneObjectName">{children??label}</span>
      {description&&<small id={`${id}-description`} className="sceneObjectDescription">{description}</small>}
    </label>
    <label className="graphVisibilityControl">
      <input id={id} type="checkbox" aria-label={label} aria-describedby={description?`${id}-description`:undefined}
        title={label} checked={Boolean(checked)} onChange={onChange} disabled={disabled}/>
    </label>
  </div>
}
