import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {MathBlock, MathLabel} from './math/MathLabel.jsx'
import {MathText,SvgMathText} from './math/MathText.jsx'
import TablerNavIcon from './TablerNavIcon.jsx'
import {PLOT_MARGIN,PlotAxes,useParameterPlot,usePlotPan,usePlotWheel} from './ParameterPlot.jsx'
import {useWorkspacePreference} from '../hooks/useWorkspacePreference.js'
import {MapRegionControls,ParameterMapToolbar,zoomView} from './ParameterMapControls.jsx'
import {fluxInvariants} from './ParametersComparison.jsx'
import {curveSignature,describeBifurcation,describeBogdanovTakens,describeDoubleSonic,describeHysteresis,describeInflection,orderTokens,signatureKey} from '../geometry/state/curveHierarchy.js'
import {computeSubregions,diskChart} from '../geometry/state/curveHierarchySubregions.js'
import {rasterSubregions} from '../geometry/state/curveHierarchyRaster.js'
import {MapReadout} from './ParameterMapReadout.jsx'
import {MapSummary,PointLegend,currentMarkerShape,previewMarkerShape,representativeMarkerShape,representativesLabel} from './ParameterMapMarkers.jsx'
import {normalizeSchaefferShearer} from '../math/flux/schaefferShearerNormalization.js'
import {coincidenceFormFlux,coincidenceFormKeys,coincidenceForms,coincidenceLinearKey,quadraticTypeOf,readCoincidenceForm,reduceToCoincidenceForms} from '../math/flux/coincidenceNormalForms.js'

// Normal forms by the type of the coincidence locus Δ=0 (elliptic, hyperbolic,
// parabolic), written with the flux's own coefficients. The Palmeiras and
// Schaeffer–Shearer sections stay separate.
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
function coincidenceFormWindow(kind,p,draft,view){
  const current=readCoincidenceForm(kind,p)
  const values=coincidenceFormValues(kind,p,draft)
  const preview=draft&&finite(kind,values)?numbers(kind,values):null
  const X=Math.max(4,Math.abs((current?.a20??.5)-.5)*1.15,Math.abs((preview?.a20??.5)-.5)*1.15)
  const Y=Math.max(4,Math.abs(current?.b02??0)*1.15,Math.abs(preview?.b02??0)*1.15)
  return {center:view?.center??[.5,0],span:view?.span??[X,Y],current,preview,values}
}

function coincidenceFormValues(kind,p,draft){
  const values={...(readCoincidenceForm(kind,p)??defaultsOf(kind)),...draft}
  // b10 is a choice: any b10 != 0 is b10 = 1 up to the scale U = lambda V.
  const bit=value=>Number(value)===0?0:1
  // The parabolic b02 and a01 are choices too, up to the v-scale and U = lambda V.
  return isFolded(kind)?{...values,b10:bit(values.b10)}:{...values,b02:bit(values.b02),a01:bit(values.a01)}
}

