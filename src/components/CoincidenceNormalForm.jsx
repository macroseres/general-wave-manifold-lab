import {useMemo} from 'react'
import {MathBlock, MathLabel} from './math/MathLabel.jsx'
import {MapRegionControls,ParameterMapToolbar,zoomView} from './ParameterMapControls.jsx'
import {classifyFluxConic} from '../math/flux/conicClassification.js'
import {conicCategory,matchesConicTarget} from '../math/flux/parameterDiagram.js'
import {normalizeSchaefferShearer} from '../math/flux/schaefferShearerNormalization.js'
import {coincidenceFormFlux,coincidenceFormKeys,coincidenceForms,coincidenceLinearKey,quadraticTypeOf,readCoincidenceForm,reduceToCoincidenceForms} from '../math/flux/coincidenceNormalForms.js'

// Normal forms by the type of the coincidence locus Δ=0 (elliptic, hyperbolic,
// parabolic), written with the flux's own coefficients. The Palmeiras and
// Schaeffer–Shearer sections stay separate.
const colors={compacto:'#56b68c',vazio:'#7d8796',hiperbólico:'#e8aa62',parabólico:'#77b9e9',retas:'#c79adf',degenerado:'#e17d88'}
const categoryLabels={compacto:'Elipse / ponto',vazio:'Sem pontos reais',hiperbólico:'Hipérbole / retas concorrentes',parabólico:'Parábola',retas:'Retas paralelas / reta',degenerado:'Outras degenerações'}
const kindNames={elliptic:'elíptica',hyperbolic:'hiperbólica',parabolic:'parabólica'}
const a02Value={elliptic:'\\tfrac12',hyperbolic:'-\\tfrac12',parabolic:'0'}
// Elliptic and hyperbolic forms: b10 is a choice and b02 >= 0 up to a change of variables.
const isFolded=kind=>kind!=='parabolic'
const b10Choices={
  elliptic:['uma elipse','um ponto'],
  hyperbolic:['uma hipérbole','duas retas concorrentes'],
}
const deltaTex={elliptic:'\\delta=-16\\,(2a_{20}-1)^2<0',hyperbolic:'\\delta=16\\,(2a_{20}-1)^2>0',parabolic:'\\delta\\equiv0'}
const texName=key=>`${key[0]}_{${key.slice(1)}}`
const fieldsOf=kind=>coincidenceFormKeys(kind).map(key=>({key,tex:texName(key),label:`Coeficiente ${key}`}))
const linearKeys=['a10','a01','b10','b01']
const defaultsOf=kind=>({a20:2,b02:kind==='parabolic'?1:.5,[coincidenceLinearKey(kind)]:1})
const tick=value=>Number(value.toPrecision(4)).toString()
const texNumber=value=>Number(value.toPrecision(5)).toString().replace(/e([+-]?\d+)/,(_,e)=>String.raw`\times10^{${Number(e)}}`)
const finite=(kind,values)=>fieldsOf(kind).every(({key})=>values[key]!==''&&values[key]!=null&&Number.isFinite(Number(values[key])))
const numbers=(kind,values)=>Object.fromEntries(fieldsOf(kind).map(({key})=>[key,Number(values[key])]))
// The complete normal form, quadratic and linear part, in TeX.
const formTex={
  elliptic:String.raw`\begin{aligned}F_1&=a_{20}u^2+\tfrac12v^2\\F_2&=uv+b_{02}v^2+b_{10}u\end{aligned}`,
  hyperbolic:String.raw`\begin{aligned}F_1&=a_{20}u^2-\tfrac12v^2\\F_2&=uv+b_{02}v^2+b_{10}u\end{aligned}`,
  parabolic:String.raw`\begin{aligned}F_1&=a_{20}u^2+a_{01}v\\F_2&=uv+b_{02}v^2\end{aligned}`,
}

/**
 * Window of the a20 × b02 map. Without a stored view it is centred on a20=1/2,
 * where the quadratic type degenerates, and wide enough for the current flux
 * and the preview.
 */
