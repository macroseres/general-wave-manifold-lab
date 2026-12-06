import {currentFluxChainExamples} from './currentFluxChainExamples.js'

self.onmessage = ({data: coefficients}) => {
  try {
    for (const example of currentFluxChainExamples(coefficients)) self.postMessage({example})
    self.postMessage({done: true})
  } catch {
    self.postMessage({failed: true})
  }
}
