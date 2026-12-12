import test from 'node:test'
import assert from 'node:assert/strict'
import {createExperiment,parseExperiment,readExperiment,serializeExperiment,validateExperiment} from '../src/experiment/schema.js'
import {btRealPolesEntry,catalogEntries,chainEntry,figure7Entry,schaefferShearerEntry} from '../src/experiment/catalog.js'
import {convertStoredExperiments,storedExperiment,storedExperimentKey} from '../src/experiment/storedExperiments.js'
import {certifiedChainExamples} from '../src/experiment/chainExamples.js'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {LAYER_IDS} from '../src/experiment/layers.js'

const flux={a20:1,a11:0,a02:0,a10:0,a01:0,b20:0,b11:1,b02:0,b10:0,b01:0}

function memoryStorage(entries={}){
  const map=new Map(Object.entries(entries))
  return {
    get length(){return map.size},
    key:i=>[...map.keys()][i]??null,
    getItem:key=>map.has(key)?map.get(key):null,
    setItem:(key,value)=>map.set(key,String(value)),
    removeItem:key=>map.delete(key),
    keys:()=>[...map.keys()],
  }
}

test('an experiment keeps only the flux, the states and what was chosen',()=>{
  const experiment=createExperiment({title:'RC',flux,states:{left:[0,1],right:[1,0]},construction:{pattern:'RC'},
    stateWindow:{uMin:-3,uMax:3,vMin:-2,vMax:2}})
  assert.deepEqual(Object.keys(experiment),['schema','schemaVersion','title','flux','states','construction','stateWindow'])
  assert.deepEqual(parseExperiment(serializeExperiment(experiment)),experiment)
  const bare=createExperiment({flux,states:{left:[0,1]}})
  assert.deepEqual(Object.keys(bare),['schema','schemaVersion','title','flux','states'])
  assert.deepEqual(bare.states,{left:[0,1],right:null})
})

test('anything outside the standard form is refused',()=>{
  const base=createExperiment({flux,states:{left:[0,1],right:[1,0]}})
  assert.throws(()=>validateExperiment({...base,visibility:{}}),/visibility não faz parte/)
  assert.throws(()=>validateExperiment({...base,flux:{...flux,c:1}}),/flux\.c não faz parte/)
  assert.throws(()=>validateExperiment({...base,flux:{...flux,a20:NaN}}),/flux\.a20/)
  assert.throws(()=>validateExperiment({...base,states:{left:[0],right:null}}),/states\.left/)
  assert.throws(()=>validateExperiment({...base,stateWindow:{uMin:1,uMax:0,vMin:0,vMax:1}}),/stateWindow/)
  assert.throws(()=>validateExperiment({...base,states:{left:[0,1],right:null},construction:{pattern:'RR'}}),/dois estados/)
  assert.throws(()=>validateExperiment({...base,schemaVersion:99}),/não suportada/)
  assert.throws(()=>parseExperiment('{'),/JSON válido/)
  assert.throws(()=>validateExperiment({...base,layers:['E','sonic']}),/camada desconhecida/)
  assert.throws(()=>validateExperiment({...base,layers:'E'}),/lista/)
})

test('the layers of an experiment are kept in the order of the hierarchy',()=>{
  const experiment=createExperiment({flux,states:{},layers:['DS','E','BT+','J','E']})
  assert.deepEqual(experiment.layers,['E','J','BT+','DS'])
  assert.deepEqual(createExperiment({flux,states:{},layers:[]}).layers,[])
  assert.deepEqual(LAYER_IDS.slice(0,9),['E','J','B-','B+','BT-','BT+','Hys-','Hys+','DS'])
})

test('each family of the menu opens with the layers it is about',()=>{
  const entries=catalogEntries()
  assert.ok(entries.every(entry=>Array.isArray(entry.experiment.layers)))
  const chains=entries.filter(entry=>entry.experiment.construction)
  assert.ok(chains.every(entry=>!entry.experiment.layers.includes('E')))
  for(const example of schaefferShearerExamples){
    const layers=schaefferShearerEntry(example).experiment.layers
    assert.ok(!layers.includes('S-')&&!layers.includes('S+'),example.id)
    assert.ok(layers.includes('C-slow')&&layers.includes('C-fast'),example.id)
  }
  assert.deepEqual(btRealPolesEntry.experiment.layers,['E','J','BT-','BT+','C-slow','C-fast'])
})

