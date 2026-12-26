import {solve,validate,table,categories} from './engine.mjs'
export const version='fixtureproof/1'
export function canonical(input){
  validate(input)
  const {teams,points,games,target,slots,locks}=input
  return {teams:teams.slice(),points:points.slice(),games:games.map(g=>g.slice()),target,slots,locks:locks.slice()}
}
export function build(input){
  const data=canonical(input)
  return {format:version,data,analysis:solve(data)}
}
export function decode(text){
  if(typeof text!=='string'||text.length>100000)throw Error('size')
  let d
  try{d=JSON.parse(text)}catch{throw Error('json')}
  if(d?.format===version)d=d.data
  return canonical(d)
}
export function describe(report){
  const {data:d,analysis:r}=report
  const result=(i,x)=>x===1?'draw':d.teams[d.games[i][x===0?0:1]]+' win'
  const game=i=>[i+1,d.games[i].map(j=>d.teams[j]).join(' v ')].join('. ')
  const rows=[d.teams[d.target]+' · top '+d.slots+' · points only','Assignments: '+3**r.stats.free+' (not probabilities)']
  for(const [i,name] of categories.entries()){
    const pr=r.proofs[i]
    rows.push(name+' '+r.counts[i]+(pr?' | minimum extra results '+pr.pins.length:''))
    if(pr)for(const [j,x] of pr.pins)rows.push('  '+game(j)+' → '+result(j,x))
  }
  for(const [i,v] of r.swings.entries()){
    rows.push(game(i)+' | '+(v?'pivotal '+v.count+'/'+3**(r.stats.free-1):'locked '+result(i,d.locks[i])))
    if(v?.count)rows.push('  '+[0,1,2].map(x=>{
      const line=v.witness.slice();line[i]=x
      return result(i,x)+' → '+categories[table(d,line).category]
    }).join(' | ')+' (one shared context)')
  }
  return rows.join('\n')
}
