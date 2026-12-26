import {captureCanvas} from './canvasCapture.js'
import {glyphOutline,loadFormulaFonts} from './formulaGlyphs.js'
import {brightnessOf,element,escapeXml,paint,paintAttributes} from './svgPaint.js'

// A figure is read off the screen: the drawing already made is copied with its
// colours, strokes and fonts written in it, so it looks the same in any
// program. Formulas become outlines, since only browsers read HTML in an SVG.

const PNG_SCALE=3
// Controls and notes of the interface are not part of a figure.
const NOT_IN_FIGURE='button,select,input,textarea,details,output,label,[role="separator"],[role="status"],.localChartNote,[data-figure-skip]'
const DEFINITIONS=new Set(['defs','clipPath','marker','linearGradient','radialGradient','pattern','mask','stop'])
const SHAPES=new Set(['path','line','rect','circle','ellipse','polyline','polygon','text','tspan','use','image'])
const DROPPED=new Set(['title','desc','style','script','animate','animateTransform'])
const GEOMETRY=['d','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','points','dx','dy','transform','viewBox',
  'preserveAspectRatio','offset','gradientUnits','gradientTransform','clipPathUnits','markerWidth','markerHeight','markerUnits','refX','refY',
  'orient','patternUnits','href']
// On white, so that the figure sits on the page of an article.
const WHITE=['--gwml-chart-background','--gwml-bg-panel','--gwml-bg-app','--gwml-bg-elevated','--gwml-bg-view']

// Room around a figure made of cards, which reach the edge of their column.
const MARGIN=14

const measure=()=>measure.context??=document.createElement('canvas').getContext('2d')

// The box of a line of text runs from the rounded ascent to the rounded descent.
function lineMetrics(style){
  const context=measure()
  context.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  const {fontBoundingBoxAscent,fontBoundingBoxDescent}=context.measureText('x'),ascent=Math.round(fontBoundingBoxAscent)
  return {ascent,height:ascent+Math.round(fontBoundingBoxDescent)}
}
const matrixText=({a,b,c,d,e,f})=>`matrix(${[a,b,c,d,e,f].map(value=>+value.toFixed(6)).join(' ')})`

/** Copies one text node: formulas as outlines, the rest as text. */
function textNode(node,out,{origin}){
  const text=node.textContent
  if(!text.trim())return
  const parent=node.parentElement,style=getComputedStyle(parent),range=document.createRange(),metrics=lineMetrics(style)
  range.selectNodeContents(node)
  // A label may be scaled with its plot: its line box tells by how much.
  const scale=(range.getClientRects()[0]?.height??metrics.height)/metrics.height
  const size=parseFloat(style.fontSize)*scale,ascent=metrics.ascent*scale
  const color=paintAttributes('fill',style.color)
  const formula=parent.closest('.katex')
  const place=(from,to)=>{
    range.setStart(node,from);range.setEnd(node,to)
    const rect=range.getClientRects()[0]
    return rect&&{x:rect.left-origin.x,y:rect.top-origin.y+ascent,top:rect.top,width:rect.width,right:rect.right-origin.x}
  }
  // The width keeps the text in its place where another font stands in.
  const plain=(content,at)=>out.push({tag:'text',content:escapeXml(content),attributes:{x:at.x,y:at.y,textLength:at.right-at.x,
    lengthAdjust:'spacingAndGlyphs','font-family':style.fontFamily,
    'font-size':size,'font-weight':Number(style.fontWeight)>=600?600:null,'font-style':style.fontStyle==='italic'?'italic':null,...color}})
  if(formula){
    let d=''
    for(let i=0;i<text.length;){
      const char=String.fromCodePoint(text.codePointAt(i)),at=place(i,i+char.length)
      i+=char.length
      if(!at||!char.trim()||char==='\u200b')continue
      const outline=glyphOutline(char,style,at.x,at.y,size)
      if(outline)d+=outline
      else plain(char,at)
    }
    if(d)out.push({tag:'path',attributes:{d,...color}})
    return
  }
  // One <text> for each line the browser broke the text into.
  let line=null
  for(const {0:word,index} of text.matchAll(/\S+/g)){
    const at=place(index,index+word.length)
    if(!at||!at.width)continue
    if(line&&Math.abs(line.at.top-at.top)<2){line.words.push(word);line.at.right=at.right}
    else{if(line)plain(line.words.join(' '),line.at);line={at,words:[word]}}
  }
  if(line)plain(line.words.join(' '),line.at)
}

