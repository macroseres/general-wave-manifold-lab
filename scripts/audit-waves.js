// Scans random states in several fluxes and reports where the slow and the fast
// wave break the rules of tests/helpers/waveConsistency.js.
//   node scripts/audit-waves.js [states per flux] [seed] [flux id]
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {availableParallelism} from 'node:os'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {fastWaveProblems,slowWaveProblems} from '../tests/helpers/waveConsistency.js'

const fluxes={standard:defaultCoefficients,'standard-b20=4':{...defaultCoefficients,b20:4},'standard-b20=-1':{...defaultCoefficients,b20:-1},
  ...Object.fromEntries([...symmetricSchaefferShearerExamples,...schaefferShearerExamples].map(q=>[q.id,q.coefficients]))}
const [count=100,seed=7,only]=process.argv.slice(2)

function scan(id){
  let state=Number(seed)
  const random=()=>(state=state*16807%2147483647)/2147483647
  const tally={}
  for(let i=0;i<Number(count);i++){
    const U=[3*random()-1.5,3*random()-1.5]
    for(const [wave,check] of [['slow',slowWaveProblems],['fast',fastWaveProblems]]){
      let problems
      try{problems=check(U,fluxes[id])}catch(error){problems=[{rule:`error: ${error.message}`}]}
      const row=tally[wave]??={states:0,clean:0,rules:{}}
      if(!problems)continue
      row.states++
      if(!problems.length)row.clean++
      for(const {rule,...detail} of problems){
        const entry=row.rules[rule]??={count:0,example:{U,...detail}}
        entry.count++
      }
    }
  }
  return tally
}

if(only)console.log(JSON.stringify(scan(only)))
else{
  const queue=Object.keys(fluxes),results={}
  const worker=async()=>{
    for(let id;(id=queue.shift());)results[id]=await new Promise((resolve,reject)=>{
      const child=spawn(process.execPath,[fileURLToPath(import.meta.url),count,seed,id])
      let text='',errors=''
      child.stdout.on('data',data=>{text+=data})
      child.stderr.on('data',data=>{errors+=data})
      child.on('close',code=>code?reject(new Error(errors)):resolve(JSON.parse(text)))
    })
  }
  await Promise.all(Array.from({length:Math.max(1,Math.min(6,availableParallelism()-2))},worker))
  const total={}
  for(const id of Object.keys(fluxes))for(const wave of ['slow','fast']){
    const {states,clean,rules}=results[id][wave]
    console.log(`${id} ${wave}: ${clean}/${states} without problems`)
    for(const [rule,{count:n,example}] of Object.entries(rules)){
      const entry=total[`${wave} ${rule}`]??={count:0,flux:id,example}
      entry.count+=n
    }
  }
  console.log('\nProblems, most frequent first')
  for(const [rule,{count:n,flux,example}] of Object.entries(total).sort((a,b)=>b[1].count-a[1].count))
    console.log(`${String(n).padStart(5)}  ${rule}  e.g. ${flux} ${JSON.stringify(example)}`)
}
