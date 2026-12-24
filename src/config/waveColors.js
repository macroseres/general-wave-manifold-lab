export const sonicSideColors = {minus: '#64a5ff', plus: '#45bc86'}
export const waveFamilyColors = Object.freeze({slow:'#418fe9',fast:'#e35362',contact:'#a371d2',transitional:'#c77dff'})
export const characteristicSurfaceColors = Object.freeze({slow:'#54b9ed',fast:'#ed666c'})
/** 𝒥 is a light line on the dark background and a dark one on the light background. */
export const inflectionColor = lightTheme => lightTheme ? '#475569' : '#e2e8f0'
export const intermediateHugoniotColor = lightTheme => lightTheme ? '#334155' : '#cbd5e1'

export const rarefactionFieldColors = Object.freeze({
  light: Object.freeze({slow:'#237f78',fast:'#a95461'}),
  dark: Object.freeze({slow:'#76b7b0',fast:'#c08890'}),
})

export function rarefactionFieldSvgColor(branch) {
  return `light-dark(${rarefactionFieldColors.light[branch]}, ${rarefactionFieldColors.dark[branch]})`
}

/** three.js reads no CSS functions: the plain colour of a light-dark() pair or of the text token. */
export function plainColor(color,lightTheme=false){
  if(color==='var(--gwml-text-primary)')return lightTheme?'#18222f':'#f5f7fb'
  const pair=/^light-dark\((.+?),\s*(.+)\)$/.exec(color??'')
  return pair?pair[lightTheme?1:2].trim():color
}

export const waveColors = {
  characteristicFast: '#f08080',
  characteristicSlow: '#87cefa',
  characteristicNeutral: '#525252',
  rarefactionSlow: '#5eead4',
  rarefactionFast: '#f08080',
  rarefactionArc: '#d4af37',
  shock: '#d4af37',
  shockNonLocal: '#d4af37',
  shockFast: '#d4af37',
  shockFastNonLocal: '#d4af37',
  sonicLeftFast: '#f07883',
  hopfPlus: '#c084fc',
  hopfMinus: '#2dd4bf',
  sonicLeftSlow: '#4dbfee',
  sonicLeftNeutral: '#ffffff',
  sonicRight: '#50dca0',
  sonicRightFast: '#f07883',
  sonicRightSlow: '#93c5fd',
  sonicRightNeutral: '#ffffff',
  hugoniotMinus: '#c4b5fd',
  hugoniotPlus: '#fb923c',
  hysteresisLeft: '#ff70cf',
  hysteresisRight: '#fde047',
  hysPlusMinusProjection: '#fde047',
  hysPlusPlusProjection: '#fde047',
  hysMinusMinusProjection: '#ff70cf',
  hysMinusPlusProjection: '#ff70cf',
  leftHysteresisSelfIntersection: '#f0abfc',
  hysteresisSelfIntersection: '#fef08a',
  coincidence: '#101010',
  coincidenceState: '#f8fafc',
  saturatedCoincidence: '#22d3ee',
  saturatedCoincidencePlus: '#e879f9',
  btCharacteristicSlow: '#d9f99d',
  btCharacteristicFast: '#fdba74',
  hysteresisCharacteristicSlow: '#f9a8d4',
  hysteresisCharacteristicFast: '#fef08a',
  saturatedBtMinusBackward: '#f43f5e',
  saturatedBtPlusForward: '#818cf8',
  saturatedHysteresisMinusForward: '#fb923c',
  saturatedHysteresisMinusBackward: '#4ade80',
  saturatedHysteresisPlusForward: '#facc15',
  saturatedHysteresisPlusBackward: '#2dd4bf',
  extensionCoincidenceMinus: '#22d3ee',
  extensionCoincidencePlus: '#e879f9',
  bifurcationLeft: '#f0abfc',
  bifurcationRight: '#a5b4fc',
  inflection: `light-dark(${inflectionColor(true)}, ${inflectionColor(false)})`,
  inflectionSlow: '#e2e8f0',
  inflectionFast: '#e2e8f0',
  doubleSonic: '#ff7a45',
  intermediateSurface: '#31cbb8',
  composite: '#fda4af',
  compositeSlow: '#fda4af',
  compositeFast: '#bef264',
  compositeSaturatedSlow: '#60a5fa',
  compositeSaturatedFast: '#f472b6',
  compositeArcSlow: '#d4af37',
  compositeArcFast: '#d4af37',
  intermediateSlow: '#38bdf8',
  intermediateFast: '#f8fafc',
  slowWave: '#ffffff',
  fastWave: '#ffffff',
  fastWaveDagger: '#ffb4a2',
  intermediateIntersection: '#22c55e',
  hPlusLeafSlowSurface: '#ef4444',
  slowShockHPlusIntersection: '#22c55e',
}


export const reflectedFastArcColors = Object.freeze({
  'local-shock': '#ff997e',
  rarefaction: '#ffd166',
  composite: '#f58fb4',
  'nonlocal-shock': '#ff997e',
})

export const slowWaveArcColors = Object.freeze({
  localShock: '#9db2ff',
  rarefaction: '#52e0cd',
  composite: '#d6b7ff',
  nonlocalShock: '#9db2ff',
})

/** Points where two manifold curves meet, by kind; DS∩J uses the text color of the theme. */
export const lociIntersectionColors=Object.freeze({
  doubleSonicBtMinus:'#7bc8f6',doubleSonicBtPlus:'#ed9ede',
  hysteresisBtMinus:waveColors.hysteresisLeft,hysteresisBtPlus:waveColors.hysteresisRight,
  hysteresisSecondaryMinus:waveColors.hysteresisLeft,hysteresisSecondaryPlus:waveColors.hysteresisRight,
})
