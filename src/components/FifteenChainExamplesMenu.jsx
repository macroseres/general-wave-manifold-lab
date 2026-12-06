const formatCoefficient = value => value.toLocaleString('pt-BR', {maximumFractionDigits: 8})
const formatB2 = value => Math.abs(value) === Math.SQRT2
  ? (value < 0 ? '−√2' : '√2')
  : formatCoefficient(value)

export default function FifteenChainExamplesMenu({label, presets, B2, onChangeB2, onLoadExample}){
  const preset=presets.find(example=>example.B2===B2)
  return <fieldset className="chainExampleMenu">
    <legend>15 cadeias · {label}</legend>
    <select className="chainPresetSelect" aria-label={`B₂ · ${label}`}
      value={B2} onChange={event=>onChangeB2(Number(event.target.value))}>
      {presets.map(example=><option key={example.B2} value={example.B2}>B₂ = {formatB2(example.B2)}</option>)}
    </select>
    <p className="chainExampleNote">B₁={formatCoefficient(preset.B1)} · B₂={formatB2(B2)}</p>
    {preset.examples.map(example=><button key={example.pattern} type="button"
      aria-label={`${label} · ${example.pattern}`}
      onClick={()=>onLoadExample(example)}>{example.pattern}</button>)}
  </fieldset>
}
