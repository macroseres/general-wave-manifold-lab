function axisTicks(min,max){
  const span=max-min
  if(!Number.isFinite(span)||span<=0)return []
  const magnitude=10**Math.floor(Math.log10(span/4))
  const step=[1,2,5,10].map(scale=>scale*magnitude).find(value=>value>=span/4)
  if(!Number.isFinite(step)||step<=0)return []
  const first=Math.ceil(min/step)
  const last=Math.floor(max/step)
  return Array.from({length:Math.min(6,last-first+1)},(_,index)=>(first+index)*step)
}

export function PhysicalXAxis({min,max,x,y}){
  return <g className="physicalAxisTicks" aria-hidden="true">
    {axisTicks(min,max).map(value=><g key={value} transform={`translate(${x(value)} ${y})`}>
        <line y2="5"/>
        <text y="20" textAnchor="middle">{Number(value.toPrecision(6))}</text>
    </g>)}
  </g>
}

export function PhysicalYAxis({min,max,x,y,width}){
  return <g className="physicalAxisTicks physicalYAxisTicks" aria-hidden="true">
    {axisTicks(min,max).map(value=><g key={value} transform={`translate(${x} ${y(value)})`}>
      <line x2="-5"/>
      <line x2={width} className="physicalGridLine"/>
      <text x="-9" y="4" textAnchor="end">{Number(value.toPrecision(6))}</text>
    </g>)}
  </g>
}
