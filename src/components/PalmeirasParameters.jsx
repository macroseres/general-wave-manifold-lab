import {useMemo} from 'react'
import {MathBlock, MathLabel} from './math/MathLabel.jsx'
import {polynomialRow} from './math/formatPolynomial.js'
import {defaultCoefficients,oldWavePreset} from '../math/flux/quadraticFlux.js'
import {palmeirasRepresentatives,palmeirasSubcase,palmeirasSubcaseSlice} from '../math/flux/palmeirasSubcases.js'
import {normalizeQuadraticLinearPart} from '../math/flux/linearNormalization.js'
import {schaefferShearerExamples} from '../experiment/schaefferShearerExamples.js'
import {MapRegionControls,ParameterMapToolbar,zoomView} from './ParameterMapControls.jsx'

const fields = [
  {key:'B1', tex:'b_1=2a_{20}-1', label:'Parâmetro b1'},
  {key:'B2', tex:'b_2=-2b_{02}', label:'Parâmetro b2'},
  ...['a_{10}','a_{01}','b_{10}','b_{01}'].map((coefficient,index)=>{
    const i=index+1
    return {key:`a${i}`, tex:`a_${i}=${coefficient}`, label:`Coeficiente linear a${i}`}
  }),
]
// The case I–IV is the same for every representative of a flux; the letter depends on the direction.
const caseText=representatives=>{
  const cases=new Set(representatives.map(rep=>rep.subcase?.split('-')[0]).filter(Boolean))
  if(cases.size!==1)return 'Fronteira dos casos'
  const [name]=cases
  return representatives.length>1?`Caso ${name} · representantes ${representatives.map(rep=>rep.subcase??'na fronteira').join(', ')}`:`Caso ${name}`
}
const caseColors = {I:'#749be0', II:'#49ae93', III:'#e5ac5c', IV:'#b797df'}
const subcaseColors = {
  'I-A':'#99cef7','I-B':'#4c8bdf','I-C':'#5367be',
  'II-A':'#83d5b8','II-B':'#39aa8c','II-C':'#398966',
  'III-A':'#f0c779','III-B':'#ce8e45','III-C':'#e2a06d',
  IV:caseColors.IV,
}
const symmetricCases = [
  ['I',-Infinity,-1], ['II',-1,0],
  ['III',0,1], ['IV',1,Infinity],
]
const outsideHomogeneous = 'O fluxo atual está fora da forma normal de Palmeiras.'

const mathNumber = (value,digits) => value.toPrecision(digits).replace(/e([+-]?\d+)/,(_,exponent)=>String.raw`\times 10^{${Number(exponent)}}`)

function NormalizedPalmeirasFlux({chart}){
  const q=chart?.coefficients
  return <details className="workspaceSubsection" open>
    <summary>Fluxo após a normalização linear</summary>
    <div className="workspaceSubsectionBody">
      <MathBlock>{String.raw`\begin{aligned}\widetilde U&=(u',v')=U-U_0\\x'&=x-dt\end{aligned}`}</MathBlock>
      <MathBlock>{String.raw`\begin{aligned}\widetilde F(\widetilde U)&=F(U_0+\widetilde U)\\&\quad-F(U_0)-d\widetilde U\end{aligned}`}</MathBlock>
      <MathBlock>{String.raw`\begin{aligned}
        \widetilde F_1&=\tfrac12(b_1+1){u'}^2+\tfrac12{v'}^2\\
        \widetilde F_2&=u'v'-\tfrac12 b_2{v'}^2+cu'
      \end{aligned}`}</MathBlock>
      {q&&<>
        <h3>Fluxo atual normalizado</h3>
        <MathBlock>{String.raw`\begin{aligned}
          \widetilde F_1&=${polynomialRow([[q.a20,"{u'}^2"],[q.a02,"{v'}^2"]])}\\
          \widetilde F_2&=${polynomialRow([[q.b11,"u'v'"],[q.b02,"{v'}^2"],[q.b10,"u'"]])}
        \end{aligned}`}</MathBlock>
      </>}
    </div>
  </details>
}

function readPalmeirasParameters(p){
  if(p.a11!==0 || p.a02!==.5 || p.b20!==0 || p.b11!==1)return null
  return {B1:2*p.a20-1, B2:-2*p.b02, a1:p.a10, a2:p.a01, a3:p.b10, a4:p.b01, c:p.b10-p.a01}
}

