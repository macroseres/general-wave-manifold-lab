import {useState} from 'react'
import TablerNavIcon from './TablerNavIcon.jsx'

/**
 * Toolbar menu that saves what a workspace draws. Each figure is
 * {id, title, file, selector, formats}: the selector picks its elements
 * inside the workspace of the toolbar.
 */
export default function FigureExportMenu({figures}){
  const [state,setState]=useState('idle'),[drawn,setDrawn]=useState([])
  // Only what is on the screen now can be saved: Físico may be closed.
  const open=event=>{
    const workspace=event.currentTarget.closest('.workspaceLayout')??document
    setState('idle')
    setDrawn(figures.filter(figure=>workspace.querySelector(figure.selector)).map(figure=>figure.id))
  }
  const save=async(event,figure,format)=>{
    const button=event.currentTarget,menu=button.closest('details'),workspace=button.closest('.workspaceLayout')??document
    setState('busy')
    try{
      const {saveFigure}=await import('../rendering/figureExport.js')
      await saveFigure([...workspace.querySelectorAll(figure.selector)],format,`wave-manifold-${figure.file}`)
      setState('idle')
      menu.open=false
    }catch(error){
      console.error(error)
      setState('error')
    }
  }
  return <div className="workspaceToolbarGroup"><details className="cameraMoreViews figureExport" onToggle={open}>
    <summary title="Salvar figura" aria-label="Salvar figura"><TablerNavIcon name="download"/></summary>
    <div className="cameraMoreMenu">
      {figures.filter(({id})=>drawn.includes(id)).map(figure=><div key={figure.id} className="figureExportRow" role="group" aria-label={figure.title}>
        <span>{figure.title}</span>
        {figure.formats.map(format=><button key={format} type="button" disabled={state==='busy'} onClick={event=>save(event,figure,format)}>{format.toUpperCase()}</button>)}
      </div>)}
      {state==='error'&&<p role="alert">Não foi possível salvar a figura.</p>}
    </div>
  </details></div>
}
