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

test('the admin route accepts only this app opened on this computer',async()=>{
  const {localRequest}=await import('../scripts/experiment-admin.js')
  const req=(remoteAddress,host,origin)=>({socket:{remoteAddress},headers:{host,...(origin?{origin}:{})}})
  assert.equal(localRequest(req('127.0.0.1','localhost:5180','http://localhost:5180')),true)
  assert.equal(localRequest(req('::1','localhost:5180')),true)
  // A machine on the network that forges Host and Origin.
  assert.equal(localRequest(req('192.168.0.20','localhost:5180','http://localhost:5180')),false)
  // A page served on another local port.
  assert.equal(localRequest(req('127.0.0.1','localhost:5180','http://localhost:8888')),false)
  // DNS rebinding.
  assert.equal(localRequest(req('127.0.0.1','evil.example:5180','http://evil.example:5180')),false)
})

test('an admin save changes only its own entry of the curated file',async()=>{
  const {applyCuratedChange}=await import('../scripts/experiment-admin.js')
  const [a,b]=catalogEntries()
  const current={[a.id]:a.experiment}
  const added=applyCuratedChange(current,{id:b.id,experiment:b.experiment})
  assert.deepEqual(Object.keys(added),[a.id,b.id].sort())
  assert.deepEqual(Object.keys(applyCuratedChange(added,{id:a.id,experiment:null})),[b.id])
  assert.throws(()=>applyCuratedChange(current,{id:'',experiment:null}),/sem id/)
  assert.throws(()=>applyCuratedChange(current,{id:a.id}),/sem experimento/)
  assert.throws(()=>applyCuratedChange(current,{id:'__proto__',experiment:b.experiment}),/reservado/)
  assert.throws(()=>applyCuratedChange(current,{id:' '+b.id,experiment:b.experiment}),/espaços/)
})
