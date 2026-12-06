export function polynomialRow(terms){
  return terms.filter(([coefficient])=>coefficient!==0).map(([coefficient,monomial],i)=>{
    const magnitude=Math.abs(coefficient)
    const sign=coefficient<0?'-':i>0?'+':''
    const factor=magnitude===1?'':String(Number(magnitude.toPrecision(7)))
      .replace(/e([+-]?\d+)/,(_,exponent)=>String.raw`\times 10^{${Number(exponent)}}`)
    return sign+factor+monomial
  }).join(' ')||'0'
}
