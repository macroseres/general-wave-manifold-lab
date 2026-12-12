import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogEntries} from '../src/experiment/catalog.js'
import {publishedExperiment,savedMenuExperiments,storedExperiment,storedExperimentKey} from '../src/experiment/storedExperiments.js'
import {serializeExperiment} from '../src/experiment/schema.js'
import curated from '../src/experiment/curatedExperiments.json' with {type: 'json'}

const memoryStorage=(items={})=>{
  const map=new Map(Object.entries(items))
  return {get length(){return map.size},key:i=>[...map.keys()][i]??null,getItem:key=>map.get(key)??null,
    setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)}
}

test('every curated experiment belongs to a menu entry and is valid',()=>{
  const entries=new Map(catalogEntries().map(entry=>[entry.id,entry]))
  for(const id of Object.keys(curated)){
    assert.ok(entries.has(id),`unknown entry ${id}`)
    assert.notEqual(publishedExperiment(entries.get(id)),entries.get(id).experiment,`invalid curated ${id}`)
  }
})

test('saved menu experiments export in the curated form and open back',()=>{
  const entry=catalogEntries().find(item=>item.experiment.study?.startsWith('schaeffer-shearer'))
  const edited={...entry.experiment,layers:['E'],view3d:{axisScale:{tau:1.2,Y:.6,zc:2.5}}}
  const storage=memoryStorage({[storedExperimentKey(entry)]:serializeExperiment(edited),'gwml-theme':'dark'})
  const exported=savedMenuExperiments(storage)
  assert.deepEqual(Object.keys(exported),[entry.id])
  assert.deepEqual(exported[entry.id].layers,['E'])
  assert.deepEqual(storedExperiment(entry,storage).view3d,edited.view3d)
  assert.deepEqual(storedExperiment(entry,memoryStorage()),publishedExperiment(entry))
})

test('the admin route only writes valid experiments, sorted by id',async()=>{
  const {normalizeCuratedExperiments}=await import('../scripts/experiment-admin.js')
  const entry=catalogEntries()[0]
  const normalized=normalizeCuratedExperiments({z:entry.experiment,[entry.id]:entry.experiment})
  assert.deepEqual(Object.keys(normalized),[entry.id,'z'].sort())
  assert.throws(()=>normalizeCuratedExperiments({x:{...entry.experiment,layers:['nope']}}),/x: layers/)
  assert.throws(()=>normalizeCuratedExperiments([]),/objeto/)
})
