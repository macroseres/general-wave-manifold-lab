// Edited copies of the menu experiments, kept in the browser under the id of
// their entry and always in the standard form.
import {catalogEntries} from './catalog.js'
import {safeLocalStorage} from '../state/safeStorage.js'
import {parseExperiment,serializeExperiment,validateExperiment} from './schema.js'
// The menu experiments as they were redone in the app and exported with
// "Exportar experimentos salvos": they replace the entries of the code, for
// everyone. A copy edited in this browser still comes first.
import curated from './curatedExperiments.json' with {type: 'json'}

const PREFIX='gwml-experiment:'
const LEGACY_PREFIX='gwml-edited-preset:'

export const storedExperimentKey=entry=>PREFIX+entry.id

// A copy saved before experiments named their layers opens with the layers
// of its entry.
const withEntryLayers=(experiment,entry)=>
  experiment.layers||!entry.experiment.layers?experiment:{...experiment,layers:entry.experiment.layers}

let curatedExperiments=curated
/** The curated experiments now in use, by entry id. */
export const curatedExperimentMap=()=>curatedExperiments
/** Replaces them while the app runs: the admin calls it after writing the file. */
export function replaceCuratedExperiments(map){curatedExperiments=map??{}}

/** The experiment of an entry as published: the curated one if any, else the code's. */
export function publishedExperiment(entry){
  const experiment=curatedExperiments[entry.id]
  if(!experiment)return entry.experiment
  try{return validateExperiment({...experiment,title:entry.title})}
  catch{return entry.experiment}
}

/** The edited copy of an entry, or the entry itself; a broken copy is dropped. */
export function storedExperiment(entry,storage=safeLocalStorage()){
  const key=storedExperimentKey(entry)
  const saved=storage?.getItem(key)
  if(!saved)return publishedExperiment(entry)
  try{return withEntryLayers(parseExperiment(saved),entry)}
  catch{
    storage.removeItem(key)
    return publishedExperiment(entry)
  }
}

/**
 * Copies edited before the standard form are converted to it and kept under
 * their entry; a copy that cannot be converted, or whose entry no longer
 * exists, is deleted. Returns how many were kept and deleted.
 */
export function convertStoredExperiments(storage=safeLocalStorage()){
  if(!storage)return {kept:0,deleted:0}
  const legacy=[]
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i)
    if(key?.startsWith(LEGACY_PREFIX))legacy.push(key)
  }
  if(!legacy.length)return {kept:0,deleted:0}
  const byLegacyKey=new Map()
  for(const entry of catalogEntries())byLegacyKey.set(entry.legacyKey,[...byLegacyKey.get(entry.legacyKey)??[],entry])
  let kept=0
  for(const key of legacy){
    const entries=byLegacyKey.get(key.slice(LEGACY_PREFIX.length))??[]
    try{
      const experiment=parseExperiment(storage.getItem(key))
      for(const entry of entries){
        const study=entry.experiment.study
        storage.setItem(storedExperimentKey(entry),serializeExperiment(withEntryLayers({...experiment,title:entry.title,...(study?{study}:{})},entry)))
      }
      if(entries.length)kept++
    }catch{
      // Not convertible: dropped below.
    }
    storage.removeItem(key)
  }
  return {kept,deleted:legacy.length-kept}
}

/**
 * Every menu experiment saved in this browser, by entry id, in the form of
 * curatedExperiments.json: exporting them and copying the file into the code
 * publishes them. A copy that no longer parses is left out.
 */
export function savedMenuExperiments(storage=safeLocalStorage()){
  const saved={}
  if(!storage)return saved
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i)
    if(!key?.startsWith(PREFIX))continue
    try{saved[key.slice(PREFIX.length)]=parseExperiment(storage.getItem(key))}
    catch{
      // A broken copy is not exported.
    }
  }
  return Object.fromEntries(Object.entries(saved).sort(([a],[b])=>a.localeCompare(b)))
}
