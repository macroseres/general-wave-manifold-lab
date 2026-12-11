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

import { readSceneSource } from './helpers/sceneSource.js'

test('sonic rendering and public sonic API never solve the surface as Y(tau,z)',()=>{
  const surface=fs.readFileSync(path.join(root,'src/geometry/sonic/surface.js'),'utf8')
  const sonic=fs.readFileSync(path.join(root,'src/math/sonic/sonic.js'),'utf8')
  assert.doesNotMatch(surface,/yMinus|yPlus|\/\s*d\.detM|\/\s*detM/)
  assert.doesNotMatch(sonic,/yMinus|yPlus/)
})
