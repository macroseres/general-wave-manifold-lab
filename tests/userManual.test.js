import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {english} from '../src/localization/language.js'
import {manualSections} from '../src/components/userManual.js'

const root=fileURLToPath(new URL('../src/',import.meta.url))
const source=readdirSync(root,{recursive:true}).map(file=>file.replaceAll('\\','/'))
  .filter(file=>/\.jsx?$/.test(file)&&!/serManual/.test(file)).map(file=>readFileSync(root+file,'utf8')).join('\n')
const names=text=>text.split('**').filter((_,i)=>i%2)

test('the names in the manual are those of the interface, in both languages',()=>{
  const wrong=[]
  for(const {items} of manualSections)for(const [pt,en] of items){
    const own=names(pt),translated=names(en)
    if(own.length!==translated.length){wrong.push(pt);continue}
    own.forEach((name,i)=>{
      if(!source.includes(name))wrong.push(`"${name}" is not in the interface`)
      if(english(name)!==translated[i])wrong.push(`"${name}" is "${english(name)}" on the screen, not "${translated[i]}"`)
    })
  }
  assert.deepEqual(wrong,[])
})