export function PalmeirasEditor({p,draft,onEdit,setP}){
  const current = readPalmeirasParameters(p)
  const values = {...(current ?? readPalmeirasParameters(defaultCoefficients)),...draft}
  const c = values.a2===''||values.a3===''?null:Number(values.a3)-Number(values.a2)
  const apply = event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const {B1,B2,a1,a2,a3,a4} = Object.fromEntries(fields.map(({key}) => [key,Number(data.get(key))]))
    if(a3!==a2&&[B1,B2,a1,a2,a3,a4,a3-a2].every(Number.isFinite)){
      setP({...oldWavePreset({B1,B2}),a10:a1,a01:a2,b10:a3,b01:a4})
    }
  }
  const input = ({key,tex,label}) => <label className="sceneNumericRow" key={key}>
    <MathLabel>{tex}</MathLabel>
    <input name={key} aria-label={label} type="number" step="any" required value={values[key]}
      onChange={event => onEdit({[key]:event.target.value})}/>
  </label>
  return <details className="workspaceDisclosure" open>
    <summary>Parâmetros de Palmeiras</summary>
    <div className="statePanelSectionBody">
      {current?.c===0?<p>{outsideHomogeneous}</p>:
        !current&&<p>O fluxo atual está fora da família. O formulário começa com os valores do preset padrão.</p>}
      <form className="palmeirasEditor" onSubmit={apply}>
        <fieldset className="workspaceControlGroup">
          <legend>Parâmetros</legend>
          <div className="parametersCoefficients">{fields.slice(0,2).map(input)}</div>
        </fieldset>
        <p className="parametersFormNote">Fixos: <MathLabel>{String.raw`a_{11}=b_{20}=0,\ a_{02}=\tfrac12,\ b_{11}=1`}</MathLabel>.</p>
        <details className="workspaceSubsection">
          <summary>Parte linear do artigo</summary>
          <div className="workspaceSubsectionBody">
            <div className="parametersCoefficients">{fields.slice(2).map(input)}</div>
            <p className="parametersFormNote">A menos de troca de variáveis só <MathLabel>c=a_3-a_2</MathLabel> importa, e todo <MathLabel>{String.raw`c\ne0`}</MathLabel> equivale a <MathLabel>c=1</MathLabel>.</p>
          </div>
        </details>
        <dl className="parametersDiagnosticList" aria-live="polite">
          <div><dt>{draft?'Prévia':'Fluxo atual'}</dt><dd>
            <MathLabel>{c==null||!Number.isFinite(c)?'c=a_3-a_2':`c=a_3-a_2=${Number(c.toPrecision(12))}`}</MathLabel>
          </dd></div>
        </dl>
        {c===0&&<p role="status">A forma normal de Palmeiras exige <MathLabel>{String.raw`c=a_3-a_2\ne0`}</MathLabel>.</p>}
        <button type="submit" className="parametersPrimaryAction gwmlPrimaryAction" disabled={c===0||c==null||!Number.isFinite(c)}>Aplicar fluxo de Palmeiras</button>
      </form>
    </div>
  </details>
}

/** Radii of the b1 × b2 map; the map stays centred on (0,0), its axis of symmetry. */
export function palmeirasWindow(p,view){
  const current=readPalmeirasParameters(p)
  return {center:[0,0],span:view?.span??[Math.max(10,Math.abs(current?.B1??0)*1.15),Math.max(4,Math.abs(current?.B2??0)*1.15)]}
}

export function PalmeirasMapControls({p,view,onView}){
  const {center,span}=palmeirasWindow(p,view)
  return <MapRegionControls axes={['b_1','b_2']} center={center} span={span} onSpan={next=>onView({span:next})} onCenter={()=>onView(null)}
    note="O mapa fica centrado em (0, 0): a reta b₁ = 0 e a faixa b₂ = 0 são os eixos de simetria."/>
}