// The colours of a background gradient that paint something.
const gradientColors=style=>(style.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/g)??[]).filter(color=>paint(color))

/** Background, borders and turn of an HTML box: cards and legend symbols. */
function box(node,style,out,{origin,scale}){
  const rect=node.getBoundingClientRect(),cx=(rect.left+rect.right)/2-origin.x,cy=(rect.top+rect.bottom)/2-origin.y
  if(node.classList.contains('isCross')){
    const r=rect.width/2,[color]=gradientColors(style)
    out.push({tag:'path',attributes:{d:`M${cx-r} ${cy-r}L${cx+r} ${cy+r}M${cx-r} ${cy+r}L${cx+r} ${cy-r}`,
      ...paintAttributes('stroke',color),'stroke-width':1.8,fill:'none'}})
    return
  }
  const turn=style.transform!=='none'&&new DOMMatrixReadOnly(style.transform),turned=turn&&Math.abs(turn.b)>1e-6
  const w=turned?node.offsetWidth*scale:rect.width,h=turned?node.offsetHeight*scale:rect.height
  const transform=turned?`rotate(${Math.atan2(turn.b,turn.a)*180/Math.PI} ${cx} ${cy})`:null
  const x=cx-w/2,y=cy-h/2,sides=['Top','Right','Bottom','Left']
  const borders=sides.map(side=>style[`border${side}Style`]==='none'?0:parseFloat(style[`border${side}Width`])*scale)
  const radius=style.borderTopLeftRadius,r=Math.min(w/2,h/2,radius.endsWith('%')?parseFloat(radius)/100*w:parseFloat(radius)*scale)
  // Two-coloured symbol of a surface: a gradient with a hard stop in the middle.
  if(node.classList.contains('isSurface')){
    const [first,second=first]=gradientColors(style).map(color=>paintAttributes('fill',color))
    if(first)out.push({tag:'rect',attributes:{x,y,width:w/2,height:h,...first}},{tag:'rect',attributes:{x:x+w/2,y,width:w/2,height:h,...second}})
    return
  }
  const even=borders[0]>0&&borders.every(width=>width===borders[0]),half=even?borders[0]/2:0
  if(paint(style.backgroundColor)||even)out.push({tag:'rect',attributes:{x:x+half,y:y+half,width:w-2*half,height:h-2*half,rx:Math.max(0,r-half)||null,
    ...paintAttributes('fill',style.backgroundColor),...(even?{...paintAttributes('stroke',style.borderTopColor),'stroke-width':borders[0]}:{}),transform}})
  if(!even)borders.forEach((width,i)=>{
    if(!width)return
    const [bx,by,bw,bh]=[[x,y,w,width],[x+w-width,y,width,h],[x,y+h-width,w,width],[x,y,width,h]][i],kind=style[`border${sides[i]}Style`]
    if(kind==='dashed'||kind==='dotted'){
      const along=bw>=bh,dash=kind==='dashed'?[2*width+2,width+1]:[width,width]
      out.push({tag:'line',attributes:{x1:along?bx:bx+width/2,x2:along?bx+bw:bx+width/2,y1:along?by+width/2:by,y2:along?by+width/2:by+bh,
        ...paintAttributes('stroke',style[`border${sides[i]}Color`]),'stroke-width':width,'stroke-dasharray':dash.join(' ')}})
      return
    }
    out.push({tag:'rect',attributes:{x:bx,y:by,width:bw,height:bh,...paintAttributes('fill',style[`border${sides[i]}Color`])}})
  })
}

