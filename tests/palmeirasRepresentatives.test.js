import test from 'node:test'
import assert from 'node:assert/strict'
import {palmeirasRepresentatives} from '../src/math/flux/palmeirasSubcases.js'
import {oldWavePreset} from '../src/math/flux/quadraticFlux.js'

// Deterministic sample of Palmeiras fluxes with a full linear part.
const sample=[[-1.5,-0.5],[-3,-0.3],[-2.17,-3.2],[1.19,-3.88],[-2.94,-1.88],[2.5,1.3],[-0.6,2.2],[3.1,-0.4]]
const flux=([B1,B2])=>({...oldWavePreset({B1,B2}),a10:.3,a01:-.2,b10:.5,b01:.1})

test('the representatives of a flux share the case I–IV; three of them carry A, B and C', () => {
  for(const point of sample){
    const reps=palmeirasRepresentatives(flux(point))
    assert.ok(reps.length===1||reps.length===3,String(point))
    assert.ok(reps.every(rep=>rep.B2<=0&&rep.c===1))
    const subcases=reps.map(rep=>rep.subcase)
    assert.ok(subcases.every(Boolean))
    assert.equal(new Set(subcases.map(name=>name.split('-')[0])).size,1,String(point))
    if(reps.length===3)assert.deepEqual(subcases.map(name=>name.split('-')[1]).sort(),['A','B','C'])
    else assert.equal(subcases[0],'IV')
  }
})
