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
  slowCoincidence:'E_{1,s}',intermediateSurface:String.raw`\mathcal M_{\mathrm{int}}`,
  minusFibre:String.raw`\mathcal F_-(U_*)`,plusFibre:String.raw`\mathcal F_+(U_*)`,
})

export const characteristicIntersectionNotation = Object.freeze({
  forwardSlow: {point: 'P_s^{\\mathrm{forw}}', fibre: '\\mathcal H^{\\mathrm{forw}}(U_L)', family: '\\mathcal C_s', alias: 'P_s'},
  backwardFast: {point: 'P_f^{\\mathrm{back}}', fibre: '\\mathcal H^{\\mathrm{back}}(U_R)', family: '\\mathcal C_f', alias: 'P_f'},
  forwardFast: {point: 'P_f^{\\mathrm{forw}}', fibre: '\\mathcal H^{\\mathrm{forw}}(U_L)', family: '\\mathcal C_f'},
  backwardSlow: {point: 'P_s^{\\mathrm{back}}', fibre: '\\mathcal H^{\\mathrm{back}}(U_R)', family: '\\mathcal C_s'},
})

/**
 * Naming rule for intersection points (see docs NOTACAO.html):
 * - a wave curve (H, R, K) meeting a locus takes the locus letter and the family index, e.g. J_{1,s};
 * - two loci meeting take the letter of the more degenerate locus (BT, B before J before DS)
 *   and the index of the other one, e.g. BT^-_{1,DS};
 * - singularities of vector fields are Σ, so E stays with the coincidence.
 * The scene shows the symbol; the hover card shows symbol = intersection.
 */
const intersectionKinds=Object.freeze({
  doubleSonic:String.raw`\mathcal{DS}\cap\mathcal J`,
  doubleSonicBtMinus:String.raw`\mathcal{DS}\cap\mathcal{BT}^{-}`,
  doubleSonicBtPlus:String.raw`\mathcal{DS}\cap\mathcal{BT}^{+}`,
  hysteresisBtMinus:String.raw`\mathrm{Hys}^{-}\cap\mathcal{BT}^{-}`,
  hysteresisBtPlus:String.raw`\mathrm{Hys}^{+}\cap\mathcal{BT}^{+}`,
  hysteresisSecondaryMinus:String.raw`\mathrm{Hys}^{-}\cap\mathcal B^{-}`,
  hysteresisSecondaryPlus:String.raw`\mathrm{Hys}^{+}\cap\mathcal B^{+}`,
  inflectionCoincidence:String.raw`\mathcal J\cap\mathcal E`,
})
const familyOrbit={s:String.raw`\mathcal R_s(P_s)`,f:String.raw`\mathcal R_f(P_f)`}

/** The intersection a point lies on, as TeX, or null when the kind is not an intersection. */
export function intersectionTex(kind,family){
  if(kind==='inflection')return familyOrbit[family]?`${familyOrbit[family]}\\cap\\mathcal J`:null
  if(kind==='coincidence')return familyOrbit[family]?`${familyOrbit[family]}\\cap\\mathcal E`:null
  return intersectionKinds[kind]??null
}

export function sonicConstructionNotation(index){
  const q=String.raw`Q_{${index}}^{\mathrm{forw},+}`,qc=String.raw`Q_{${index},\mathcal C}^+`
  return {
    seed:q,characteristicPoint:qc,inflectionPoint:`J_{${index},s}^+`,
    backwardArc:String.raw`\mathcal H^{\mathrm{back}}[${q},${qc}]`,
    rarefaction:String.raw`R_s^{\mathrm{nl}}[${qc},J_{${index},s}^+]`,
    composite:`K_s[J_{${index},s}^+]`,
    compositeIntersection:String.raw`K_s\cap(\mathcal{DS}\cup\mathcal H^{\mathrm{forw}}(${qc}))`,
    forwardArc:String.raw`\mathcal H^{\mathrm{forw}}(${qc})`,
    backwardFromComposite:String.raw`\mathcal H^{\mathrm{back}}`,
    backwardFromCompositeEnd:String.raw`\mathcal H^{\mathrm{back}}\cap(\mathcal{DS}\cup\mathcal H^{\mathrm{forw}}(P_s))`,
    terminalNonlocalShock:notation.slowNonlocalShock,
    terminalNonlocalShockEnd:'Q^+',
  }
}
