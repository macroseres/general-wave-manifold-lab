/**
 * Isolation of one wave of the manifold construction in the 3D scene.
 * Each mode draws the whole wave, not cut at P_{M,s} or P_M, and hides the
 * other waves, the intermediate connection and the auxiliary curves and
 * markers; the app turns on the arcs and points of the
 * chosen wave in the panel when the mode is selected, so the checkboxes match
 * what is drawn. Surfaces stay under the surface-isolation control.
 */
export const WAVE_ISOLATION_MODES=[
  {value:'all',label:'Todas'},
  {value:'slow',label:'Onda lenta'},
  {value:'fast',label:'Onda rápida'},
  {value:'reflected',label:'Onda rápida refletida'},
]

const SLOW=['showForwardShockArc','showLeftSeededRarefaction','showNonlocalShock','showForwardNonlocalLead',
  'showSlowNonlocalEnd','showSlowRarefactionCoincidence','showSeededKs','showFullPsRarefaction','showFullSlowComposite',
  'showInflectionJunction','showSlowMiddlePoint','showForwardCharacteristicPoint','showKsDs','showRarefactionJoin']
const SLOW_MAPS=['forwardSonicPointVisibility','forwardPlusPointVisibility']
const FAST=['showFastMinus','showFastPlus','showFastDs','showFullFastComposite','showFastInflectionJunction',
  'showRightSeededRarefaction','showBackwardMinusJunction']
const REFLECTED=['showReflectedFastWave','showReflectedMinus','showReflectedPlus','showReflectedDs','showFullReflectedComposite',
  'showReflectedLeftFibre','showReflectedRightFibre','showReflectedInflectionJunction','showBackwardCharacteristicPoint',
  'showMiddlePoint']
const MIDDLE=['showMiddleFibre','showIntermediateSurface','showCompositeForwardArc']
const AUXILIARY=['showDS','showJ','showKMinus','showKPlus','showKMinusArrows','showRarefaction','showRareCurves',
  'showCoincidence','showFiniteStable','showFiniteUnstable','showInfinityStable','showInfinityUnstable',
  'showBTMinus','showBTPlus','showHysteresisMinus','showHysteresisPlus','showLeftRiemannFibre','showRightRiemannFibre',
  'showForwardFastCharacteristicPoint','showBackwardSlowCharacteristicPoint']
// Pieces of the KS wave drawing: 0 slow fan, 1 slow sonic shock, 2 connection,
// 3 reflected fast shock, plus its points and the reflected arcs 'reflected-…'.
const KS_SLOW=new Set(['0','1','PK','PMs','compositeRemainder','nonlocalShock'])
function ksWave(id){
  if(KS_SLOW.has(id))return 'slow'
  if(id==='3'||id==='PM'||id.startsWith('reflected-'))return 'reflected'
  return 'middle'
}
const MODES=new Set(['slow','fast','reflected'])

export function waveIsolationProps(props,mode){
  if(!MODES.has(mode))return props
  const hidden={...props}
  const off=keys=>{for(const key of keys)hidden[key]=false}
  off(MIDDLE)
  off(AUXILIARY)
  // The construction from a sonic point Q_k^{forw,+} belongs to the slow wave only when
  // S_s ends at that point; otherwise it is not one of the waves.
  if(mode!=='slow'||!props.slowSonicContinuation)hidden.sonicConstructionVisibility={}
  // Whole waves: nothing is cut at P_{M,s} or P_M, which belong to the intermediate
  // connection, so the selected solution does not reach the isolated scene.
  Object.assign(hidden,{middleCandidate:null,ksConnection:null,ssLocalShock:null,hasSSSlowSegment:false,
    ssReflectedNonlocal:null,checkIntermediateAvailability:false,previewWaveStage:null,
    showSlowMiddlePoint:false,showMiddlePoint:false,showRarefactionJoin:false})
  if(mode!=='slow'){
    off(SLOW)
    for(const key of SLOW_MAPS)hidden[key]={}
  }
  if(mode!=='fast'){
    off(FAST)
    hidden.visibleFastArcs={}
  }
  if(mode!=='reflected'){
    off(REFLECTED)
    hidden.reflectedSonicVisibility={}
  }
  const ks=props.ksArcVisibility??{}
  hidden.ksArcVisibility=Object.fromEntries([...new Set(['0','1','2','3','PK','PMs','PM',...Object.keys(ks)])]
    .map(id=>[id,ksWave(id)===mode?ks[id]:false]))
  // P_f starts both the fast wave and the reflected fast wave.
  if(mode==='fast')hidden.showBackwardCharacteristicPoint=props.showBackwardCharacteristicPoint
  hidden.intersectionPoints=[]
  hidden.sharedLoci=[]
  hidden.secondaryBifurcations={left:[],right:[]}
  hidden.compositeSeparatrices=[]
  hidden.compositeEquilibria=[]
  hidden.compositeFolds=[]
  hidden.compositeEvents=[]
  return hidden
}

/** Sonic points reached by the ends of the decreasing slow local shock S_s:
 * its speed stops decreasing on the sonic surface (Bethe–Wendroff). The arc is
 * sampled in zc and stops within one sample of that extremum, so the sonic point
 * is also next to the end in zc. An arc that leaves to infinity has a huge last
 * step in (tau,Y) and no sonic end. */
export function sonicEndIds(shockArcs,points,tolerance=.02){
  const ends=(shockArcs??[]).filter(arc=>arc.length>1).map(arc=>{
    const end=arc.at(-1),before=arc.at(-2)
    return {end,zcReach:2*Math.abs(end.zc-before.zc)+1e-9,
      reach:Math.max(tolerance,3*Math.hypot(end.tau-before.tau,end.Y-before.Y,end.zc-before.zc))}
  })
  return (points??[]).filter(q=>ends.some(({end,reach,zcReach})=>
    Math.abs(q.zc-end.zc)<=zcReach&&Math.hypot(q.tau-end.tau,q.Y-end.Y,q.zc-end.zc)<reach)).map(q=>q.id)
}
