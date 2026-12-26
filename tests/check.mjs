import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {group,club,derby} from '../samples.mjs'
import {solve,validate,table,Limit} from '../engine.mjs'
import {build,decode} from '../report.mjs'
import {audit} from '../audit.mjs'

const source=structuredClone(group),report=build(source)
source.teams[0]='Changed'
source.games[0][0]=3
source.locks[0]=1
source.points[0]=0
assert.deepEqual(report.data,group)
assert.deepEqual(decode(JSON.stringify(report)),group)
assert.equal(audit(report).independentEnumeration,true)
for(const change of [
  {teams:['Team A','Team  A','B','C']},{teams:['a','A','B','C']},
  {teams:['A','B','C','<img>']},{points:[1,2,3,-1]}, {points:[1,1,2.5,4]},
  {games:[[0,4],[1,2]]},{games:[[0,0],[1,2]]},{games:Array(31).fill([0,1])},
  {target:4},{slots:0},{slots:4},{locks:[0,4]},{locks:[]}
])assert.throws(()=>validate({...group,...change}))
assert.throws(()=>decode(readFileSync('tests/invalid.json','utf8')))
assert.throws(()=>decode(' '.repeat(100001)))
assert.throws(()=>solve(club,{workLimit:20}),Limit)
assert.throws(()=>table({...group,locks:[0,-1]},[1,1]))
assert.throws(()=>table(group,[1]))
assert.equal(spawnSync(process.execPath,['cli.mjs','tests/invalid.json']).status,1)
const tampered=structuredClone(report)
tampered.analysis.proofs[0].pins[0][1]=1
assert.throws(()=>audit(tampered))
const lock={...group,locks:[1,-1]}
assert.deepEqual(solve(lock).counts,[0,1,2])
assert.equal(audit(build(derby)).independentEnumeration,false)
const {stats}=solve({...derby,points:[100,0]})
assert.equal(stats.states,0)
assert.equal(solve({...derby,points:[100,0]}).counts[0],3**30)
console.log('Input snapshot, validation, cap, audit, settled table and fixture locks passed')

import {melbourne,played} from '../samples.mjs'
assert.deepEqual(table(melbourne,played).points,[55,53,42,41,41,39,37,32,30,28,26,22])
for(let k=0;k<=played.length;k++){
  const d={...melbourne,locks:played.map((x,i)=>i<k?x:-1)}
  const r=build(d)
  assert(audit(r).independentEnumeration)
  assert.equal(r.analysis.counts[0]===3**(12-k),k>=11)
  if(k===10)assert.deepEqual(r.analysis.counts,[3,3,3])
}
console.log('13 historical checkpoints and full 2024 final points matched')
