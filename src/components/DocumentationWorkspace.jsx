import library from 'virtual:documentation-library'
import {useEffect,useMemo,useRef,useState} from 'react'
import WorkspaceLayout from './WorkspaceLayout.jsx'
import WorkspaceDrawer from './WorkspaceDrawer.jsx'
import WorkspaceRail from './WorkspaceRail.jsx'
import WorkspacePanelBody from './WorkspacePanelBody.jsx'
import {documentationSections} from './DocumentationContent.jsx'
import {MathLabel} from './math/MathLabel.jsx'

// Each mathematical subject has one primary reading location.
// Detailed derivations are incorporated into their primary sections.
const groups = [
  {title:'I. O problema de Riemann', description:'Formulação, fluxo quadrático geral, soluções fracas e similaridade.', indices:[0,1]},
  {title:'II. Soluções contínuas e rarefações', description:'Espectro, direções características e leques de rarefação.', indices:[2,3]},
  {title:'III. Soluções fracas e choques', description:'Rankine–Hugoniot, Hugoniot, Lax e entropia.', indices:[4,5]},
  {title:'IV. Variedade de Ondas', description:'Construção de W, cartas, projeções e fibras de Hugoniot.', indices:[6,7,8,9,10,11,12]},
  {title:'V. Geometria característica e sônica', description:'Coincidência, sônicas, inflexão e dupla sônica.', indices:[13,14,15]},
  {title:'VI. Campos e construções geométricas', description:'Rarefação, separatrizes e duas construções de ondas compostas.', indices:[16,17,18]},
  {title:'VII. Soluções do problema de Riemann', description:'Cadeias orientadas, velocidades e admissibilidade.', indices:[19]},
  {title:'VIII. Transformações e parâmetros', description:'Invariância afim e classificação espectral.', indices:[20,21]},
  {title:'IX. Métodos e uso do laboratório', description:'Limites numéricos, auditoria e ambientes.', indices:[22,23,24,25]},
]
const coreDocuments=library.filter(({path})=>/^mathematics\/(?:0[1-9]|1\d|2[0-6])-/.test(path))
const corePaths=new Set(coreDocuments.map(doc=>doc.path))
const locationByIndex = new Map(groups.flatMap((group,chapter)=>group.indices.map((index,section)=>[index,{chapter,section,label:`${chapter+1}.${section+1}`}])) )
const glossary = [
 ['R_s, R_f','Arcos de rarefação lenta e rápida',16],['K_s, K_f','Ondas compostas lenta e rápida',18],
 ['S_s, S_f','Choques locais lento e rápido',4],['S_s^{\\mathrm{nl}}, S_f^{\\mathrm{nl}}','Choques não locais',4],
 ['\\mathcal F_-(U),\\mathcal F_+(U)','Fibras com projeção anterior e posterior fixas',10],
 ['J_s,J_f','Pontos de inflexão das construções',15],['E_s','Final da rarefação lenta na coincidência',13],
 ['P_{M,s},P_M','Pontos intermediários na variedade',19],['\\mathcal M_{\\mathrm{int}}','Superfície intermediária',19],
 ['\\mathcal H\\mathrm{ys}^-,\\mathcal H\\mathrm{ys}^+','Histereses',14],['\\sigma','Velocidade do choque',4],
 ['\\mathcal W','Variedade de Ondas',6],['\\mathcal C','Característica',13],['\\mathcal E','Coincidência',13],['\\Delta','Discriminante espectral',2],['N(z)','Denominador da carta finita',8],['\\mathcal S^-','Sônica no extremo esquerdo',14],['\\mathcal S^+','Sônica no extremo direito',14],['\\mathcal J','Inflexão',15],['\\mathcal{DS}','Dupla sônica',15],['\\mathcal R','Campo de rarefação',16],['\\mathcal K_-','Campo composto no extremo anterior',18],['\\mathcal K_+','Campo composto no extremo posterior',18],['\\pi_-','Projeção no estado anterior',9],['\\pi_+','Projeção no estado posterior',9]
]
const libraryCategories={
 notation:'Notação e padrões de traçado',
 mathematics:'Atlas de fluxos e parâmetros · capítulos 27 a 29',
 'user-manual':'Manual do usuário',
 traditional:'Construção tradicional',
 architecture:'Arquitetura e verificação',
}
const libraryGroups=Object.entries(libraryCategories).map(([key,title])=>({
 key,title,documents:library.filter(({path})=>key==='notation'?path==='NOTACAO.html':!corePaths.has(path)&&(path.includes('/')?path.split('/')[0]===key:key==='general')),
})).filter(group=>group.documents.length)
const libraryHash=path=>'#biblioteca-'+encodeURIComponent(path)
const initialChapterHash=()=>window.location.hash.split('#').slice(0,2).join('#')
function initialLibraryPath(){
 return libraryGroups.flatMap(group=>group.documents).find(({path})=>libraryHash(path)===initialChapterHash())?.path??null
}

