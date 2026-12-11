import test from 'node:test'
import assert from 'node:assert/strict'
import {rasterSubregions} from '../src/geometry/state/curveHierarchyRaster.js'
import {curveSignature,signatureKey} from '../src/geometry/state/curveHierarchy.js'
import {coincidenceFormFlux} from '../src/math/flux/coincidenceNormalForms.js'

const keyAt=(kind,a20,b02)=>signatureKey({...curveSignature(coincidenceFormFlux(kind,{a20,b02:Math.abs(b02),b10:1})),bifurcation:null},4)

test('uma mesma combinação de sinais com duas peças recebe a assinatura de cada peça',()=>{
  // Hyperbolic form, outside the V |a20 - 3/2| = b02: the pieces left and
  // right of it share every sign but not the cyclic order of the directions.
  const [x0,x1,y0,y1]=[.9,2.3,-.6,.6],width=280,height=240
  const toPlane=(x,y)=>[x0+(x1-x0)*x/width,y1-(y1-y0)*y/height]
  const raster=rasterSubregions({kind:'hyperbolic',b10:1,width,height,toPlane,step:2})
  const regionAt=(a,b)=>{
    const i=Math.round(((a-x0)/(x1-x0)*width-raster.offset[0])/raster.step),j=Math.round(((y1-b)/(y1-y0)*height-raster.offset[1])/raster.step)
    return raster.regions.find(region=>region.index===raster.grid[j*raster.cols+i])
  }
  const left=regionAt(1.2,.08),right=regionAt(2,.08)
  assert.notEqual(keyAt('hyperbolic',1.2,.08),keyAt('hyperbolic',2,.08))
  assert.equal(left.key,keyAt('hyperbolic',1.2,.08))
  assert.equal(right.key,keyAt('hyperbolic',2,.08))
  assert.notEqual(left.index,right.index)
})
