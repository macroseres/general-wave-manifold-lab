// Colour of each chain on the map of the solutions: the hue tells the first
// wave (S blue, R amber, K pink, C green) and the shade the second one.
const CHAIN_COLORS={
  SS:'#2563eb',SR:'#38bdf8',SK:'#6366f1',SC:'#1e40af',
  RS:'#b45309',RR:'#facc15',RK:'#f97316',RC:'#92400e',
  KS:'#db2777',KR:'#f0abfc',KK:'#a21caf',KC:'#831843',
  CS:'#0f766e',CR:'#34d399',CK:'#15803d',CC:'#84cc16',
}
const NEUTRAL='#94a3b8'

export const mapColor=label=>CHAIN_COLORS[label]??NEUTRAL
const order=label=>{const i=Object.keys(CHAIN_COLORS).indexOf(label);return i<0?Infinity:i}
/** The order of the legend, the same whatever the areas are. */
export const byChain=(a,b)=>(order(a.label)===order(b.label)?0:order(a.label)-order(b.label))||a.label.localeCompare(b.label)
/** Short name written over a region. */
export const mapName=label=>({undecided:'?',multiple:'≥ 2'})[label]??label
