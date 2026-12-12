import {FitMathBlock,MathLabel} from './math/MathLabel.jsx'
import {validatedKK} from '../math/solution/validatedKK.js'
import {validatedCompositeLiu} from '../math/solution/validatedKR.js'
import {validatedMixedLiu} from '../math/solution/validatedMixedLiu.js'
import {validatedSS} from '../math/solution/validatedSS.js'

const validationLabels={
  SS:'Dois choques validados por Liu',
  RS:'Rarefação validada e choque validado por Liu',
  SR:'Choque validado por Liu e rarefação validada',
  RR:'Duas rarefações validadas',
  RC:'Rarefação e contato validados',
  CR:'Rarefação e contato validados',
  SC:'Choque validado por Liu e contato validado',
  CS:'Choque validado por Liu e contato validado',
  CC:'Dois contatos validados',
}

const num=value=>Number.isFinite(value)?Number(value).toPrecision(5):null
const state=values=>Array.isArray(values)&&values.length===2&&values.every(Number.isFinite)?String.raw`\binom{${num(values[0])}}{${num(values[1])}}`:null
function speedLabels(values){
  const unique=[...new Set(values)]
  let precision=5
  while(precision<17&&new Set(unique.map(value=>value.toPrecision(precision))).size<unique.length)precision++
  return value=>value.toPrecision(precision).replace(/e([+-]?\d+)/,(_,exponent)=>`\\times 10^{${Number(exponent)}}`)
}
const orderedFan=fan=>Array.isArray(fan?.speeds)&&fan.speeds.length>=2&&
  fan.speeds.every((speed,i)=>Number.isFinite(speed)&&(i===0||speed>fan.speeds[i-1]))

function segmentedFormula(candidate,left,right,sonicExample){
  const figure7=candidate.provenance?.figure7
  const single=candidate.kind==='single-wave'
  if(!Array.isArray(candidate.segments)||
    (!figure7&&!single&&!sonicExample&&(candidate.kind==='contact-chain'?candidate.segments.length!==2:candidate.segments.length<3)))return null
  if((figure7||single)&&!candidate.segments.length)return String.raw`V(\xi)=${left}`
  const waves=candidate.segments.map(segment=>{
    if(segment.type==='rarefaction')return orderedFan(segment)?
      {...segment,lo:segment.speeds[0],hi:segment.speeds.at(-1)}:null
    return ['shock','contact'].includes(segment.type)&&Number.isFinite(segment.speed)?
      {...segment,lo:segment.speed,hi:segment.speed}:null
  })
  if(waves.some(wave=>!wave||!state(wave.from)||!state(wave.to)))return null

  const sonicMatch=(speed,edge)=>Math.abs(speed-edge)<=1e-7*(1+Math.max(Math.abs(speed),Math.abs(edge)))
  for(const [i,wave] of waves.entries()){
    if(wave.type!=='shock'||!wave.sonicSide)continue
    const minus=wave.sonicSide==='minus'
    const fan=waves[i+(minus?-1:1)]
    const edge=minus?'hi':'lo'
    if(fan?.type!=='rarefaction'||!sonicMatch(wave.speed,fan[edge]))return null
    fan[edge]=wave.speed
  }

  if(!waves.length)return null
  const texSpeed=speedLabels(waves.flatMap(wave=>[wave.lo,wave.hi]))
  const intervals=[String.raw`${left},&\xi<${texSpeed(waves[0].lo)}`]
  let fanNumber=0
  for(const [i,wave] of waves.entries()){
    const previous=waves[i-1],next=waves[i+1]
    const fan=wave.type==='rarefaction'
    const previousFan=previous?.type==='rarefaction'
    if((fan&&wave.lo>=wave.hi)||(previous&&previous.hi>wave.lo)||
      (previous&&previous.hi===wave.lo&&!previousFan&&!fan))return null
    if(previous&&previous.hi<wave.lo){
      intervals.push(String.raw`${state(wave.from)},&${texSpeed(previous.hi)}${previousFan?'<':'\\le'}\xi<${texSpeed(wave.lo)}`)
    }
    if(fan){
      const lower=previousFan&&previous.hi===wave.lo?'<':'\\le'
      const upper=next&&next.type!=='rarefaction'&&wave.hi===next.lo?'<':'\\le'
      intervals.push(String.raw`R_${++fanNumber}(\xi),&${texSpeed(wave.lo)}${lower}\xi${upper}${texSpeed(wave.hi)}`)
    }
  }
  const last=waves.at(-1)
  intervals.push(String.raw`${right},&\xi${last.type==='rarefaction'?'>':'\\ge'}${texSpeed(last.hi)}`)
  return String.raw`V(\xi)=\begin{cases}${intervals.join('\\\\[7pt]')}\end{cases}`
}

