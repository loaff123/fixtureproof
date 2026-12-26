import {build} from './report.mjs'
self.onmessage=({data})=>{
  try{self.postMessage({report:build(data)})}
  catch(e){self.postMessage({error:e.name==='Limit'?'limit':'solver'})}
}
