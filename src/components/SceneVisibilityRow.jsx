import {MathLabel} from './math/MathLabel.jsx'
import {withMathText} from './math/MathText.jsx'
import {useId} from 'react'
import InfoHint from './InfoHint.jsx'

export default function SceneVisibilityRow({tex,label,color,checked,onChange,disabled,description,children}){
  const id=useId()
  return <div className="stateVisibilityRow" style={{'--visibility-color':color}}>
    <label className="stateSwitchCopy" htmlFor={id}>
      {tex&&<strong><MathLabel>{tex}</MathLabel></strong>}
      <span className="sceneObjectName">{withMathText(children??label)}{description&&
        <InfoHint id={`${id}-description`} label={`Sobre: ${label}`}>{description}</InfoHint>}</span>
    </label>
    <label className="graphVisibilityControl">
      <input id={id} type="checkbox" aria-label={label} aria-describedby={description?`${id}-description`:undefined}
        title={label} checked={Boolean(checked)} onChange={onChange} disabled={disabled}/>
    </label>
  </div>
}