export function CoincidenceFormEditor({kind,p,draft,onEdit,setP,view,onView}){
  const mapWindow=coincidenceFormWindow(kind,p,draft,view)
  const form=coincidenceForms[kind]
  const current=readCoincidenceForm(kind,p)
  const values=coincidenceFormValues(kind,p,draft)
  const ready=finite(kind,values)
  const quadraticFields=fieldsOf(kind).slice(0,2)
  const linearKey=coincidenceLinearKey(kind)
  const elliptic=isFolded(kind)
  const outside=current&&(elliptic?current.b02<0||![0,1].includes(current.b10):![0,1].includes(current.b02)||![0,1].includes(current.a01)||current.a20>0&&current.a20<1)
  const apply=event=>{event.preventDefault();if(ready)setP(coincidenceFormFlux(kind,numbers(kind,values)))}
  const row=({key,tex,label})=><label className="sceneNumericRow" key={key}>
    <MathLabel>{tex}</MathLabel>
    <input name={key} aria-label={label} type="number" step="any" required value={values[key]} onChange={event=>onEdit({[key]:event.target.value})}/>
  </label>
  const zeroLinear=linearKeys.filter(key=>key!==linearKey).map(texName).join('=')
  return <><details className="workspaceDisclosure" open>
    <summary>{`Parâmetros da forma ${kindNames[kind]}`}</summary>
    <div className="statePanelSectionBody">
      {!current&&<p>O fluxo atual não está escrito nesta forma. O formulário começa com valores de exemplo; o painel principal mostra como reduzir o fluxo atual.</p>}
      {outside&&<p>O fluxo atual está nesta forma, mas fora do domínio normalizado <MathLabel>{elliptic?String.raw`b_{02}\ge0,\ b_{10}\in\{0,1\}`:String.raw`a_{20}\notin(0,1),\ b_{02},a_{01}\in\{0,1\}`}</MathLabel>. O painel principal mostra o representante.</p>}
      <form className="palmeirasEditor" onSubmit={apply}>
        <fieldset className="workspaceControlGroup">
          <legend>Parâmetros</legend>
          <div className="parametersCoefficients">{quadraticFields.filter(field=>elliptic||field.key==='a20').map(row)}</div>
          {elliptic&&<div className="parametersChoice" role="radiogroup" aria-label="Parte linear b10">
            <label><input type="radio" name={`${kind}B10`} checked={values.b10!==0} onChange={()=>onEdit({b10:1})}/><span>Genérico · <MathLabel>{String.raw`b_{10}=1`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> é {b10Choices[kind][0]}</span></label>
            <label><input type="radio" name={`${kind}B10`} checked={values.b10===0} onChange={()=>onEdit({b10:0})}/><span>Umbílico · <MathLabel>{String.raw`b_{10}=0`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> são {b10Choices[kind][1]}</span></label>
          </div>}
          {!elliptic&&<>
            <div className="parametersChoice" role="radiogroup" aria-label="Coeficiente b02">
              <label><input type="radio" name="parabolicB02" checked={values.b02!==0} onChange={()=>onEdit({b02:1})}/><span>Genérico · <MathLabel>{String.raw`b_{02}=1`}</MathLabel></span></label>
              <label><input type="radio" name="parabolicB02" checked={values.b02===0} onChange={()=>onEdit({b02:0})}/><span>Degenerado · <MathLabel>{String.raw`b_{02}=0`}</MathLabel></span></label>
            </div>
            <div className="parametersChoice" role="radiogroup" aria-label="Parte linear a01">
              <label><input type="radio" name="parabolicA01" checked={values.a01!==0} onChange={()=>onEdit({a01:1})}/><span><MathLabel>{String.raw`a_{01}=1`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> é uma parábola</span></label>
              <label><input type="radio" name="parabolicA01" checked={values.a01===0} onChange={()=>onEdit({a01:0})}/><span><MathLabel>{String.raw`a_{01}=0`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> é uma reta dupla</span></label>
            </div>
          </>}
        </fieldset>
        <p className="parametersFormNote">Fixos: <MathLabel>{String.raw`a_{11}=b_{20}=0,\ a_{02}=${a02Value[kind]},\ b_{11}=1`}</MathLabel> e <MathLabel>{`${zeroLinear}=0`}</MathLabel>.</p>
        {elliptic
          ?<p className="parametersFormNote">A escala <MathLabel>{String.raw`U=\lambda V`}</MathLabel>, <MathLabel>{String.raw`t'=t/\lambda`}</MathLabel> divide a parte linear por <MathLabel>{String.raw`\lambda`}</MathLabel>, então todo <MathLabel>{String.raw`b_{10}\ne0`}</MathLabel> equivale a <MathLabel>{String.raw`b_{10}=1`}</MathLabel>; o espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> identifica <MathLabel>{'b_{02}'}</MathLabel> com <MathLabel>{'-b_{02}'}</MathLabel>.</p>
          :<p className="parametersFormNote">A escala em <MathLabel>v</MathLabel> leva <MathLabel>{String.raw`b_{02}\ne0`}</MathLabel> a 1, e <MathLabel>{String.raw`U=\lambda V`}</MathLabel>, <MathLabel>{String.raw`t'=t/\lambda`}</MathLabel> leva <MathLabel>{String.raw`a_{01}\ne0`}</MathLabel> a 1. Os dois representantes trocam por <MathLabel>{String.raw`a_{20}\mapsto a_{20}/(2a_{20}-1)`}</MathLabel>.</p>}
        <button type="submit" className="parametersPrimaryAction gwmlPrimaryAction" disabled={!ready}>{`Aplicar forma ${kindNames[kind]}`}</button>
        <small className="parametersFormNote">{form.label}: <MathLabel>{deltaTex[kind]}</MathLabel></small>
      </form>
    </div>
  </details>
  <MapRegionControls axes={['a_{20}','b_{02}']} center={mapWindow.center} span={mapWindow.span} linked={!elliptic}
    axisControls={elliptic?undefined:<p className="parametersSidebarHint">Reta em <MathLabel>{'a_{20}'}</MathLabel></p>}
    onSpan={span=>onView({center:mapWindow.center,span})} onCenter={()=>onView(null)}
    note="Sem janela própria, o mapa fica centrado em a₂₀ = ½, onde o tipo quadrático degenera."/>
  </>
}

/**
 * The subregion maps take a few seconds (level 3 evaluates a resultant along
 * ext E for every sample), so they run in a worker; only the result for the
 * current request is shown, and a newer request stops the older one.
 */
// Fine maps already computed, by request: going back to a window is immediate.
const subregionCache=new Map()
const remember=(request,data)=>{
  subregionCache.set(request,data)
  if(subregionCache.size>24)subregionCache.delete(subregionCache.keys().next().value)
}

function useSubregions(request){
  const [result,setResult]=useState(null)
  useEffect(()=>{
    if(!request||subregionCache.has(request))return
    const parsed=JSON.parse(request)
    let done=false
    const finish=(data,final)=>{
      if(done)return
      if(final){done=true;remember(request,data)}
      setResult({request,data:final?data:{...data,preliminary:true}})
    }
    // A plane gets two workers at once: a coarse map to show soon, and the
    // fine one that replaces it.
    const passes=parsed.type==='line'?[false]:[true,false]
    const workers=[]
    let timer
    try{
      for(const quick of passes){
        const worker=new Worker(new URL('../geometry/state/curveHierarchy.worker.js',import.meta.url),{type:'module'})
        workers.push(worker)
        worker.onmessage=({data})=>{finish(data.result,!quick);worker.terminate()}
        worker.onerror=()=>{worker.terminate();if(!quick)finish(computeSubregions(parsed),true)}
        worker.postMessage({id:0,request:parsed,quick})
      }
    }catch{
      timer=setTimeout(()=>finish(computeSubregions(parsed),true),30)
    }
    return ()=>{for(const worker of workers)worker.terminate();clearTimeout(timer)}
  },[request])
  return subregionCache.get(request)??(result?.request===request?result.data:null)
}

/**
 * Picture of the regions of a raster map: one sample per pixel of an image
 * of cols × rows, in the region colours (or only `only`, in white, for the
 * highlight). Null without a DOM.
 */
function regionImage({cols,rows,grid},colour,only=null){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=cols;canvas.height=rows
  const context=canvas.getContext('2d')
  if(!context)return null
  const image=context.createImageData(cols,rows),data=image.data
  const rgb=new Map()
  for(let k=0;k<grid.length;k++){
    const region=grid[k]
    if(!region||(only&&region!==only))continue
    let value=rgb.get(region)
    if(!value){
      const hex=only?'#ffffff':colour(region)
      value=[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16))
      rgb.set(region,value)
    }
    data[4*k]=value[0];data[4*k+1]=value[1];data[4*k+2]=value[2];data[4*k+3]=only?40:140
  }
  context.putImageData(image,0,0)
  return canvas.toDataURL()
}

export function CoincidenceFormStage({kind,p,draft,view,onView,onPick}){
  const {center,span,current,preview,values}=coincidenceFormWindow(kind,p,draft,view)
  const elliptic=isFolded(kind)
  // Subregions of the curve hierarchy (levels 1 to 3), for the discrete choices in the drawer.
  const {b10,b02,a01}=values
  // The folded forms can show the whole plane in a disk; zoom sets its scale.
  const [diskView,setDiskView]=useWorkspacePreference('parameters.formDisk',false)
  const disk=useMemo(()=>elliptic&&diskView?{center:center[0],scale:Math.max(span[0],span[1])}:null,[elliptic,diskView,center,span])
  // With the disk on, ＋ and − magnify its picture (per form); the computed map stays.
  const [lenses,setLenses]=useState({})
  const lens=lenses[kind]??noLens
  const setLens=next=>setLenses(old=>({...old,[kind]:typeof next==='function'?next(old[kind]??noLens):next}))
  const zoom=factor=>disk
    ?setLenses(old=>{const from=old[kind]??noLens;return {...old,[kind]:clampLens({...from,k:from.k/factor})}})
    :onView(zoomView({span},center,factor))
  const recentre=()=>{setLens(noLens);onView(null)}
  // The wheel on the window: zoom about the cursor. The folded maps follow it
  // at once; the line waits until the wheel rests (each window is a new
  // computation in a worker).
  const wheelWindow=useRef({factor:1,timer:0})
  const latest=useRef(null)
  latest.current={center,span,onView}
  useEffect(()=>()=>clearTimeout(wheelWindow.current.timer),[])
  const windowZoom=(factor,fx,fy)=>{
    const pending=wheelWindow.current
    pending.factor*=factor;pending.fx=fx;pending.fy=fy
    clearTimeout(pending.timer)
    const apply=()=>{
      const {center:[cx,cy],span:[X,Y],onView:apply}=latest.current,f=pending.factor
      pending.factor=1
      const bound=value=>Math.max(1e-6,Math.min(1e12,value))
      const a=cx+(2*pending.fx-1)*X,b=cy+(1-2*pending.fy)*Y,X2=bound(X/f),Y2=bound(Y/f)
      apply({center:[a-(2*pending.fx-1)*X2,b-(1-2*pending.fy)*Y2],span:[X2,Y2]})
    }
    if(elliptic)apply()
    else pending.timer=setTimeout(apply,220)
  }
  // Numbers in the request (its cache key) to 9 digits: ＋ then − may come back
  // with a rounding difference, and should find the same cached map.
  const key=request=>JSON.stringify(request,(_,value)=>typeof value==='number'?Number(value.toPrecision(9)):value)
  // The folded maps compute their regions on screen (CoincidenceFormMap); the line in a worker.
  const subregions=useSubregions(elliptic?null:key({type:'line',kind,b02,a01,range:[center[0]-span[0],center[0]+span[0]]}))
  // Every real invariant direction gives a representative, numbered as in the analysis column.
  const representatives=useMemo(()=>reduceToCoincidenceForms(p,1e-8).map((rep,index)=>rep.available&&rep.kind===kind?{...rep.parameters,index:index+1}:null).filter(Boolean),[p,kind])
  // The subregion table can be hidden, like the physical column in Estados.
  const [showTable,setShowTable]=useWorkspacePreference('parameters.subregionTable',true)
  const tableTool=<div className="workspaceToolbarGroup" role="group" aria-label="Sub-regiões">
    {elliptic&&<button type="button" title={diskView?'Voltar à janela retangular':'Compactificar o plano (a₂₀, b₀₂) num disco: o bordo é o infinito'}
      aria-label="Plano compactificado no disco" aria-pressed={diskView} className={diskView?'active':''}
      onClick={()=>setDiskView(value=>!value)}><TablerNavIcon name="disk"/></button>}
    <button type="button" title={showTable?'Ocultar a tabela de sub-regiões':'Mostrar a tabela de sub-regiões ao lado do mapa'}
      aria-label="Tabela de sub-regiões" aria-pressed={showTable} className={showTable?'active':''}
      onClick={()=>setShowTable(value=>!value)}><TablerNavIcon name="index"/></button>
  </div>
  return <section className="parametersStage" aria-label={'Mapa da forma '+kindNames[kind]}>
    <ParameterMapToolbar label="mapa da forma normal" onZoom={zoom} onCenter={recentre} tools={tableTool}
      title={<>{`Forma ${kindNames[kind]} · `}<MathLabel>{elliptic?'a_{20}\\times b_{02}':'a_{20}'}</MathLabel></>}/>
    <div className="parametersStageBody">
      {elliptic
        ?<CoincidenceFormMap kind={kind} showTable={showTable} disk={disk} lens={disk?lens:noLens} onLens={setLens} onWindowZoom={windowZoom} onWindow={onView} b10={b10} current={current} representatives={representatives} preview={preview} center={center} span={span} onPick={onPick}/>
        :<ParabolicLine subregions={subregions} showTable={showTable} choice={{b02,a01}} current={current} representatives={representatives} preview={preview} center={center} span={span} onWindow={onView} onWindowZoom={windowZoom} onPick={onPick}/>}
    </div>
  </section>
}

/**
 * Off a20 = 1/2 the type of Delta = 0 is constant in each normal form, so the
 * elliptic and hyperbolic maps are plain parameter pickers: they mark the
 * parabolic line a20 = 1/2 and the mirror half b02 < 0.
 */
const subregionColors=['#3f6f8f','#7a5a92','#3f8068','#93703c','#8f3f56','#5d6f2f']

const groupBoundaries=(boundaries=[])=>{
  const groups=new Map()
  for(const {a20,description} of boundaries)groups.set(description,[...(groups.get(description)??[]),a20])
  return [...groups].map(([description,values])=>({description,values}))
}

const SubregionPending=()=><div className="parameterDiagramLegend"><span className="parametersSubregionScope">Calculando sub-regiões…</span></div>

/** Legend of the subregions; on a line, also its boundary values. */
// One row per region: the counts that tell the levels apart. A dash marks a
// level that is undefined there (J made of lines, a degenerate Hys).
const regionCounts=signature=>{
  const J=signature.inflection,BT=signature.bogdanovTakens,H=signature.hysteresis
  const value=x=>x===null||x===undefined?'—':x
  return J?.lines!==undefined||!J?null:[J.poles,J.contacts,value(BT?.poles),value(H?.poles),value(H?.onJ)]
}

function SubregionLegend({subregions,choice,highlight=null,onHighlight}){
  const rows=subregions.regions.map(region=>({region,counts:regionCounts(region.signature)}))
  const swatch=region=><i style={{background:subregionColors[(region.index-1)%subregionColors.length]}}/>
  const title=region=>[region.description,region.bifurcation,region.bogdanovTakens,region.hysteresis,region.order].join('\n')
  return <div className="parameterDiagramLegend parameterDiagramLegend--regions" aria-label="Sub-regiões da hierarquia de curvas">
    {rows.every(row=>row.counts)?<table className="subregionTable">
      <thead>
        <tr><th rowSpan="2"/><th colSpan="2"><MathText>{'𝒥'}</MathText></th><th><MathText>{'𝓑𝓣±'}</MathText></th><th colSpan="2"><MathText>{'𝓗ys±'}</MathText></th><th rowSpan="2" title="ordem cíclica das direções especiais ao longo de z, a menos de rotação e reflexão">ordem em <MathLabel>z</MathLabel></th></tr>
        <tr><th title="direções em que 𝒥 vai ao infinito"><MathText>{'∞'}</MathText></th><th title="contatos: pontos de 𝒲 onde 𝒥 encontra ℰ"><MathText>{'∩ ℰ'}</MathText></th><th title="direções em que 𝓑𝓣± vai ao infinito"><MathText>{'∞'}</MathText></th><th title="direções em que 𝓗ys± vai ao infinito"><MathText>{'∞'}</MathText></th><th title="pontos de 𝒲 onde 𝓗ys± encontra 𝒥"><MathText>{'∩ 𝒥'}</MathText></th></tr>
      </thead>
      <tbody>{rows.map(({region,counts})=><tr key={region.key} title={title(region)} className={region.index===highlight?'isHighlighted':undefined}
        onMouseEnter={()=>onHighlight?.(region.index)} onMouseLeave={()=>onHighlight?.(null)}>
        <th scope="row">{swatch(region)}{region.index}</th>{counts.map((count,k)=><td key={k}>{count}</td>)}
        <td className="subregionOrder"><MathLabel>{orderTokens(region.signature.order?.[4]??'').join('\\;')}</MathLabel></td>
      </tr>)}</tbody>
    </table>:rows.map(({region})=><span key={region.key} title={title(region)} className={region.index===highlight?'isHighlighted':undefined}
      onMouseEnter={()=>onHighlight?.(region.index)} onMouseLeave={()=>onHighlight?.(null)}>{swatch(region)}{rows.length>1?region.index+' · ':''}<MathText>{region.description}</MathText></span>)}
    {subregions.equations?.length>0&&<ul className="subregionEquations" aria-label="Equações das fronteiras">
      {subregions.equations.map(equation=><li key={equation.tex??equation.degree+'·'+equation.terms}>
        <MathLabel>{equation.tex??String.raw`\Delta_{${equation.degree}}(a_{20},b_{02})=0`}</MathLabel>
        <span><MathText>{equation.role}</MathText>{!equation.tex&&` · polinômio de grau ${equation.degree} com ${equation.terms} termos`}</span>
      </li>)}
    </ul>}
    {groupBoundaries(subregions.boundaries).map(group=><span key={group.description} className="parametersSubregionScope">
      <MathLabel>{'a_{20}='+group.values.map(value=>value===.5?String.raw`\tfrac12`:String(value)).join(',\\ ')}</MathLabel>: <MathText>{group.description.replace(/^𝒥: /,'')}</MathText></span>)}
    {rows.every(row=>row.counts)&&<span className="parametersSubregionScope"><MathText>{'Lidas na variedade de ondas 𝒲. Ordem em $z$: $c$ contato ℰ ∩ 𝒥; $j$, $b$, $h$ direções em que 𝒥, 𝓑𝓣±, 𝓗ys± vão ao infinito; $x$ encontro de 𝓗ys± com 𝒥.'}</MathText></span>}
    <span className="parametersSubregionScope"><MathText>{'Níveis ℰ → 𝒥 → 𝓑± → 𝓑𝓣± → 𝓗ys± · '}</MathText>{choice}{subregions.preliminary&&' · mapa aproximado, refinando…'}</span>
  </div>
}

// Magnification of the disk picture: none, and kept inside the disk. Up to 16×:
// a computed cell (1/192 of the disk) is then ~30 px, its boundary ~2 px.
const noLens={k:1,x:.5,y:.5}
const clampLens=({k,x,y})=>{
  const K=Math.min(16,Math.max(1,k)),margin=.5/K
  return {k:K,x:Math.min(1-margin,Math.max(margin,x)),y:Math.min(1-margin,Math.max(margin,y))}
}

function CoincidenceFormMap({kind,showTable,b10,current,representatives,preview,center,span,disk,lens=noLens,onLens,onWindowZoom,onWindow,onPick}){
  // The common map frame: the window fills the rectangle (each axis its own
  // radius); the disk stays round.
  const bodyRef=useRef(null),[body,setBody]=useState(null)
  const setBodyNode=useCallback(node=>{bodyRef.current=node;setBody(node)},[])
  const plot=useParameterPlot(body,{table:Boolean(showTable),square:Boolean(disk)})
  const {left:ML,top:MT}=PLOT_MARGIN
  const [X,Y]=span,[cx,cy]=center
  const W=plot.plotWidth,H=plot.plotHeight,size=Math.min(W,H),half=size/2
  // In the disk the whole plane is in view (Poincaré compactification).
  const chart=useMemo(()=>disk?diskChart(disk):null,[disk])
  const position=chart?(a20,b02)=>chart.toDisk(a20,b02)?.map(value=>value*size)
    :(a20,b02)=>[(a20-cx+X)/(2*X)*W,(cy+Y-b02)/(2*Y)*H]
  const inside=chart?(a20,b02)=>Boolean(chart.toDisk(a20,b02)):(a20,b02)=>Math.abs(a20-cx)<=X&&Math.abs(b02-cy)<=Y
  const mirrorTop=chart?half:Math.max(0,Math.min(H,position(cx,0)[1]))
  // The lens magnifies the picture of the disk by lens.k about (lens.x, lens.y)
  // (unit square): nothing is recomputed. Labels and markers keep their size.
  const view=(x,y)=>[(x-lens.x*size)*lens.k+half,(y-lens.y*size)*lens.k+half]
  const place=(a20,b02)=>{const point=position(a20,b02);return point&&view(...point)}
  const shown=([x,y])=>x>=-1&&y>=-1&&x<=W+1&&y<=H+1
  // Plot point (px, py) → unit square of the picture, through the lens in the disk.
  const unit=(px,py)=>chart?[((px-half)/lens.k+lens.x*size)/size,((py-half)/lens.k+lens.y*size)/size]:[px/W,py/H]
  const lensTransform=`translate(${(half-lens.x*size*lens.k).toFixed(3)} ${(half-lens.y*size*lens.k).toFixed(3)}) scale(${lens.k})`
  // The wheel zooms about the point under the cursor: the disk picture (lens,
  // nothing recomputed) or the window. Listened to by hand, as a non-passive
  // listener, so the page does not scroll meanwhile.
  const [svg,setSvg]=useState(null),wheel=useRef(null)
  wheel.current=(factor,px,py)=>{
    if(px<0||py<0||px>W||py>H)return false
    if(!chart){onWindowZoom?.(factor,px/W,py/H);return true}
    onLens(from=>{
      const k=Math.min(16,Math.max(1,from.k*factor))
      const u=(px-half)/from.k+from.x*size,v=(py-half)/from.k+from.y*size
      return clampLens({k,x:(u-(px-half)/k)/size,y:(v-(py-half)/k)/size})
    })
    return true
  }
  usePlotWheel(svg,(factor,px,py)=>wheel.current(factor,px,py))
  // Dragging moves the window with the cursor: the map is recomputed as it goes.
  const panTo=(from,dx,dy)=>onWindow?.({center:[from.center[0]-dx*2*from.span[0]/W,from.center[1]+dy*2*from.span[1]/H],span:from.span})
  const pan=usePlotPan({enabled:!chart,begin:()=>({center,span}),move:panTo,end:panTo})
  const offset=null,shift=undefined,shiftX=0,shiftY=0
  // The regions, on screen: one sample every `step` pixels (about 60 000 in
  // all), the outlines on the zeros of the exact boundary equations. In the
  // disk they follow the lens, so magnifying sharpens them.
  const pictureWidth=chart?size:W,pictureHeight=chart?size:H
  const subregions=useMemo(()=>{
    if(!(pictureWidth>2&&pictureHeight>2))return null
    const step=Math.max(1.5,Math.sqrt(pictureWidth*pictureHeight/6e4))
    const toPlane=chart
      ?(px,py)=>chart.toPlane(((px-half)/lens.k+lens.x*size)/size,((py-half)/lens.k+lens.y*size)/size)
      :(px,py)=>[cx+(2*px/W-1)*X,cy+(1-2*py/H)*Y]
    return rasterSubregions({kind,b10,width:pictureWidth,height:pictureHeight,toPlane,step})
  },[kind,b10,chart,lens,size,half,cx,cy,X,Y,W,H,pictureWidth,pictureHeight])
  // Reading under the cursor: the exact signature of the point (about half a
  // millisecond), its region in the map, and the row of the table.
  const [hover,setHover]=useState(null)
  const [rowHover,setRowHover]=useState(null)
  const hoverFrame=useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(hoverFrame.current),[])
  const readAt=(svg,clientX,clientY)=>{
    const matrix=svg.getScreenCTM(),box=bodyRef.current?.getBoundingClientRect()
    if(!matrix||!box)return null
    const q=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse())
    const px=q.x-ML,py=q.y-MT
    if(px<0||px>W||py<0||py>H)return null
    const [fx,fy]=unit(px,py)
    const point=chart?chart.toPlane(fx,fy):[cx+(2*fx-1)*X,cy+(1-2*fy)*Y]
    if(!point)return null
    const [a20,b02]=point
    const signature=curveSignature(coincidenceFormFlux(kind,{a20,b02:Math.abs(b02),b10}),{bifurcation:false})
    const key=signatureKey(signature,4)
    return {a20,b02,signature,region:subregions?.regions.find(region=>region.key===key)?.index??null,
      left:clientX-box.left,top:clientY-box.top,width:box.width,height:box.height}
  }
  const hoverAt=event=>{
    const svg=event.currentTarget,{clientX,clientY}=event
    cancelAnimationFrame(hoverFrame.current)
    hoverFrame.current=requestAnimationFrame(()=>setHover(readAt(svg,clientX,clientY)))
  }
  const leave=()=>{cancelAnimationFrame(hoverFrame.current);setHover(null)}
  const highlight=hover?hover.region:rowHover
  // Dragging moves the magnified disk; a drag is not a click.
  const drag=useRef(null)
  const startDrag=event=>{
    pan.handlers.onPointerDown(event)
    if(!chart||lens.k===1||event.button!==0)return
    drag.current={x:event.clientX,y:event.clientY,lens,moved:false}
    try{event.currentTarget.setPointerCapture(event.pointerId)}catch{/* no active pointer */}
  }
  const moveDrag=event=>{
    if(pan.onPointerMove(event)){leave();return}
    const start=drag.current
    if(!start){hoverAt(event);return}
    const dx=event.clientX-start.x,dy=event.clientY-start.y
    if(!start.moved&&Math.hypot(dx,dy)<4)return
    start.moved=true
    leave()
    const unit=event.currentTarget.getScreenCTM()?.a||1
    onLens(clampLens({...start.lens,x:start.lens.x-dx/unit/(size*start.lens.k),y:start.lens.y-dy/unit/(size*start.lens.k)}))
  }
  const endDrag=event=>{
    pan.handlers.onPointerUp(event)
    if(drag.current?.moved)drag.current.suppressClick=true
    else drag.current=null
    if(event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)
  }
  const pick=event=>{
    if(drag.current?.suppressClick){drag.current=null;return}
    drag.current=null
    const matrix=event.currentTarget.getScreenCTM()
    if(!matrix)return
    const q=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
    const px=q.x-ML,py=q.y-MT
    if(px<0||px>W||py<0||py>H)return
    const [fx,fy]=unit(px,py)
    if(fx<0||fx>1||fy<0||fy>1)return
    if(chart){
      const point=chart.toPlane(fx,fy)
      if(point)onPick({a20:tick(point[0]),b02:tick(point[1])})
      return
    }
    onPick({a20:tick(cx+(2*fx-1)*X),b02:tick(cy+(1-2*fy)*Y)})
  }
  // Images of the lines a20 = const and b02 = const in the disk: half-ellipses.
  const diskLine=(at)=>{
    const points=[]
    for(let k=-60;k<=60;k++){const point=position(...at(disk.scale*Math.sinh(k/6)));if(point)points.push(point)}
    return 'M'+points.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L')
  }
  const diskTicks=chart?[-3,-1,1,3].map(n=>n*disk.scale):[]
  const colour=region=>subregionColors[(region-1)%subregionColors.length]
  const fill=useMemo(()=>subregions&&regionImage(subregions,colour),[subregions])
  const highlightFill=useMemo(()=>subregions&&highlight?regionImage(subregions,colour,highlight):null,[subregions,highlight])
  const picture=href=>{
    const {step,offset:[ox,oy],cols,rows}=subregions
    return <image href={href} x={ox-step/2} y={oy-step/2} width={cols*step} height={rows*step} preserveAspectRatio="none"/>
  }
  const marker=(point,shape)=>{
    if(!point||!inside(point.a20,point.b02))return null
    const at=place(point.a20,point.b02)
    return at&&shown(at)&&<g transform={`translate(${at.join(' ')})`} pointerEvents="none">{shape}</g>
  }
  const magnified=chart&&lens.k>1
  return <div className="coincidenceFormMapPanel">
    <>
      <div className="parametersSectionHeading"><h2>{coincidenceForms[kind].label} · parâmetros <MathLabel>{String.raw`(a_{20},b_{02})`}</MathLabel></h2></div>
      <p>Fora de <MathLabel>{String.raw`a_{20}=\tfrac12`}</MathLabel>, <MathLabel>{String.raw`\Delta=0`}</MathLabel> é sempre {b10Choices[kind][0]} (<MathLabel>{String.raw`b_{10}=1`}</MathLabel>) ou, no umbílico (<MathLabel>{String.raw`b_{10}=0`}</MathLabel>), {b10Choices[kind][1]}: o mapa só escolhe os parâmetros. A metade <MathLabel>{String.raw`b_{02}<0`}</MathLabel> repete <MathLabel>{String.raw`b_{02}>0`}</MathLabel> pelo espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel>.</p>
      <MapSummary>{formSummary(current,representatives)}</MapSummary>
    </>
    <div className={plot.side?'coincidenceFormMapBody isSide':'coincidenceFormMapBody'} ref={setBodyNode}>
    <svg className={'parameterDiagram parameterPlot coincidenceFormMap'+(magnified?' isMagnified':'')+(pan.dragging?' is-dragging':'')} ref={setSvg} style={{width:plot.width,height:plot.height}} viewBox={`0 0 ${plot.width} ${plot.height}`} role="group" aria-label={`Mapa a₂₀ × b₀₂ da forma ${kindNames[kind]}`}
      onClick={pick} onClickCapture={pan.handlers.onClickCapture} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onPointerLeave={leave}>
      <defs><clipPath id={chart?'coincidenceFormDiskClip':'coincidenceFormClip'}>{chart?<circle cx={half} cy={half} r={half}/>:<rect width={W} height={H}/>}</clipPath>
        <clipPath id="coincidenceFormViewClip"><rect width={W} height={H}/></clipPath></defs>
      <g transform={`translate(${ML} ${MT})`}>
        {!chart&&<PlotAxes width={W} height={H} x={[cx-X-shiftX,cx+X-shiftX]} y={[cy-Y+shiftY,cy+Y+shiftY]} xLabel="a_{20}" yLabel="b_{02}" frame={false}/>}
        <g clipPath={chart||offset?'url(#coincidenceFormViewClip)':undefined}><g transform={shift}>
          <g pointerEvents="none" transform={chart?lensTransform:undefined} className={chart?'coincidenceFormLens':undefined}>
            {chart?<circle cx={half} cy={half} r={half} className="coincidenceFormDomain"/>:<rect width={W} height={H} className="coincidenceFormDomain"/>}
          </g>
          {/* The regions are computed on screen (through the lens in the disk). */}
          {fill&&<g clipPath="url(#coincidenceFormViewClip)" pointerEvents="none">{picture(fill)}</g>}
          <g pointerEvents="none" transform={chart?lensTransform:undefined} className={chart?'coincidenceFormLens':undefined}>
            {chart&&<g className="coincidenceFormDiskGrid">{diskTicks.map(value=><g key={value}><path d={diskLine(b=>[cx+value,b])}/><path d={diskLine(a=>[cx+a,value])}/></g>)}</g>}
            {chart?<><path d={`M0 ${half}A${half} ${half} 0 0 0 ${size} ${half}Z`} className="parametersMirror"/>
</>
              :mirrorTop<H&&<><rect y={mirrorTop} width={W} height={H-mirrorTop} className="parametersMirror"/>
              <SvgMathText x={W-8} y={H-10} textAnchor="end" className="parametersMirrorLabel">{'espelho de b₀₂ > 0'}</SvgMathText></>}
            {inside(cx,0)&&<line x1="0" x2={chart?size:W} y1={mirrorTop} y2={mirrorTop} className="coincidenceFormAxis"/>}
            {chart&&<line x1={half} x2={half} y1="0" y2={size} className="coincidenceFormAxis coincidenceFormDiskAxis"/>}
            {chart&&<circle cx={half} cy={half} r={half} fill="none" stroke="#b5c9d5"/>}
            {chart&&<path d={diskLine(b=>[.5,b])} fill="none" stroke={'#77b9e9'} strokeWidth="3" strokeDasharray="6 4" className="coincidenceFormZeroPath"/>}
          </g>
          {/* Outlines: the zero sets of the exact equations, where the region changes. */}
          {subregions&&<g clipPath="url(#coincidenceFormViewClip)" pointerEvents="none">
            {subregions.curves.map(curve=><path key={curve.index} d={curve.path} className="coincidenceFormSubregionEdge"/>)}
            {highlightFill&&picture(highlightFill)}
          </g>}
          {chart&&(([x,y])=><SvgMathText x={x} y={y} textAnchor="middle" className="parametersMirrorLabel">{'espelho de b₀₂ > 0'}</SvgMathText>)(view(half-74,size-46))}
          {subregions?.regions.length>1&&subregions.labels.map(label=>{
            const {x,y}=label
            return shown([x,y])&&<g key={label.region} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="coincidenceFormSubregionLabel" pointerEvents="none">
              <circle r="9" fill={subregionColors[(label.region-1)%subregionColors.length]}/><text dy="3.6" textAnchor="middle">{label.region}</text></g>})}
          {chart&&(([x,y])=>shown([x,y])&&<g pointerEvents="none" className="coincidenceFormZeroLine isOnDark"><SvgMathText x={x+6} y={y} className="isHalfLine">{'a₂₀ = ½ · parabólica'}</SvgMathText></g>)(place(.5,disk.scale*1.5))}
        </g></g>
        {chart?(magnified&&<rect width={size} height={size} fill="none" stroke="#b5c9d5" pointerEvents="none"/>):<rect width={W} height={H} className="parameterPlotFrame" pointerEvents="none"/>}
        <g clipPath={offset?'url(#coincidenceFormViewClip)':undefined}><g transform={shift}>
        {chart?null
          :inside(.5,cy)&&<g pointerEvents="none" className="coincidenceFormZeroLine isOnDark"><line x1={position(.5,0)[0]} x2={position(.5,0)[0]} y1="0" y2={H} stroke={'#77b9e9'} strokeWidth="3" strokeDasharray="6 4"/><SvgMathText x={position(.5,0)[0]+6} y={14} className="isHalfLine">{'a₂₀ = ½ · parabólica'}</SvgMathText></g>}
        {representatives.map(rep=><g key={rep.index}>{marker(rep,representativeMarkerShape({index:rep.index,numbered:representatives.length>1}))}</g>)}
        {marker(current,currentMarkerShape)}
        {marker(preview,previewMarkerShape)}
        </g></g>
      </g>
      {chart?<g fill="currentColor" fontSize="10" pointerEvents="none">
        {/* Values along the two diameters; the rim is infinity. */}
        {[...diskTicks.map(value=>[place(cx+value,0),tick(cx+value),'a']),...diskTicks.filter(value=>value>0).map(value=>[place(cx,value),tick(value),'b']),[view(half,half),tick(cx),'o']]
          .filter(([at])=>at&&shown(at)).map(([[x,y],text,axis])=><text key={axis+text} x={ML+x+(axis==='b'?4:axis==='o'?-4:0)} y={MT+y+(axis==='b'?3:12)} textAnchor={axis==='a'?'middle':axis==='o'?'end':'start'} className="coincidenceFormDiskTick">{text}</text>)}
        {!magnified&&<><text x={ML-4} y={MT+half+3} textAnchor="end">−∞</text><text x={ML+size+4} y={MT+half+3}>+∞</text><SvgMathText x={ML+half-8} y={MT+28} textAnchor="end" className="isOnDisk">{'$b_{02}\\to+\\infty$'}</SvgMathText><SvgMathText x={ML+size-8} y={MT+half+30} textAnchor="end" className="isOnDisk">{'$a_{20}\\to+\\infty$'}</SvgMathText></>}
      </g>:null}
    </svg>
    {showTable&&(subregions?<SubregionLegend subregions={subregions} choice={<MathLabel>{`b_{10}=${b10}`}</MathLabel>} highlight={highlight} onHighlight={setRowHover}/>:<SubregionPending/>)}
    <MapReadout hover={hover&&{...hover,tex:`a_{20}=${tick(hover.a20)},\\ b_{02}=${tick(hover.b02)}`,
      label:hover.region?'Região '+hover.region:'Fronteira entre regiões',color:hover.region?subregionColors[(hover.region-1)%subregionColors.length]:null}}/>
    </div>
    <PointLegend current={Boolean(current)} representatives={representatives.length?{label:representativesLabel(representatives.length)}:null}/>
    {chart&&<p className="parameterMapHint">Disco de Poincaré centrado em <MathLabel>{`(a_{20},b_{02})=(${tick(cx)},0)`}</MathLabel>, escala <MathLabel>{tick(disk.scale)}</MathLabel>: o bordo é o infinito (pontos opostos, mesma direção) e as retas viram meias-elipses.{magnified?` Ampliado ${tick(lens.k)}×: arraste para mover.`:' Use a rodinha ou ＋ para ampliar.'}</p>}
    <p className="parameterMapHint">Clique no mapa para preencher <MathLabel>{'a_{20}'}</MathLabel> e <MathLabel>{'b_{02}'}</MathLabel> na gaveta. O fluxo muda ao aplicar.{!chart&&' Arraste para mover a janela; a rodinha aproxima ou afasta em torno do cursor.'}</p>
  </div>
}

/**
 * The parabolic form has one continuous parameter, a20. Its two
 * representatives are exchanged by a20 -> a20/(2a20-1), with fixed points 0
 * and 1, so (0, 1) repeats the outside; a20 = 1/2 makes Delta = 0 two
 * parallel lines.
 */
function ParabolicLine({subregions,showTable,choice,current,representatives,preview,center,span,onWindow,onWindowZoom,onPick}){
  // The common map frame, as wide as the stage; the band keeps a fixed height.
  const [frame,setFrame]=useState(null)
  const plot=useParameterPlot(frame,{maxAspect:100})
  const [X]=span,[cx]=center
  const width=plot.plotWidth,left=PLOT_MARGIN.left,top=PLOT_MARGIN.top+16,band=110,axisY=top+band/2
  const svgHeight=top+band+PLOT_MARGIN.bottom
  const x=a20=>left+(a20-cx+X)/(2*X)*width
  const inside=a20=>Math.abs(a20-cx)<=X
  const clip=a20=>Math.max(left,Math.min(left+width,x(a20)))
  const pick=event=>{
    const matrix=event.currentTarget.getScreenCTM()
    if(!matrix)return
    const q=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
    const f=(q.x-left)/width
    if(f<0||f>1||q.y<top||q.y>top+band)return
    onPick({a20:tick(cx+(2*f-1)*X)})
  }
  // Drag moves the line under the cursor and asks for the new window on
  // release; the wheel zooms about the cursor.
  const [svg,setSvg]=useState(null)
  const [offset,setOffset]=useState(0)
  const pan=usePlotPan({begin:()=>({center,span}),move:(_,dx)=>setOffset(dx),
    end:(from,dx)=>{setOffset(0);onWindow?.({center:[from.center[0]-dx*2*from.span[0]/width,from.center[1]],span:from.span})}})
  usePlotWheel(svg,(factor,px,py)=>{
    const y=py+PLOT_MARGIN.top
    if(px<0||px>width||y<top||y>top+band)return false
    onWindowZoom?.(factor,px/width,.5)
    return true
  })
  const shiftX=offset*2*X/width
  const marker=(point,shape,dy=0)=>point&&inside(point.a20)&&<g transform={`translate(${x(point.a20)} ${axisY+dy})`} pointerEvents="none">{shape}</g>
  return <div className="coincidenceFormMapPanel">
    <div className="parametersSectionHeading"><h2>{coincidenceForms.parabolic.label} · parâmetro <MathLabel>{'a_{20}'}</MathLabel></h2></div>
    <p>Com <MathLabel>{String.raw`b_{02},a_{01}\in\{0,1\}`}</MathLabel>, só <MathLabel>{'a_{20}'}</MathLabel> varia. Os dois representantes de um fluxo trocam por <MathLabel>{String.raw`a_{20}\mapsto a_{20}/(2a_{20}-1)`}</MathLabel>, que fixa 0 e 1: o intervalo <MathLabel>{'(0,1)'}</MathLabel> repete o lado de fora.</p>
    <MapSummary>{formSummary(current,representatives)}</MapSummary>
    {showTable&&(subregions?<SubregionLegend subregions={subregions} choice={<MathLabel>{`b_{02}=${choice.b02},\\ a_{01}=${choice.a01}`}</MathLabel>}/>:<SubregionPending/>)}
    <div className="parameterDiagramFrame" ref={setFrame}>
    <svg ref={setSvg} {...pan.handlers} className={pan.dragging?'parameterDiagram parameterPlot coincidenceFormLine is-dragging':'parameterDiagram parameterPlot coincidenceFormLine'} style={{width:left+width+PLOT_MARGIN.right,height:svgHeight}} viewBox={`0 0 ${left+width+PLOT_MARGIN.right} ${svgHeight}`} role="group" aria-label="Reta a₂₀ da forma parabólica" onClick={pick}>
      <defs><clipPath id="parabolicLineClip"><rect x={left} y="0" width={width} height={svgHeight}/></clipPath></defs>
      <g clipPath={offset?'url(#parabolicLineClip)':undefined}><g transform={offset?`translate(${offset.toFixed(1)} 0)`:undefined}>
      <rect x={left} y={top} width={width} height={band} className="coincidenceFormDomain" pointerEvents="none"/>
      <g pointerEvents="none">{subregions?.intervals.map(interval=><rect key={interval.from} x={clip(interval.from)} y={top} width={Math.max(0,clip(interval.to)-clip(interval.from))} height={band}
        fill={subregionColors[(interval.region-1)%subregionColors.length]} fillOpacity=".55"/>)}</g>
      {clip(1)>clip(0)&&<g pointerEvents="none"><rect x={clip(0)} y={top} width={clip(1)-clip(0)} height={band} className="parametersMirror"/>
        <text x={(clip(0)+clip(1))/2} y={top+band-6} textAnchor="middle" className="parametersMirrorLabel">imagem de fora de (0, 1)</text></g>}
      <line x1={left} x2={left+width} y1={axisY} y2={axisY} className="coincidenceFormAxis" pointerEvents="none"/>
      {inside(.5)&&<g pointerEvents="none"><line x1={x(.5)} x2={x(.5)} y1={top} y2={top+band} stroke="#77b9e9" strokeWidth="3" strokeDasharray="6 4"/>
        <SvgMathText x={x(.5)} y={top-6} textAnchor="middle" className="isHalfLine">{'a₂₀ = ½ · retas paralelas'}</SvgMathText></g>}
      {[0,1].filter(inside).map(value=><g key={value} pointerEvents="none"><circle cx={x(value)} cy={axisY} r="3.5" className="coincidenceFormFixed"/>
        <text x={x(value)} y={axisY+20} textAnchor="middle" className="parametersMirrorLabel">ponto fixo</text></g>)}
      {representatives.map(rep=><g key={rep.index}>{marker(rep,representativeMarkerShape({index:rep.index,numbered:representatives.length>1}),-22)}</g>)}
      {marker(current,currentMarkerShape)}
      {marker(preview,previewMarkerShape,22)}
      </g></g>
      <g transform={`translate(${left} ${top})`}><PlotAxes width={width} height={band} x={[cx-X-shiftX,cx+X-shiftX]} xLabel="a_{20}"/></g>
    </svg>
    </div>
    <PointLegend current={Boolean(current)} representatives={representatives.length?{label:representativesLabel(representatives.length)}:null}/>
    <p className="parameterMapHint">Clique na reta para preencher <MathLabel>{'a_{20}'}</MathLabel> na gaveta. O fluxo muda ao aplicar. Arraste para mover a janela; a rodinha aproxima ou afasta em torno do cursor.</p>
    <table className="parametersCaseTable">
      <caption>Casos discretos: a curva <MathLabel>{String.raw`\Delta=0`}</MathLabel></caption>
      <thead><tr><th><MathLabel>{'b_{02}'}</MathLabel></th><th><MathLabel>{'a_{01}'}</MathLabel></th><th><MathLabel>{String.raw`a_{20}\ne\tfrac12`}</MathLabel></th><th><MathLabel>{String.raw`a_{20}=\tfrac12`}</MathLabel></th></tr></thead>
      <tbody>
        <tr><td>1</td><td>1</td><td>parábola</td><td>duas retas paralelas</td></tr>
        <tr><td>0</td><td>1</td><td>parábola</td><td>uma reta</td></tr>
        <tr><td>1 ou 0</td><td>0</td><td>reta dupla</td><td>reta dupla</td></tr>
      </tbody>
    </table>
  </div>
}

/** Status line of a Δ=0 map: how many representatives the current flux has in this form. */
const formSummary=(current,representatives)=>representatives.length
  ?`Fluxo atual · ${representatives.length===1?'1 representante':`${representatives.length} representantes`} nesta forma${current?' · já escrito nela':''}`
  :'Fluxo atual sem representante nesta forma: o tipo de Δ = 0 é outro ou a direção é excepcional.'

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
  const invariants=useMemo(()=>fluxInvariants(p),[p])
  const representatives=useMemo(()=>reduceToCoincidenceForms(p,1e-8).map((rep,index)=>({...rep,index:index+1})),[p])
  const available=representatives.filter(item=>item.available)
  const rep=available[0]
  const umbilic=useMemo(()=>umbilicOf(rep),[rep])
  return <section className="parametersPanel parametersInvariants">
    <span className="parametersEyebrow">Invariantes</span>
    <h2>O fluxo a menos de troca de variáveis</h2>
    <dl className="parametersDiagnosticList">
      <div><dt>Tipo de <MathLabel>{String.raw`\Delta=0`}</MathLabel></dt><dd>{invariants.type}</dd></div>
      <div><dt>Direções invariantes reais</dt><dd>{invariants.directions}</dd></div>
      <div><dt>Caso I–IV da parte quadrática</dt><dd>{invariants.cases}</dd></div>
    </dl>
    {available.length?<>
      <p>{available.length>1?`${available.length} representantes, um por direção invariante real:`:'Representante na forma normal:'}</p>
      <ul className="parametersRepresentativeList">{available.map(item=>{
        const linearKey=coincidenceLinearKey(item.kind)
        return <li key={item.index}>
          <span><strong>{item.index}</strong>{` · forma ${kindNames[item.kind]}`}</span>
          <MathLabel>{item.kind==='parabolic'
            ?String.raw`a_{20}=${texNumber(item.parameters.a20)}`
            :String.raw`a_{20}=${texNumber(item.parameters.a20)},\ b_{02}=${texNumber(item.parameters.b02)},\ ${texName(linearKey)}=${texNumber(item.parameters[linearKey])}`}</MathLabel>
          <button type="button" onClick={()=>onOpenForm(item.kind)}>Abrir</button>
        </li>})}</ul>
    </>:<p>Sem representante: as direções invariantes da parte quadrática são excepcionais.</p>}
    {hyperbolicUmbilicOf(rep)&&<HyperbolicUmbilicNote/>}
    {umbilic&&<p>Umbílico isolado, {umbilicText(umbilic)} de Schaeffer–Shearer, <MathLabel>{String.raw`(a,b)=(${texNumber(umbilic.a)},\ ${texNumber(umbilic.b)})`}</MathLabel>.</p>}
    <div className="parametersButtonRow">
      {!available.length&&<button type="button" onClick={()=>onOpenForm(type)}>{`Abrir na forma ${kindNames[type]}`}</button>}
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
    <h2>{`Redução à forma ${kindNames[kind]}`}</h2>
    {type!==kind?<>
      <p>A parte quadrática do fluxo atual tem coincidência <strong>{kindNames[type]}</strong>. A troca de estados preserva o tipo de <MathLabel>{String.raw`\Delta=0`}</MathLabel>, então ele não se reduz a esta forma.</p>
      <button type="button" onClick={()=>onSelectKind(type)}>{`Abrir a forma ${kindNames[type]}`}</button>
    </>:<>
      <p>Um representante por direção invariante real da parte quadrática. A troca de estados <MathLabel>{String.raw`U=AV+U_0`}</MathLabel> no referencial <MathLabel>{String.raw`x'=x-dt`}</MathLabel> leva <MathLabel>F</MathLabel> em <MathLabel>{String.raw`A^{-1}F(AV+U_0)-dV`}</MathLabel>, a menos de constante.</p>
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

/**
 * Signature of the current flux in the curve hierarchy E -> J -> B± -> BT± ->
 * Hys± -> DS, derived from the Rankine–Hugoniot map.
 */
function CurveHierarchyPanel({p}){
  const signature=useMemo(()=>curveSignature(p),[p])
  return <section className="parametersPanel">
    <span className="parametersEyebrow">Fluxo atual</span>
    <h2>Hierarquia de curvas</h2>
    <dl className="parametersDiagnosticList">
      <div><dt>Nível 0 · <MathLabel>{String.raw`\mathcal E`}</MathLabel></dt><dd>{signature.conic}</dd></div>
      <div><dt>Nível 1 · <MathLabel>{String.raw`\mathcal J`}</MathLabel></dt><dd><MathText>{describeInflection(signature).replace(/^𝒥: /,'')}</MathText></dd></div>
      <div><dt>Nível 2 · <MathLabel>{String.raw`\mathcal B^\pm`}</MathLabel></dt><dd><MathText>{describeBifurcation(signature).replace(/^𝓑±: /,'')}</MathText></dd></div>
      <div><dt>Nível 3 · <MathLabel>{String.raw`\mathcal{BT}^\pm`}</MathLabel></dt><dd><MathText>{describeBogdanovTakens(signature).replace(/^𝓑𝓣±: /,'')}</MathText></dd></div>
      <div><dt>Nível 4 · <MathLabel>{String.raw`\mathcal H\mathrm{ys}^\pm`}</MathLabel></dt><dd><MathText>{describeHysteresis(signature).replace(/^𝓗ys±: /,'')}</MathText></dd></div>
      <div><dt>Nível 5 · <MathLabel>{String.raw`\mathcal{DS}`}</MathLabel></dt><dd><MathText>{describeDoubleSonic(signature).replace(/^𝒟𝒮: /,'')}</MathText></dd></div>
    </dl>
    <details className="workspaceSubsection"><summary>Ordem e critério</summary><div className="workspaceSubsectionBody">
      <p>As curvas entram na ordem <MathLabel>{String.raw`\mathcal E\to\mathcal J\to\mathcal B^\pm\to\mathcal{BT}^\pm\to\mathcal H\mathrm{ys}^\pm\to\mathcal{DS}`}</MathLabel>, que vem da relação de Rankine–Hugoniot: em cada folheação, a singularidade, depois <MathLabel>ds=0</MathLabel>, depois a perda de transversalidade (Isaacson–Marchesin–Palmeira–Plohr, 1992). Cada nível refina as sub-regiões do anterior.</p>
      <p>As sub-regiões são lidas na variedade de ondas <MathLabel>{String.raw`\mathcal W`}</MathLabel>. Cada curva da hierarquia é uma seção de <MathLabel>{String.raw`\mathcal W`}</MathLabel> sobre a reta projetiva das direções <MathLabel>{'r=(z,1)'}</MathLabel>: um ponto <MathLabel>{String.raw`(\tau,Y,z)`}</MathLabel> por direção. Dois pontos com o mesmo estado e direções diferentes são pontos diferentes de <MathLabel>{String.raw`\mathcal W`}</MathLabel>, então um cruzamento das projeções no plano de estados não é, em geral, um encontro das curvas.</p>
      <p>No nível 1 contam as direções em que <MathLabel>{String.raw`\mathcal J`}</MathLabel> vai ao infinito e os pontos de <MathLabel>{String.raw`\mathcal W`}</MathLabel> onde <MathLabel>{String.raw`\mathcal J`}</MathLabel> encontra <MathLabel>{String.raw`\mathcal E`}</MathLabel>, os contatos, um por direção invariante real. Sobre cada estado de <MathLabel>{String.raw`\mathcal E`}</MathLabel> há um só ponto da superfície característica <MathLabel>{String.raw`\mathcal C`}</MathLabel>, então ali a projeção não cria encontros. A assinatura não muda com a troca de variáveis.</p>
      <p>No nível 2 entram as retas de bifurcação secundária <MathLabel>{String.raw`\mathcal B^\pm`}</MathLabel> no plano de estados, uma por direção invariante real: cada uma é tangente a <MathLabel>{String.raw`\mathcal E`}</MathLabel> no contato e conta-se quantas vezes cruza <MathLabel>{String.raw`\mathcal J`}</MathLabel> fora dele. Nas formas normais isso fica determinado pelo nível 1 (uma reta por contato, um cruzamento cada).</p>
      <p>No nível 3 entra <MathLabel>{String.raw`\mathcal{BT}^\pm`}</MathLabel>. Em <MathLabel>{String.raw`\mathcal W`}</MathLabel> ele sai de <MathLabel>{String.raw`\mathcal C`}</MathLabel> e só volta a ela nos contatos, onde passa por <MathLabel>{String.raw`\mathcal E`}</MathLabel> e <MathLabel>{String.raw`\mathcal J`}</MathLabel>. Contam-se as direções em que vai ao infinito; os cruzamentos de sua projeção <MathLabel>{String.raw`\operatorname{ext}\mathcal E`}</MathLabel> com <MathLabel>{String.raw`\mathcal J`}</MathLabel> no plano de estados não são encontros em <MathLabel>{String.raw`\mathcal W`}</MathLabel> e não contam.</p>
      <p>No nível 4 entra <MathLabel>{String.raw`\mathcal H\mathrm{ys}^\pm`}</MathLabel>. Em <MathLabel>{String.raw`\mathcal W`}</MathLabel> ele nunca encontra <MathLabel>{String.raw`\mathcal E`}</MathLabel> e encontra <MathLabel>{String.raw`\mathcal J`}</MathLabel> onde toca <MathLabel>{String.raw`\mathcal C`}</MathLabel>. Contam-se as direções em que vai ao infinito e esses encontros. Por fim, a ordem cíclica de todas essas direções ao longo de <MathLabel>z</MathLabel>, a menos de rotação e reflexão, separa regiões com as mesmas contagens. A tabela sob o mapa mostra contagens e ordem por região.</p>
      <p>No nível 5 entra a dupla sônica <MathLabel>{String.raw`\mathcal{DS}`}</MathLabel>, onde <MathLabel>{String.raw`\det M=K=0`}</MathLabel>. Cada fibra sai de um estado de <MathLabel>{String.raw`\mathcal J`}</MathLabel> e se projeta, dos dois lados, numa reta na direção <MathLabel>{'r=(z,1)'}</MathLabel>. Como em <MathLabel>{String.raw`\mathcal B^\pm`}</MathLabel>, conta-se a tangência a <MathLabel>{String.raw`\mathcal E`}</MathLabel> e quantas vezes cada reta cruza <MathLabel>{String.raw`\mathcal J`}</MathLabel>. Nas formas normais isso também fica determinado pelo nível 1: duas retas quando <MathLabel>{String.raw`\mathcal J`}</MathLabel> tem um ramo (uma na forma parabólica), nenhuma quando tem três. Por isso o nível 5 não divide o mapa.</p>
    </div></details>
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
            ?<p>A coincidência parabólica tem codimensão 1: resta um parâmetro quadrático, <MathLabel>{'a_{20}'}</MathLabel>. Duas das três direções invariantes levam a esta forma; a terceira tem <MathLabel>{String.raw`b_{11}=0`}</MathLabel>. Os dois representantes trocam por <MathLabel>{String.raw`a_{20}\mapsto a_{20}/(2a_{20}-1)`}</MathLabel>, uma involução com pontos fixos 0 e 1: basta <MathLabel>{String.raw`a_{20}\le0`}</MathLabel> ou <MathLabel>{String.raw`a_{20}\ge1`}</MathLabel>. Com <MathLabel>{String.raw`\Delta=((2a_{20}-1)u-2b_{02}v)^2+4a_{01}v`}</MathLabel>, a reta <MathLabel>{String.raw`a_{20}=\tfrac12`}</MathLabel> torna <MathLabel>{String.raw`\Delta=0`}</MathLabel> duas retas paralelas.</p>
            :<p>A classe é aberta: seis coeficientes quadráticos menos as quatro dimensões de <MathLabel>{String.raw`GL(2)`}</MathLabel> deixam dois parâmetros, <MathLabel>{String.raw`(a_{20},b_{02})`}</MathLabel>. A troca <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> identifica <MathLabel>{'b_{02}'}</MathLabel> com <MathLabel>{'-b_{02}'}</MathLabel>, e cada direção invariante real dá um representante. A reta <MathLabel>{String.raw`a_{20}=\tfrac12`}</MathLabel> já é parabólica.</p>}
          {kind==='parabolic'
            ?<p>Parte linear: a translação <MathLabel>{String.raw`U=U_0+V`}</MathLabel> e o referencial móvel <MathLabel>{String.raw`x'=x-dt`}</MathLabel> somam três parâmetros e anulam <MathLabel>{String.raw`a_{10},b_{10},b_{01}`}</MathLabel>. O termo <MathLabel>{String.raw`a_{01}v`}</MathLabel> não muda com a translação, porque <MathLabel>{String.raw`\partial_vF_1`}</MathLabel> não depende do estado, mas a escala <MathLabel>{String.raw`U=\lambda V`}</MathLabel>, <MathLabel>{String.raw`t'=t/\lambda`}</MathLabel> o divide por <MathLabel>{String.raw`\lambda`}</MathLabel>: <MathLabel>{String.raw`a_{01}\in\{0,1\}`}</MathLabel>, e a escala em <MathLabel>v</MathLabel> dá <MathLabel>{String.raw`b_{02}\in\{0,1\}`}</MathLabel>. Sobra um parâmetro, <MathLabel>{'a_{20}'}</MathLabel>.</p>
            :<p>Parte linear: a translação <MathLabel>{String.raw`U=U_0+V`}</MathLabel> e o referencial móvel <MathLabel>{String.raw`x'=x-dt`}</MathLabel> somam três parâmetros e anulam <MathLabel>{String.raw`a_{10},a_{01},b_{01}`}</MathLabel>; resta <MathLabel>{String.raw`b_{10}`}</MathLabel>, o <MathLabel>{String.raw`\rho`}</MathLabel> do referencial móvel. Como <MathLabel>{String.raw`\Delta`}</MathLabel> não depende de <MathLabel>d</MathLabel> e a translação só desloca a cônica, restam <MathLabel>{String.raw`(a_{20},b_{02},b_{10})`}</MathLabel>.</p>}
          {isFolded(kind)&&<p>A escala <MathLabel>{String.raw`U=\lambda V`}</MathLabel> com <MathLabel>{String.raw`t'=t/\lambda`}</MathLabel> mantém a parte quadrática e divide a linear por <MathLabel>{String.raw`\lambda`}</MathLabel>; com <MathLabel>{String.raw`\lambda=b_{10}`}</MathLabel>, fica <MathLabel>{String.raw`b_{10}=1`}</MathLabel>. O espelho <MathLabel>{String.raw`v\mapsto-v`}</MathLabel> dá <MathLabel>{String.raw`b_{02}\ge0`}</MathLabel>{`. A forma ${kindNames[kind]} tem então dois parâmetros, `}<MathLabel>{String.raw`(a_{20},b_{02})`}</MathLabel>, e uma escolha: genérico (<MathLabel>{String.raw`b_{10}=1`}</MathLabel>) ou umbílico (<MathLabel>{String.raw`b_{10}=0`}</MathLabel>, <MathLabel>{String.raw`J(0)=0`}</MathLabel>{kind==='elliptic'?', Schaeffer–Shearer':', no cruzamento das retas'}).{kind==='elliptic'&&<> É a família de Palmeiras normalizada: <MathLabel>{String.raw`b_1=2a_{20}-1`}</MathLabel>, <MathLabel>{String.raw`b_2=-2b_{02}`}</MathLabel>, <MathLabel>{String.raw`c=b_{10}`}</MathLabel>, e <MathLabel>{String.raw`\delta=-16b_1^2`}</MathLabel>.</>}</p>}
        </div></details>
      </section>
      <CurrentFluxReduction kind={kind} p={p} onApply={onApply} onPreview={onPreview} onSelectKind={onSelectKind} onOpenUmbilic={onOpenUmbilic}/>
      <CurveHierarchyPanel p={p}/>
    </div>
  </>
}
