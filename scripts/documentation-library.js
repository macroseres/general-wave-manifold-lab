import katex from 'katex'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {posix,resolve,relative,sep} from 'node:path'

const mathSymbols=new Map([
  ['U_L','U_L'],['U_M','U_M'],['U_R','U_R'],['U_-','U_-'],['U_+','U_+'],
  ['Ubar',String.raw`\bar U`],['z_c','z_c'],['Y=0','Y=0'],['Z=1/z','Z=1/z'],
  ['ξ=x/t',String.raw`\xi=x/t`],['P ∈ W',String.raw`P\in\mathcal W`],
  ['U_- = pi_-(P)',String.raw`U_-=\pi_-(P)`],
  ['U_+ = pi_+(P)',String.raw`U_+=\pi_+(P)`],
  ['pi_-','\\pi_-'],['pi_+','\\pi_+'],
  ['(u,v)','(u,v)'],['(x,t)','(x,t)'],['(tau,Y,z)','(\\tau,Y,z)'],
  ['(tau,z)','(\\tau,z)'],['(eta,Z)','(\\eta,Z)'],
  ['Ubar(tau,z)','\\bar U(\\tau,z)'],['DF(U)','DF(U)'],
  ['U(x,t)=(u(x,t),v(x,t))','U(x,t)=(u(x,t),v(x,t))'],
  ['xi=x/t=s(U)','\\xi=x/t=s(U)'],['t&gt;0','t>0'],
  ['Z=0','Z=0'],['z != 0','z\\ne 0'],
  ['R_s','R_s'],['R_f','R_f'],['C_s','\\mathcal C_s'],['C_f','\\mathcal C_f'],
])

const manualMath=new Map([
  ['W','\\mathcal W'],['C','\\mathcal C'],['E','\\mathcal E'],
  ['W -&gt; U -&gt; X','\\mathcal W\\to\\mathcal U\\to\\mathcal X'],
  ['P','P'],['s','s'],['t','t'],['z','z'],['Z','Z'],
  ['Ws-','W_s^-'],['Ws+','W_s^+'],['Wu-','W_u^-'],['Wu+','W_u^+'],
  ['+/-','\\pm'],
])

const phaseMath=new Map([
  ['tau','\\tau'],['zc','z_c'],['(tau,Y)','(\\tau,Y)'],
  ['(tau,Y,zc)','(\\tau,Y,z_c)'],['Y(tau,zc)','Y(\\tau,z_c)'],
  ['zc=±1','z_c=\\pm1'],['U_±','U_\\pm'],
  ['det=0','\\det=0'],['det&gt;0','\\det>0'],['det &gt;= 0','\\det\\ge 0'],
  ['d^±=0','d^\\pm=0'],['Δ^±=0','\\Delta^\\pm=0'],
  ['X=Y/Z','X=Y/Z'],['eta=tau/Z²','\\eta=\\tau/Z^2'],
  ['trace(DF(U±)-sI)=0','\\operatorname{tr}(DF(U_\\pm)-sI)=0'],
])

const namedEntities={lt:'<',gt:'>',amp:'&',quot:'"',apos:"'",nbsp:String.fromCharCode(160)}
const decodeEntities=text=>text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(lt|gt|amp|quot|apos|nbsp));/gi,
  (entity,decimal,hex,name)=>decimal?String.fromCodePoint(Number(decimal)):hex?String.fromCodePoint(parseInt(hex,16)):namedEntities[name.toLowerCase()]??entity)

// A display equation that stands alone in a paragraph replaces it with a <div>. One that sits inside
// running text must stay phrasing content, so it is wrapped in a block-styled <span> instead.
function renderMath(tex,original,displayMode=false,{inline:wrapInline=false}={}){
  try {
    const formula=katex.renderToString(decodeEntities(tex),{displayMode,strict:'ignore'})
    if(!displayMode)return formula
    const tag=wrapInline?'span':'div'
    return `<${tag} class="libraryEquation" tabindex="0">${formula}</${tag}>`
  } catch {
    return original
  }
}

