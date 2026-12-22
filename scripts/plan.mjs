import {readFileSync, readdirSync} from 'node:fs'
const read = file => readFileSync(file,'utf8')
const {timezone,firstDay,jobs} = JSON.parse(read('automation/schedules.json'))
const task = process.argv[2]
if (!Object.hasOwn(jobs,task)) throw Error('Use daily or monthly')
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:timezone}).format(new Date())
const prev = new Date(today.slice(0,7)+'-01T00:00:00Z')
prev.setUTCMonth(prev.getUTCMonth()-1)
const month = 'monthly-'+prev.toISOString().slice(0,7)
const dates = new Set(readdirSync('content/records').map(x=>x.replace(/\.json$/,'')))
const missing = []
for(let dt=new Date(firstDay); dt.toISOString().slice(0,10)<today; dt.setUTCDate(dt.getUTCDate()+1)){
  const day=dt.toISOString().slice(0,10)
  if(!dates.has(day)) missing.push(day)
}
console.log({task,timezone,today,existing:dates.has(today),missing,month,monthlyExists:readdirSync('content/reports').includes(month+'.json')})
for(const d of [...dates].filter(d=>d<today).sort().slice(-7)){
  console.log(d,JSON.parse(read('content/records/'+d+'.json')).title)
}
console.log(read('automation/README.md'),read('automation/'+task+'.md'))
