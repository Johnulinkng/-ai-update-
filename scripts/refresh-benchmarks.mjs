import {readFile,rename} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
const path='content/benchmarks/snapshot.json'
const old=JSON.parse(await readFile(path,'utf8'))
const version=old.providers.find(p=>p.id==='livebench').dataDate
async function get(url) {
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!r.ok) throw Error('LiveBench discovery returned '+r.status)
  return r.text()
}
let release=version
try {
  const page=await get('https://livebench.ai/')
  const script=page.match(/static\/js\/main\.[a-f0-9]+\.js/)?.[0]
  if(!script)throw Error('No official release manifest')
  const bundle=await get('https://livebench.ai/'+script)
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
  const days=[...bundle.matchAll(/\b(20\d{2})([01]\d)([0-3]\d)\b/g)].map(m=>m.slice(1).join('-'))
  if(!days.includes(version)) throw Error('Unrecognized date index')
  release=days.filter(x=>x<=today && x>=version).sort().at(-1) || version
} catch(e) {console.warn('::warning::Cannot confirm new version, checking existing data.',e.message)}
execFileSync(process.execPath,['--experimental-strip-types','scripts/benchmarks.mjs',release],{stdio:'inherit'})
const file='benchmark-candidate.json.tmp'
const next=JSON.parse(await readFile(file,'utf8'))
for(const provider of old.providers){
  const count=data=>data.models.filter(m=>Object.values(m.scores).some(s=>s.providerId===provider.id)).length
  if(count(next)<count(old)*0.85) throw Error('Coverage dropped; inspect manually')
}
if(JSON.stringify(next.models)!==JSON.stringify(old.models))await rename(file,path)
