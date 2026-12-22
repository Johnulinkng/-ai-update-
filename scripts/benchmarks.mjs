import {readFile,writeFile,rm} from 'node:fs/promises'
import {parseLiveBench,parseSWEBench,SWEBENCH_DATA} from '../lib/benchmark-data.ts'
await rm('benchmark-candidate.json.tmp',{force:true})
const data=JSON.parse(await readFile('content/benchmarks/snapshot.json','utf8'))
const live=data.providers.find(p=>p.id==='livebench')
const swe=data.providers.find(p=>p.id==='swebench')
const day=process.argv[2]??live.dataDate
if(!/^20\d\d-\d\d-\d\d$/.test(day)||new Date(day).toISOString().slice(0,10)!==day||day<live.dataDate) throw Error('Invalid release or downgrade')
const url='https://livebench.ai/data/'+day.replaceAll('-','')+'/table.csv'
async function get(url){
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!res.ok)throw Error(url+' HTTP '+res.status)
  return res.text()
}
const [csv,categories,raw]=await Promise.all([get(url),get(url.replace('table.csv','categories.json')),get(SWEBENCH_DATA)])
const rows=parseLiveBench(csv,day,url,JSON.parse(categories))
const s=parseSWEBench(JSON.parse(raw))
if(!rows.length||!s.models.length||s.dataDate<swe.dataDate)throw Error('Empty or older data')
const models=[...rows,...s.models]
console.log({live:day,count:rows.length,swe:s.dataDate,sweCount:s.models.length,identical:JSON.stringify(data.models)===JSON.stringify(models)})
const fetchedAt=new Date().toISOString()
Object.assign(live,{dataUrl:url,dataDate:day,message:'LiveBench 2.0 官方 CSV 与同版本分类权重 '+day})
Object.assign(swe,{dataUrl:SWEBENCH_DATA,dataDate:s.dataDate,message:'SWE-bench 官方榜单 '+s.dataDate})
for(const p of [live,swe])Object.assign(p,{status:'live',fetchedAt})
await writeFile('benchmark-candidate.json.tmp',JSON.stringify({...data,models,fetchedAt},null,2)+'\n')
