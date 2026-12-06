import {buildSeededWaves3D} from './seededRarefactionCurves.js'

self.onmessage=({data})=>self.postMessage(buildSeededWaves3D(data))
