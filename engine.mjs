// Result codes follow fixture order. Category codes are safe, tied, out.
export const categories=['safe','tie','out']
export class Limit extends Error{
  constructor(stage){super('limit '+stage);this.name='Limit'}
}
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
function check(ok,key){if(!ok)throw Error(key)}
export function validate(d){
  check(d&&typeof d==='object'&&!Array.isArray(d),'input')
  const {teams,points,games,target,slots,locks}=d
  check(Array.isArray(teams)&&int(teams.length,2,12),'teams')
  const n=teams.length
  for(const name of teams)check(typeof name==='string'&&/^[\p{L}\p{N}][\p{L}\p{N}\p{M} .'-]{0,29}$/u.test(name)&&name.trim()===name&&!name.includes('  '),'name')
  check(new Set(teams.map(x=>x.normalize().toLowerCase())).size===n,'duplicate')
  check(Array.isArray(points)&&points.length===n,'points')
  for(const v of points)check(int(v,0,10000),'points')
  check(int(target,0,n-1),'target')
  check(int(slots,1,n-1),'slots')
  check(Array.isArray(games)&&games.length<=30,'games')
  check(Array.isArray(locks)&&locks.length===games.length,'locks')
  for(const [i,g] of games.entries()){
    check(Array.isArray(g)&&g.length===2&&int(g[0],0,n-1)&&int(g[1],0,n-1)&&g[0]!==g[1],'game '+(i+1))
    check(int(locks[i],-1,2),'lock '+(i+1))
  }
}
function play(p,[a,b],x,dir=1){
  p[a]+=dir*[3,1,0][x]
  p[b]+=dir*[0,1,3][x]
}
export function table(d,line){
  validate(d)
  const p=d.points.slice()
  check(Array.isArray(line)&&line.length===d.games.length,'line')
  for(const [i,g] of d.games.entries()){
    check(int(line[i],0,2)&&(d.locks[i]<0||line[i]===d.locks[i]),'result')
    play(p,g,line[i])
  }
  const best=1+p.filter(v=>v>p[d.target]).length
  const worst=p.filter(v=>v>=p[d.target]).length
  return {points:p,best,worst,category:worst<=d.slots?0:best>d.slots?2:1}
}
export function solve(d,{stateLimit=90000,workLimit=2300000}={}){
  validate(d)
  check(int(stateLimit,1,90000)&&int(workLimit,1,2300000),'budget')
  const {target:t,slots:k,games,locks}=d
  const p=d.points.slice(),order=[]
  const left=p.map(()=>0)
  games.forEach((g,i)=>{
    if(locks[i]>=0)play(p,g,locks[i])
    else{order.push(i);for(const a of g)left[a]+=3}
  })
  // Resolve target fixtures first. Later comparisons use a fixed threshold.
  order.sort((a,b)=>Number(games[b].includes(t))-Number(games[a].includes(t))||
    Math.min(...games[a])-Math.min(...games[b])||a-b)
  const m=order.length
  let work=0,states=0
  function charge(cost,stage){
    work+=cost
    if(work>workLimit)throw new Limit(stage)
  }
  const nodes=categories.map((_,i)=>({level:m}))
  const seen=new Map(),intern=new Map()
  function build(i){
    charge(1,'diagram')
    const min=p[t],max=min+left[t]
    let above=0,atLeast=0,canBeat=0,canReach=0,settledTies=0
    let key=i+'|'+min
    for(let j=0;j<p.length;j++)if(j!==t){
      const high=p[j]+left[j]
      if(p[j]>max)above++
      if(p[j]>=max)atLeast++
      if(high>min)canBeat++
      if(high>=min)canReach++
      // A permanently superior or inferior team needs no score state.
      if(p[j]>max||high<min)continue
      if(!left[t]&&!left[j])settledTies++
      else key+='|'+j+','+p[j]
    }
    if(above>=k)return 2
    if(canReach<k)return 0
    if(atLeast>=k&&canBeat<k)return 1
    check(i<m,'terminal')
    key+=':'+above+','+settledTies
    if(seen.has(key))return seen.get(key)
    if(++states>stateLimit)throw new Limit('states')
    const game=games[order[i]],next=[]
    for(const j of game)left[j]-=3
    for(let x=0;x<3;x++){
      play(p,game,x)
      next.push(build(i+1))
      play(p,game,x,-1)
    }
    for(const j of game)left[j]+=3
    let id=next[0]
    if(id!==next[1]||id!==next[2]){
      const hash=i+'|'+next.join()
      if(!intern.has(hash)){
        intern.set(hash,nodes.length)
        nodes.push({level:i,next})
      }
      id=intern.get(hash)
    }
    seen.set(key,id)
    return id
  }
  const root=build(0)
  const child=(u,i,x)=>nodes[u].level===i?nodes[u].next[x]:u
  const blank=()=>locks.map(x=>x<0?0:x)
  const expand=partial=>{
    const line=blank()
    for(const [i,x] of partial)line[order[i]]=x
    return line
  }
  // Prefix multiplicities feed both exact counts and one-match interventions.
  const layers=Array.from({length:m+1},()=>new Map())
  layers[0].set(root,{count:1,path:[]})
  const swings=games.map(()=>null)
  for(let i=0;i<m;i++){
    const memo=new Map()
    function pivot(u,v,w){
      charge(1,'swing')
      if(u===v&&v===w)return {count:0}
      const j=Math.min(nodes[u].level,nodes[v].level,nodes[w].level)
      if(j===m)return {count:1,path:[]}
      const key=[u,v,w].join()
      if(memo.has(key))return memo.get(key)
      let count=0,path
      for(let x=0;x<3;x++){
        const a=child(u,j,x),b=child(v,j,x),c=child(w,j,x)
        const result=pivot(a,b,c)
        if(result.count&&!path)path=[[j,x],...result.path]
        count+=result.count*3**(Math.min(nodes[a].level,nodes[b].level,nodes[c].level)-j-1)
      }
      const answer={count,path}
      memo.set(key,answer)
      return answer
    }
    let count=0,witness=null
    for(const [id,prior] of layers[i]){
      const row=[0,1,2].map(x=>child(id,i,x))
      const q=pivot(...row)
      if(q.count){
        count+=prior.count*q.count*3**(Math.min(...row.map(v=>nodes[v].level))-i-1)
        if(!witness)witness=expand([...prior.path,...q.path])
      }
      for(const [x,to] of row.entries()){
        const entry=layers[i+1].get(to)
        if(entry)entry.count+=prior.count
        else layers[i+1].set(to,{count:prior.count,path:[...prior.path,[i,x]]})
      }
    }
    swings[order[i]]={count,witness}
  }
  const counts=categories.map((_,i)=>layers[m].get(i)?.count??0)
  check(counts.reduce((a,b)=>a+b,0)===3**m,'partition')
  // A wildcard means ALL three successors must satisfy the same suffix.
  // Simultaneous residual obligations are a set of reduced diagram nodes.
  function certificate(goal){
    if(!counts[goal])return null
    // Relaxed cost allows a wildcard's three branches to choose separate
    // suffixes. Their maximum is a lower bound on a shared suffix.
    const lower=[]
    for(const [i,node] of nodes.entries()){
      if(i<3)lower.push(i===goal?0:Infinity)
      else{
        const [a,b,c]=node.next.map(id=>lower[id])
        lower.push(Math.min(1+Math.min(a,b,c),Math.max(a,b,c)))
      }
    }
    const memo=new Map()
    function force(ids,budget){
      charge(ids.length+1,'proof')
      let level=m,bound=0
      for(const id of ids){
        bound=Math.max(bound,lower[id])
        if(bound>budget)return null
        level=Math.min(level,nodes[id].level)
      }
      if(level===m)return []
      const key=ids.join()
      const cached=memo.get(key)
      if(cached){
        if(cached.best)return cached.best.length<=budget?cached.best:null
        if(cached.budget>=budget)return null
      }
      let best=null
      const moves=[]
      for(let x=-1;x<3;x++){
        const todo=new Set()
        let estimate=0
        for(const id of ids){
          if(nodes[id].level!==level)todo.add(id)
          else if(x<0)for(const y of nodes[id].next)todo.add(y)
          else todo.add(nodes[id].next[x])
        }
        todo.delete(goal)
        for(const y of todo)estimate=Math.max(estimate,lower[y])
        estimate+=Number(x>=0)
        if(estimate<=budget)moves.push({x,todo,estimate})
      }
      moves.sort((a,b)=>a.estimate-b.estimate||a.todo.size-b.todo.size)
      for(const {x,todo,estimate} of moves){
        const ceiling=best?best.length-1:budget
        if(estimate>ceiling)break
        const suffix=force([...todo].sort((a,b)=>a-b),ceiling-Number(x>=0))
        if(suffix){
          best=x<0?suffix:[[order[level],x],...suffix]
          if(best.length===bound)break
        }
      }
      memo.set(key,{best,budget})
      return best
    }
    let solution
    for(let budget=lower[root];budget<=m&&!solution;budget++)solution=force([root],budget)
    check(solution,'certificate')
    const pins=solution.slice().sort((a,b)=>a[0]-b[0])
    const example=blank()
    for(const [i,x] of pins)example[i]=x
    const breaks=pins.map(([drop])=>{
      const line=example.slice(),failed=new Set()
      const fixed=new Set(pins.map(a=>a[0]))
      fixed.delete(drop)
      function escape(u){
        charge(1,'release')
        if(u<3)return u!==goal
        if(failed.has(u))return false
        const {level,next}=nodes[u],i=order[level]
        if(fixed.has(i)){
          if(escape(next[line[i]]))return true
          failed.add(u)
          return false
        }
        for(let x=0;x<3;x++){
          line[i]=x
          if(escape(next[x]))return true
        }
        failed.add(u)
        return false
      }
      check(escape(root),'redundant')
      return line
    })
    return {pins,example,breaks}
  }
  const proofs=categories.map((_,i)=>certificate(i))
  return {counts,swings,proofs,stats:{states,nodes:nodes.length,work,free:m}}
}
