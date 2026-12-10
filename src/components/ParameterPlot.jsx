import {useLayoutEffect,useState} from 'react'
import {MathLabel} from './math/MathLabel.jsx'

/**
 * The common frame of the Parâmetros maps: a rectangle that takes the room the
 * stage leaves (no scrolling for the map itself), drawn one svg unit per pixel
 * so text and strokes have the same size in every map, with the same margins,
 * ticks, grid and axis labels.
 */
export const PLOT_MARGIN=Object.freeze({left:54,right:16,top:12,bottom:40})

/**
 * Size of a map. `body` is the element holding the svg (and the table, if
 * any); it sits somewhere inside `.parametersStageBody`, the scrolling stage.
 * The plot takes the free height, and the width up to `maxAspect` × height; a
 * `square` plot (the disk) stays square. With a table, it goes beside the map
 * when the plot stays nearly square there (85 %), and below it otherwise.
 */
export function useParameterPlot(body,{table=false,square=false,maxAspect=2,minHeight=200}={}){
  const [plot,setPlot]=useState({side:false,width:520,height:360})
  useLayoutEffect(()=>{
    const stage=body?.closest('.parametersStageBody')
    if(!body||!stage)return
    const measure=()=>{
      const style=getComputedStyle(stage)
      const top=parseFloat(style.paddingTop),inner=stage.clientHeight-top-parseFloat(style.paddingBottom)
      const contentTop=stage.getBoundingClientRect().top+top-stage.scrollTop
      const box=body.getBoundingClientRect()
      let bottom=box.bottom
      for(const child of stage.children){
        if(child.contains(body)&&child!==body)continue
        bottom=Math.max(bottom,child.getBoundingClientRect().bottom+parseFloat(getComputedStyle(child).marginBottom))
      }
      // What follows the body inside its own ancestors up to the stage.
      for(let node=body;node&&node.parentElement!==stage;node=node.parentElement){
        let sibling=node.nextElementSibling
        while(sibling){bottom=Math.max(bottom,sibling.getBoundingClientRect().bottom+parseFloat(getComputedStyle(sibling).marginBottom));sibling=sibling.nextElementSibling}
      }
      // 16 px of slack: the svg's own margins, and no scrollbar from a pixel too many.
      const free=Math.max(minHeight,Math.floor(inner-(box.top-contentTop)-(bottom-box.bottom)-16))
      // The stage's width, not the body's: the body may shrink to its content.
      const width=stage.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
      // The table's own width (the legend around it stretches when below the map).
      const tableWidth=table?(body.querySelector('.subregionTable')?.offsetWidth??280)+24:0
      const {left,right,top:mt,bottom:mb}=PLOT_MARGIN
      const ph=free-mt-mb
      const side=table&&width-tableWidth-left-right>=.85*ph
      const room=(side?width-tableWidth:width)-left-right
      let pw,h
      if(square){pw=h=Math.max(160,Math.min(ph,room))}
      else{h=Math.max(140,Math.min(ph,room));pw=Math.max(160,Math.min(room,h*maxAspect))}
      const next={side,width:Math.floor(pw+left+right),height:Math.floor(h+mt+mb)}
      // Changes of a few pixels are ignored, so the map cannot shake between two sizes.
      setPlot(previous=>previous.side===next.side&&Math.abs(previous.width-next.width)<=3&&Math.abs(previous.height-next.height)<=3?previous:next)
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(stage)
    for(const child of stage.children)if(!child.contains(body))observer.observe(child)
    const legend=body.querySelector('.parameterDiagramLegend')
    if(legend)observer.observe(legend)
    return ()=>observer.disconnect()
  },[body,table,square,maxAspect,minHeight])
  const {left,right,top,bottom}=PLOT_MARGIN
  return {...plot,plotWidth:plot.width-left-right,plotHeight:plot.height-top-bottom}
}

/** Round values for the ticks of [min, max], about `count` of them. */
export function niceTicks(min,max,count=5){
  if(!(max>min)||!Number.isFinite(min)||!Number.isFinite(max))return []
  const raw=(max-min)/Math.max(1,count),power=10**Math.floor(Math.log10(raw)),unit=raw/power
  const step=(unit<1.5?1:unit<3?2:unit<7?5:10)*power
  const ticks=[]
  for(let value=Math.ceil(min/step-1e-9)*step;value<=max+step*1e-9;value+=step)ticks.push(Math.abs(value)<step*1e-9?0:value)
  return ticks
}

export const tickText=value=>String(Number(value.toPrecision(10)))

/**
 * Frame, grid, ticks and axis labels of a map, drawn in plot coordinates
 * (inside the translate by the margins). `x` and `y` are the value ranges.
 */
export function PlotAxes({width,height,x,y=null,xLabel,yLabel,grid=true,frame=true}){
  // Without y (a line), only the horizontal axis.
  const xTicks=niceTicks(x[0],x[1],Math.max(3,Math.round(width/90)))
  const yTicks=y?niceTicks(y[0],y[1],Math.max(3,Math.round(height/60))):[]
  const px=value=>(value-x[0])/(x[1]-x[0])*width,py=value=>y?(y[1]-value)/(y[1]-y[0])*height:0
  return <g className="parameterPlotAxes" pointerEvents="none">
    {grid&&<g className="parameterPlotGrid">{xTicks.map(value=><path key={'x'+value} d={`M${px(value).toFixed(1)} 0V${height}`}/>)}
      {yTicks.map(value=><path key={'y'+value} d={`M0 ${py(value).toFixed(1)}H${width}`}/>)}</g>}
    {frame&&<rect width={width} height={height} className="parameterPlotFrame"/>}
    <g className="parameterPlotTicks">
      {xTicks.map(value=><g key={'x'+value}><path d={`M${px(value).toFixed(1)} ${height}v5`}/><text x={px(value)} y={height+17} textAnchor="middle">{tickText(value)}</text></g>)}
      {yTicks.map(value=><g key={'y'+value}><path d={`M-5 ${py(value).toFixed(1)}h5`}/><text x="-8" y={py(value)} dy="0.35em" textAnchor="end">{tickText(value)}</text></g>)}
    </g>
    {xLabel&&<foreignObject x={width/2-40} y={height+20} width="80" height="22"><div className="parameterAxisLabel"><MathLabel>{xLabel}</MathLabel></div></foreignObject>}
    {yLabel&&<foreignObject x={-PLOT_MARGIN.left} y={height/2-11} width="22" height="22"><div className="parameterAxisLabel"><MathLabel>{yLabel}</MathLabel></div></foreignObject>}
  </g>
}
