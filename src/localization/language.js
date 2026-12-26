import {useEffect,useLayoutEffect,useState,useSyncExternalStore} from 'react'
import englishCatalog from './en.json' with {type:'json'}
import {readStored,writeStored} from '../state/safeStorage.js'

const storageKey='gwml-language'
const supported=new Set(['pt','en'])
const attributes=['aria-label','aria-description','alt','placeholder','title']
const ignored='script,style,code,pre,math,.katex,[translate="no"]'
const normalize=text=>text.replace(/\s+/gu,' ').trim()

function browserLanguage(languages=navigator.languages?.length?navigator.languages:[navigator.language]){
  for(const locale of languages??[]){
    if(!locale)continue
    const language=locale.toLowerCase().split('-')[0]
    if(supported.has(language))return language
  }
  return 'en'
}

const escapePattern=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const hole='{}'

/** Catalog lookup in three steps: the whole text; a sentence template, where
 * each {} stands for a value that is translated in turn; known fragments. */
export function makeEnglishTranslator(messages){
  const entries=Object.entries(messages).map(([key,value])=>[normalize(key),value.trim()])
  const catalog=Object.fromEntries(entries.filter(([key])=>!key.includes(hole)))
  // Most specific template first: the one with more fixed text.
  const templates=entries.filter(([key])=>key.includes(hole)).sort(([a],[b])=>b.length-a.length)
    .map(([key,value])=>({pattern:new RegExp('^'+key.split(hole).map(escapePattern).join('(.*?)')+'$','u'),parts:value.split(hole)}))
  const fragments=Object.keys(catalog).filter(key=>key.length>=4&&/\p{L}/u.test(key))
    .sort((a,b)=>b.length-a.length).map(escapePattern)
  const pattern=fragments.length?new RegExp('(?<![\\p{L}\\p{N}_])(?:'+fragments.join('|')+')(?![\\p{L}\\p{N}_])','gu'):null
  const fillTemplate=text=>{
    for(const {pattern,parts} of templates){
      const values=text.match(pattern)?.slice(1)
      if(values)return parts.map((part,i)=>part+(i<values.length?lookup(values[i]):'')).join('')
    }
    return null
  }
  const lookup=text=>Object.hasOwn(catalog,text)?catalog[text]:
    fillTemplate(text)??(pattern?text.replace(pattern,match=>catalog[match]):text)
  return text=>{
    const normalized=normalize(text)
    if(!/\p{L}/u.test(normalized))return text
    const translated=lookup(normalized)
    return translated===normalized?text:text.replace(/\S[\s\S]*\S|\S/u,()=>translated)
  }
}

export const english=makeEnglishTranslator(englishCatalog)

// Translate the rendered labels, including messages supplied by numerical
// reports. Keep IDs, input values, links, data attributes and KaTeX intact.
function translateTree(root,translate){
  const textRecords=new WeakMap(),attributeRecords=new WeakMap()
  const touchedText=new Set(),touchedElements=new Set()
  const applyText=node=>{
    if(!node.parentElement||node.parentElement.closest(ignored))return
    const previous=textRecords.get(node)
    if(previous?.translated===node.data)return
    const original=node.data,translated=translate(original)
    if(original===translated){
      textRecords.delete(node)
      touchedText.delete(node)
      return
    }
    textRecords.set(node,{original,translated})
    touchedText.add(node)
    node.data=translated
  }
  const applyAttribute=(element,name)=>{
    if(element.closest(ignored))return
    const original=element.getAttribute(name)
    let records=attributeRecords.get(element)
    if(original===null||records?.get(name)?.translated===original)return
    const translated=translate(original)
    if(original===translated){
      records?.delete(name)
      if(!records?.size)touchedElements.delete(element)
      return
    }
    if(!records){records=new Map();attributeRecords.set(element,records)}
    records.set(name,{original,translated})
    touchedElements.add(element)
    element.setAttribute(name,translated)
  }
  const scan=node=>{
    if(node.nodeType===Node.TEXT_NODE){applyText(node);return}
    if(node.nodeType!==Node.ELEMENT_NODE||node.closest(ignored))return
    for(const name of attributes)applyAttribute(node,name)
    for(const child of node.childNodes)scan(child)
  }
  scan(root)
  const observer=new MutationObserver(mutations=>{
    let removed=false
    for(const mutation of mutations){
      if(mutation.type==='characterData')applyText(mutation.target)
      else if(mutation.type==='attributes')applyAttribute(mutation.target,mutation.attributeName)
      else{
        mutation.addedNodes.forEach(scan)
        removed ||= mutation.removedNodes.length>0
      }
    }
    if(removed){
      for(const node of touchedText)if(!root.contains(node))touchedText.delete(node)
      for(const element of touchedElements)if(!root.contains(element))touchedElements.delete(element)
    }
  })
  observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes})
  return ()=>{
    observer.disconnect()
    for(const node of touchedText){
      const {original,translated}=textRecords.get(node)
      if(node.data===translated)node.data=original
    }
    for(const element of touchedElements)for(const [name,{original,translated}] of attributeRecords.get(element)){
      if(element.getAttribute(name)===translated)element.setAttribute(name,original)
    }
  }
}

// The language on the screen, for components that translate their own text.
let shownLanguage='pt'
const languageListeners=new Set()
function showLanguage(language){
  shownLanguage=language
  languageListeners.forEach(listener=>listener())
}
const subscribe=listener=>{languageListeners.add(listener);return ()=>languageListeners.delete(listener)}
const currentLanguage=()=>shownLanguage
export const useInterfaceTranslation=()=>useSyncExternalStore(subscribe,currentLanguage,currentLanguage)==='en'?english:identity

export function useLanguage(){
  const [preference,setPreference]=useState(()=>{
    const stored=readStored(storageKey)
    return supported.has(stored)?stored:'auto'
  })
  const [automatic,setAutomatic]=useState(()=>browserLanguage())
  const language=preference==='auto'?automatic:preference

  useEffect(()=>{
    const update=()=>setAutomatic(browserLanguage())
    window.addEventListener('languagechange',update)
    return ()=>window.removeEventListener('languagechange',update)
  },[])
  useEffect(()=>{writeStored(storageKey,preference)},[preference])
  useLayoutEffect(()=>{
    document.documentElement.lang=language==='pt'?'pt-BR':'en'
    showLanguage(language)
    const root=document.getElementById('root')
    if(language==='en'&&root)return translateTree(root,english)
  },[language])
  return {language,preference,setPreference,translate:language==='en'?english:identity}
}

const identity=value=>value
