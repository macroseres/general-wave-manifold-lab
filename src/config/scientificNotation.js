/** Display notation only. Persistent object IDs and scientific coordinates stay unchanged. */
export const notation = Object.freeze({
  slowRarefaction:'R_s',fastRarefaction:'R_f',
  slowComposite:'K_s',fastComposite:'K_f',
  slowCompositeCurve:String.raw`\mathcal K_s(J_{1,s})`,
  fastCompositeCurve:String.raw`\mathcal K_f(J_f)`,
  reflectedFastCompositeCurve:String.raw`(\mathcal K_f(J_f))^\dagger`,
  reflectedLeftFibre:String.raw`(\mathcal H^{\mathrm{forw}}(U_L))^\dagger`,
  reflectedRightFibre:String.raw`(\mathcal H^{\mathrm{back}}(U_R))^\dagger`,
  slowNonlocalRarefaction:String.raw`R_s^{\mathrm{nl}}`,
  slowNonlocalShock:String.raw`S_s^{\mathrm{nl}}`,
  slowCoincidence:'E_s',intermediateSurface:String.raw`\mathcal M_{\mathrm{int}}`,
  minusFibre:String.raw`\mathcal F_-(U_*)`,plusFibre:String.raw`\mathcal F_+(U_*)`,
})

export const characteristicIntersectionNotation = Object.freeze({
  forwardSlow: {point: 'P_s^{\\mathrm{forw}}', fibre: '\\mathcal H^{\\mathrm{forw}}(U_L)', family: '\\mathcal C_s', alias: 'P_s'},
  backwardFast: {point: 'P_f^{\\mathrm{back}}', fibre: '\\mathcal H^{\\mathrm{back}}(U_R)', family: '\\mathcal C_f', alias: 'P_f'},
  forwardFast: {point: 'P_f^{\\mathrm{forw}}', fibre: '\\mathcal H^{\\mathrm{forw}}(U_L)', family: '\\mathcal C_f'},
  backwardSlow: {point: 'P_s^{\\mathrm{back}}', fibre: '\\mathcal H^{\\mathrm{back}}(U_R)', family: '\\mathcal C_s'},
})

export function sonicConstructionNotation(index){
  const q=`Q_{${index}}^+`,qc=String.raw`Q_{${index},\mathcal C}^+`
  return {
    seed:q,characteristicPoint:qc,inflectionPoint:`J_{s,${index}}^+`,
    backwardArc:String.raw`\mathcal H^{\mathrm{back}}[${q},${qc}]`,
    rarefaction:String.raw`R_s^{\mathrm{nl}}[${qc},J_{s,${index}}^+]`,
    composite:`K_s[J_{s,${index}}^+]`,
    compositeIntersection:String.raw`K_s\cap(\mathcal{DS}\cup\mathcal H^{\mathrm{forw}}(${qc}))`,
    forwardArc:String.raw`\mathcal H^{\mathrm{forw}}(${qc})`,
    backwardFromComposite:String.raw`\mathcal H^{\mathrm{back}}`,
    backwardFromCompositeEnd:String.raw`\mathcal H^{\mathrm{back}}\cap(\mathcal{DS}\cup\mathcal H^{\mathrm{forw}}(P_s))`,
    terminalNonlocalShock:notation.slowNonlocalShock,
    terminalNonlocalShockEnd:'Q^+',
  }
}
