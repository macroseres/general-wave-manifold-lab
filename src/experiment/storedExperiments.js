// Edited copies of the menu experiments, kept in the browser under the id of
// their entry and always in the standard form.
import {catalogEntries} from './catalog.js'
import {parseExperiment,serializeExperiment} from './schema.js'

const PREFIX='gwml-experiment:'
const LEGACY_PREFIX='gwml-edited-preset:'

export const storedExperimentKey=entry=>PREFIX+entry.id

// A copy saved before experiments named their layers opens with the layers
// of its entry.
const withEntryLayers=(experiment,entry)=>
  experiment.layers||!entry.experiment.layers?experiment:{...experiment,layers:entry.experiment.layers}

/** The edited copy of an entry, or the entry itself; a broken copy is dropped. */
export function storedExperiment(entry,storage=globalThis.localStorage){
  const key=storedExperimentKey(entry)
  const saved=storage?.getItem(key)
  if(!saved)return entry.experiment
  try{return withEntryLayers(parseExperiment(saved),entry)}
  catch{
    storage.removeItem(key)
    return entry.experiment
  }
}

/**
 * Copies edited before the standard form are converted to it and kept under
 * their entry; a copy that cannot be converted, or whose entry no longer
 * exists, is deleted. Returns how many were kept and deleted.
 */
export function convertStoredExperiments(storage=globalThis.localStorage){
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
