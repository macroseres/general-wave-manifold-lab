// Text pieces of an exported SVG figure: no DOM here, so they can be tested.
const round=value=>Math.round(value*1000)/1000

export const escapeXml=text=>String(text).replace(/[<>&"]/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'})[char])

/** An element as text; attributes that are null, undefined or false are left out. */
export function element(name,attributes={},children=''){
  const text=Object.entries(attributes).filter(([,value])=>value!==null&&value!==undefined&&value!==false)
    .map(([key,value])=>` ${key}="${escapeXml(typeof value==='number'?round(value):value)}"`).join('')
  return children===''?`<${name}${text}/>`:`<${name}${text}>${children}</${name}>`
}

/**
 * A computed CSS colour as an opaque hexadecimal colour and an opacity, which
 * every SVG reader understands. Null when nothing is painted.
 */
export function paint(color,brightness=1){
  if(!color||color==='none'||color==='transparent')return null
  const srgb=/^color\(srgb\s/.test(color)
  if(!srgb&&!/^rgba?\(/.test(color))return {color,opacity:1}
  const [r,g,b,alpha=1]=color.replace(/^color\(srgb/,'').match(/-?[\d.]+(?:e-?\d+)?%?/g).map((part,i)=>
    part.endsWith('%')?parseFloat(part)/100*(i<3&&!srgb?255:1):Number(part))
  if(alpha===0)return null
  const channel=value=>Math.round(Math.min(255,Math.max(0,(srgb?value*255:value)*brightness))).toString(16).padStart(2,'0')
  return {color:'#'+channel(r)+channel(g)+channel(b),opacity:alpha}
}

/** Fill or stroke attributes of a computed colour. */
export function paintAttributes(kind,color,{opacity=1,brightness=1}={}){
  const found=paint(color,brightness)
  if(!found)return {[kind]:'none'}
  const total=found.opacity*opacity
  return {[kind]:found.color,[kind+'-opacity']:total<1?total:null}
}

/** The factor of a computed `filter: brightness(…)`; 1 without one. */
export const brightnessOf=filter=>Number(/brightness\(([\d.]+)\)/.exec(filter??'')?.[1]??1)

/** The KaTeX font file of a computed font, without its extension. */
export function katexFontFile(family,weight,style,available){
  const name=/KaTeX_\w+/.exec(family)?.[0]
  if(!name)return null
  const bold=Number(weight)>=600,italic=style==='italic'||style.startsWith('oblique')
  const wanted=(bold?'Bold':'')+(italic?'Italic':'')||'Regular'
  return [wanted,'Regular','Italic'].map(variant=>`${name}-${variant}`).find(file=>available.includes(file))??null
}