function formatLibraryMath(html,path){
  const specialized=path.startsWith('fases/')?phaseMath:
    path.startsWith('user-manual/')?manualMath:null
  return html.replace(/<body>([\s\S]*?)<\/body>/i,(_,body)=>{
    const content=body.replace(
      /<pre\b[^>]*>[\s\S]*?<\/pre>|<code>([^<]*)<\/code>|<p>\s*\\\[([\s\S]*?)\\\]\s*<\/p>|\\\[([^<]*?)\\\]|\\\(([^<]*?)\\\)|<[^>]+>|(?<![\w])(?:U_[LMR]|z_c|Y=0|Z=1\/z|ξ=x\/t)(?![\w])/g,
      (original,code,block,displayInText,inline)=>{
        if(block!==undefined)return renderMath(block,original,true)
        if(displayInText!==undefined)return renderMath(displayInText,original,true,{inline:true})
        if(inline!==undefined)return renderMath(inline,original)
        if(code!==undefined){
          const tex=mathSymbols.get(code)??specialized?.get(code)??(/\\(?:mathcal|mathbb|bar|frac|lambda|Delta|tau|pi|subset)\b/.test(code)?code:null)
          return tex?renderMath(tex,original):original
        }
        const tex=mathSymbols.get(original)
        return tex?renderMath(tex,original):original
      })
    return '<body>'+content+'</body>'
  })
}

