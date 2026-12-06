import {MathLabel} from './math/MathLabel.jsx'

const snapPixels=9
const fmt=value=>value.toPrecision(6).replace(/e([+-]?\d+)/,(_,exponent)=>'\\times 10^{'+Number(exponent)+'}')

export function physicalCursorRange(min,max,left,right){
  return {
    'data-physical-x-min':min,'data-physical-x-max':max,
    'data-physical-x-left':left,'data-physical-x-right':right,
    'aria-keyshortcuts':'ArrowLeft ArrowRight Home End Escape',tabIndex:0,
    'aria-describedby':'physical-cursor-help',
  }
}

export function physicalPointerPosition(event){
  const svg=event.target.closest?.('svg[data-physical-x-min]')
  const transform=svg?.getScreenCTM()
  if(!transform)return null
  const {physicalXMin:min,physicalXMax:max,physicalXLeft:left,physicalXRight:right}=svg.dataset
  const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse())
  if(local.x<Number(left)||local.x>Number(right))return null
  const scale=(Number(max)-Number(min))/(Number(right)-Number(left))
  return {x:Number(min)+(local.x-Number(left))*scale,tolerance:snapPixels*scale/Math.hypot(transform.a,transform.b)}
}

export function PhysicalProfileCursor({cursor,coordinate,x,y,top,bottom}){
  if(!cursor)return null
  const values=cursor.jump?[...new Set([cursor.left[coordinate],cursor.right[coordinate]])]:[cursor.state[coordinate]]
  const cx=x(cursor.x)
  return <g className="physicalCursor" data-physical-cursor="profile" pointerEvents="none">
    <line x1={cx} x2={cx} y1={top} y2={bottom}/>
    {values.map(value=><circle key={value} cx={cx} cy={y(value)} r="4"/>)}
  </g>
}

export function PhysicalDiagramCursor({cursor,x,y,time}){
  return cursor?<circle className="physicalCursor" data-physical-cursor="diagram" pointerEvents="none"
    cx={x(cursor.x)} cy={y(time)} r="5"/>:null
}

export function PhysicalCursorReadout({cursor,keyboard}){
  const stateText=state=>`u = ${state[0].toPrecision(5)}, v = ${state[1].toPrecision(5)}`
  return <div className="physicalCursorReadout" role="group" aria-label="Leitura do cursor">
    <small id="physical-cursor-help" className={cursor?'workspaceVisuallyHidden':undefined}>Use o ponteiro ou as setas para ler os valores nos gráficos.</small>
    <span className="workspaceVisuallyHidden" role="status">{keyboard&&cursor&&<>
      {`x = ${cursor.x.toPrecision(5)}. `}{cursor.jump?<><span>À esquerda</span>{` ${stateText(cursor.left)}. `}<span>À direita</span>{` ${stateText(cursor.right)}.`}</>:stateText(cursor.state)}
    </>}</span>
    {cursor&&<>
      <strong><MathLabel>{'x='+fmt(cursor.x)}</MathLabel></strong>
      {cursor.jump?<>
        <div><span>À esquerda</span><MathLabel>{'u^-='+fmt(cursor.left[0])+',\\quad v^-='+fmt(cursor.left[1])}</MathLabel></div>
        <div><span>À direita</span><MathLabel>{'u^+='+fmt(cursor.right[0])+',\\quad v^+='+fmt(cursor.right[1])}</MathLabel></div>
      </>:<MathLabel>{'u='+fmt(cursor.state[0])+',\\quad v='+fmt(cursor.state[1])}</MathLabel>}
    </>}
  </div>
}
