import test from 'node:test'
import assert from 'node:assert/strict'
import { fiber, zChartCoefficients } from '../src/math/charts/zChart.js'
import { fiberZ, ZChartCoefficients } from '../src/math/charts/reciprocalChart.js'
import { oldWavePreset } from '../src/math/flux/quadraticFlux.js'

const zero = Object.fromEntries(['a20','a11','a02','a10','a01','b20','b11','b02','b10','b01'].map(k => [k, 0]))
const near = (a,b,tol=1e-7) => assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(a),Math.abs(b)), `${a} != ${b}`)

test('degenerate fibers: P=Q=0, R nonzero is absent; all zero leaves the entire mean-state plane', () => {
  const absent = { ...zero, b10: 1 }
  assert.equal(fiber(0,0,absent).kind, 'degenerate') // R(0)=0, all mean states allowed
  assert.equal(fiber(1,0,absent).kind, 'absent')
  assert.equal(fiberZ(0,0,absent).kind, 'absent')
  assert.equal(fiber(2,0,zero).kind, 'degenerate')
  assert.equal(fiberZ(0,0,zero).kind, 'degenerate')
  // A single tau or eta cannot parameterize an entire 2D fiber.
})

test('projective coefficient homogenization includes Z=0 and overlap', () => {
  for (const p of [oldWavePreset(), { ...oldWavePreset(), a20:1.9, b20:.3 }, zero]) {
    const boundary=ZChartCoefficients(0,p)
    near(boundary.P,2*p.b20); near(boundary.Q,p.b11); near(boundary.R,p.b10)
    for (const z of [-4,-.7,.5,2.5]) {
      const Z=1/z, f=zChartCoefficients(z,p), g=ZChartCoefficients(Z,p)
      near(g.P,Z*Z*f.P); near(g.Q,Z*Z*f.Q); near(g.R,Z*Z*f.R)
      for (const tau of [-.5,.2]) {
        const a=fiber(z,tau,p), b=fiberZ(Z,tau*z*z,p)
        assert.equal(a.kind,b.kind)
        if (a.kind==='regular') a.Ubar.forEach((x,i)=>near(x,b.Ubar[i]))
      }
    }
  }
})
