import {useEffect, useState} from 'react'
import {classifyFifteenChains} from '../math/flux/fifteenChainClassification.js'

export function useCurrentFluxChainExamples(p, menuOpen) {
  const [requestedFlux, setRequestedFlux] = useState(null)
  const [result, setResult] = useState(null)
  const eligible = classifyFifteenChains(p).status === 'admitted'

  useEffect(() => {
    if (menuOpen && eligible) setRequestedFlux(p)
  }, [menuOpen, eligible, p])

  useEffect(() => {
    if (!eligible || requestedFlux !== p) return
    let worker
    const examples = []
    const publish = status => setResult({p, status, examples: [...examples]})
    try {
      worker = new Worker(new URL('../experiment/currentFluxChainExamples.worker.js', import.meta.url), {type: 'module'})
      worker.onmessage = ({data}) => {
        if (data.example) {
          examples.push(data.example)
          publish('searching')
        } else {
          publish(data.done ? 'done' : 'failed')
          worker.terminate()
        }
      }
      worker.onerror = () => {
        worker.terminate()
        publish('failed')
      }
      worker.postMessage(p)
    } catch {
      worker?.terminate()
      publish('failed')
    }
    return () => worker?.terminate()
  }, [p, requestedFlux, eligible])

  if (!eligible) return null
  return result?.p === p ? result : {status: 'searching', examples: []}
}