function PalmeirasMap({current,representatives,draft,onPick,span}){
  const [xRadius,yRadius] = span
  const fractions = [-1,-.5,0,.5,1]
  const x = fraction => 46+(fraction+1)*260
  const y = fraction => 18+(1-fraction)*109
  const tick = value => Number(value.toPrecision(4)).toString()
  const rows = Array.from({length:161}, (_,i)=>1-i/80)
  const slices = rows.map(level=>({y:y(level),...palmeirasSubcaseSlice(level*yRadius)}))
  const boundedX = value=>x(Math.max(-1,Math.min(1,value/xRadius)))
  const sliceEdge = (levels,project) => levels.map(slice=>[boundedX(project(slice)),slice.y].join(',')).join(' ')
  const preview = [draft?.B1,draft?.B2].every(value=>value!=null&&value!==''&&Number.isFinite(Number(value)))
    ? [Number(draft.B1),Number(draft.B2)] : null
  const pick = event => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const fx = (event.clientX-bounds.left)/bounds.width
    const fy = (event.clientY-bounds.top)/bounds.height
    const onZeroLine = Math.abs(fx-.5)*bounds.width <= 4
    const onSymmetricLine = Math.abs(fy-.5)*bounds.height <= 4
    onPick({B1:onZeroLine?'0':tick((2*fx-1)*xRadius),B2:onSymmetricLine?'0':tick((1-2*fy)*yRadius)})
  }
  return <div className="palmeirasMapPanel">
    <header className="palmeirasMapHeader">
      <div>
        <h2>Mapa <MathLabel>{String.raw`b_1\times b_2`}</MathLabel></h2>
        <p><MathLabel>{String.raw`c\ne0,\ b_2\ne0`}</MathLabel> · Subcasos da dobra sônica</p>
      </div>
      {current||representatives.length?<dl className="palmeirasCurrent" aria-live="polite">
        <dt>Fluxo atual</dt><dd>
          {current&&<MathLabel>{String.raw`(b_1,b_2)=(${tick(current.B1)},\ ${tick(current.B2)}),\quad c=${tick(current.c)}`}</MathLabel>}
          <span>{representatives.length?caseText(representatives):'Fronteira dos subcasos'}</span>
        </dd>
      </dl>:<p>O fluxo atual não tem coincidência elíptica: fica fora da família de Palmeiras.</p>}
    </header>
    <div className="parameterDiagramLegend" aria-label="Regiões do mapa">
      {Object.entries(subcaseColors).map(([region,color])=>
        <span key={region}><i style={{background:color}}/>Caso {region}</span>)}
      <span><i className="schaefferExcludedLegend"/><MathLabel>b_1=0</MathLabel>
        · Cônica degenerada</span>
    </div>
    <svg className="schaefferShearerMap palmeirasMap" viewBox="0 0 620 286" role="group" aria-label="Mapa b₁ × b₂ da família de Palmeiras">
        {Object.entries(subcaseColors).map(([region,color])=><polygon key={region} data-subcase={region}
          fill={color} fillOpacity=".58"
          points={sliceEdge(slices,slice=>slice.bands[region][0])+' '+sliceEdge(slices.toReversed(),slice=>slice.bands[region][1])}/>)}
        {slices[0].boundaries.map((_,i)=><polyline key={i} data-boundary={i}
          points={sliceEdge(slices,slice=>slice.boundaries[i])} fill="none" stroke="currentColor" opacity=".55"/>)}
      <rect x={x(-1)} y={y(1)} width="520" height="218" fill="none" stroke="currentColor" opacity=".35"/>
      {fractions.map(fraction => <g key={fraction}>
        <path d={`M${x(fraction)} ${y(1)}V${y(-1)} M${x(-1)} ${y(fraction)}H${x(1)}`}
          stroke="currentColor" opacity={fraction===0?.65:.2}/>
        <text x={x(fraction)} y={y(-1)+18} textAnchor="middle">{tick(fraction*xRadius)}</text>
        <text x={x(-1)-8} y={y(fraction)} textAnchor="end" dominantBaseline="middle">{tick(fraction*yRadius)}</text>
      </g>)}
      <foreignObject x="576" y="224" width="36" height="25"><MathLabel>b_1</MathLabel></foreignObject>
      <foreignObject x="6" y="0" width="30" height="24"><MathLabel>b_2</MathLabel></foreignObject>
      <line className="palmeirasZeroLine" x1={x(0)} x2={x(0)} y1={y(1)} y2={y(-1)} stroke="currentColor" strokeWidth="2" strokeDasharray="5 3"/>
      <g className="palmeirasSymmetricSlice" role="group" aria-label="Recorte simétrico b₂ = 0 · Casos I–IV" pointerEvents="none">
        {symmetricCases.map(([region,left,right])=>{
          const x1=boundedX(left), x2=boundedX(right)
          return <g key={region} data-symmetric-case={region}>
            <line x1={x1} x2={x2} y1={y(0)} y2={y(0)} stroke={caseColors[region]} strokeWidth="5"/>
            {x2-x1>=19&&<text x={(x1+x2)/2} y={y(0)+15} textAnchor="middle">{region}</text>}
          </g>
        })}
        {[-1,0,1].map(b1=><circle key={b1} cx={boundedX(b1)} cy={y(0)} r="3"/>)}
      </g>
      <g pointerEvents="none">
        <rect className="palmeirasMirror" x={x(-1)} y={y(1)} width="520" height={y(0)-y(1)}/>
        <text className="coincidenceFormMirrorLabel" x={x(1)-8} y={y(1)+16} textAnchor="end">espelho de b₂ &lt; 0</text>
      </g>
      <rect className="palmeirasMapTarget" x={x(-1)} y={y(1)} width="520" height="218" fill="transparent"
        onClick={pick} aria-hidden="true"/>
      {schaefferShearerExamples.map(({id,label,B1,B2})=>{
        const region=palmeirasSubcase(B1,B2)
        const description=`${label} · (${B1}, ${B2}) · Caso ${region}`
        const choose=()=>onPick({B1:String(B1),B2:String(B2)})
        return <circle key={id} className="palmeirasPresetMarker" fill={subcaseColors[region]}
          cx={boundedX(B1)} cy={y(B2/yRadius)} r="4" data-preset={label} role="button" tabIndex={0} aria-label={description}
          onClick={choose} onKeyDown={event=>{
            if(event.key==='Enter'||event.key===' '){event.preventDefault();choose()}
          }}><title>{description}</title></circle>
      })}
      {representatives.filter(rep=>Math.abs(rep.B1)<=xRadius&&Math.abs(rep.B2)<=yRadius).map(rep=><g key={rep.index} pointerEvents="none" transform={`translate(${x(rep.B1/xRadius)} ${y(rep.B2/yRadius)})`}>
        <path d="M0 -8 L8 0 L0 8 L-8 0 Z" fill="none" stroke="#f2c14e" strokeWidth="2.5"/>
        {representatives.length>1&&<text x="10" y="-8" className="coincidenceRepresentativeIndex">{rep.index}</text>}
        <title>{`Representante ${rep.index}: ${rep.subcase?`caso ${rep.subcase}`:'fronteira'}`}</title>
      </g>)}
      {current&&<circle className="palmeirasMapPoint" cx={x(current.B1/xRadius)} cy={y(current.B2/yRadius)} r="5"/>}
      {preview&&Math.abs(preview[0])<=xRadius&&Math.abs(preview[1])<=yRadius&&
        <circle className="schaefferSelectedMarker" cx={x(preview[0]/xRadius)} cy={y(preview[1]/yRadius)} r="8"/>}
    </svg>
    <div className="palmeirasMapFooter">
      <div className="parametersPointLegend" aria-label="Identificação dos pontos">
        <span><i className="palmeirasAppliedKey"/>Fluxo atual</span>
        <span><i className="coincidenceRepresentativeKey"/>{representatives.length>1?'Representantes do fluxo atual':'Representante do fluxo atual'}</span>
        <span><i className="parametersPointLegendInspected"/>Prévia</span>
        <span><i className="palmeirasPresetKey"/>Presets</span>
        <span>Faixa horizontal · <MathLabel>b_2=0</MathLabel></span>
      </div>
      <p>Clique no mapa para preencher os dois parâmetros. O fluxo muda ao aplicar.</p>
    </div>
  </div>
}