export default function documentationLibrary(){
  const moduleId='virtual:documentation-library'
  const prefix='biblioteca/'
  const docsRoot=resolve('docs')
  const files=new Map(readdirSync(docsRoot,{recursive:true,withFileTypes:true})
    .filter(entry=>entry.isFile()&&!relative(docsRoot,entry.parentPath??entry.path).split(sep).includes('translations'))
    .map(entry=>{
      const file=resolve(entry.parentPath??entry.path,entry.name)
      return [relative(docsRoot,file).split(sep).join('/'),file]
    }))
  files.set('CONTRIBUTING.html',resolve('CONTRIBUTING.html'))
  files.set('leitura.css',resolve('src/styles/documentation-library.css'))
  const katexRoot=resolve('node_modules/katex/dist')
  files.set('katex.min.css',resolve(katexRoot,'katex.min.css'))
  const englishPaths=new Map()
  const englishRoot=resolve(docsRoot,'translations/en')
  for(const source of [...files.keys()].filter(path=>/\.(html|md)$/.test(path))){
    const englishPath=source.replace(/\.(html|md)$/,'.en.$1')
    englishPaths.set(source,englishPath)
    files.set(englishPath,resolve(englishRoot,source))
  }
  let base='/'
  const searchFiles=new Map([['portuguese-search.json','pt'],['english-search.json','en']])
  const searchIndex=language=>JSON.stringify(Object.fromEntries([...englishPaths]
    .filter(([path])=>path.endsWith('.html'))
    .map(([path,englishPath])=>{
      const localized=files.get(englishPath)
      const file=language==='en'&&existsSync(localized)?localized:files.get(path)
      const html=readFileSync(file,'utf8')
      const text=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
        .replace(/<[^>]*\baria-label="([^"]*)"[^>]*>/g,' $1 ')
        .replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
      return [path,text]
    })))

  function localizedLink(path,href){
    if(/^(?:[a-z]+:|\/|#)/i.test(href))return href
    const link=/^(.*?)(?:\.en)?\.(html|md)([?#].*)?$/i.exec(href)
    if(!link)return href
    const [,stem,extension,suffix='']=link
    const original=stem+'.'+extension
    let target
    try{target=englishPaths.get(posix.join(posix.dirname(path),decodeURI(original)))}
    catch{return href}
    return (target&&existsSync(files.get(target))?stem+'.en.'+extension:original)+suffix
  }

  function readAsset(path,file){
    const source=readFileSync(file)
    if(path==='katex.min.css'){
      return source.toString('utf8').replace(/url\(fonts\/([^)]*\.woff2)\)[^;}]*/g,(_,font)=>
        'url(data:font/woff2;base64,'+readFileSync(resolve(katexRoot,'fonts',font)).toString('base64')+') format("woff2")')
    }
    if(path.endsWith('.en.md'))return source.toString('utf8').replace(/(\]\()([^\s)]+)(?=[\s)])/g,
      (_,start,href)=>start+localizedLink(path,href))
    if(!path.endsWith('.html'))return source
    let sourceHtml=source.toString('utf8')
    if(path.endsWith('.en.html')){
      sourceHtml=sourceHtml.replace(/(href\s*=\s*["'])([^"']+)(["'])/gi,
        (_,start,href,end)=>start+localizedLink(path,href)+end)
    }
    const core=/^mathematics\/(?:0[1-9]|1\d|2[0-6])-/.test(path)
    const title=/<title>([^<]*)<\/title>/.exec(sourceHtml)?.[1]
    const html=core&&title?sourceHtml.replace('<body>','<body><h1>'+title+'</h1>'):formatLibraryMath(sourceHtml,path)
    const assets=path.split('/').slice(1).map(()=> '../').join('')
    const chapterPaths=JSON.stringify([...files.keys()].filter(key=>key.endsWith('.html'))).replace(/</g,'\\u003c')
    return html.replace('</head>',`<link rel="stylesheet" href="${assets}katex.min.css">
<link rel="stylesheet" href="${assets}leitura.css">
<script>
{const theme=new URLSearchParams(location.search).get('theme');if(theme==='light'||theme==='dark')document.documentElement.dataset.theme=theme}
if(parent!==window)document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.target||link.hasAttribute('download'))return;
 const url=new URL(link.href),root=new URL('${assets||'./'}',location.href);
 if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||url.pathname===location.pathname||url.search)return;
 let path;try{path=decodeURIComponent(url.pathname.slice(root.pathname.length))}catch{return}
 if(!${chapterPaths}.includes(path))return;
 event.preventDefault();parent.postMessage({type:'gwml-library-navigation',path,fragment:url.hash},location.origin);
});
</script></head>`)
  }

  return {
    name:'documentation-library',
    configResolved(config){base=config.base},
    resolveId(id){if(id===moduleId)return '\0'+id},
    load(id){
      if(id!=='\0'+moduleId)return
      const catalog=[...files].filter(([path])=>path.endsWith('.html')&&!path.endsWith('.en.html'))
        .map(([path,file])=>{
          const html=readFileSync(file,'utf8')
          const heading=/<h1\b[^>]*>(.*?)<\/h1>/s.exec(html)?.[1]
          const title=(heading??path.split('/').at(-1).replace(/\.html$/,'').replace(/[-_]+/g,' '))
            .replace(/<[^>]*>/g,'').replace(/&amp;/g,'&')
          const englishPath=englishPaths.get(path)
          const english=englishPath&&existsSync(files.get(englishPath))?readFileSync(files.get(englishPath),'utf8'):''
          const englishTitle=/<h1\b[^>]*>(.*?)<\/h1>/s.exec(english)?.[1]??/<title>([^<]*)<\/title>/.exec(english)?.[1]
          return {path,title,englishPath:english?englishPath:undefined,englishTitle:englishTitle?.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&')}
        })
        .sort((a,b)=>a.path.localeCompare(b.path,'pt-BR',{numeric:true}))
      return 'export default '+JSON.stringify(catalog)
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const route=(req.url??'').split('?')[0]
        if(!route.startsWith(base+prefix))return next()
        let path
        try{path=decodeURIComponent(route.slice((base+prefix).length))}
        catch{res.statusCode=400;return res.end()}
        if(searchFiles.has(path)){
          res.setHeader('Content-Type','application/json; charset=utf-8')
          return res.end(searchIndex(searchFiles.get(path)))
        }
        const file=files.get(path)
        if(!file||!existsSync(file)){res.statusCode=404;return res.end()}
        const type={html:'text/html; charset=utf-8',md:'text/plain; charset=utf-8',svg:'image/svg+xml',png:'image/png',pdf:'application/pdf',css:'text/css; charset=utf-8',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf'}[path.split('.').at(-1)]
        if(type)res.setHeader('Content-Type',type)
        res.end(readAsset(path,file))
      })
    },
    generateBundle(){
      for(const [path,language] of searchFiles){
        this.emitFile({type:'asset',fileName:prefix+path,source:searchIndex(language)})
      }
      for(const [path,file] of files){
        if(existsSync(file))this.emitFile({type:'asset',fileName:prefix+path,source:readAsset(path,file)})
      }
    },
  }
}
