import {genuineNonlinearityAt} from './genuineNonlinearity.js'
import {interpolateCharacteristicSegment,stateCharacteristicDirection} from './stateIntegralCurves.js'

function overlapSpeedDifference(sr,sk,p,sharedBranch){
  if(sk?.length<2)return null
  const start=sk[0][1],end=sk.at(-1)[1],direction=Math.sign(end-start)
  const monotone=states=>states.every((U,i)=>i===0||direction*(U[1]-states[i-1][1])>0)
  if(!direction||!monotone(sr)||!monotone(sk)||direction*(start-sr[0][1])<0||
    !sr.at(-1).every((value,i)=>value===sk.at(-1)[i]))return null
  // Recover both states at the same v before evaluating the eigenvalues.
  // Subtracting the two plotted polylines would mix their interpolation grids.
  const speedAt=(states,v)=>{
    const index=states.findIndex(U=>direction*(U[1]-v)>=0)
    if(index<0)return NaN
    if(states[index][1]===v)return stateCharacteristicDirection(states[index],p,'fast')?.lambda
    const a=states[index-1],b=states[index]
    let lo=0,hi=1,U
    for(let step=0;step<40;step++){
      const t=(lo+hi)/2
      U=interpolateCharacteristicSegment(a,b,t,p,'fast')
      if(!U)return NaN
      if(direction*(U[1]-v)<0)lo=t
      else hi=t
    }
    return stateCharacteristicDirection(U,p,'fast')?.lambda
  }
  const samples=Array.from({length:129},(_,index)=>{
    const v=index===128?end:start+(end-start)*index/128
    return [v,speedAt(sr,v)-speedAt(sk,v)]
  })
  if(!samples.every(q=>q.every(Number.isFinite)))return null
  if(!sharedBranch)return {samples,refinement:null}

  const slope=(u,v)=>{
    const field=stateCharacteristicDirection([u,v],p,'fast')
    if(!field||Math.abs(field.direction[1])<1e-8)return NaN
    return field.direction[0]/field.direction[1]
  }
  const integrate=stepSize=>{
    let [u,v]=sr.at(-1)
    return [...samples].reverse().map(([target])=>{
      const steps=Math.ceil(Math.abs(target-v)/stepSize)
      const h=(target-v)/Math.max(steps,1)
      for(let j=0;j<steps;j++){
        const a=slope(u,v),b=slope(u+h*a/2,v+h/2)
        const c=slope(u+h*b/2,v+h/2),d=slope(u+h*c,v+h)
        u+=h*(a+2*b+2*c+d)/6
        v+=h
      }
      v=target
      return stateCharacteristicDirection([u,v],p,'fast')?.lambda
    }).reverse()
  }
  const step=Math.max(.001,Math.abs(end-start)/1600)
  const coarse=integrate(step),fine=integrate(step/2)
  if(![...coarse,...fine].every(Number.isFinite))return {samples,refinement:null}
  const convergence=Math.max(...fine.map((speed,i)=>Math.abs(speed-coarse[i])))
  const residual=states=>Math.max(...samples.map(([v],i)=>Math.abs(speedAt(states,v)-fine[i])))
  const srResidual=residual(sr),skResidual=residual(sk)
  const agreement=Math.max(convergence,srResidual,skResidual)<=1e-8*(1+Math.max(...fine.map(Math.abs)))
  return {samples,refinement:{convergence,srResidual,skResidual,agreement}}
}

function comparisonSpeedProfile(states,p,localRange){
  if(states?.length<2)return null
  const sample=U=>U&&[U[1],stateCharacteristicDirection(U,p,'fast')?.lambda]
  const full=[sample(states[0])]
  for(let i=1;i<states.length;i++)for(let j=1;j<=16;j++)
    full.push(sample(interpolateCharacteristicSegment(states[i-1],states[i],j/16,p,'fast')))
  if(!full.every(q=>q?.every(Number.isFinite)))return null
  // Clip each sampled segment to the SR detail window on the shared v axis.
  const [min,max]=localRange
  const local=[]
  for(let i=1;i<full.length;i++){
    const [v,s]=full[i-1],[nextV,nextS]=full[i]
    if(Math.max(v,nextV)<min||Math.min(v,nextV)>max)continue
    const clipped=q=>Math.max(min,Math.min(max,q))
    const at=q=>[q,nextV===v?s:s+(nextS-s)*(q-v)/(nextV-v)]
    const first=at(clipped(v)),last=at(clipped(nextV))
    if(local.at(-1)?.[0]!==first[0])local.push(first)
    if(local.at(-1)?.[0]!==last[0])local.push(last)
  }
  return {local,full}
}

export function locateRarefactionDecrease(states,p,sonic,comparisonStates,sharedBranch=false){
  if(states?.length<2)return null
  const points=[states[0]]
  for(let i=1;i<states.length;i++){
    const a=states[i-1],b=states[i],chord=b.map((x,j)=>x-a[j])
    const slope=U=>{
      const q=genuineNonlinearityAt(U,p,'fast',{relativeStep:1e-6})
      return q.value===null?NaN:q.value*Math.sign(q.direction[0]*chord[0]+q.direction[1]*chord[1])
    }
    const start=slope(a),end=slope(b)
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=0)return null
    if(end<0){points.push(b);continue}
    let lo=0,hi=1
    const at=t=>interpolateCharacteristicSegment(a,b,t,p,'fast')
    for(let step=0;step<32;step++){
      const mid=(lo+hi)/2,point=at(mid)
      const growth=point?slope(point):NaN
      if(!Number.isFinite(growth))return null
      if(growth<0)lo=mid
      else hi=mid
    }
    const turnParameter=(lo+hi)/2
    const turn=at(turnParameter)
    for(let j=1;j<=12;j++)points.push(at(turnParameter*j/12))
    if(points.some(point=>!point))return null
    const speed=U=>stateCharacteristicDirection(U,p,'fast')?.lambda
    const localEnd=Math.min(1,2.5*turnParameter)
    const afterTurn=Array.from({length:16},(_,j)=>at(turnParameter+(localEnd-turnParameter)*(j+1)/16))
    const sample=U=>U&&[U[1],speed(U)]
    const local=[...points,...afterTurn].map(sample)
    const remaining=[]
    for(let k=i;k<states.length;k++){
      const start=k===i?localEnd:0
      for(let j=1;j<=8;j++)remaining.push(sample(interpolateCharacteristicSegment(
        states[k-1],states[k],start+(1-start)*j/8,p,'fast')))
    }
    const valid=q=>q?.every(Number.isFinite)
    const speedProfile=local.every(valid)&&remaining.every(valid)?{local,full:[...local,...remaining]}:null
    const localVs=speedProfile?.local.map(([v])=>v)
    const comparison=speedProfile&&comparisonSpeedProfile(comparisonStates,p,[Math.min(...localVs),Math.max(...localVs)])
    if(speedProfile){
      speedProfile.comparison=comparison
      speedProfile.difference=overlapSpeedDifference(states,comparisonStates,p,sharedBranch)
    }
    return {points,turn,sonic,speedProfile,startSpeed:speed(points[0]),minimumSpeed:speed(turn),sonicSpeed:sonic&&speed(sonic)}
  }
  return null
}
