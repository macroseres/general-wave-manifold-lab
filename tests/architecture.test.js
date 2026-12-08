import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')

function jsFiles(dir){
  const out=[]
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const p=path.join(dir,entry.name)
    if(entry.isDirectory())out.push(...jsFiles(p))
    else if(/\.[cm]?[jt]sx?$/.test(entry.name))out.push(p)
  }
  return out
}

function forbiddenImports(dir){
  const forbidden=/\b(?:from\s*|import\s*\(\s*)['"](?:react(?:\/[^'"]*)?|three(?:\/[^'"]*)?|@react-three\/[^'"]+)['"]/g
  return jsFiles(dir).flatMap(file=>{
    const text=fs.readFileSync(file,'utf8')
    return [...text.matchAll(forbidden)].map(m=>({file:path.relative(root,file),specifier:m[0]}))
  })
}

test('math layer is independent of React and Three.js',()=>{
  assert.deepEqual(forbiddenImports(path.join(root,'src','math')),[])
})

test('geometry layer is independent of React and Three.js',()=>{
  assert.deepEqual(forbiddenImports(path.join(root,'src','geometry')),[])
})

// Dependency direction: mathematics -> numerics -> geometry -> visualization -> UI.
// Relative imports from a lower layer into a higher one are rejected.
function upwardImports(dir,layers){
  const pattern=/\b(?:from\s*|import\s*\(\s*)['"]((?:\.\.?\/)+[^'"]+)['"]/g
  const src=path.join(root,'src')
  return jsFiles(dir).flatMap(file=>{
    const text=fs.readFileSync(file,'utf8')
    return [...text.matchAll(pattern)].flatMap(m=>{
      const target=path.relative(src,path.resolve(path.dirname(file),m[1])).split(path.sep)[0]
      return layers.includes(target)?[{file:path.relative(root,file),specifier:m[1]}]:[]
    })
  })
}

test('math layer does not import geometry, rendering, UI or configuration',()=>{
  assert.deepEqual(upwardImports(path.join(root,'src','math'),
    ['geometry','rendering','components','hooks','config','experiment','localization']),[])
})

test('geometry layer does not import rendering or UI modules',()=>{
  // Known exception: sharedProjectedLoci.js attaches display colours from
  // config/waveColors.js to each locus. Moving that presentation data to the
  // visualization layer is pending; no other geometry module may import config.
  const violations=upwardImports(path.join(root,'src','geometry'),
    ['rendering','components','hooks','config','experiment','localization'])
    .filter(v=>!(v.file===path.join('src','geometry','sharedProjectedLoci.js')&&v.specifier==='../config/waveColors.js'))
  assert.deepEqual(violations,[])
})

import { NUMERICAL_POLICY, numericalPolicySnapshot } from '../src/math/numerics/policy.js'

test('numerical policy snapshot is serializable, detached and grouped by semantic role',()=>{
  const snapshot=numericalPolicySnapshot()
  assert.deepEqual(snapshot,NUMERICAL_POLICY)
  snapshot.rarefaction.orbitStep=999
  assert.notEqual(snapshot.rarefaction.orbitStep,NUMERICAL_POLICY.rarefaction.orbitStep)
  assert.doesNotThrow(()=>JSON.stringify(snapshot))
  for(const [group,key] of [['algebra','regularityTolerance'],['spectrum','coincidenceEventRelativeTolerance'],
    ['rarefaction','orbitStep'],['rarefaction','adaptiveAbsoluteTolerance'],['rarefaction','adaptiveRelativeTolerance'],
    ['rarefaction','adaptiveMinStep'],['rarefaction','orbitStagnationTolerance'],
    ['charts','reciprocalBoundaryTolerance'],['sonic','determinantTolerance']]){
    assert.equal(typeof NUMERICAL_POLICY[group][key],'number',`${group}.${key}`)
  }
})

test('Scene renderer does not integrate ODEs or evaluate sonic equations directly',()=>{
  const scene=readSceneSource()
  for(const forbidden of ['rarefactionField(', 'sonicData(', 'rk4Step(', 'zFromZc(']){
    assert.equal(scene.includes(forbidden),false,`Scene.jsx still contains scientific operation ${forbidden}`)
  }
})

import { createExperiment, parseExperiment, validateExperiment, numericalPolicyMatchesCurrent } from '../src/experiment/schema.js'
import { readSceneSource } from './helpers/sceneSource.js'

test('experiment schema round-trips scientific and presentation state',()=>{
  const experiment=createExperiment({appVersion:'0.7.0-dev.17',coefficients:{a20:1,a11:2,a02:3,a10:4,a01:5,b20:6,b11:7,b02:8,b10:9,b01:10},samplingDomain:{tauMin:-2,tauMax:3,YMin:-4,YMax:5},point:{tau:.2,Y:-.3,zc:.4},visibility:{showSMinus:true,showSPlus:false,showRarefaction:true,showRareCurves:true,showFiniteStable:false,showFiniteUnstable:true,showInfinityStable:true,showInfinityUnstable:false},axisScale:{tau:1,Y:.5,zc:2}})
  const parsed=parseExperiment(JSON.stringify(experiment))
  assert.deepEqual(parsed,experiment)
  assert.equal(numericalPolicyMatchesCurrent(parsed),true)
})

test('experiment validation rejects unknown schema and invalid scientific domains',()=>{
  const base=createExperiment({appVersion:'x',coefficients:{a20:1,a11:0,a02:0,a10:0,a01:0,b20:0,b11:1,b02:0,b10:0,b01:0},samplingDomain:{tauMin:-1,tauMax:1,YMin:-1,YMax:1},point:{tau:0,Y:0,zc:0},visibility:{showSMinus:true,showSPlus:true,showRarefaction:true,showRareCurves:true,showFiniteStable:true,showFiniteUnstable:true,showInfinityStable:true,showInfinityUnstable:true},axisScale:{tau:1,Y:1,zc:1}})
  assert.throws(()=>validateExperiment({...base,schemaVersion:99}),/schema/i)
  const bad=structuredClone(base);bad.scientific.samplingDomain.tauMax=bad.scientific.samplingDomain.tauMin
  assert.throws(()=>validateExperiment(bad),/tauMin/)
})

test('experiment numerical policy detects reproducibility mismatch',()=>{
  const base=createExperiment({appVersion:'x',coefficients:{a20:1,a11:0,a02:0,a10:0,a01:0,b20:0,b11:1,b02:0,b10:0,b01:0},samplingDomain:{tauMin:-1,tauMax:1,YMin:-1,YMax:1},point:{tau:0,Y:0,zc:0},visibility:{showSMinus:true,showSPlus:true,showRarefaction:true,showRareCurves:true,showFiniteStable:true,showFiniteUnstable:true,showInfinityStable:true,showInfinityUnstable:true},axisScale:{tau:1,Y:1,zc:1}})
  base.scientific.numericalPolicy.rarefaction.orbitStep*=2
  assert.equal(numericalPolicyMatchesCurrent(base),false)
})


test('experiment schema v1 migrates domain to samplingDomain without changing values',()=>{
  const current=createExperiment({appVersion:'x',coefficients:{a20:1,a11:0,a02:0,a10:0,a01:0,b20:0,b11:1,b02:0,b10:0,b01:0},samplingDomain:{tauMin:-2,tauMax:3,YMin:-4,YMax:5},point:{tau:0,Y:0,zc:0},visibility:{showSMinus:true,showSPlus:true,showRarefaction:true,showRareCurves:true,showFiniteStable:true,showFiniteUnstable:true,showInfinityStable:true,showInfinityUnstable:true},axisScale:{tau:1,Y:1,zc:1}})
  const legacy=structuredClone(current);legacy.schemaVersion=1;legacy.scientific.domain=legacy.scientific.samplingDomain;delete legacy.scientific.samplingDomain
  const migrated=validateExperiment(legacy)
  assert.equal(migrated.schemaVersion,4)
  assert.deepEqual(migrated.scientific.samplingDomain,current.scientific.samplingDomain)
  assert.equal('domain' in migrated.scientific,false)
})

test('sonic rendering and public sonic API never solve the surface as Y(tau,z)',()=>{
  const surface=fs.readFileSync(path.join(root,'src/geometry/sonic/surface.js'),'utf8')
  const sonic=fs.readFileSync(path.join(root,'src/math/sonic/sonic.js'),'utf8')
  assert.doesNotMatch(surface,/yMinus|yPlus|\/\s*d\.detM|\/\s*detM/)
  assert.doesNotMatch(sonic,/yMinus|yPlus/)
})