/** Collects the pieces of an HTML element, in the coordinates of the figure. */
function htmlPieces(node,out,context){
  if(node.nodeType===Node.TEXT_NODE)return textNode(node,out,context)
  if(node.nodeType!==Node.ELEMENT_NODE)return
  const style=getComputedStyle(node)
  if(style.display==='none'||style.opacity==='0'||node.matches(NOT_IN_FIGURE))return
  const {origin}=context,rect=node.getBoundingClientRect()
  if(node instanceof SVGSVGElement){
    if(style.visibility==='hidden')return
    let drawn=svgElement(node,{...context,at:rect})
    // KaTeX cuts its long roots and arrows with the box around them.
    const frame=node.closest('.katex')&&node.parentElement.getBoundingClientRect()
    if(frame)drawn=element('svg',{x:frame.left-origin.x,y:frame.top-origin.y,width:frame.width,height:frame.height,overflow:'hidden'},
      svgElement(node,{...context,at:rect,origin:{x:frame.left,y:frame.top}}))
    out.push({raw:drawn})
    return
  }
  if(node instanceof HTMLCanvasElement){
    if(style.visibility!=='hidden')out.push({raw:element('image',{x:rect.left-origin.x,y:rect.top-origin.y,width:rect.width,height:rect.height,
      href:captureCanvas(node,PNG_SCALE)})})
    return
  }
  const own=[]
  if(style.visibility!=='hidden'&&rect.width+rect.height>0)box(node,style,own,context)
  for(const child of node.childNodes)if(child.nodeType!==Node.TEXT_NODE||style.visibility!=='hidden')htmlPieces(child,own,context)
  const opacity=Number(style.opacity)
  if(opacity<1&&own.length)out.push({raw:element('g',{opacity},draw(own))})
  else out.push(...own)
}
const draw=pieces=>pieces.map(({raw,tag,attributes,content})=>raw??element(tag,attributes,content)).join('')

/** HTML with the light outline that keeps a label legible over the curves. */
function htmlElement(node,context){
  const pieces=[]
  htmlPieces(node,pieces,context)
  const shadowed=[node,...node.querySelectorAll('*')].some(item=>getComputedStyle(item).textShadow!=='none')
  const halo=shadowed?pieces.filter(({tag,attributes})=>tag==='text'||tag==='path'&&attributes.fill&&attributes.fill!=='none')
    .map(({tag,attributes,content})=>element(tag,{...attributes,fill:context.background,'fill-opacity':null,stroke:context.background,'stroke-width':2,
      'stroke-linejoin':'round'},content)).join(''):''
  return halo+draw(pieces)
}

