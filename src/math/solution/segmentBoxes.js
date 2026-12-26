// Boxes of the segments of a polyline, to skip pairs of segments that cannot
// meet before their intersection is computed.

const u=q=>Array.isArray(q)?q[0]:q?.u
const v=q=>Array.isArray(q)?q[1]:q?.v

/** [uMin, uMax, vMin, vMax] of segment i (points i-1 and i) at 4i; NaN when an end is missing. */
export function segmentBoxes(points){
  const n=points?.length??0,boxes=new Float64Array(4*n).fill(NaN)
  for(let i=1;i<n;i++){
    const u0=u(points[i-1]),u1=u(points[i]),v0=v(points[i-1]),v1=v(points[i])
    // Wider than the rounding and the end tolerance of the intersection tests.
    const du=1e-9*(Math.abs(u0)+Math.abs(u1)),dv=1e-9*(Math.abs(v0)+Math.abs(v1))
    boxes[4*i]=Math.min(u0,u1)-du
    boxes[4*i+1]=Math.max(u0,u1)+du
    boxes[4*i+2]=Math.min(v0,v1)-dv
    boxes[4*i+3]=Math.max(v0,v1)+dv
  }
  return boxes
}

/** Whether the boxes of segment i of one polyline and segment j of another meet. */
export function boxesMeet(a,i,b,j){
  const k=4*i,m=4*j
  return a[k]<=b[m+1]&&b[m]<=a[k+1]&&a[k+2]<=b[m+3]&&b[m+2]<=a[k+3]
}