export function coincidenceFormWindow(kind,p,draft,view){
  const current=readCoincidenceForm(kind,p)
  const values=coincidenceFormValues(kind,p,draft)
  const preview=draft&&finite(kind,values)?numbers(kind,values):null
  const X=Math.max(4,Math.abs((current?.a20??.5)-.5)*1.15,Math.abs((preview?.a20??.5)-.5)*1.15)
  const Y=Math.max(4,Math.abs(current?.b02??0)*1.15,Math.abs(preview?.b02??0)*1.15)
  return {center:view?.center??[.5,0],span:view?.span??[X,Y],current,preview,values}
}

export function coincidenceFormValues(kind,p,draft){
  const values={...(readCoincidenceForm(kind,p)??defaultsOf(kind)),...draft}
  // b10 is a choice: any b10 != 0 is b10 = 1 up to the scale U = lambda V.
  return isFolded(kind)?{...values,b10:Number(values.b10)===0?0:1}:values
}

export function CoincidenceFormEditor({kind,p,draft,onEdit,setP,view,onView}){
  const mapWindow=coincidenceFormWindow(kind,p,draft,view)
  const form=coincidenceForms[kind]
  const current=readCoincidenceForm(kind,p)
  const values=coincidenceFormValues(kind,p,draft)
  const ready=finite(kind,values)
  const [quadraticFields,linearFields]=[fieldsOf(kind).slice(0,2),fieldsOf(kind).slice(2)]
  const linearKey=coincidenceLinearKey(kind)
  const elliptic=isFolded(kind)
  const outside=elliptic&&current&&(current.b02<0||![0,1].includes(current.b10))
  const apply=event=>{event.preventDefault();if(ready)setP(coincidenceFormFlux(kind,numbers(kind,values)))}
  const row=({key,tex,label})=><label className="sceneNumericRow" key={key}>
    <MathLabel>{tex}</MathLabel>
    <input name={key} aria-label={label} type="number" step="any" required value={values[key]} onChange={event=>onEdit({[key]:event.target.value})}/>
  </label>
  const zeroLinear=linearKeys.filter(key=>key!==linearKey).map(texName).join('=')
  return <><details className="workspaceDisclosure" open>
    <summary>Parâmetros da forma {kindNames[kind]}</summary>
    <div className="statePanelSectionBody">
      {!current&&<p>O fluxo atual não está escrito nesta forma. O formulário começa com valores de exemplo; o painel principal mostra como reduzir o fluxo atual.</p>}
      {outside&&<p>O fluxo atual está nesta forma, mas fora do domínio normalizado <MathLabel>{String.raw`b_{02}\ge0,\ b_{10}\in\{0,1\}`}</MathLabel>. O painel principal mostra o representante.</p>}
      <form className="palmeirasEditor" onSubmit={apply}>
        <fieldset className="workspaceControlGroup">
          <legend>Parâmetros</legend>
          <div className="parametersCoefficients">{quadraticFields.map(row)}{!elliptic&&linearFields.map(row)}</div>
          {elliptic&&<div className="parametersChoice" role="radiogroup" aria-label="Parte linear b10">
            <label><input type="radio" name={`${kind}B10`} checked={values.b10!==0} onChange={()=>onEdit({b10:1})}/><span>Genérico · <MathLabel>{String.raw`b_{10}=1`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> é {b10Choices[kind][0]}</span></label>
            <label><input type="radio" name={`${kind}B10`} checked={values.b10===0} onChange={()=>onEdit({b10:0})}/><span>Umbílico · <MathLabel>{String.raw`b_{10}=0`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> são {b10Choices[kind][1]}</span></label>
          </div>}
        </fieldset>
        <p className="parametersFormNote">Fixos: <MathLabel>{String.raw`a_{11}=b_{20}=0,\ a_{02}=${a02Value[kind]},\ b_{11}=1`}</MathLabel> e <MathLabel>{`${zeroLinear}=0`}</MathLabel>.</p>
        {elliptic
          ?<p className="parametersFormNote">A escala <MathLabel>{String.raw`U=\lambda V`}</MathLabel>, <MathLabel>{String.raw`t'=t/\lambda`}</MathLabel> divide a parte linear por <MathLabel>{String.raw`\lambda`}</MathLabel>, então todo <MathLabel>{String.raw`b_{10}\ne0`}</MathLabel> equivale a <MathLabel>{String.raw`b_{10}=1`}</MathLabel>; o espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> identifica <MathLabel>{'b_{02}'}</MathLabel> com <MathLabel>{'-b_{02}'}</MathLabel>.</p>
          :<p className="parametersFormNote">Translação de estados e referencial móvel <MathLabel>{String.raw`x'=x-dt`}</MathLabel> anulam os outros três coeficientes lineares.</p>}
        {kind==='parabolic'&&<p className="parametersFormNote">Com <MathLabel>{String.raw`b_{02}\ne0`}</MathLabel>, uma escala em <MathLabel>v</MathLabel> leva a <MathLabel>{String.raw`b_{02}=1`}</MathLabel>; <MathLabel>{String.raw`b_{02}=0`}</MathLabel> é uma degeneração a mais.</p>}
        <button type="submit" className="parametersPrimaryAction gwmlPrimaryAction" disabled={!ready}>Aplicar forma {kindNames[kind]}</button>
        <small className="parametersFormNote">{form.label}: <MathLabel>{deltaTex[kind]}</MathLabel></small>
      </form>
    </div>
  </details>
  <MapRegionControls axes={['a_{20}','b_{02}']} center={mapWindow.center} span={mapWindow.span}
    onSpan={span=>onView({center:mapWindow.center,span})} onCenter={()=>onView(null)}
    note="Sem janela própria, o mapa fica centrado em a₂₀ = ½, onde o tipo quadrático degenera."/>
  </>
}

export function CoincidenceFormStage({kind,p,draft,view,onView,filter,onFilter,onPick}){
  const {center,span,current,preview,values}=coincidenceFormWindow(kind,p,draft,view)
  const elliptic=isFolded(kind)
  // Every real invariant direction gives a representative, numbered as in the analysis column.
  const representatives=useMemo(()=>elliptic?reduceToCoincidenceForms(p,1e-8).map((rep,index)=>rep.available&&rep.kind===kind?{...rep.parameters,index:index+1}:null).filter(Boolean):[],[elliptic,p,kind])
  return <section className="parametersStage" aria-label={'Mapa da forma '+kindNames[kind]}>
    <ParameterMapToolbar label="mapa da forma normal" onZoom={factor=>onView(zoomView({span},center,factor))} onCenter={()=>onView(null)}
      filter={filter} onFilter={elliptic?undefined:onFilter} title={<>Forma {kindNames[kind]} · <MathLabel>{'a_{20}\\times b_{02}'}</MathLabel></>}/>
    <div className="parametersStageBody">
      <CoincidenceFormMap kind={kind} current={current} representatives={representatives} values={values} preview={preview} center={center} span={span} filter={elliptic?'all':filter} onPick={onPick}/>
    </div>
  </section>
}

/**
 * Off a20 = 1/2 the type of Delta = 0 is constant in each normal form, so the
 * elliptic map is a plain parameter picker: it marks the parabolic line and the
 * mirror half b02 < 0. The other forms still colour the coincidence conic.
 */
function CoincidenceFormMap({kind,current,representatives,values,preview,center,span,filter,onPick}){
  const elliptic=isFolded(kind)
  const linearKey=coincidenceLinearKey(kind)
  const linear=finite(kind,values)?numbers(kind,values):{...defaultsOf(kind),...current}
  const linearValue=linear[linearKey]
  const [X,Y]=span,[cx,cy]=center
  const n=41,size=369
  const cells=useMemo(()=>{
    if(elliptic)return []
    const out=[]
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const a20=cx-X+(i+.5)*2*X/n,b02=cy+Y-(j+.5)*2*Y/n
      const type=classifyFluxConic(coincidenceFormFlux(kind,{a20,b02,[linearKey]:linearValue})).type
      out.push({i,j,a20,b02,type,category:conicCategory(type)})
    }
    return out
  },[elliptic,kind,X,Y,cx,cy,linearKey,linearValue])
  const position=(a20,b02)=>[(a20-cx+X)/(2*X)*size,(cy+Y-b02)/(2*Y)*size]
  const inside=(a20,b02)=>Math.abs(a20-cx)<=X&&Math.abs(b02-cy)<=Y
  const present=[...new Set(cells.map(cell=>cell.category))]
  const mirrorTop=Math.max(0,Math.min(size,position(cx,0)[1]))
  const pick=event=>{
    const matrix=event.currentTarget.getScreenCTM()
    if(!matrix)return
    const q=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
    const fx=(q.x-50)/size,fy=(q.y-16)/size
    if(fx<0||fx>1||fy<0||fy>1)return
    onPick({a20:tick(cx+(2*fx-1)*X),b02:tick(cy+(1-2*fy)*Y)})
  }
  const marker=(point,shape)=>point&&inside(point.a20,point.b02)&&<g transform={`translate(${position(point.a20,point.b02).join(' ')})`} pointerEvents="none">{shape}</g>
  return <div className="coincidenceFormMapPanel">
    {elliptic?<>
      <div className="parametersSectionHeading"><h2>{coincidenceForms[kind].label} · parâmetros <MathLabel>{String.raw`(a_{20},b_{02})`}</MathLabel></h2></div>
      <p>Fora de <MathLabel>{String.raw`a_{20}=\tfrac12`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> é sempre {b10Choices[kind][0]} (<MathLabel>{String.raw`b_{10}=1`}</MathLabel>) ou, no umbílico (<MathLabel>{String.raw`b_{10}=0`}</MathLabel>), {b10Choices[kind][1]}: o mapa só escolhe os parâmetros. A metade <MathLabel>{String.raw`b_{02}<0`}</MathLabel> repete <MathLabel>{String.raw`b_{02}>0`}</MathLabel> pelo espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel>.</p>
    </>:<>
      <div className="parametersSectionHeading"><h2>{coincidenceForms[kind].label} · tipo de <MathLabel>{String.raw`\Delta=0`}</MathLabel></h2></div>
      <p>Corte em <MathLabel>{String.raw`${texName(linearKey)}=${tick(linear[linearKey])}`}</MathLabel>, o coeficiente linear que resta.</p>
      <div className="parameterDiagramLegend">{present.map(key=><span key={key}><i style={{background:colors[key]}}/>{categoryLabels[key]}</span>)}</div>
    </>}
    <svg className="parameterDiagram coincidenceFormMap" viewBox="0 0 440 440" role="group" aria-label={`Mapa a₂₀ × b₀₂ da forma ${kindNames[kind]}`} onClick={pick}>
      <g transform="translate(50 16)">
        {elliptic
          ?<g pointerEvents="none">
            <rect width={size} height={size} className="coincidenceFormDomain"/>
            {mirrorTop<size&&<><rect y={mirrorTop} width={size} height={size-mirrorTop} className="coincidenceFormMirror"/>
              <text x={size-8} y={size-10} textAnchor="end" className="coincidenceFormMirrorLabel">espelho de b₀₂ &gt; 0</text></>}
            {inside(cx,0)&&<line x1="0" x2={size} y1={mirrorTop} y2={mirrorTop} className="coincidenceFormAxis"/>}
          </g>
          :<g shapeRendering="crispEdges">{cells.map(cell=><rect key={`${cell.i}-${cell.j}`} x={cell.i*9} y={cell.j*9} width="9" height="9" fill={colors[cell.category]} fillOpacity={filter==='all'||matchesConicTarget(cell.type,filter)?1:.16}><title>{`a₂₀=${tick(cell.a20)}, b₀₂=${tick(cell.b02)}: ${cell.type}`}</title></rect>)}</g>}
        <rect width={size} height={size} fill="none" stroke="#b5c9d5" pointerEvents="none"/>
        {kind!=='parabolic'&&inside(.5,cy)&&<g pointerEvents="none" className={`coincidenceFormZeroLine${elliptic?" isOnDark":""}`}><line x1={position(.5,0)[0]} x2={position(.5,0)[0]} y1="0" y2={size} stroke={elliptic?'#77b9e9':'#14252b'} strokeWidth="3" strokeDasharray="6 4"/><text x={position(.5,0)[0]+6} y="14" fill={elliptic?'#77b9e9':'#14252b'}>a₂₀ = ½ · {elliptic?'parabólica':'δ = 0'}</text></g>}
        {representatives?.map(rep=><g key={rep.index}>{marker(rep,<><path d="M0 -8 L8 0 L0 8 L-8 0 Z" fill="none" stroke="#f2c14e" strokeWidth="2.5"/>{representatives.length>1&&<text x="10" y="-8" className="coincidenceRepresentativeIndex">{rep.index}</text>}</>)}</g>)}
        {marker(current,<><circle r="6" fill="none" stroke="#14252b" strokeWidth="5"/><circle r="6" fill="none" stroke="#fff" strokeWidth="2"/></>)}
        {marker(preview,<><rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#14252b" strokeWidth="5"/><rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#fff" strokeWidth="2"/></>)}
      </g>
      <g fill="currentColor" fontSize="10">{[0,.25,.5,.75,1].map(f=><g key={f}><text x={50+size*f} y="400" textAnchor="middle">{tick(cx-X+2*X*f)}</text><text x="42" y={20+size*f} textAnchor="end">{tick(cy+Y-2*Y*f)}</text></g>)}</g>
      <foreignObject x="200" y="408" width="60" height="28"><div className="parameterAxisLabel"><MathLabel>{'a_{20}'}</MathLabel></div></foreignObject>
      <foreignObject x="0" y="186" width="34" height="28"><div className="parameterAxisLabel"><MathLabel>{'b_{02}'}</MathLabel></div></foreignObject>
    </svg>
    <div className="parametersPointLegend" aria-label="Identificação dos pontos">
      <span><i className="palmeirasAppliedKey"/>Fluxo atual</span>
      {elliptic&&<span><i className="coincidenceRepresentativeKey"/>{representatives?.length>1?'Representantes do fluxo atual':'Representante do fluxo atual'}</span>}
      <span><i className="parametersPointLegendInspected"/>Prévia</span>
    </div>
    <p className="parameterMapHint">Clique no mapa para preencher <MathLabel>{'a_{20}'}</MathLabel> e <MathLabel>{'b_{02}'}</MathLabel>. O fluxo muda ao aplicar.</p>
  </div>
}

const umbilicLabels={umbilic:'fronteira II–III','I–II':'fronteira I–II','III–IV':'fronteira III–IV'}
const umbilicText=chart=>umbilicLabels[chart.region]??`caso ${chart.region}`

/**
 * b10 = 0 puts an umbilic point (J = 0) at the origin. In the elliptic form it is
 * isolated, the Schaeffer–Shearer slice; in the hyperbolic one it sits where the
 * two lines of Delta = 0 cross, between sectors of complex eigenvalues.
 */
const hyperbolicUmbilicOf=rep=>Boolean(rep?.available&&rep.kind==='hyperbolic'&&rep.parameters.b10===0)
function HyperbolicUmbilicNote(){
  return <p>Umbílico (<MathLabel>{String.raw`J=0`}</MathLabel>) no cruzamento das duas retas de <MathLabel>{String.raw`\Delta=0`}</MathLabel>, entre setores de autovalores complexos (<MathLabel>{String.raw`\Delta<0`}</MathLabel>). Não é Schaeffer–Shearer, que tem <MathLabel>{String.raw`\Delta\ge0`}</MathLabel>.</p>
}
function umbilicOf(rep){
  if(!rep?.available||rep.kind!=='elliptic'||rep.parameters.b10!==0)return null
  const chart=normalizeSchaefferShearer(rep.flux)
  return chart.status==='ready'?chart:null
}

/**
 * What the current flux is up to a change of variables: the type of Delta = 0,
 * its normal-form representative and, on the umbilic slice, the
 * Schaeffer–Shearer case. Shown first in the Fluxo analysis.
 */
export function FluxInvariants({p,onOpenForm,onOpenUmbilic}){
  const type=useMemo(()=>quadraticTypeOf(p,1e-8),[p])
  const representatives=useMemo(()=>reduceToCoincidenceForms(p,1e-8),[p])
  const rep=representatives.find(item=>item.available)
  const umbilic=useMemo(()=>umbilicOf(rep),[rep])
  const linearKey=rep&&coincidenceLinearKey(rep.kind)
  return <section className="parametersPanel parametersInvariants">
    <span className="parametersEyebrow">Invariantes</span>
    <h2>O fluxo a menos de troca de variáveis</h2>
    <p>Coincidência <strong>{kindNames[type]}</strong>: o tipo de <MathLabel>{String.raw`\Delta=0`}</MathLabel> não muda com a troca de variáveis.</p>
    {rep?<>
      <p>Representante na forma {kindNames[rep.kind]}{representatives.length>1?` (1 de ${representatives.filter(item=>item.available).length})`:''}:</p>
      <ul className="parametersStateMoves">
        <li><MathLabel>{String.raw`a_{20}=${texNumber(rep.parameters.a20)},\quad b_{02}=${texNumber(rep.parameters.b02)}`}</MathLabel></li>
        <li><MathLabel>{String.raw`${texName(linearKey)}=${texNumber(rep.parameters[linearKey])}`}</MathLabel></li>
      </ul>
    </>:<p>Sem representante: as direções invariantes da parte quadrática são excepcionais.</p>}
    {hyperbolicUmbilicOf(rep)&&<HyperbolicUmbilicNote/>}
    {umbilic&&<p>Umbílico isolado, {umbilicText(umbilic)} de Schaeffer–Shearer, <MathLabel>{String.raw`(a,b)=(${texNumber(umbilic.a)},\ ${texNumber(umbilic.b)})`}</MathLabel>.</p>}
    <div className="parametersButtonRow">
      <button type="button" onClick={()=>onOpenForm(rep?.kind??type)}>Abrir na forma {kindNames[rep?.kind??type]}</button>
      {umbilic&&<button type="button" onClick={onOpenUmbilic}>Abrir Schaeffer–Shearer</button>}
    </div>
  </section>
}

function CurrentFluxReduction({kind,p,onApply,onPreview,onSelectKind,onOpenUmbilic}){
  const type=useMemo(()=>quadraticTypeOf(p,1e-8),[p])
  const representatives=useMemo(()=>type===kind?reduceToCoincidenceForms(p,1e-8):[],[p,type,kind])
  // b10 = 0 is the Schaeffer–Shearer slice: Delta = 0 shrinks to an isolated umbilic point.
  const umbilic=useMemo(()=>kind==='elliptic'?umbilicOf(representatives.find(item=>item.available)):null,[kind,representatives])
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Fluxo atual</span>
    <h2>Redução à forma {kindNames[kind]}</h2>
    {type!==kind?<>
      <p>A parte quadrática do fluxo atual tem coincidência <strong>{kindNames[type]}</strong>. A troca de estados preserva o tipo de <MathLabel>{String.raw`\Delta=0`}</MathLabel>, então ele não se reduz a esta forma.</p>
      <button type="button" onClick={()=>onSelectKind(type)}>Abrir a forma {kindNames[type]}</button>
    </>:<>
      <p>Um representante por direção invariante real da parte quadrática. A troca de estados <MathLabel>{String.raw`U=AV+U_0`}</MathLabel> no referencial <MathLabel>{String.raw`x'=x-dt`}</MathLabel> leva <MathLabel>F</MathLabel> a <MathLabel>{String.raw`A^{-1}F(AV+U_0)-dV`}</MathLabel>, a menos de constante.</p>
      {hyperbolicUmbilicOf(representatives.find(item=>item.available))&&<div className="parametersUmbilicNote" role="note"><HyperbolicUmbilicNote/></div>}
      {umbilic&&<div className="parametersUmbilicNote" role="note">
        <p>Com <MathLabel>{String.raw`b_{10}=0`}</MathLabel> a elipse <MathLabel>{String.raw`\Delta=0`}</MathLabel> se reduz a um ponto: o fluxo tem um umbílico isolado, {umbilicText(umbilic)} de Schaeffer–Shearer, <MathLabel>{String.raw`(a,b)=(${texNumber(umbilic.a)},\ ${texNumber(umbilic.b)})`}</MathLabel>.</p>
        {onOpenUmbilic&&<button type="button" onClick={onOpenUmbilic}>Abrir Schaeffer–Shearer</button>}
      </div>}
      <ol className="coincidenceRepresentatives">{representatives.map((rep,index)=><li key={index}>
        {rep.available?<>
          <MathLabel>{String.raw`a_{20}=${texNumber(rep.parameters.a20)},\quad b_{02}=${texNumber(rep.parameters.b02)}`}</MathLabel>
          <MathLabel>{String.raw`${texName(coincidenceLinearKey(kind))}=${texNumber(rep.parameters[coincidenceLinearKey(kind)])}`}</MathLabel>
          <MathLabel>{String.raw`A=\begin{pmatrix}${texNumber(rep.A[0][0])}&${texNumber(rep.A[0][1])}\\${texNumber(rep.A[1][0])}&${texNumber(rep.A[1][1])}\end{pmatrix}`}</MathLabel>
          <MathLabel>{String.raw`U_0=(${texNumber(rep.translation[0])},\ ${texNumber(rep.translation[1])})`}</MathLabel>
          <MathLabel>{String.raw`d=${texNumber(rep.speed)}${rep.scale!==1?String.raw`,\quad k=${texNumber(rep.scale)}`:''}`}</MathLabel>
          <div className="parametersButtonRow"><button type="button" onClick={()=>onApply(rep)}>Aplicar este representante</button><button type="button" onClick={()=>onPreview(rep)} title="Preenche A, U₀, d e k em Transformar para ver a comparação antes de aplicar">Ver em Transformar</button></div>
        </>:<span>Direção excepcional (<MathLabel>{{'b11=0':'b_{11}=0','2a20=b11':'2a_{20}=b_{11}','a20=1/2':String.raw`a_{20}=\tfrac12`}[rep.reason]}</MathLabel> após a rotação): não leva a esta forma.</span>}
      </li>)}</ol>
      <small>Redução numérica. Aplicar um representante troca as coordenadas de estado e o referencial: velocidades e posições no plano <MathLabel>(x,t)</MathLabel> ficam deslocadas de <MathLabel>d</MathLabel>, e os estados de Riemann vão junto, como em Transformar.</small>
    </>}
  </section>
}

/** Analysis column of a Δ=0 section: the normal form and the current flux reduced to it. */
export default function CoincidenceFormAnalysis({kind,p,onApply,onPreview,onSelectKind,onOpenUmbilic}){
  return <>
    <div className="parametersAnalysisStack">
      <section className="parametersPanel">
        <span className="parametersEyebrow">Forma normal</span>
        <h2>{coincidenceForms[kind].label}</h2>
        <MathBlock>{formTex[kind]}</MathBlock>
        <p>Tipo da parte quadrática de <MathLabel>{String.raw`\Delta`}</MathLabel>: <MathLabel>{String.raw`\delta=B^2-4AC`}</MathLabel>, com <MathLabel>{deltaTex[kind]}</MathLabel>.</p>
        <details className="workspaceSubsection"><summary>Por que esta forma é genérica</summary><div className="workspaceSubsectionBody">
          <p>Leva-se uma direção invariante da parte quadrática ao eixo <MathLabel>u</MathLabel> (<MathLabel>{String.raw`b_{20}=0`}</MathLabel>), um cisalhamento anula <MathLabel>{String.raw`a_{11}`}</MathLabel> e uma escala dá <MathLabel>{String.raw`b_{11}=1`}</MathLabel> e <MathLabel>{String.raw`a_{02}\in\{\tfrac12,-\tfrac12,0\}`}</MathLabel>. O sinal de <MathLabel>{String.raw`a_{02}b_{11}`}</MathLabel> não muda e decide o tipo.</p>
          {kind==='parabolic'
            ?<p>A coincidência parabólica tem codimensão 1: resta um parâmetro quadrático, <MathLabel>{'a_{20}'}</MathLabel>. Duas das três direções invariantes levam a esta forma; a terceira tem <MathLabel>{String.raw`b_{11}=0`}</MathLabel>.</p>
            :<p>A classe é aberta: seis coeficientes quadráticos menos as quatro dimensões de <MathLabel>{String.raw`GL(2)`}</MathLabel> deixam dois parâmetros, <MathLabel>{String.raw`(a_{20},b_{02})`}</MathLabel>. A troca <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> identifica <MathLabel>{'b_{02}'}</MathLabel> com <MathLabel>{'-b_{02}'}</MathLabel>, e cada direção invariante real dá um representante. A reta <MathLabel>{String.raw`a_{20}=\tfrac12`}</MathLabel> já é parabólica.</p>}
          {kind==='parabolic'
            ?<p>Parte linear: a translação <MathLabel>{String.raw`U=U_0+V`}</MathLabel> e o referencial móvel <MathLabel>{String.raw`x'=x-dt`}</MathLabel> somam três parâmetros e anulam <MathLabel>{String.raw`a_{10},b_{10},b_{01}`}</MathLabel>. O termo <MathLabel>{String.raw`a_{01}v`}</MathLabel> não muda com a translação, porque <MathLabel>{String.raw`\partial_vF_1`}</MathLabel> não depende do estado.</p>
            :<p>Parte linear: a translação <MathLabel>{String.raw`U=U_0+V`}</MathLabel> e o referencial móvel <MathLabel>{String.raw`x'=x-dt`}</MathLabel> somam três parâmetros e anulam <MathLabel>{String.raw`a_{10},a_{01},b_{01}`}</MathLabel>; resta <MathLabel>{String.raw`b_{10}`}</MathLabel>, o <MathLabel>{String.raw`\rho`}</MathLabel> do referencial móvel. Como <MathLabel>{String.raw`\Delta`}</MathLabel> não depende de <MathLabel>d</MathLabel> e a translação só desloca a cônica, restam <MathLabel>{String.raw`(a_{20},b_{02},b_{10})`}</MathLabel>.</p>}
          {isFolded(kind)&&<p>A escala <MathLabel>{String.raw`U=\lambda V`}</MathLabel> com <MathLabel>{String.raw`t'=t/\lambda`}</MathLabel> mantém a parte quadrática e divide a linear por <MathLabel>{String.raw`\lambda`}</MathLabel>; com <MathLabel>{String.raw`\lambda=b_{10}`}</MathLabel>, fica <MathLabel>{String.raw`b_{10}=1`}</MathLabel>. O espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> dá <MathLabel>{String.raw`b_{02}\ge0`}</MathLabel>. A forma {kindNames[kind]} tem então dois parâmetros, <MathLabel>{String.raw`(a_{20},b_{02})`}</MathLabel>, e uma escolha: genérico (<MathLabel>{String.raw`b_{10}=1`}</MathLabel>) ou umbílico (<MathLabel>{String.raw`b_{10}=0`}</MathLabel>, <MathLabel>{String.raw`J(0)=0`}</MathLabel>{kind==='elliptic'?', Schaeffer–Shearer':', no cruzamento das retas'}).{kind==='elliptic'&&<> É a família de Palmeiras normalizada: <MathLabel>{String.raw`b_1=2a_{20}-1`}</MathLabel>, <MathLabel>{String.raw`b_2=-2b_{02}`}</MathLabel>, <MathLabel>{String.raw`c=b_{10}`}</MathLabel>, e <MathLabel>{String.raw`\delta=-16b_1^2`}</MathLabel>.</>}</p>}
        </div></details>
      </section>
      <CurrentFluxReduction kind={kind} p={p} onApply={onApply} onPreview={onPreview} onSelectKind={onSelectKind} onOpenUmbilic={onOpenUmbilic}/>
    </div>
  </>
}