function svgElement(root,context){
  const {origin,at,prefix}=context
  const localId=id=>prefix+id
  const reference=value=>{const id=/url\(["']?[^"')]*#([^"')]+)/.exec(value??'')?.[1];return id?`url(#${localId(id)})`:null}
  const copy=(node,defining)=>{
    if(node.nodeType===Node.TEXT_NODE)return ['text','tspan'].includes(node.parentNode.nodeName)?escapeXml(node.textContent):''
    if(node.nodeType!==Node.ELEMENT_NODE)return ''
    const name=node.nodeName
    if(DROPPED.has(name))return ''
    const definition=defining||DEFINITIONS.has(name),style=getComputedStyle(node)
    if(!definition&&(style.display==='none'||style.opacity==='0'||node.hasAttribute('data-figure-skip')))return ''
    if(name==='foreignObject'){
      if(style.visibility==='hidden')return ''
      const matrix=node.parentNode.getScreenCTM(),scale=Math.sqrt(Math.abs(matrix.a*matrix.d-matrix.b*matrix.c))
      return element('g',{transform:matrixText(matrix.inverse().translate(origin.x,origin.y))},
        [...node.children].map(child=>htmlElement(child,{...context,scale})).join(''))
    }
    const attributes={}
    for(const key of GEOMETRY)if(node.hasAttribute(key))attributes[key]=node.getAttribute(key)
    if(node.id)attributes.id=localId(node.id)
    if(attributes.href?.startsWith('#'))attributes.href='#'+localId(attributes.href.slice(1))
    // The style sheet may move or scale an element about its own centre: the matrices of the screen have it all.
    if(!definition&&node!==root&&style.transform!=='none'){
      const own=node.parentNode.getScreenCTM().inverse().multiply(node.getScreenCTM())
      attributes.transform=[own.a-1,own.b,own.c,own.d-1,own.e/100,own.f/100].every(value=>Math.abs(value)<1e-5)?null:matrixText(own)
    }
    if(Number(style.opacity)<1)attributes.opacity=style.opacity
    attributes['clip-path']=reference(style.clipPath)
    if(node===root)Object.assign(attributes,{x:at.left-origin.x,y:at.top-origin.y,width:at.width,height:at.height})
    if(name==='stop')Object.assign(attributes,{'stop-color':paint(style.stopColor)?.color,'stop-opacity':style.stopOpacity})
    if(SHAPES.has(name)){
      if(style.visibility==='hidden')return ''
      const brightness=brightnessOf(style.filter)
      // Strokes of constant width on the screen are written with that width.
      const matrix=style.vectorEffect==='non-scaling-stroke'&&!definition&&node.getScreenCTM?.()
      const shrink=matrix?1/(Math.sqrt(Math.abs(matrix.a*matrix.d-matrix.b*matrix.c))||1):1
      const fill=reference(style.fill)?{fill:reference(style.fill)}:paintAttributes('fill',style.fill,{opacity:Number(style.fillOpacity),brightness})
      const stroke=paintAttributes('stroke',style.stroke,{opacity:Number(style.strokeOpacity),brightness})
      if(fill.fill==='none'&&stroke.stroke==='none'&&!definition&&name!=='image'&&name!=='use')return ''
      Object.assign(attributes,fill)
      if(style.fillRule!=='nonzero')attributes['fill-rule']=style.fillRule
      if(stroke.stroke!=='none'){
        Object.assign(attributes,stroke,{'stroke-width':parseFloat(style.strokeWidth)*shrink})
        if(style.strokeDasharray!=='none')attributes['stroke-dasharray']=style.strokeDasharray.split(/[\s,]+/).map(part=>parseFloat(part)*shrink).join(' ')
        if(style.strokeLinecap!=='butt')attributes['stroke-linecap']=style.strokeLinecap
        if(style.strokeLinejoin!=='miter')attributes['stroke-linejoin']=style.strokeLinejoin
        if(style.paintOrder.startsWith('stroke'))attributes['paint-order']='stroke'
      }
      for(const side of ['start','mid','end'])attributes['marker-'+side]=reference(style['marker'+side[0].toUpperCase()+side.slice(1)])
      if(name==='text'||name==='tspan')Object.assign(attributes,{'font-family':style.fontFamily,'font-size':parseFloat(style.fontSize),
        'font-weight':Number(style.fontWeight)>=600?600:null,'font-style':style.fontStyle==='italic'?'italic':null,
        'text-anchor':style.textAnchor==='start'?null:style.textAnchor,'dominant-baseline':style.dominantBaseline==='auto'?null:style.dominantBaseline})
    }
    const children=[...node.childNodes].map(child=>copy(child,definition)).join('')
    return name==='g'&&!children?'':element(name,attributes,children)
  }
  return copy(root,false)
}

