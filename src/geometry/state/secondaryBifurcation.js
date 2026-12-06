import {fiber,zcFromZ} from '../../math/charts/zChart.js'
import {cubicRealRoots} from '../../math/numerics/polynomialRoots.js'
import {inflectionCoincidencePoints} from '../../math/sonic/intersections.js'

export const secondaryBifurcationColors={left:'#67e8f9',right:'#f0abfc'}

// B_L is the critical locus of pi_+ and B_R of pi_- away from Y=0.
// In coordinates (U_fixed, Y, z), the two derivatives of the wave equation
// at fixed U vanish when P*z+Q=0 and P'*uBar+Q'*vBar+R'-sign*Y*P/2=0.
export function secondaryBifurcationLines(p){
  const result={left:[],right:[]}
  const coefficients=[2*p.b20,2*(p.b11-p.a20),2*(p.b02-p.a11),-2*p.a02]
  const scale=Math.max(...coefficients.map(Math.abs))
  if(!scale)return result
  for(const z of cubicRealRoots(...coefficients.map(value=>value/scale))){
    const section=fiber(z,0,p)
    if(section.kind!=='regular')continue
    const zc=zcFromZ(z)
    const dP=4*p.b20*z+p.b11-2*p.a20
    const dQ=2*p.b11*z+2*p.b02-p.a11
    const dR=2*p.b10*z+p.b01-p.a10
    const intercept=dP*section.base[0]+dQ*section.base[1]+dR
    const tauFactor=dP*section.tangent[0]+dQ*section.tangent[1]
    for(const [side,sign] of [['left',1],['right',-1]]){
      const jumpFactor=-sign*section.P/2
      if(Math.abs(jumpFactor)<1e-14)continue
      const slope=-tauFactor/jumpFactor
      const offset=-intercept/jumpFactor
      result[side].push({zc,slope,offset})
    }
  }
  return result
}

export function secondaryBifurcationPaths(p,{tauMin,tauMax,YMin,YMax}){
  const result={left:[],right:[]}
  const intersections=inflectionCoincidencePoints(p,{tauMin,tauMax})
  for(const [side,lines] of Object.entries(secondaryBifurcationLines(p))){
    for(const {zc,slope,offset} of lines){
      const intersection=intersections.find(point=>Math.abs(point.zc-zc)<1e-9)
      for(const [min,max] of [[YMin,Math.min(YMax,0)],[Math.max(YMin,0),YMax]]){
        if(max<=min)continue
        let start=tauMin,end=tauMax
        if(slope===0){
          if(offset===0||offset<min||offset>max)continue
        }else{
          const a=(min-offset)/slope,b=(max-offset)/slope
          start=Math.max(start,Math.min(a,b))
          end=Math.min(end,Math.max(a,b))
        }
        if(start<end){
          const endpoint=tau=>{
            const Y=slope*tau+offset
            // Use the same coordinates as the marker where the branch reaches Y=0.
            if(intersection&&Math.abs(Y)<1e-9&&Math.abs(tau-intersection.tau)<1e-9){
              return [intersection.tau,0,intersection.zc]
            }
            return [tau,Y,zc]
          }
          result[side].push([endpoint(start),endpoint(end)])
        }
      }
    }
  }
  return result
}