export function PalmeirasStage({p,draft,onPick,view,onView}){
  const current=readPalmeirasParameters(p)
  const representatives=useMemo(()=>palmeirasRepresentatives(p),[p])
  const {center,span}=palmeirasWindow(p,view)
  return <section className="parametersStage" aria-label="Mapa de Palmeiras">
    <ParameterMapToolbar label="mapa de Palmeiras" onZoom={factor=>onView({span:zoomView({span},center,factor).span})} onCenter={()=>onView(null)}
      title={<>Palmeiras · <MathLabel>{String.raw`b_1\times b_2`}</MathLabel></>}/>
    <div className="parametersStageBody">
      {current?.c===0?<div role="status">
        <h2>{outsideHomogeneous}</h2>
        <p><MathLabel>c=a_3-a_2=0</MathLabel>. A forma normal de Palmeiras exige <MathLabel>{String.raw`c\ne0`}</MathLabel>.</p>
      </div>:<PalmeirasMap current={current} representatives={representatives} draft={draft} onPick={onPick} span={span}/>}
    </div>
  </section>
}

export default function PalmeirasAnalysis({p}){
  const current=readPalmeirasParameters(p)
  const chart=current?normalizeQuadraticLinearPart(p):null
  const centerTex=chart?.center.map(value=>mathNumber(value,4)).join(', ')
  return <><section className="parametersPanel palmeirasFormulaPanel">
    <h2>Forma normal de Palmeiras</h2>
    <MathBlock>{String.raw`\begin{aligned}F_1&=\tfrac12(b_1+1)u^2+\tfrac12v^2\\&\quad+a_1u+a_2v\\F_2&=uv-\tfrac12 b_2v^2+a_3u+a_4v\end{aligned}`}</MathBlock>
    <details className="workspaceSubsection">
      <summary>Correspondência com os coeficientes do fluxo</summary>
      <div className="workspaceSubsectionBody"><MathBlock>{String.raw`\begin{aligned}
      a_{20}&=\tfrac12(b_1+1)\\
      b_{02}&=-\tfrac12 b_2\\
      a_{11}&=0, & a_{02}&=\tfrac12\\
      b_{20}&=0, & b_{11}&=1\\
      a_{10}&=a_1, & a_{01}&=a_2\\
      b_{10}&=a_3, & b_{01}&=a_4
      \end{aligned}`}</MathBlock>
      <p>Centro da normalização linear para <MathLabel>{String.raw`b_1\ne0`}</MathLabel></p>
      <MathBlock>{String.raw`\begin{aligned}
        U_0&=(u_0,v_0),\\
        u_0&=\frac{a_4-a_1+b_2a_2}{b_1},\\
        v_0&=-a_2,\\
        d&=(b_1+1)u_0+a_1\\
         &=u_0-b_2v_0+a_4.
      \end{aligned}`}</MathBlock>
      {chart?<p>Centro do fluxo atual <MathLabel>{`U_0=(${centerTex})`}</MathLabel>
        {' · '}Velocidade de referência <MathLabel>{`d=${mathNumber(chart.speed,7)}`}</MathLabel></p>:
        current&&<p>Centro da normalização indisponível para o fluxo atual.</p>}
      <p><MathLabel>c=a_3-a_2</MathLabel></p></div>
    </details>
    <details className="workspaceSubsection">
      <summary>Forma normal de coincidência elíptica</summary>
      <div className="workspaceSubsectionBody">
        <p>Depois da normalização linear, o fluxo de Palmeiras é a forma elíptica da seção Δ = 0, com os mesmos coeficientes:</p>
        <MathBlock>{String.raw`\begin{aligned}a_{20}&=\tfrac12(b_1+1)\\b_{02}&=-\tfrac12b_2\\b_{10}&=c\end{aligned}`}</MathBlock>
        <p>O tipo da coincidência é <MathLabel>{String.raw`\delta=-16\,b_1^2`}</MathLabel>: elíptico, e degenerado em <MathLabel>{String.raw`b_1=0`}</MathLabel>.</p>
        <p>A escala <MathLabel>{String.raw`U=cV`}</MathLabel> com <MathLabel>{String.raw`t'=t/c`}</MathLabel> leva todo <MathLabel>{String.raw`c\ne0`}</MathLabel> a <MathLabel>{String.raw`c=1`}</MathLabel>, e o espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> identifica <MathLabel>{'b_2'}</MathLabel> com <MathLabel>{'-b_2'}</MathLabel>: a menos de troca de variáveis, a família depende de <MathLabel>{String.raw`(b_1,b_2)`}</MathLabel> e de <MathLabel>{String.raw`c=0`}</MathLabel> ou não.</p>
      </div>
    </details>
    <NormalizedPalmeirasFlux chart={chart}/>
  </section>
  <PalmeirasCases p={p}/></>
}

