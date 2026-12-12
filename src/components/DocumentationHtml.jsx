import 'katex/dist/katex.min.css'

// Chapters refer to the figures in public/docs as /docs/…; under a sub-path
// deploy (VITE_BASE) they live at <base>docs/….
export const withDocsBase=(html,base)=>html.replace(/(\b(?:src|href)\s*=\s*["'])\/docs\//gi,'$1'+base+'docs/')

// Chapter markup is authored in the repository and bundled by Vite.
export default function DocumentationHtml({source}) {
  const body=withDocsBase(source.slice(source.indexOf('<body>')+6,source.lastIndexOf('</body>')),import.meta.env.BASE_URL)
  return <div dangerouslySetInnerHTML={{__html:body}}/>
}
