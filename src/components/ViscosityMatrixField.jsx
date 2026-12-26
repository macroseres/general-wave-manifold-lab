import NumberField from './NumberField.jsx'
import {identityViscosity} from '../math/viscous/viscousProfile.js'
import {isIdentity,isParabolic} from '../math/viscous/viscosityMatrix.js'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'

/** The four entries of the viscosity matrix B of the drawn profile. */
export default function ViscosityMatrixField({value:B,onChange}){
  const set=(i,j,entry)=>onChange(B.map((row,k)=>row.map((x,l)=>k===i&&l===j?entry:x)))
  return <div className="viscosityMatrixField" role="group" aria-label="Matriz de viscosidade B">
    <span>Viscosidade <MathLabel>B</MathLabel></span>
    <div className="viscosityMatrixEntries">
      {[0,1].flatMap(i=>[0,1].map(j=><NumberField key={`${i}${j}`} step="any" value={B[i][j]}
        aria-label={`B${i+1}${j+1}`} aria-invalid={!isParabolic(B)||undefined} onValue={entry=>set(i,j,entry)}/>))}
    </div>
    {!isIdentity(B)&&<button type="button" onClick={()=>onChange(identityViscosity)}><MathText>{'Voltar a B = I'}</MathText></button>}
    {!isParabolic(B)&&<small role="alert"><MathText>{'Os autovalores de $B$ precisam ter parte real positiva: traço e determinante positivos.'}</MathText></small>}
  </div>
}
