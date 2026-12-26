// Interface texts are plain catalog strings, also used in menus and tooltips,
// where LaTeX cannot be drawn. mathSegments finds the notation in them, so the
// same string can be shown with its symbols in LaTeX. A formula the patterns
// do not cover goes between dollar signs.

const scripts={'𝓑𝓣±':String.raw`\mathcal{BT}^\pm`,'𝓗ys±':String.raw`\mathcal H\mathrm{ys}^\pm`,'𝓑±':String.raw`\mathcal B^\pm`,
  '𝒟𝒮':String.raw`\mathcal{DS}`,'𝒦±':String.raw`\mathcal K^\pm`,'𝒥':String.raw`\mathcal J`,'ℰ':String.raw`\mathcal E`,
  '𝒲':String.raw`\mathcal W`,'𝒦':String.raw`\mathcal K`,'𝒞':String.raw`\mathcal C`}
const greek={α:'alpha',β:'beta',γ:'gamma',δ:'delta',ε:'varepsilon',ζ:'zeta',η:'eta',θ:'theta',λ:'lambda',μ:'mu',
  ξ:'xi',π:'pi',ρ:'rho',σ:'sigma',τ:'tau',φ:'varphi',ω:'omega',Δ:'Delta'}
const operators={'≡':'equiv','≤':'le','≥':'ge','∩':'cap','→':'to','×':'times','±':'pm','∞':'infty','≠':'ne'}
const subscripts='₀₁₂₃₄₅₆₇₈₉₊₋',superscripts='⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻',plain='0123456789+-'

const letters='A-Za-z'+Object.keys(greek).join('')
const before='(?<![\\p{L}\\p{N}_\\\\])',after='(?![\\p{L}_])'
const atom=['(?:'+Object.keys(scripts).join('|')+')[₊₋]?',
  `${before}[${letters}]_[A-Za-z0-9]${after}`,
  `${before}[${letters}][${subscripts}${superscripts}]+`,
  `${before}[${Object.keys(greek).join('')}]t?${after}`].join('|')
const operand=`${atom}|x/t|[−±-]?\\d+(?:[.,]\\d+)?|½|∞`
const pattern=new RegExp([
  String.raw`\$([^$]+)\$`,
  `(?:${atom})(?:\\s?[=≡<>≤≥∩→×]\\s?(?:${operand}))*`,
  `∩ (?:${atom})`,
  `${before}(?:B ?= ?I|K ≡ 0|[DG] ?= ?0|[Zz] ?[=<>] ?(?:1/z|0|∞))${after}`,
  `${before}[uvU]?\\((?:u, ?v|x, ?t|x/t|ξ)\\)`,
  `${before}U\\*`,'x–t(?!\\p{L})','≤ \\d+','→','∞',
].join('|'),'gu')

function toTex(text){
  if(text==='x–t')return String.raw`x\text{–}t`
  let tex=text
  for(const [symbol,command] of Object.entries(scripts))tex=tex.replaceAll(symbol,command+' ')
  return tex
    .replace(new RegExp(`[${subscripts}]+`,'g'),run=>'_{'+[...run].map(c=>plain[subscripts.indexOf(c)]).join('')+'}')
    .replace(new RegExp(`[${superscripts}]+`,'g'),run=>'^{'+[...run].map(c=>plain[superscripts.indexOf(c)]).join('')+'}')
    .replace(/./gu,c=>greek[c]?`\\${greek[c]} `:operators[c]?`\\${operators[c]} `:c)
    .replaceAll('½',String.raw`\tfrac12 `).replaceAll('−','-').replace(/(\d),(\d)/g,'$1{,}$2').replaceAll('U*','U^*')
    .replace(/\s+/g,' ').replace(/ (?=[_^=,)]|$)/g,'')
}

/** The text as a list of {text} and {tex}, in order. */
export function mathSegments(text){
  const segments=[]
  let end=0
  for(const match of text.matchAll(pattern)){
    if(match.index>end)segments.push({text:text.slice(end,match.index)})
    segments.push({tex:match[1]??toTex(match[0])})
    end=match.index+match[0].length
  }
  if(end<text.length)segments.push({text:text.slice(end)})
  return segments
}

/** a20 -> a_{20}, for the ten coefficients of the flux. */
export const coefficientTex=key=>String(key).replace(/^([ab])(\d)(\d)$/,(_,letter,i,j)=>`${letter}_{${i}${j}}`)