const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
/** Navigation is separate from the mathematical reference in DocumentationContent.jsx. */
export default function DocumentationWorkspace({language='pt',translate=identity,theme='dark'}){
 const [expanded,setExpanded]=useState(true)
 const [active,setActive]=useState('index')
 const [selectedSection,setSelectedSection]=useState(()=>{
  const match=/^#documentation-(\d+)$/.exec(initialChapterHash())
  const index=Number(match?.[1])
  return locationByIndex.has(index)?index:0
 })
 const [libraryPath,setLibraryPath]=useState(initialLibraryPath)
 const libraryDocument=library.find(doc=>doc.path===libraryPath)
 const [query,setQuery]=useState('')
 const [searchIndexes,setSearchIndexes]=useState({})
 const [searchFailure,setSearchFailure]=useState(null)
 const [searchRetry,retrySearch]=useState(0)
 const [fragment,setFragment]=useState(()=>window.location.hash.slice(initialChapterHash().length))
 const [focusEntry,setFocusEntry]=useState(false)
 const [glossaryQuery,setGlossaryQuery]=useState('')
 const [openGroups,setOpenGroups]=useState(()=>{
  const initialPath=initialLibraryPath()
  if(initialPath?.startsWith('mathematics/'))return [locationByIndex.get(coreDocuments.findIndex(doc=>doc.path===initialPath))?.chapter??7]
  const group=libraryGroups.find(item=>item.documents.some(doc=>doc.path===initialPath))
  return group?[group.key]:[locationByIndex.get(selectedSection).chapter]
 })
 const searchRef=useRef(null)
 const activeEntryRef=useRef(null)
 const readerRef=useRef(null)
 const titles=useMemo(()=>documentationSections.map(([title])=>title.replace(/^(?:\d+[A-Z]?\.|Apêndice [A-Z]\.)\s*/,'')),[])
 const searchIndex=searchIndexes[language]
 useEffect(()=>{
  if(active!=='search'||searchIndex)return
  const controller=new AbortController()
  const file=language==='en'?'english-search.json':'portuguese-search.json'
  fetch(import.meta.env.BASE_URL+'biblioteca/'+file,{signal:controller.signal})
   .then(response=>{if(!response.ok)throw new Error('Search index unavailable');return response.json()})
   .then(data=>{if(!controller.signal.aborted)setSearchIndexes(current=>({...current,[language]:data}))})
   .catch(()=>{if(!controller.signal.aborted)setSearchFailure({language,searchRetry})})
  return ()=>controller.abort()
 },[active,language,searchIndex,searchRetry])

 const documentEntry=doc=>({
  ...doc,title:language==='en'?(doc.englishTitle??translate(doc.title)):doc.title,href:libraryHash(doc.path),
  number:doc.path.startsWith('mathematics/')?doc.path.split('/')[1].slice(0,2):null,
 })
 const atlasEntries=libraryGroups.find(group=>group.key==='mathematics')?.documents.map(documentEntry)??[]
 const indexGroups=[
  ...groups.map((group,key)=>({key,title:group.title,entries:[
   ...group.indices.map(index=>({index,
    title:language==='en'?(coreDocuments[index].englishTitle?.replace(/^\d+\.\s*/,'')??translate(titles[index])):titles[index],
    number:locationByIndex.get(index).label,href:`#documentation-${index}`,
   })),
   ...(key===7?atlasEntries:[]),
  ]})),
  ...libraryGroups.filter(group=>group.key!=='mathematics').map(group=>({
   ...group,entries:group.documents.map(documentEntry),
  })),
 ]
 const visibleIndex=active==='search'?indexGroups.map(group=>({...group,entries:group.entries.filter(entry=>
  normalize([entry.title,entry.path??coreDocuments[entry.index].path,
   searchIndex?.[entry.path??coreDocuments[entry.index].path]].join(' ')).includes(normalize(query.trim()))
 )})).filter(group=>group.entries.length):indexGroups
 const resultCount=visibleIndex.reduce((sum,group)=>sum+group.entries.length,0)
 const currentHref=libraryPath?libraryHash(libraryPath):`#documentation-${selectedSection}`

 const openDocument=(path,anchor='')=>{
  setLibraryPath(path)
  setFragment(anchor)
  const group=indexGroups.find(item=>item.entries.some(entry=>entry.path===path))
  if(group)setOpenGroups(old=>old.includes(group.key)?old:[...old,group.key])
  window.history.replaceState(null,'',libraryHash(path)+anchor)
 }
 const jumpTo=(index,anchor='')=>{
  setLibraryPath(null)
  setFragment(anchor)
  setSelectedSection(index)
  const chapterIndex=locationByIndex.get(index).chapter
  setOpenGroups(old=>old.includes(chapterIndex)?old:[...old,chapterIndex])
  setActive('index')
  setFocusEntry(true)
  window.history.replaceState(null,'',`#documentation-${index}`+anchor)
 }
 useEffect(()=>{
  if(!focusEntry)return
  activeEntryRef.current?.focus()
  setFocusEntry(false)
 },[focusEntry])
 useEffect(()=>{
  const follow=event=>{
   if(event.source!==readerRef.current?.contentWindow||event.origin!==window.location.origin||event.data?.type!=='gwml-library-navigation')return
   const target=library.find(doc=>doc.path===event.data.path||doc.englishPath===event.data.path)
   if(!target)return
   const anchor=typeof event.data.fragment==='string'&&event.data.fragment.startsWith('#')?event.data.fragment:''
   const index=coreDocuments.indexOf(target)
   if(index>=0)jumpTo(index,anchor)
   else {openDocument(target.path,anchor);setActive('index');setFocusEntry(true)}
  }
  window.addEventListener('message',follow)
  return ()=>window.removeEventListener('message',follow)
 })
 const document=libraryDocument??coreDocuments[selectedSection]
 const readingPath=language==='en'?(document.englishPath??document.path):document.path
 const readingTitle=language==='en'?(document.englishTitle??translate(document.title)):document.title
 return <WorkspaceLayout kind="docs" expanded={expanded} className="documentationShell">
  <WorkspaceRail ariaLabel="Navegação da documentação" items={[{id:'index',label:'Índice'},{id:'search',label:'Buscar'},{id:'glossary',label:'Glossário'}]} active={active} expanded={expanded} onSelect={id=>{setActive(id);setExpanded(true);if(id==='search')window.requestAnimationFrame(()=>searchRef.current?.focus())}} onCollapse={()=>setExpanded(v=>!v)}/>
  <WorkspaceDrawer as="aside" scrollBody className="documentationDrawer" aria-label="Índice da documentação">
   {active==='search'&&<div className="documentationSearch"><input ref={searchRef} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Buscar no texto e nas equações..." aria-label="Buscar na documentação" />{query&&<button type="button" onClick={()=>setQuery('')} aria-label="Limpar busca">×</button>}</div>}
   {active==='glossary'?<WorkspacePanelBody as="nav" className="documentationIndex documentationGlossary" aria-label="Glossário matemático">
    <div className="documentationSearch"><input type="search" value={glossaryQuery} onChange={event=>setGlossaryQuery(event.target.value)} placeholder="Filtrar termos..." aria-label="Filtrar glossário" /></div>
    {glossary.filter(([symbol,label])=>normalize(symbol+' '+translate(label)).includes(normalize(glossaryQuery))).map(([symbol,label,index])=><button type="button" key={symbol} onClick={()=>jumpTo(index)}><span className="documentationGlossarySymbol"><MathLabel>{symbol}</MathLabel></span><span>{label}</span></button>)}
   </WorkspacePanelBody>:<WorkspacePanelBody as="nav" className="documentationIndex" aria-label="Seções da documentação">
    {visibleIndex.map(group=>{
     const isOpen=active==='search'||openGroups.includes(group.key)
     const current=group.entries.some(entry=>entry.href===currentHref)
     return <div className={`documentationIndexGroup${current?' documentationIndexGroup--current':''}`} key={group.key}>
      {group.key==='architecture'&&<p className="documentationIndexDivider">Para desenvolvedores</p>}
      <div className="documentationGroupHeading">
       <button type="button" className="documentationGroupTitle" aria-expanded={isOpen} disabled={active==='search'}
        onClick={()=>setOpenGroups(old=>isOpen?old.filter(key=>key!==group.key):[...old,group.key])}>
        <span className="documentationIndexChevron" aria-hidden="true">{isOpen?'▾':'▸'}</span>{group.title}
       </button>
       <small>{group.entries.length}</small>
      </div>
      {isOpen&&group.entries.map(entry=><a key={entry.href} href={entry.href}
       ref={entry.href===currentHref?activeEntryRef:null} className={entry.number?'':'documentationIndexUnnumbered'} aria-current={entry.href===currentHref?'location':undefined}
       onClick={event=>{event.preventDefault();if(entry.path)openDocument(entry.path);else jumpTo(entry.index)}}>
       {entry.number&&<span className="documentationIndexNumber">{entry.number}</span>}<span>{entry.title}</span>
      </a>)}
     </div>
    })}
    {active==='search'&&!searchIndex&&<div className="documentationSearchCount" role="status">
      {searchFailure?.language===language&&searchFailure.searchRetry===searchRetry?<>
       <p>Busca no texto indisponível. A lista mostra correspondências por título e caminho.</p>
       <button type="button" onClick={()=>retrySearch(value=>value+1)}>Tentar novamente</button>
      </>:<p>Carregando o índice de busca no texto…</p>}
    </div>}
    {active==='search'&&searchIndex&&query.trim()&&<p className="documentationSearchCount" role="status">{resultCount} {language==='en'?(resultCount===1?'result':'results'):(resultCount===1?'resultado':'resultados')}</p>}
    {active==='search'&&searchIndex&&!resultCount&&<p className="documentationNoResults">Nenhum assunto encontrado.</p>}
   </WorkspacePanelBody>}
  </WorkspaceDrawer>
  <div className="documentationWorkspace workspaceCanvas" id="documentation-top">
   <section className="documentationLibraryReader" aria-label="Painel de leitura">
    {/* Library pages are first-party files served from this origin. An opaque-origin
        sandbox is blocked by some Chromium embedders and left the reader blank. */}
    <iframe ref={readerRef} key={readingPath} title={readingTitle} sandbox="allow-scripts allow-same-origin"
     src={import.meta.env.BASE_URL+'biblioteca/'+encodeURI(readingPath)+'?theme='+theme+fragment}/>
   </section>
  </div>
 </WorkspaceLayout>
}

const identity=value=>value