/** The current flux's case and its representatives on the b1 × b2 map. */
function PalmeirasCases({p}){
  const representatives=useMemo(()=>palmeirasRepresentatives(p),[p])
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Fluxo atual</span>
    <h2>Caso e direções invariantes</h2>
    {representatives.length?<>
      <p>{caseText(representatives)}.</p>
      <ol className="coincidenceRepresentatives">{representatives.map(rep=><li key={rep.index}>
        <MathLabel>{String.raw`(b_1,b_2)=(${mathNumber(rep.B1,5)},\ ${mathNumber(rep.B2,5)})`}</MathLabel>
        <span>{rep.subcase?`Caso ${rep.subcase}`:'Fronteira dos subcasos'}</span>
      </li>)}</ol>
    </>:<p>O fluxo atual não tem coincidência elíptica, ou suas direções invariantes são excepcionais.</p>}
    <small>Um representante por direção invariante real da parte quadrática. Em 2000 fluxos aleatórios, o caso I–IV foi o mesmo para todos os representantes de um fluxo (I, II e III com três direções invariantes, IV com uma), e os três representantes dos casos I–III tiveram as três letras A, B e C. A letra depende da direção levada ao eixo <MathLabel>u</MathLabel>, não só do fluxo. O algarismo é o caso de Schaeffer–Shearer da parte quadrática do fluxo (o umbílico com <MathLabel>c=0</MathLabel>).</small>
  </section>
}
