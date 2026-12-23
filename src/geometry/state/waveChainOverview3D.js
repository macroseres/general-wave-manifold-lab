const coordinates=point=>Array.isArray(point)?point:[point.tau,point.Y??0,point.zc]
import {facesAcrossInfinity} from './waveThroughInfinity.js'

const near=(a,b)=>a&&b&&Math.hypot(...coordinates(a).map((value,i)=>value-coordinates(b)[i]))<=1e-6

export function waveChainOverview3D({slow=[],connection=[],reflected=[],ends}){
  const [ps,pms,pm,pf]=ends
  const check=(arcs,start,end)=>{
    if(!start||!end||!arcs.length)return false
    let current=start
    for(const arc of arcs){
      if(!arc.length)return false
      if(near(current,arc[0])||facesAcrossInfinity(...[current,arc[0]].map(q=>({zc:coordinates(q)[2]}))))current=arc.at(-1)
      else if(near(current,arc.at(-1)))current=arc[0]
      else return false
    }
    return near(current,end)
  }
  const bounds=ends.filter(Boolean).map(coordinates)
  for(const arc of [...slow,connection,...reflected])for(const point of arc)bounds.push(coordinates(point))
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  for(const point of bounds){
    if(!point.every(Number.isFinite))continue
    point.forEach((value,i)=>{min[i]=Math.min(min[i],value);max[i]=Math.max(max[i],value)})
  }
  return {slow:check(slow,ps,pms),middle:near(pms,pm)||check([connection],pms,pm),
    fast:check(reflected,pf,pm),bounds:min.every(Number.isFinite)?{min,max}:null}
}
