import {useModalDialog} from '../hooks/useModalDialog.js'
import {MathText} from './math/MathText.jsx'
import {manualSections} from './userManual.js'

const withNames=text=>text.split('**').map((part,i)=>i%2
  ?<strong key={i}><MathText translated>{part}</MathText></strong>:<MathText key={i} translated>{part}</MathText>)

export default function UserManualDialog({open,onClose,language='pt'}) {
  const dialog=useModalDialog(open,onClose)
  if (!open) return null
  const english=language==='en',own=pair=>pair[english?1:0]
  return <div className="helpBackdrop" onMouseDown={onClose}>
    <section ref={dialog} tabIndex={-1} className="helpDialog manualDialog" role="dialog" aria-modal="true" aria-labelledby="manual-title" translate="no" onMouseDown={event=>event.stopPropagation()}>
      <header className="helpHeader"><div><h2 id="manual-title">{english?'User Manual':'Manual do usuário'}</h2><p>{english?'How to use each part of the app':'Como usar cada parte do app'}</p></div><button type="button" onClick={onClose}>{english?'Close':'Fechar'}</button></header>
      <div className="helpBody">{manualSections.map(({title,items})=><section key={title[0]}>
        <h3><MathText translated>{own(title)}</MathText></h3>
        <ul>{items.map(item=><li key={item[0]}>{withNames(own(item))}</li>)}</ul>
      </section>)}</div>
    </section>
  </div>
}
