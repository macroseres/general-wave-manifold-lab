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

/**
 * Names of the slow wave continued from a sonic point Q_k^{forw,+} (see NOTACAO.html).
 * The superscript nl marks the nonlocal continuation:
 * R_s^nl starts the nonlocal rarefaction on C_s, J_{1,s}^nl is its inflection, P_K^nl
 * (or DS_s^nl) ends the composite, and P_s^nl (or DS^back) is where the backward Hugoniot
 * of the composite end meets H^forw(U_L): the start of the nonlocal shock.
 * `ends` gives where the composite and its backward Hugoniot end ('double-sonic' or
 * 'forward-hugoniot'), and whether the rarefaction reaches an inflection at all (it may
 * end on the coincidence, and then only its origin is named); `definitions` gives symbol = intersection for each point.
 */
export function sonicConstructionNotation(index,{compositeEnd,backwardEnd,inflection=true}={}){
  const q=String.raw`Q_{${index}}^{\mathrm{forw},+}`
  const P=String.raw`R_s^{\mathrm{nl}}`,J=String.raw`J_{1,s}^{\mathrm{nl}}`
  // P_s^nl is not a sonic point (Q is kept for S^±): it pairs with P_K^nl, same state π_+.
  const PK=String.raw`P_K^{\mathrm{nl}}`,PS=String.raw`P_s^{\mathrm{nl}}`
  const K=compositeEnd==='double-sonic'?String.raw`\mathrm{DS}_s^{\mathrm{nl}}`:PK
  const B=backwardEnd==='double-sonic'?String.raw`\mathrm{DS}^{\mathrm{back}}`:PS
  return {
    seed:q,characteristicPoint:P,inflectionPoint:J,compositeIntersection:K,backwardFromCompositeEnd:B,
    backwardArc:String.raw`\mathcal H^{\mathrm{back}}[${q},${P}]`,
    rarefaction:inflection?String.raw`R_s^{\mathrm{nl}}[${P},${J}]`:String.raw`R_s^{\mathrm{nl}}[${P}]`,
    composite:compositeEnd?`K_s[${J},${K}]`:`K_s[${J}]`,
    forwardArc:String.raw`\mathcal H^{\mathrm{forw}}(${P})[${P},${PK}]`,
    backwardFromComposite:String.raw`\mathcal H^{\mathrm{back}}[${PK},${B}]`,
    terminalNonlocalShock:String.raw`S_s^{\mathrm{nl}}[${PS}]`,
    forwardLead:String.raw`\mathcal H^{\mathrm{forw}}(U_L)[${q},${PS}]`,
    terminalNonlocalShockEnd:'Q^+',
    definitions:{
      [P]:String.raw`\mathcal H^{\mathrm{back}}(${q})\cap\mathcal C_s`,
      [J]:String.raw`\mathcal R_s(${P})\cap\mathcal J`,
      [PK]:String.raw`K_s\cap\mathcal H^{\mathrm{forw}}(${P})`,
      [String.raw`\mathrm{DS}_s^{\mathrm{nl}}`]:String.raw`K_s\cap\mathcal{DS}`,
      [PS]:String.raw`\mathcal H^{\mathrm{back}}(${PK})\cap\mathcal H^{\mathrm{forw}}(U_L)`,
      [String.raw`\mathrm{DS}^{\mathrm{back}}`]:String.raw`\mathcal H^{\mathrm{back}}(${PK})\cap\mathcal{DS}`,
    },
  }
}

/** Where the composite of a sonic construction and its backward Hugoniot end. */
/** Which arcs and points of the construction exist: only these are listed in the panels. */
export const sonicConstructionPresence=g=>({
  backwardArc:g?.backward?.length>1,
  characteristicPoint:Boolean(g?.characteristic),
  rarefaction:g?.rarefaction?.points?.length>1,
  inflectionPoint:Boolean(g?.rarefaction?.complete),
  composite:g?.composite?.points?.length>1,
  compositeIntersection:Boolean(g?.composite?.intersection),
  forwardArc:g?.composite?.forwardArc?.length>1,
  backwardFromComposite:g?.compositeBackward?.points?.length>1,
  backwardFromCompositeEnd:Boolean(g?.compositeBackward?.end),
  forwardLead:g?.forwardLead?.length>1,
  terminalNonlocalShock:g?.nonlocalShock?.points?.length>1,
  terminalNonlocalShockEnd:Boolean(g?.nonlocalShock?.endpoint),
})

export const sonicConstructionEnds=geometry=>({compositeEnd:geometry?.composite?.intersection,
  backwardEnd:geometry?.compositeBackward?.end?.intersection,
  inflection:geometry?.rarefaction?.complete??true})
