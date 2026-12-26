// Independent flat baseline for at most 12 open games. Low-order base-four
// digits index fixtures. Digit 3 leaves a match open. All partial assignments
// are visited in ascending order, so each wildcard can reuse three subcases.
export function full(d){
  const open=[]
  const p=d.points.slice()
  function add(i,x){
    const [a,b]=d.games[i]
    if(x===1){p[a]++;p[b]++}
    else p[x===0?a:b]+=3
  }
  d.locks.forEach((x,i)=>x===-1?open.push(i):add(i,x))
  const base=p.slice(),n=open.length
  if(n>12)throw Error('flat table limit')
  const masks=new Uint8Array(4**n),counts=[0,0,0],minimum=[null,null,null]
  const swings=d.locks.map(x=>x===-1?0:null)
  for(let c=0;c<masks.length;c++){
    let stars=(c&(c>>>1))&0x55555555
    if(stars){
      const unit=stars&-stars
      masks[c]=masks[c-unit]|masks[c-unit*2]|masks[c-unit*3]
    }else{
      for(let i=0;i<p.length;i++)p[i]=base[i]
      for(let j=0;j<n;j++)add(open[j],c>>>(j*2)&3)
      let high=0,equal=0
      for(const v of p){
        if(v>p[d.target])high++
        if(v===p[d.target])equal++
      }
      const k=high>=d.slots?2:high+equal>d.slots?1:0
      counts[k]++
      masks[c]=1<<k
    }
    const label=masks[c]
    if((label&(label-1))===0){
      let used=n
      while(stars){stars&=stars-1;used--}
      const k=label===1?0:label===2?1:2
      if(minimum[k]===null||used<minimum[k])minimum[k]=used
    }else if(stars&&!(stars&(stars-1))){
      swings[open[(31-Math.clz32(stars))/2]]++
    }
  }
  return {counts,swings,minimum}
}
