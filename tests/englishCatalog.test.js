import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {english,makeEnglishTranslator} from '../src/localization/language.js'

const require=createRequire(import.meta.url)
// The parser eslint already uses; it is not a dependency of its own.
const espree=createRequire(require.resolve('eslint'))('espree')
const root=fileURLToPath(new URL('../src/',import.meta.url))
const catalog=JSON.parse(readFileSync(root+'localization/en.json','utf8'))
const normalize=text=>text.replace(/\s+/gu,' ').trim()
const holes=text=>text.split('{}').length-1

const visibleAttributes=new Set(['aria-label','title','placeholder','alt','description','method'])

/** Every text of a source file that could reach the screen: JSX text, strings
 * and template literals, with {} for each inserted value. */
function sourceTexts(file){
  const texts=[]
  const add=(value,node,visible=false)=>{
    const text=normalize(value)
    if(/\p{L}/u.test(text))texts.push({text,visible,at:`${file}:${node.loc.start.line}`})
  }
  const visit=node=>{
    if(Array.isArray(node)){node.forEach(visit);return}
    if(!node||typeof node!=='object'||!node.type)return
    // LaTeX and imports are never translated.
    if(node.type==='TaggedTemplateExpression'||node.type==='ImportDeclaration')return
    if(node.type==='JSXElement'&&/^(MathLabel|MathBlock|style|code|pre)$/.test(node.openingElement.name.name))return
    if(node.type==='JSXText')add(node.value,node,true)
    if(node.type==='JSXAttribute'&&visibleAttributes.has(node.name.name)&&node.value?.type==='Literal')add(node.value.value,node,true)
    if(node.type==='Literal'&&typeof node.value==='string')add(node.value,node)
    if(node.type==='TemplateLiteral')add(node.quasis.map(part=>part.value.cooked).join('{}'),node)
    for(const key in node)if(key!=='loc')visit(node[key])
  }
  visit(espree.parse(readFileSync(root+file,'utf8'),{ecmaVersion:'latest',sourceType:'module',ecmaFeatures:{jsx:true},loc:true}))
  return texts
}

// The manual holds both languages in full and is marked translate="no".
const untranslatedFiles=new Set(['components/UserManualDialog.jsx'])
const allowed=new Set([
  // Name of the language in the language menu.
  'Português',
  // Proper names in English results.
  'Disco de Poincaré centrado em','Sim (Péclet de célula ≤ 2)',
  // LaTeX.
  String.raw`P_{{},\mathrm{fim}}^{\mathrm{nl}}`,
])

// Names and symbols that are the same in both languages.
const neutralWords=['lab','uv','tr','det','presets','δy','δz']

const words=text=>text.toLowerCase().match(/(?<![\p{L}\\/.#_-])\p{L}{3,}(?![\p{L}_(=/:-])/gu)??[]
const functionWords=/(?<![\p{L}\\])(?:não|para|com|uma|dos|das|até|que|nos|nas|pelo|pela|seu|sua)(?!\p{L})/iu

test('every interface text has an English translation',()=>{
  const portuguese=new Set(Object.keys(catalog).flatMap(words))
  const translated=new Set(Object.values(catalog).flatMap(words))
  const known=new Set([...Object.values(catalog).flatMap(value=>value.toLowerCase().match(/\p{L}{2,}/gu)??[]),...neutralWords])
  const files=readdirSync(root,{recursive:true}).map(file=>file.replaceAll('\\','/'))
    .filter(file=>/\.jsx?$/.test(file)&&!file.startsWith('localization/')&&!untranslatedFiles.has(file))
  // [geometria] starts the messages of the developer console.
  // Text certain to be on the screen must consist of known English words only.
  // Other strings may be identifiers: there only Portuguese words count.
  const unknown=text=>(text.toLowerCase().match(/(?<![\p{L}\\_^])\p{L}{2,}/gu)??[]).some(word=>!known.has(word))
    ||/(?<![\p{L}\\_^(])[eéo](?![\p{L}\p{N}_^=])/u.test(text)
  const missing=[]
  for(const {text,visible,at} of files.flatMap(sourceTexts)){
    if(allowed.has(text)||text.startsWith('[geometria]')||/^\.{0,2}\//.test(text))continue
    // A digit stands for each value, as on the screen: it can touch a word.
    const result=english(text.replaceAll('{}','1'))
    const left=words(result).filter(word=>portuguese.has(word)&&!translated.has(word)||/[ãõçáéíóúâêô]/.test(word))
    if(left.length||visible&&unknown(result)||functionWords.test(result))missing.push(`${at} "${text}" → "${result}"`)
  }
  assert.deepEqual([...new Set(missing)],[],'add these texts to src/localization/en.json')
})

test('translations keep the structure of the source text',()=>{
  for(const [key,value] of Object.entries(catalog)){
    assert.equal(holes(value),holes(key),`values of "${key}"`)
    assert.doesNotMatch(value,/©|\\"|^[#!•~]/,`translation of "${key}"`)
    if(/[:(—]$/.test(key.trim()))assert.match(value.trim(),/[:(—]$/,`ending of "${key}"`)
  }
})

test('templates translate the sentence and its values',()=>{
  const translate=makeEnglishTranslator({
    'Corte {} × {}':'Slice {} × {}','{}: {}% da janela é {}.':'{}: {}% of the window is {}.',
    'elipse':'ellipse','Elíptica':'Elliptic','de':'of',
  })
  assert.equal(translate('Corte a₂₀ × b₀₂'),'Slice a₂₀ × b₀₂')
  assert.equal(translate(' Elíptica: 35% da janela é elipse. '),' Elliptic: 35% of the window is ellipse. ')
})

test('hierarchy descriptions read as English sentences',()=>{
  assert.equal(english('𝒥: vai ao infinito em 3 direções, encontra ℰ em 1 ponto'),'𝒥: goes to infinity in 3 directions, meets ℰ at 1 point')
  assert.equal(english('𝓑±: 3 retas tangentes a ℰ; cada uma cruza 𝒥 uma vez fora do contato'),'𝓑±: 3 lines tangent to ℰ; each crosses 𝒥 once away from the contact')
})