test('files of versions 1 to 4 keep their flux, states, construction and window',()=>{
  const legacy={
    schema:'general-wave-manifold-lab/experiment',schemaVersion:4,producer:{app:'general-wave-manifold-lab',version:'x'},
    scientific:{flux,samplingDomain:{tauMin:-1,tauMax:1,YMin:-1,YMax:1},point:{tau:0,Y:0,zc:0},
      riemannStates:{left:[0,1],right:[1,0]},chartConvention:{},numericalPolicy:{},
      construction:{requested:true,selectedIndex:2,selectedPattern:'RS',sonicSeedId:null}},
    presentation:{visibility:{showJ:true},axisScale:{tau:1,Y:1,zc:1},statePointView:{window:{uMin:-4,uMax:4,vMin:-3,vMax:3},tangencyVisibility:{}}},
  }
  const converted=readExperiment(legacy)
  assert.deepEqual(converted,createExperiment({title:'Experimento',flux,states:{left:[0,1],right:[1,0]},
    construction:{pattern:'RS'},stateWindow:{uMin:-4,uMax:4,vMin:-3,vMax:3}}))
  const v2={...legacy,schemaVersion:2,scientific:{...legacy.scientific,riemannStates:undefined,construction:undefined}}
  assert.deepEqual(readExperiment(v2).states,{left:null,right:null})
  assert.throws(()=>readExperiment({...legacy,scientific:{...legacy.scientific,flux:{a20:1}}}),/não pôde ser convertido/)
})

test('every entry of the menu is a standard experiment with its own id',()=>{
  const entries=catalogEntries()
  assert.ok(entries.length>600)
  assert.equal(new Set(entries.map(entry=>entry.id)).size,entries.length)
  for(const entry of entries)assert.deepEqual(validateExperiment(entry.experiment),entry.experiment,entry.id)
  const chain=chainEntry(certifiedChainExamples.find(example=>example.pattern==='RC'),'certified')
  assert.deepEqual(chain.experiment.construction,{pattern:'RC'})
  assert.ok(entries.filter(entry=>entry.experiment.study).length>=20)
})

test('edited copies from before the standard form are converted or deleted',()=>{
  const example=certifiedChainExamples.find(example=>example.pattern==='RC')
  const entry=chainEntry(example,'certified')
  const old={
    schema:'general-wave-manifold-lab/experiment',schemaVersion:4,
    scientific:{flux:example.coefficients,riemannStates:example.states,construction:{requested:true,selectedPattern:'RC'}},
    presentation:{},
  }
  const figure=figure7Entry('a')
  const storage=memoryStorage({
    ['gwml-edited-preset:'+entry.legacyKey]:JSON.stringify(old),
    ['gwml-edited-preset:'+figure.legacyKey]:JSON.stringify({...old,scientific:{...old.scientific,flux:{a20:1}}}),
    'gwml-edited-preset:unknown':JSON.stringify(old),
    'gwml-theme':'dark',
  })
  assert.deepEqual(convertStoredExperiments(storage),{kept:1,deleted:2})
  assert.ok(storage.keys().every(key=>!key.startsWith('gwml-edited-preset:')))
  assert.equal(storage.getItem('gwml-theme'),'dark')
  const stored=storedExperiment(entry,storage)
  assert.equal(stored.title,entry.title)
  assert.deepEqual(stored.construction,{pattern:'RC'})
  assert.deepEqual(stored.states,entry.experiment.states)
  assert.deepEqual(stored.layers,entry.experiment.layers)
  assert.deepEqual(storedExperiment(figure,storage),figure.experiment)
})

test('a broken edited copy is dropped and the menu entry is used',()=>{
  const entry=figure7Entry('a')
  const storage=memoryStorage({[storedExperimentKey(entry)]:'{"schema":1}'})
  assert.deepEqual(storedExperiment(entry,storage),entry.experiment)
  assert.equal(storage.getItem(storedExperimentKey(entry)),null)
})

test('an experiment keeps the 3D view: visual scale and sampling window',()=>{
  const flux=Object.fromEntries(['a20','a11','a02','a10','a01','b20','b11','b02','b10','b01'].map((key,i)=>[key,i/10]))
  const view3d={axisScale:{tau:2.5,Y:.6,zc:2.5},samplingWindow:{tauMin:-1.5,tauMax:1.5,YMin:-3.5,YMax:3.5}}
  const experiment=createExperiment({flux,states:{left:[0,1],right:[1,0]},view3d})
  assert.deepEqual(parseExperiment(serializeExperiment(experiment)).view3d,view3d)
  assert.throws(()=>validateExperiment({...experiment,view3d:{axisScale:{tau:0,Y:1,zc:1}}}),/positivo/)
  assert.throws(()=>validateExperiment({...experiment,view3d:{samplingWindow:{tauMin:1,tauMax:0,YMin:0,YMax:1}}}),/mínimo/)
})