// Reads the screen in the light theme on white. It is all in one task, so the change is never painted.
function onWhite(nodes,read){
  const page=document.documentElement,theme=page.dataset.theme,still=document.createElement('style'),scrolled=[]
  // Without its controls a card is shorter, and its column could scroll.
  for(let node=nodes[0].parentElement;node;node=node.parentElement)if(node.scrollHeight>node.clientHeight)scrolled.push([node,node.scrollTop])
  still.textContent=`*,*::before,*::after{transition:none!important;animation:none!important;overflow-anchor:none!important}
[data-figure] :is(${NOT_IN_FIGURE}){display:none!important}`
  document.head.append(still)
  for(const node of nodes)node.dataset.figure=''
  page.dataset.theme='light'
  for(const name of WHITE)page.style.setProperty(name,'#ffffff')
  try{return read()}
  finally{
    for(const name of WHITE)page.style.removeProperty(name)
    if(theme===undefined)delete page.dataset.theme
    else page.dataset.theme=theme
    // The old colours are back before transitions are.
    getComputedStyle(page).color
    for(const node of nodes)delete node.dataset.figure
    for(const [node,top] of scrolled)node.scrollTop=top
    still.remove()
  }
}

const isShown=node=>node.checkVisibility({visibilityProperty:true})&&node.getBoundingClientRect().height>0

/**
 * The figure made by the visible elements among `nodes`, as SVG text. Drawings
 * on white; a 3D scene keeps the theme of the screen, which its canvas has.
 */
export async function figureSvg(nodes){
  // The scene goes first: its labels and legend lie over it on the screen.
  const holdsScene=node=>node.matches('canvas')||Boolean(node.querySelector('canvas'))
  const shown=nodes.filter(isShown).sort((a,b)=>holdsScene(b)-holdsScene(a))
  if(!shown.length)throw new Error('empty figure')
  await loadFormulaFonts(shown)
  const scene=shown.some(holdsScene)
  const read=()=>{
    const boxes=shown.map(node=>node.getBoundingClientRect())
    // The labels over a scene may stick out of it: only drawings and legend set the size.
    const framing=boxes.filter((_,i)=>shown[i].matches('canvas,svg,.scientificLegend')||shown[i].querySelector('canvas,svg'))
    const frame=framing.length?framing:boxes
    const margin=scene||shown.some(node=>node.matches('svg'))?0:MARGIN
    const origin={x:Math.min(...frame.map(b=>b.left))-margin,y:Math.min(...frame.map(b=>b.top))-margin}
    const width=Math.max(...frame.map(b=>b.right))+margin-origin.x,height=Math.max(...frame.map(b=>b.bottom))+margin-origin.y
    const background=paint(getComputedStyle(document.documentElement).getPropertyValue('--gwml-bg-panel').trim()).color
    const body=shown.map((node,i)=>{
      const context={origin,background,scale:1,prefix:`f${i}-`}
      return node instanceof SVGSVGElement?svgElement(node,{...context,at:boxes[i]}):htmlElement(node,context)
    }).join('\n')
    const svg=element('svg',{xmlns:'http://www.w3.org/2000/svg',width,height,viewBox:`0 0 ${width} ${height}`},
      element('rect',{width,height,fill:background})+'\n'+body)
    return {svg,width,height}
  }
  return scene?read():onWhite(shown,read)
}

async function pngBlob({svg,width,height}){
  const address=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
  try{
    const image=new Image()
    image.src=address
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=Math.round(width*PNG_SCALE);canvas.height=Math.round(height*PNG_SCALE)
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG')),'image/png'))
  }finally{URL.revokeObjectURL(address)}
}

/** Saves the figure in a file, `format` being 'svg' or 'png'. */
export async function saveFigure(nodes,format,name){
  const figure=await figureSvg(nodes)
  const blob=format==='png'?await pngBlob(figure):new Blob([figure.svg],{type:'image/svg+xml'})
  const address=URL.createObjectURL(blob),link=document.createElement('a')
  link.href=address
  link.download=`${name}.${format}`
  link.click()
  setTimeout(()=>URL.revokeObjectURL(address),10_000)
}
