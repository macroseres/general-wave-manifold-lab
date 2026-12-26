import {useThree} from '@react-three/fiber'
import {useEffect} from 'react'
import {registerCapture} from '../../rendering/canvasCapture.js'

// A side longer than this is refused by some graphics cards.
const MAX_SIDE=8192

/** Lets the figure export redraw this canvas at a higher resolution. */
export default function FigureCapture(){
  const get=useThree(state=>state.get),canvas=useThree(state=>state.gl.domElement)
  useEffect(()=>registerCapture(canvas,scale=>{
    const {gl,scene,camera,size}=get(),ratio=gl.getPixelRatio()
    const next=Math.min(scale,MAX_SIDE/Math.max(size.width,size.height))
    // Round points give their size in device pixels.
    const resizeDots=factor=>scene.traverse(({material})=>{
      if(material?.uniforms?.diameter)material.uniforms.diameter.value*=factor
    })
    try{
      gl.setPixelRatio(next)
      resizeDots(next/ratio)
      gl.render(scene,camera)
      // The drawing buffer is only readable in the same task as the render.
      return gl.domElement.toDataURL('image/png')
    }finally{
      gl.setPixelRatio(ratio)
      resizeDots(ratio/next)
      gl.render(scene,camera)
    }
  }),[canvas,get])
  return null
}
