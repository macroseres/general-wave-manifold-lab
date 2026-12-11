// The layers an experiment can name. An experiment that names its layers
// opens with exactly those on and the others off; one that names none leaves
// the layers as they are. The order is the hierarchy read on the wave
// manifold (ℰ → 𝒥 → B± → BT± → Hys± → DS), then the surfaces and the
// Hugoniot curves of the states.
export const LAYER_IDS=Object.freeze([
  'E','J','B-','B+','BT-','BT+','Hys-','Hys+','DS',
  'C-slow','C-fast','S-','S+','K-','K+',
  'H-left','H-right',
])

/** The characteristic surfaces: the manifold of the flux itself. */
export const MANIFOLD_LAYERS=Object.freeze(['C-slow','C-fast'])
