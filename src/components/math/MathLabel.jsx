import katex from 'katex'
import {memo,useLayoutEffect,useMemo,useRef} from 'react'
import 'katex/dist/katex.min.css'

function render(tex,displayMode=false){
  try{return katex.renderToString(tex,{displayMode,throwOnError:false,strict:'ignore',output:'html'})}
  catch{return tex}
}
export const MathLabel=memo(function MathLabel({children,className=''}){
  const tex=String(children??'')
  return <span className={`mathLabel ${className}`.trim()} role="math" aria-label={tex} dangerouslySetInnerHTML={{__html:render(tex,false)}}/>
})
export const MathBlock=memo(function MathBlock({children,className=''}){
  const tex=String(children??'')
  return <div className={`mathBlock ${className}`.trim()} role="math" aria-label={tex} dangerouslySetInnerHTML={{__html:render(tex,true)}}/>
})

/**
 * A display formula that shrinks to the width of its column instead of
 * scrolling: the type is scaled down (to minScale at most) until it fits.
 * Only below minScale does the formula scroll, as a MathBlock does.
 */
export const FitMathBlock=memo(function FitMathBlock({children,className='',minScale=.6}){
  const tex=String(children??'')
  const html=useMemo(()=>render(tex,true),[tex])
  const box=useRef(null)
  useLayoutEffect(()=>{
    const element=box.current
    if(!element)return undefined
    let width=-1
    const fit=()=>{
      if(element.clientWidth===width)return
      width=element.clientWidth
      const display=element.querySelector('.katex-display')
      const formula=display?.querySelector(':scope > .katex')
      if(!formula)return
      element.style.setProperty('--math-fit','1')
      // The room is the display box (inside the block's padding), less a
      // pixel so rounding does not bring the scrollbar back.
      const needed=formula.scrollWidth,available=display.clientWidth-1
      const scale=needed>available&&needed>0?Math.max(minScale,available/needed):1
      element.style.setProperty('--math-fit',String(scale))
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(element)
    // The first measure may use a stand-in font: KaTeX fonts load when first needed.
    const refit=()=>{width=-1;fit()}
    document.fonts?.addEventListener?.('loadingdone',refit)
    return ()=>{observer.disconnect();document.fonts?.removeEventListener?.('loadingdone',refit)}
  },[html,minScale])
  return <div ref={box} className={`mathBlock mathFit ${className}`.trim()} role="math" aria-label={tex} dangerouslySetInnerHTML={{__html:html}}/>
})