function candidateFormula(candidate,sonicExample=false){
  if(!candidate||candidate.status!=='sampled-candidate')return null
  const left=state(candidate.left??candidate.states?.[0])
  const right=state(candidate.right??candidate.states?.at(-1))
  const middle=state(candidate.middle??candidate.states?.[1])
  if(!left||!right)return null
  if(['composite-chain','contact-chain','transitional-chain','single-wave'].includes(candidate.kind))return segmentedFormula(candidate,left,right,sonicExample)
  if(!middle)return null
  if(candidate.kind==='two-rarefaction'){
    if(candidate.fans?.length!==2||!candidate.fans.every(orderedFan))return null
    const [a,b]=[candidate.fans[0].speeds[0],candidate.fans[0].speeds.at(-1)]
    const [c,d]=[candidate.fans[1].speeds[0],candidate.fans[1].speeds.at(-1)]
    if(b>c)return null
    const texSpeed=speedLabels([a,b,c,d])
    return String.raw`V(\xi)=\begin{cases}${left},&\xi<${texSpeed(a)}\\[7pt]R_1(\xi),&${texSpeed(a)}\le\xi\le${texSpeed(b)}\\[7pt]${middle},&${texSpeed(b)}<\xi<${texSpeed(c)}\\[7pt]R_2(\xi),&${texSpeed(c)}\le\xi\le${texSpeed(d)}\\[7pt]${right},&\xi>${texSpeed(d)}\end{cases}`
  }
  if(candidate.kind==='two-shock'&&candidate.speeds?.length===2&&candidate.speeds.every(Number.isFinite)){
    const [a,b]=candidate.speeds
    if(a>b)return null
    const texSpeed=speedLabels([a,b])
    const plateau=a<b?String.raw`\\[7pt]${middle},&${texSpeed(a)}\le\xi<${texSpeed(b)}`:''
    return String.raw`V(\xi)=\begin{cases}${left},&\xi<${texSpeed(a)}${plateau}\\[7pt]${right},&\xi\ge${texSpeed(b)}\end{cases}`
  }
  if(!Number.isFinite(candidate.shockSpeed)||!Array.isArray(candidate.fanSpeeds)||candidate.fanSpeeds.length<2)return null
  const a=candidate.fanSpeeds[0],b=candidate.fanSpeeds.at(-1),s=candidate.shockSpeed
  if(![a,b].every(Number.isFinite)||a>b)return null
  const texSpeed=speedLabels([a,b,s])
  if(candidate.kind==='rarefaction-shock'&&b<=s){
    const plateau=b<s?String.raw`\\[7pt]${middle},&${texSpeed(b)}\le\xi<${texSpeed(s)}`:''
    return String.raw`V(\xi)=\begin{cases}${left},&\xi<${texSpeed(a)}\\[7pt]R(\xi),&${texSpeed(a)}\le\xi<${texSpeed(b)}${plateau}\\[7pt]${right},&\xi\ge${texSpeed(s)}\end{cases}`
  }
  if(candidate.kind==='shock-rarefaction'&&s<=a){
    const plateau=s<a?String.raw`\\[7pt]${middle},&${texSpeed(s)}\le\xi<${texSpeed(a)}`:''
    return String.raw`V(\xi)=\begin{cases}${left},&\xi<${texSpeed(s)}${plateau}\\[7pt]R(\xi),&${texSpeed(a)}\le\xi<${texSpeed(b)}\\[7pt]${right},&\xi\ge${texSpeed(b)}\end{cases}`
  }
  return null
}

