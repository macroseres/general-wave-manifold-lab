// Solves random Riemann problems in several fluxes, on the wave manifold and in
// the state plane, and reports where the two disagree or break the rules of
// tests/helpers/riemannConsistency.js.
//   node scripts/audit-riemann.js [pairs per flux] [seed] [flux id]
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {availableParallelism} from 'node:os'
import {defaultCoefficients} from '../src/math/flux/quadraticFlux.js'
import {schaefferShearerExamples,symmetricSchaefferShearerExamples} from '../src/experiment/schaefferShearerExamples.js'
import {riemannProblems} from '../tests/helpers/riemannConsistency.js'

const fluxes={standard:defaultCoefficients,'standard-b20=4':{...defaultCoefficients,b20:4},'standard-b20=-1':{...defaultCoefficients,b20:-1},
  ...Object.fromEntries([...symmetricSchaefferShearerExamples,...schaefferShearerExamples].map(q=>[q.id,q.coefficients]))}
const [count=6,seed=11,only]=process.argv.slice(2)

function scan(id){
  let state=Number(seed)
  const random=()=>(state=state*16807%2147483647)/2147483647,U=()=>[3*random()-1.5,3*random()-1.5]
  const tally={pairs:0,agree:0,none:0,selection:{},rules:{}}
  for(let tries=0;tally.pairs<Number(count)&&tries<50*Number(count);tries++){
    const states={left:U(),right:U()}
    let result
    try{result=riemannProblems(states,fluxes[id])}
    catch(error){result={problems:[{rule:`error: ${error.message}`}],hits:[],candidates:[],selection:'error'}}
    if(!result)continue
    tally.pairs++
    if(!result.problems.length&&result.hits.some(hit=>hit.ordered))tally.agree++
    if(!result.hits.some(hit=>hit.ordered)&&!result.candidates.length)tally.none++
    tally.selection[result.selection]=(tally.selection[result.selection]??0)+1
    for(const {rule,...detail} of result.problems)(tally.rules[rule]??={count:0,example:{...states,...detail}}).count++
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
  const total={},selection={}
  for(const id of Object.keys(fluxes)){
    const {pairs,agree,none,rules,selection:own}=results[id]
    console.log(`${id}: ${pairs} pairs, ${agree} solved alike by both, ${none} without any solution`)
    for(const [status,n] of Object.entries(own))selection[status]=(selection[status]??0)+n
    for(const [rule,{count:n,example}] of Object.entries(rules))(total[rule]??={count:0,flux:id,example}).count+=n
  }
  console.log('\nEstados selection:',selection,'\nProblems, most frequent first')
  for(const [rule,{count:n,flux,example}] of Object.entries(total).sort((a,b)=>b[1].count-a[1].count))
    console.log(`${String(n).padStart(5)}  ${rule}  e.g. ${flux} ${JSON.stringify(example)}`)
}
