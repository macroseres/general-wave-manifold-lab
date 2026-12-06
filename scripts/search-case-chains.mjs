import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {schaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {chainExamples} from '../src/experiment/chainExamples.js'
import {caseIvChainExamples} from '../src/experiment/caseIvChainExamples.js'
import {constructionRarefactionBranches} from '../src/math/solution/stateConstructionSampling.js'
import {genuineNonlinearityEvents} from '../src/math/rarefaction/genuineNonlinearity.js'
import {refineGenuineNonlinearityEvents} from '../src/math/rarefaction/refineGenuineNonlinearity.js'
import {annotateGenuineNonlinearityContact} from '../src/math/rarefaction/sonicContactDiagnostic.js'
import {stateConstructionSearch} from '../src/math/solution/stateConstructionSearch.js'
import {candidateStateGeometry} from '../src/geometry/state/candidateStateGeometry.js'
import {constantContactDirections} from '../src/math/solution/contactChainCandidates.js'

const [caseId, count = '600'] = process.argv.slice(2)
const preset = schaefferShearerExamples.find(example => example.id === caseId)
const cross = count === '--cross'
if (!preset || (!cross && !/^\d+$/.test(count))) {
  throw new Error('Usage: node scripts/search-case-chains.mjs <case id> [samples | --cross]')
}
const p = preset.coefficients
const reportPath = '.cache/case-' + caseId + '-chains.json'
const report = cross ? JSON.parse(readFileSync(reportPath, 'utf8')) : {
  caseId, B1: preset.B1, B2: preset.B2, seed: 27112026, tested: 0, found: {},
  constantContactModels: constantContactDirections(p),
}
let seed = report.seed
const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
mkdirSync('.cache', {recursive: true})
const save = () => writeFileSync(reportPath, JSON.stringify(report, null, 2))

function attempt(states) {
  const branches = constructionRarefactionBranches(states, p).map(branch =>
    annotateGenuineNonlinearityContact(refineGenuineNonlinearityEvents(genuineNonlinearityEvents(branch, p), p), p))
  const result = stateConstructionSearch(states, branches, {left: [], right: []}, p, true)
  report.tested++
  for (const candidate of result.allProfiles) {
    if (report.found[candidate.pattern] || !candidateStateGeometry(candidate, p).complete) continue
    report.found[candidate.pattern] = states
    save()
  }
  if (report.tested % 100 === 0) save()
}

const anchors = [...chainExamples, ...caseIvChainExamples].map(example => example.states)
if (cross) {
  const examples = Object.values(report.found)
  for (const [index, {left}] of examples.entries()) {
    for (const {right} of examples.slice(0, index).concat(examples.slice(index + 1))) attempt({left, right})
  }
} else {
  for (const states of anchors) attempt(states)
  const sample = (scale, center = [0, 0]) => center.map(value => value + (random() - .5) * 2 * scale)
  for (let index = 0; index < Number(count); index++) {
    const scale = [1, 3, 8][Math.floor(index / 3) % 3]
    const anchor = anchors[index % anchors.length]
    const left = index % 3 === 0 ? sample(.12 * scale, anchor.left) : sample(scale)
    const right = index % 3 === 0 ? sample(.12 * scale, anchor.right) : index % 3 === 1 ? sample(.2 * scale, left) : sample(scale)
    attempt({left, right})
  }
}
save()
console.log(caseId, report.tested, Object.keys(report.found).sort().join(' '))
