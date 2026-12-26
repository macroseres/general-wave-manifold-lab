import {solutionLabel,UNDECIDED} from './solutionMapPoint.js'

self.onmessage=({data:{k,states,p,model}})=>{
  let label=UNDECIDED
  try{label=solutionLabel(states,p,model)}catch{/* a search that fails decides nothing */}
  self.postMessage({k,label})
}
