/** Order and names of the legend groups, and the group of an item from the way it is drawn. */
export const legendGroups=[['regions','Cadeias'],['curves','Curvas'],['surfaces','Superfícies'],['points','Pontos']]

export const legendGroupOf=({shape,kind})=>shape==='surface'?'surfaces':shape==='region'?'regions':
  kind||shape==='line'?'curves':'points'

const waveOrder=['shock','rarefaction','composite']

/** One row per wave type on the screen, with its slow and fast colours; `arcs` are {kind,family,color}. */
export function legendWaves(arcs=[]){
  return waveOrder.flatMap(kind=>{
    const own=arcs.filter(arc=>arc.kind===kind)
    if(!own.length)return []
    const color=family=>own.find(arc=>arc.family===family)?.color??null
    return [{kind,slow:color('slow'),fast:color('fast')}]
  })
}
