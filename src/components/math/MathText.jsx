import {Children} from 'react'
import {MathLabel} from './MathLabel.jsx'
import {mathSegments} from './notation.js'
import {useInterfaceTranslation} from '../../localization/language.js'

const hasMath=text=>mathSegments(text).some(segment=>segment.tex!==undefined)
const draw=text=>mathSegments(text).map((segment,i)=>segment.tex===undefined?segment.text:<MathLabel key={i}>{segment.tex}</MathLabel>)

/**
 * An interface sentence with its notation in LaTeX. The sentence is translated
 * whole, before the symbols are taken out, so it stays one catalog entry.
 * `translated` is for texts that already come in the language of the interface.
 */
export function MathText({children,translated=false}){
  const translate=useInterfaceTranslation()
  const text=Children.toArray(children).join('')
  if(!hasMath(text))return text
  return <span className="mathText" translate="no">{draw(translated?text:translate(text))}</span>
}

/** The same for children that mix sentences and elements. */
export const withMathText=children=>Children.map(children,child=>typeof child==='string'?<MathText>{child}</MathText>:child)

/** A MathText at a point of an svg drawing, placed as a <text> would be. */
export function SvgMathText({x,y,textAnchor='start',className='',color,children}){
  const width=260,left=textAnchor==='end'?x-width:textAnchor==='middle'?x-width/2:x
  return <foreignObject x={left} y={y-15} width={width} height="22" pointerEvents="none" style={{overflow:'visible'}}>
    <div xmlns="http://www.w3.org/1999/xhtml" className={`svgMathText ${className}`.trim()} data-anchor={textAnchor} style={color?{color}:undefined}>
      <MathText>{children}</MathText></div>
  </foreignObject>
}
