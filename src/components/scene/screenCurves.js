import {Matrix4,Vector4} from 'three'

const MAX_PIECES=90

/**
 * Pixel segments of every visible line of the scene, coarse enough to be found on each camera move.
 * The point labels use them to stay off the curves.
 */
export function screenCurveSegments(scene,camera,size){
  const segments=[],matrix=new Matrix4(),v=new Vector4()
  const view=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const project=(attribute,index)=>{
    v.set(attribute.getX(index),attribute.getY(index),attribute.getZ(index),1).applyMatrix4(matrix)
    if(v.w<=0)return null
    const x=v.x/v.w,y=v.y/v.w
    return Math.abs(x)>1.2||Math.abs(y)>1.2?null:[(x+1)*size.width/2,(1-y)*size.height/2]
  }
  const add=(a,b)=>{if(a&&b)segments.push([...a,...b])}
  scene.traverseVisible(object=>{
    const attributes=object.geometry?.attributes
    if(object.isLineSegments2){
      const start=attributes?.instanceStart,end=attributes?.instanceEnd
      if(!start||!end)return
      matrix.multiplyMatrices(view,object.matrixWorld)
      const step=Math.max(1,Math.ceil(start.count/MAX_PIECES))
      // A Line2 is one connected path, so skipped vertices are bridged; loose segments are not.
      for(let i=0;i<start.count;i+=step)
        add(project(start,i),project(end,object.isLine2?Math.min(start.count-1,i+step-1):i))
    }else if(object.isPoints&&attributes?.position){
      matrix.multiplyMatrices(view,object.matrixWorld)
      const step=Math.max(1,Math.ceil(attributes.position.count/MAX_PIECES/2))
      for(let i=0;i<attributes.position.count;i+=step){const at=project(attributes.position,i);add(at,at)}
    }
  })
  return segments
}
