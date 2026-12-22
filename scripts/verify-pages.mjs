import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const base='https://johnulinkng.github.io/-ai-update-/'
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
async function get(path){
  const u=new URL(path,base)
  u.searchParams.set('revision',sha)
  const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error(path+' HTTP '+r.status)
  return r.text()
}
for(let n=0;n<25;n++){
  if((await get('source-commit.txt')).trim()===sha)break
  if(n===24)throw Error('Pages revision mismatch')
  await wait(5000)
}
const check=async file=>{
  const local=await readFile('dist/data/'+file,'utf8')
  if(local!==await get('data/'+file))throw Error('Content mismatch '+file)
}
for(const group of ['records','models','reports','benchmarks'])await check(group+'/index.json')
await check('benchmarks/notes.json')
const args=process.argv.slice(2)
if(!args.length)throw Error('Pass YYYY-MM-DD, models/id or reports/id')
for(const arg of args){
  const daily=/^20\d\d-\d\d-\d\d$/.test(arg)
  if(!daily&&!/^(models|reports)\/[a-z0-9-]+$/.test(arg))throw Error('Invalid target')
  const [kind,id]=arg.split('/')
  const route=daily?'?date='+arg:kind==='models'?'?view=models&model='+id:'?view='+(id.startsWith('monthly-')?'monthly':'research')+'&report='+id
  if(!(await get(route)).includes('id="root"'))throw Error('Missing app shell')
  await check((daily?'records/':'')+arg+'.json')
  console.log(sha,base+route)
}
