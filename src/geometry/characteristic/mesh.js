import { characteristicSpectrum } from '../../math/characteristic/spectrum.js'
import { zFromZc } from '../../math/charts/zChart.js'
import earcut from 'earcut'
import { inflectionCoincidencePoints } from '../../math/sonic/intersections.js'

/** Single-source characteristic triangulation. Every shared edge root is cached. */
export function characteristicMesh(p,tauMin,tauMax,{nTau=48,nZ=120}={}){
    const output={slow:[],fast:[]},boundary=[]
    // One spectral evaluation per grid vertex and one shared root per crossed edge.
    const gapAt=([tau,zc])=>{
      const z=zFromZc(zc)
      const gap=characteristicSpectrum(tau,z,p).gap
      return Number.isFinite(gap)?gap:null
    }
    const coincidenceTau=zc=>{
      const origin=gapAt([0,zc]),unit=gapAt([1,zc])
      return origin===null||unit===null||unit===origin?NaN:-origin/(unit-origin)
    }
    const directions=Array.from({length:nZ+1},(_,j)=>-.999+1.998*j/nZ)
    const samples=directions.map(coincidenceTau)
    const foldDirections=[]
    for(let j=1;j<nZ;j++){
      const [left,middle,right]=samples.slice(j-1,j+2)
      const sign=middle>left&&middle>right?1:middle<left&&middle<right?-1:0
      if(!sign)continue
      let lo=directions[j-1],hi=directions[j+1]
      for(let k=0;k<28;k++){
        const a=(2*lo+hi)/3,b=(lo+2*hi)/3
        if(sign*coincidenceTau(a)<sign*coincidenceTau(b))lo=a
        else hi=b
      }
      const fold=(lo+hi)/2,tau=coincidenceTau(fold)
      if(tau>=tauMin&&tau<=tauMax&&Math.abs(tau-middle)<=Math.abs(right-left)+Math.max(Math.abs(middle-left),Math.abs(middle-right))){
        // Include the turning point even if both ends of a mesh edge have the same sign.
        if(directions.every(zc=>Math.abs(zc-fold)>1e-9))foldDirections.push(fold)
      }
    }
    const contacts=inflectionCoincidencePoints(p,{tauMin,tauMax})
    const contactDirections=contacts.flatMap(({zc})=>Array.from({length:17},(_,i)=>zc+(i-8)*1.998/(16*nZ))
      .filter(direction=>direction>-.999&&direction<.999))
    const columns=[...new Set([...directions,...foldDirections,...contactDirections])].sort((a,b)=>a-b)
    const rows=[...new Set([...Array.from({length:nTau+1},(_,i)=>tauMin+(tauMax-tauMin)*i/nTau),...contacts.map(({tau})=>tau)])].sort((a,b)=>a-b)
    const grid=rows.map((tau,i)=>columns.map((zc,j)=>{
      const xy=[tau,zc]
      const gap=contacts.some(q=>q.tau===tau&&q.zc===zc)?0:gapAt(xy)
      return {id:i*columns.length+j,xy,g:gap}
    }))
    const edgeRoots=new Map()
    const root=(a,b)=>{
      const key=a.id<b.id?`${a.id}:${b.id}`:`${b.id}:${a.id}`
      if(edgeRoots.has(key))return edgeRoots.get(key)
      if(a.g===0){edgeRoots.set(key,a.xy);return a.xy}
      if(b.g===0){edgeRoots.set(key,b.xy);return b.xy}
      let lo=0,hi=1
      for(let k=0;k<30;k++){
        const mid=(lo+hi)/2
        const xy=[a.xy[0]+mid*(b.xy[0]-a.xy[0]),a.xy[1]+mid*(b.xy[1]-a.xy[1])]
        const gm=gapAt(xy)
        if(gm===null)break
        if((gm>=0)===(a.g>=0))lo=mid;else hi=mid
      }
      const t=(lo+hi)/2
      const xy=[a.xy[0]+t*(b.xy[0]-a.xy[0]),a.xy[1]+t*(b.xy[1]-a.xy[1])]
      edgeRoots.set(key,xy)
      return xy
    }
    const diagnostics={inputArea:0,slowArea:0,fastArea:0,coincidenceArea:0,skippedTriangles:0,invalidTriangles:0,sharedEdges:0,coincidenceTriangles:0,coincidenceEdges:0}
    const EPS=1e-10
    const boundaryChordTolerance=2.5e-7
    const same=(a,b)=>Math.abs(a[0]-b[0])<=EPS&&Math.abs(a[1]-b[1])<=EPS
    const uniquePolygon=vertices=>{
      const result=[]
      for(const vertex of vertices)if(!result.length||!same(result[result.length-1],vertex))result.push(vertex)
      if(result.length>1&&same(result[0],result[result.length-1]))result.pop()
      return result
    }
    const emit=(branch,rawPolygon,refined=false)=>{
      const polygon=uniquePolygon(rawPolygon)
      if(polygon.length<3)return
      const indices=refined ? earcut(polygon.flat()) : null
      const faces=indices
        ? Array.from({length:indices.length/3},(_,i)=>indices.slice(3*i,3*i+3))
        : polygon.slice(2).map((_,i)=>[0,i+1,i+2])
      for(const face of faces){
        const [a,b,c]=face.map(index=>polygon[index])
        const twiceArea=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if(Math.abs(twiceArea)<=EPS){diagnostics.skippedTriangles++;continue}
        diagnostics[branch+"Area"]+=Math.abs(twiceArea)/2
        for(const v of [a,b,c])output[branch].push(v[0],0,v[1])
      }
    }
    const cross=(a,b,q)=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])
    const refineBoundary=(a,b,triangle)=>{
      const path=[a]
      const refine=(left,right,depth)=>{
        if(depth===10||left[1]===right[1]){
          path.push(right)
          return
        }
        const zc=(left[1]+right[1])/2,tau=(left[0]+right[0])/2
        const gap=gapAt([tau,zc]),unitGap=gapAt([tau+1,zc])
        if(gap===null||unitGap===null||unitGap===gap){
          path.push(right)
          return
        }
        const point=[tau-gap/(unitGap-gap),zc]
        const length=Math.hypot(right[0]-left[0],right[1]-left[1])
        // Keep both leaf polygons inside their original triangle.
        if(Math.abs(cross(left,right,point))>boundaryChordTolerance*length&&
          triangle.every((vertex,i)=>cross(vertex,triangle[(i+1)%3],point)>=-EPS)){
          refine(left,point,depth+1)
          refine(point,right,depth+1)
        }else path.push(right)
      }
      refine(a,b,0)
      return path
    }
    const insertBoundary=(polygon,path)=>{
      const first=path[0],last=path.at(-1)
      return polygon.flatMap((vertex,i)=>{
        const next=polygon[(i+1)%polygon.length]
        if(same(vertex,first)&&same(next,last))return [vertex,...path.slice(1,-1)]
        if(same(vertex,last)&&same(next,first))return [vertex,...path.slice(1,-1).reverse()]
        return [vertex]
      })
    }
    const clip=(vertices,positive)=>{
      const result=[]
      for(let i=0;i<vertices.length;i++){
        const a=vertices[i],b=vertices[(i+1)%vertices.length]
        const insideA=positive?a.g>=0:a.g<=0
        const insideB=positive?b.g>=0:b.g<=0
        if(insideA)result.push(a.xy)
        if(insideA!==insideB)result.push(root(a,b))
      }
      return uniquePolygon(result)
    }
    const classifyTriangle=vertices=>{
      if(vertices.some(v=>v.g===null)){diagnostics.invalidTriangles++;return}
      const [v0,v1,v2]=vertices.map(v=>v.xy)
      diagnostics.inputArea+=Math.abs((v1[0]-v0[0])*(v2[1]-v0[1])-(v1[1]-v0[1])*(v2[0]-v0[0]))/2
      // A two-dimensional coincidence region is not either spectral leaf.
      // Record its area separately, rather than drawing both leaves on top of it.
      if(vertices.every(v=>v.g===0)){
        diagnostics.coincidenceArea+=Math.abs((v1[0]-v0[0])*(v2[1]-v0[1])-(v1[1]-v0[1])*(v2[0]-v0[0]))/2
        diagnostics.coincidenceTriangles++
        return
      }
      const intersections=[]
      for(let i=0;i<3;i++){
        const a=vertices[i],b=vertices[(i+1)%3]
        if(a.g===0)intersections.push(a.xy)
        if((a.g<0&&b.g>0)||(a.g>0&&b.g<0))intersections.push(root(a,b))
      }
      // If an entire mesh edge belongs to E, use it as the common boundary
      // only when the triangle has a nonzero-sign third vertex.
      for(let i=0;i<3;i++){
        const a=vertices[i],b=vertices[(i+1)%3]
        if(a.g===0&&b.g===0&&!same(a.xy,b.xy)){
          boundary.push([a.xy[0],0,a.xy[1]],[b.xy[0],0,b.xy[1]])
          diagnostics.sharedEdges++
          diagnostics.coincidenceEdges++
        }
      }
      const crossings=uniquePolygon(intersections)
      let refinedBoundary
      if(crossings.length===2&&!same(crossings[0],crossings[1])&&!vertices.some((v,i)=>v.g===0&&vertices[(i+1)%3].g===0)){
        const [a,b]=crossings
        const path=refineBoundary(a,b,[v0,v1,v2])
        for(let i=1;i<path.length;i++){
          const [tau0,zc0]=path[i-1], [tau1,zc1]=path[i]
          boundary.push([tau0,0,zc0],[tau1,0,zc1])
          diagnostics.sharedEdges++
        }
        if(path.length>2)refinedBoundary=path
      }
      for(const [branch,positive] of [['slow',false],['fast',true]]){
        const polygon=clip(vertices,positive)
        emit(branch,refinedBoundary?insertBoundary(polygon,refinedBoundary):polygon,Boolean(refinedBoundary))
      }
    }
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<columns.length-1;j++){
      const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1]
      classifyTriangle([a,b,c]);classifyTriangle([a,c,d])
    }
    return {leaves:Object.entries(output).map(([branch,coords])=>({branch,coords:new Float32Array(coords)})),boundary,diagnostics}
}
