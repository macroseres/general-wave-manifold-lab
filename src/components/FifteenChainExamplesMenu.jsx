import {MathLabel} from './math/MathLabel.jsx'

const formatCoefficient = value => value.toLocaleString('pt-BR', {maximumFractionDigits: 8})
const formatB2 = value => Math.abs(value) === Math.SQRT2
  ? (value < 0 ? '−√2' : '√2')
  : formatCoefficient(value)

const mathNumber=value=>Math.abs(value)===Math.SQRT2?(value<0?'-':'')+String.raw`\sqrt2`:
  formatCoefficient(value).replace(',','{,}')

export default function FifteenChainExamplesMenu({label, presets, B2, onChangeB2, onLoadExample}){
  const preset=presets.find(example=>example.B2===B2)
  return <fieldset className="chainExampleMenu">
    <legend>15 cadeias · {label}</legend>
    <select className="chainPresetSelect" aria-label={`B₂ · ${label}`}
      value={B2} onChange={event=>onChangeB2(Number(event.target.value))}>
      {presets.map(example=><option key={example.B2} value={example.B2}>B₂ = {formatB2(example.B2)}</option>)}
    </select>
    <p className="chainExampleNote"><MathLabel>{`B_1=${mathNumber(preset.B1)}`}</MathLabel> · <MathLabel>{`B_2=${mathNumber(B2)}`}</MathLabel></p>
    {preset.examples.map(example=><button key={example.pattern} type="button"
      aria-label={`${label} · ${example.pattern}`}
      onClick={()=>onLoadExample(example)}>{example.pattern}</button>)}
  </fieldset>
}
