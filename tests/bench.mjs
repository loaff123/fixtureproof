import {readFileSync} from 'node:fs'
import {cpus} from 'node:os'
import assert from 'node:assert/strict'
import {group,club,derby,melbourne} from '../samples.mjs'
import {solve,Limit} from '../engine.mjs'
import {full} from './full.mjs'
const stats=r=>({counts:r.counts,swings:r.swings.map(x=>x?.count??null),minimum:r.proofs.map(x=>x?.pins.length??null)})
function time(f,n){
  for(let i=0;i<3;i++)f()
  const ms=[]
  for(let i=0;i<n;i++){
    const start=performance.now()
    f()
    ms.push(performance.now()-start)
  }
  const v=ms.slice().sort((a,b)=>a-b)
  return {median:(v[n/2-1]+v[n/2])/2,p95:v[Math.ceil(n*0.95)-1],ms}
}
const inputs={group,ten:{...club,locks:club.locks.map((x,i)=>i<2?1:x)},melbourne,club,derby}
const results={},timings={}
for(const [name,d] of Object.entries(inputs)){
  const r=solve(d)
  const out=stats(r)
  results[name]={data:d,summary:out,stats:r.stats}
  timings[name]={diagram:time(()=>solve(d),20)}
  if(name!=='derby'){
    assert.deepEqual(out,full(d))
    timings[name].flat=time(()=>full(d),20)
  }else{
    // Coefficients of (1 + z + z²)^30. Ties correspond to the centre.
    let coeff=[1]
    for(let i=0;i<30;i++)coeff=Array.from({length:coeff.length+2},(_,j)=>(coeff[j]||0)+(coeff[j-1]||0)+(coeff[j-2]||0))
    const side=(3**30-coeff[30])/2
    assert.deepEqual(out.counts,[side,coeff[30],side])
    assert(out.swings.every(x=>x===coeff[30]))
    assert.deepEqual(out.minimum,[16,30,16])
  }
  console.error(name,r.stats,timings[name].diagram.median,timings[name].diagram.p95,timings[name].flat?.median)
}
assert(timings.club.diagram.p95<2000)
const hard={teams:Array.from('ABCDEFGHIJKL'),points:Array(12).fill(0),target:0,slots:6,locks:Array(30).fill(-1),
 games:Array.from({length:30},(_,i)=>[i%12,(i+1+Math.floor(i/12)*3)%12])}
let failure
try{solve(hard)}catch(e){if(!(e instanceof Limit))throw e;failure=e.message}
assert(failure)
console.error(failure)
const environment={node:process.version,cpu:cpus()[0].model,platform:process.platform}
if(process.argv.includes('--record'))console.log(JSON.stringify({environment,results,timings,hard,failure},null,2))
else{
  const saved=JSON.parse(readFileSync('results.json'))
  assert.deepEqual({results,hard,failure},{results:saved.results,hard:saved.hard,failure:saved.failure})
}
