import opentype from 'three/examples/jsm/libs/opentype.module.js'
import {katexFontFile} from './svgPaint.js'

const files=Object.fromEntries(Object.entries(import.meta.glob('/node_modules/katex/dist/fonts/*.ttf',{query:'?url',import:'default',eager:true}))
  .map(([path,url])=>[path.split('/').at(-1).replace('.ttf',''),url]))
const loaded=new Map()
const fileOf=style=>katexFontFile(style.fontFamily,style.fontWeight,style.fontStyle,Object.keys(files))

/** Loads the fonts the formulas under these elements use. */
export async function loadFormulaFonts(roots){
  const names=new Set(roots.flatMap(root=>[...root.querySelectorAll('.katex, .katex *')]).map(node=>fileOf(getComputedStyle(node))).filter(Boolean))
  await Promise.all([...names].filter(name=>!loaded.has(name)).map(async name=>{
    const response=await fetch(files[name])
    if(!response.ok)throw new Error(name)
    loaded.set(name,opentype.parse(await response.arrayBuffer()))
  }))
}

/** The outline of one character with its baseline at (x, y); null if the font lacks it. */
export function glyphOutline(char,style,x,y,size){
  const font=loaded.get(fileOf(style)),glyph=font?.charToGlyph(char)
  return glyph?.index?glyph.getPath(x,y,size).toPathData(3):null
}
