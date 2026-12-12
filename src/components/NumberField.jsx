import {useState} from 'react'

/** Number input that keeps the typed text while it is not yet a number
 * ('', '-', '1e'), so a partial entry never becomes 0 and the caret is not
 * moved. `onValue` receives only finite numbers; the shown text returns to
 * `value` when the field loses focus.
 */
export default function NumberField({value,onValue,onBlur,onChange,...props}){
  const [draft,setDraft]=useState(null)
  return <input type="number" {...props} value={draft??String(value)}
    onChange={event=>{
      const text=event.target.value,number=Number(text)
      setDraft(text)
      if(text.trim()!==''&&Number.isFinite(number))onValue(number)
      onChange?.(event)
    }}
    onBlur={event=>{setDraft(null);onBlur?.(event)}}/>
}
