import {readFileSync,statSync} from 'node:fs'
import {group,club,derby,melbourne} from './samples.mjs'
import {build,describe,decode} from './report.mjs'
import {audit} from './audit.mjs'
function read(file){
  if(!file||statSync(file).size>100000)throw Error('file')
  return readFileSync(file,'utf8')
}
try{
  const [name='group',mode,...extra]=process.argv.slice(2)
  if(extra.length)throw Error('arguments')
  if(name==='--check')console.log(audit(JSON.parse(read(mode))))
  else{
    const presets=new Map([['club',club],['derby',derby],['group',group],['melbourne',melbourne]])
    const input=presets.get(name)??decode(read(name))
    if(mode==='--input')console.log(JSON.stringify(input,null,2))
    else if(mode===undefined||mode==='--json'){
      const report=build(input)
      console.log(mode?JSON.stringify(report):describe(report))
    }else throw Error('arguments')
  }
}catch(e){
  const code=e.name==='Limit'?3:1
  console.error(code===3?'Search budget reached. Pin more games.':'Invalid input, report or arguments. Check the README.')
  process.exitCode=code
}
