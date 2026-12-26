// 3D canvases that can be redrawn at a higher resolution for a figure.
const captures=new WeakMap()

/** Registers how a canvas is captured; returns the function that undoes it. */
export function registerCapture(canvas,capture){
  captures.set(canvas,capture)
  return ()=>captures.delete(canvas)
}

/** The drawing of a canvas as a PNG address, `scale` pixels per screen pixel. */
export const captureCanvas=(canvas,scale)=>(captures.get(canvas)??(()=>canvas.toDataURL('image/png')))(scale)
