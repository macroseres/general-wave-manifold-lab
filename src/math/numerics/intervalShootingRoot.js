import * as I from './outwardInterval.js'

function inverse(matrix){
  const n=matrix.length
  const rows=matrix.map((row,i)=>[...row,...row.map((_,j)=>Number(i===j))])
  for(let j=0;j<n;j++){
    let pivot=j
    for(let i=j+1;i<n;i++)if(Math.abs(rows[i][j])>Math.abs(rows[pivot][j]))pivot=i
    if(!Number.isFinite(rows[pivot][j])||Math.abs(rows[pivot][j])<1e-12)
      throw new Error('singular shooting Jacobian')
    const row=rows[pivot]
    rows[pivot]=rows[j]
    rows[j]=row
    const divisor=rows[j][j]
    rows[j]=rows[j].map(x=>x/divisor)
    for(let i=0;i<n;i++){
      if(i===j)continue
      const factor=rows[i][j]
      rows[i]=rows[i].map((x,k)=>x-factor*rows[j][k])
    }
  }
  return rows.map(row=>row.slice(n))
}

// Newton on interval midpoints supplies a seed only. The Krawczyk inclusion
// below still has to establish existence and uniqueness with outward rounding.
export function refineShootingCenter(center,evaluate){
  for(let iteration=0;iteration<6;iteration++){
    const sample=evaluate(center.map(x=>I.interval(x)))
    const residual=sample.values.map(I.midpoint)
    const jacobianInverse=inverse(sample.jacobian.map(row=>row.map(I.midpoint)))
    const correction=jacobianInverse.map(row=>row.reduce((sum,value,i)=>sum+value*residual[i],0))
    center=center.map((value,i)=>value-correction[i])
    if(Math.max(...correction.map(Math.abs))<1e-10)break
  }
  return center
}

export function encloseShootingRoot(center,evaluate,radius){
  let box=center.map(x=>I.add(I.interval(x),I.interval(-radius,radius)))
  const sum=values=>values.reduce(I.add,I.interval(0))
  let contraction=null
  for(let iteration=0;iteration<8;iteration++){
    const mid=box.map(I.midpoint),base=evaluate(mid.map(x=>I.interval(x))),full=evaluate(box)
    const C=inverse(base.jacobian.map(row=>row.map(I.midpoint)))
    const R=C.map((row,i)=>row.map((_,j)=>I.sub(I.interval(Number(i===j)),
      sum(row.map((c,k)=>I.scale(full.jacobian[k][j],c))))))
    const bound=Math.max(...R.map(row=>sum(row.map(x=>I.interval(I.magnitude(x))))[1]))
    const K=mid.map((m,i)=>I.add(I.sub(I.interval(m),sum(C[i].map((c,j)=>I.scale(base.values[j],c)))),
      sum(R[i].map((r,j)=>I.mul(r,I.sub(box[j],I.interval(mid[j])))))))
    // The norm bound also makes the preconditioner nonsingular: I-CJ
    // is a contraction, so CJ (and therefore C) is invertible.
    if(!(bound<1)||!K.every((x,i)=>I.interior(box[i],x))){
      if(contraction!==null)break
      throw new Error('shooting root not enclosed by Krawczyk')
    }
    contraction=bound
    if(K.every((x,i)=>x[1]-x[0]>.95*(box[i][1]-box[i][0])))break
    box=K
  }
  return {box,contraction}
}
