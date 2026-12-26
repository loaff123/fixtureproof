import assert from 'node:assert/strict'
import {build,version} from './report.mjs'
import {full} from './tests/full.mjs'
import {table,validate} from './engine.mjs'
export function audit(report){
  assert.equal(report.format,version)
  const {data:d,analysis:r}=report
  validate(d)
  const n=d.locks.filter(x=>x===-1).length
  assert.deepEqual(report,build(d),'report differs from deterministic recomputation')
  for(const [i,s] of r.swings.entries()){
    if(!s?.count)continue
    const labels=[0,1,2].map(x=>{
      const line=s.witness.slice();line[i]=x
      return table(d,line).category
    })
    assert(new Set(labels).size>=2)
  }
  for(const [goal,p] of r.proofs.entries()){
    if(!p)continue
    assert.equal(table(d,p.example).category,goal)
    for(const [j,[i,x]] of p.pins.entries()){
      assert.equal(p.example[i],x)
      const neg=p.breaks[j]
      assert.notEqual(table(d,neg).category,goal)
      for(const [k,[h,y]] of p.pins.entries())assert.equal(neg[h]===y,k!==j)
    }
  }
  if(n<=12){
    const exact=full(d)
    assert.deepEqual(r.counts,exact.counts)
    assert.deepEqual(r.swings.map(x=>x?.count??null),exact.swings)
    assert.deepEqual(r.proofs.map(p=>p?.pins.length??null),exact.minimum)
    for(const [i,proof] of r.proofs.entries())if(proof){
      const locks=d.locks.slice()
      for(const [j,x] of proof.pins)locks[j]=x
      assert.equal(full({...d,locks}).counts[i],3**(n-proof.pins.length))
    }
  }
  return {verified:true,assignments:3**n,independentEnumeration:n<=12}
}