export function physicalCandidateValidation(candidate,p,formula=candidate?candidateFormula(candidate):null){
  if(!candidate||!p||candidate.provenance?.figure7)return null
  if(candidate.kind==='composite-chain')return formula?validatedKK(candidate,p)??validatedCompositeLiu(candidate,p):null
  return candidate.kind==='two-shock'?validatedSS(candidate,p):validatedMixedLiu(candidate,p)
}

export default function PhysicalSolutionExpressions({candidate,solution,p,validation,sonicExample=false}){
  const texSpeed=solution?.kind==='rarefaction'?speedLabels([solution.xiMin,solution.xiMax]):null
  const formula=candidate?candidateFormula(candidate,sonicExample):solution?.kind==='rarefaction'&&solution.states?.length>1?
    String.raw`V(\xi)=\begin{cases}${state([solution.states[0].u,solution.states[0].v])},&\xi<${texSpeed(solution.xiMin)}\\[7pt]R(\xi),&${texSpeed(solution.xiMin)}\le\xi\le${texSpeed(solution.xiMax)}\\${state([solution.states.at(-1).u,solution.states.at(-1).v])},&\xi>${texSpeed(solution.xiMax)}\end{cases}`:null
  const composite=candidate?.kind==='composite-chain'
  const contact=candidate?.kind==='contact-chain'
  const report=validation===undefined?physicalCandidateValidation(candidate,p,formula):validation
  const status=sonicExample?'Exemplo de choque sônico':report?.status==='validated'?
    `${report.pattern} · ${composite?'Validada por Liu':validationLabels[report.pattern]}`:
    candidate?'Cadeia candidata · não certificada':'Órbita selecionada · não certificada'
  return <section className="physicalExpressions" aria-label="Expressões da realização física">
    <div className="physicalExpressionsHeader"><h3>Expressões da realização física</h3><span className="physicalExpressionStatus">{status}</span></div>
    <FitMathBlock>{String.raw`U(x,t)=V(\xi),\quad \xi=\frac{x}{t},\quad t>0`}</FitMathBlock>
    {formula?<div className="physicalExpressionFormula"><FitMathBlock>{formula}</FitMathBlock></div>:<p className="physicalExpressionNote">Não há expressão por trechos validada para a seleção atual. Os estados e as velocidades disponíveis são insuficientes ou não estão ordenados.</p>}
    {candidate?.kind==='single-wave'?formula&&candidate.segments.length>0&&<p className="physicalExpressionNote">{candidate.segments[0].type==='rarefaction'
      ?<><MathLabel>{String.raw`R_1(\xi)`}</MathLabel> representa o perfil do leque calculado numericamente, não uma fórmula fechada.</>
      :'No salto, a expressão usa o traço direito.'}</p>:
      contact?formula&&<p className="physicalExpressionNote">{['RC','CR'].includes(candidate.pattern)&&<>O termo <MathLabel>{String.raw`R_1(\xi)`}</MathLabel> indica o leque numérico. </>}Nos saltos, a expressão usa o traço direito.</p>:
      composite?formula&&<p className="physicalExpressionNote">{candidate.provenance?.figure7
        ?'Nos saltos, a expressão usa o traço direito.'
        :<>Os termos <MathLabel>{String.raw`R_i(\xi)`}</MathLabel> indicam leques numéricos. Cada choque sônico coincide com a borda de um leque. Nos saltos, a expressão usa o traço direito.</>}</p>:
      formula&&(candidate?.kind==='two-shock'?<p className="physicalExpressionNote">Nos saltos, a expressão usa o traço direito.</p>:
        <p className="physicalExpressionNote"><MathLabel>{candidate?.kind==='two-rarefaction'?String.raw`R_1(\xi),R_2(\xi)`:String.raw`R(\xi)`}</MathLabel> {candidate?.kind==='two-rarefaction'?'representam os dois leques calculados numericamente, com extremos compartilhados no estado intermediário.':'representa o perfil do leque calculado numericamente, não uma fórmula fechada.'} {candidate?.shockSpeed!==undefined&&'Nos saltos, a expressão usa o traço direito.'}</p>)}
  </section>
}
