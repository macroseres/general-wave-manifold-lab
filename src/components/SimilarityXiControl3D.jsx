import {useEffect,useMemo,useRef,useState} from 'react'
import {MathLabel} from './math/MathLabel.jsx'
import {MathText} from './math/MathText.jsx'
import {candidatePhysicalGeometry} from '../geometry/physical/riemannCandidatePhysical.js'

const SWEEP_SECONDS=6
const STEPS=400
const fmt=x=>Number(x).toPrecision(5)
const pair=U=>`(${U.map(fmt).join(', ')})`
const kindLabel={jump:'Choque ou contato',rarefaction:'Rarefação',constant:'Estado constante'}

/**
 * ξ=x/t on the Variedade (Plohr, §6). The same ξ drives the x–t diagram and
 * the plane in Estados; here it moves a marker along the chain in W.
 */
export default function SimilarityXiControl3D({candidate,xi,wave,onChange}){
  const range=useMemo(()=>{
    const geometry=candidate?candidatePhysicalGeometry(candidate,{tMax:1}):null
    return geometry&&geometry.xMax>geometry.xMin?{min:geometry.xMin,max:geometry.xMax}:null
  },[candidate])
  const [playing,setPlaying]=useState(false)
  const frame=useRef(0)
  const current=Number.isFinite(xi?.xi)?xi.xi:null
  const step=range?(range.max-range.min)/STEPS:0
  const set=value=>onChange({xi:value,toleranceXi:.6*step,keyboard:false,source:'manifold'})

  useEffect(()=>{
    if(!playing||!range)return undefined
    const span=range.max-range.min
    const from=current!==null&&current<range.max-step?current:range.min
    const start=performance.now()-(from-range.min)/span*SWEEP_SECONDS*1000
    const tick=now=>{
      const t=(now-start)/(SWEEP_SECONDS*1000)
      if(t>=1){onChange({xi:range.max,toleranceXi:0,keyboard:false,source:'manifold'});setPlaying(false);return}
      onChange({xi:range.min+t*span,toleranceXi:0,keyboard:false,source:'manifold'})
      frame.current=requestAnimationFrame(tick)
    }
    frame.current=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame.current)
    // The sweep reads ξ only when it starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[playing,range])
  useEffect(()=>{if(!range)setPlaying(false)},[range])

  if(!candidate||!range)return <p className="similarityXi3DEmpty">Selecione uma cadeia em Estados para percorrer <MathLabel>{String.raw`\xi=x/t`}</MathLabel> na variedade.</p>
  return <div className="similarityXi3D">
    <div className="similarityXi3DHeading">
      <span>Cursor <MathLabel>{String.raw`\xi=x/t`}</MathLabel></span>
      <span className="similarityXi3DActions">
        <button type="button" onClick={()=>setPlaying(value=>!value)} aria-pressed={playing}>{playing?'Pausar':'Percorrer'}</button>
        <button type="button" onClick={()=>{setPlaying(false);onChange(null)}} disabled={current===null&&!playing}>Limpar</button>
      </span>
    </div>
    <input type="range" aria-label="ξ = x/t" min={range.min} max={range.max} step={step}
      value={current??(range.min+range.max)/2} onChange={event=>{setPlaying(false);set(Number(event.target.value))}}/>
    {current===null?<p className="similarityXi3DHint"><MathText>{'Mova o controle ou o cursor do diagrama x–t em Estados; o ponto de '}</MathText><MathLabel>{String.raw`\mathcal W`}</MathLabel> com <MathLabel>{String.raw`\sigma=\xi`}</MathLabel> aparece na cena.</p>
      :wave&&<dl className="stateSolutionReadout" aria-live="polite">
        <div><dt><MathLabel>\xi</MathLabel></dt><dd>{fmt(wave.xi)}</dd></div>
        <div><dt>Trecho</dt><dd>{kindLabel[wave.kind]}</dd></div>
        {wave.kind==='jump'
          ?<><div><dt><MathLabel>{'U_-'}</MathLabel></dt><dd>{pair(wave.left)}</dd></div><div><dt><MathLabel>{'U_+'}</MathLabel></dt><dd>{pair(wave.right)}</dd></div></>
          :<div><dt><MathLabel>U</MathLabel></dt><dd>{pair(wave.state)}</dd></div>}
        {Number.isFinite(wave.sigma)&&<div><dt><MathLabel>\sigma</MathLabel></dt><dd>{fmt(wave.sigma)}<MathText>{wave.kind==='constant'?' (λ mais próximo)':''}</MathText></dd></div>}
        <div><dt>Na cena</dt><dd><MathText>{!wave.point?'Fora da carta finita':wave.kind==='constant'?'Marcador vazado: nenhum ponto de onda tem σ = ξ':wave.certified?'Ponto de onda com σ = ξ':'Ponto de onda sem certificado'}</MathText></dd></div>
      </dl>}
  </div>
}
